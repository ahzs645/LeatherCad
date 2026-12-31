import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ThreeBridge } from './three-bridge'
import { createFoldDrapeWorkerSolver } from './fold-drape-worker-solver'
import { solveFoldDrapeData } from './assembled-fold-drape'

vi.mock('@atelier/sim/nedo-reference', () => ({ createNedoReferenceJob: () => ({}) }))
vi.mock('./assembled-fold-drape', () => ({ solveFoldDrapeData: vi.fn(() => null) }))

const workers: TrialWorker[] = []
class TrialWorker {
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null
  postMessage = vi.fn()
  terminate = vi.fn()
  constructor() { workers.push(this) }
  send(data: unknown) { this.onmessage?.({ data } as MessageEvent<unknown>) }
}

// Exercise the real request ownership and worker handshake before any GL
// resources or geometry are needed.
function assembledBridge() {
  const bridge = Object.create(ThreeBridge.prototype) as ThreeBridge
  Object.assign(bridge, { threePreviewSettings: { mode: 'assembled' }, captureCoupledSurface: () => ({}) })
  return bridge
}

const piece = { outer: [], holes: [], folds: [], thicknessMm: 2 }

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Worker', TrialWorker)
})
afterEach(() => {
  workers.length = 0
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.clearAllMocks()
})

it('cancels an assembling trial before ready and starts the next one independently', async () => {
  const bridge = assembledBridge()
  const rejected = vi.fn()
  void bridge.runCoupledTrial(2, 'cpu').catch(rejected)
  bridge.closeCoupledTrial()
  await vi.runAllTimersAsync()
  expect(workers[0].terminate).toHaveBeenCalledOnce()
  expect(rejected.mock.calls[0]?.[0]).toMatchObject({ name: 'AbortError' })

  const progress = vi.fn()
  const next = bridge.runCoupledTrial(2, 'cpu', progress)
  workers[1].send({ type: 'ready' })
  await vi.runAllTimersAsync()
  workers[1].send({ type: 'progress', requestId: 1, progress: 1 })
  expect(progress).toHaveBeenCalledWith(1)
  bridge.closeCoupledTrial()
  await expect(next).rejects.toMatchObject({ name: 'AbortError' })
  expect(workers[1].terminate).toHaveBeenCalledOnce()
  expect(workers).toHaveLength(2)
})

it('releases the fold worker when disposed during preparation', async () => {
  const solver = createFoldDrapeWorkerSolver()!
  const rejected = vi.fn()
  void solver.solve('panel', piece).catch(rejected)
  solver.dispose()
  await vi.runAllTimersAsync()
  expect(workers[0].terminate).toHaveBeenCalledOnce()
  expect(rejected.mock.calls[0]?.[0]).toMatchObject({ name: 'AbortError' })
  expect(solveFoldDrapeData).not.toHaveBeenCalled()
})

it('retires the fold worker on a solve error before falling back to local solves', async () => {
  const solver = createFoldDrapeWorkerSolver()!
  const first = solver.solve('panel', piece)
  workers[0].send({ type: 'ready' })
  await vi.runAllTimersAsync()
  workers[0].send({ type: 'error', requestId: 1, message: 'worker solve failed' })
  await first
  await solver.solve('panel', piece)
  expect(solveFoldDrapeData).toHaveBeenCalledTimes(2)
  expect(workers[0].terminate).toHaveBeenCalledOnce()
  solver.dispose()
  expect(workers).toHaveLength(1)
})
