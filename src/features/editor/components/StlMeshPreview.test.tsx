import { act, createElement } from 'react'
import { BufferGeometry, MeshStandardMaterial, type PerspectiveCamera, type Scene } from 'three'
import type { OrbitControls as Controls } from 'three/examples/jsm/controls/OrbitControls.js'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../test/render'
import type { StlMesh } from '../io/stl-mesh'
import StlMeshPreview from './StlMeshPreview'

const controls: Controls[] = []
const draw = vi.fn<(scene: Scene, camera: PerspectiveCamera) => void>()
const setSize = vi.fn()
const release = vi.fn()
const disconnect = vi.fn()
const pending = new Map<number, FrameRequestCallback>()
let rendered: ReturnType<typeof renderForTest> | null = null
let observeSize: () => void
let intersect: (visible: boolean) => void
let width = 480
let hidden = false

// Use real Three geometry, OrbitControls, and the shared scheduling code.
// Only the WebGL context and the browser's frame delivery are simulated.
vi.mock('three', async importOriginal => ({
  ...await importOriginal<typeof import('three')>(),
  WebGLRenderer: class {
    domElement = document.createElement('canvas')
    setPixelRatio() {}
    setSize = setSize
    render = draw
    dispose = release
  },
}))
vi.mock('three/examples/jsm/controls/OrbitControls.js', async importOriginal => {
  const { OrbitControls } = await importOriginal<typeof import('three/examples/jsm/controls/OrbitControls.js')>()
  return { OrbitControls: class extends OrbitControls {
    constructor(...args: ConstructorParameters<typeof OrbitControls>) {
      super(...args)
      controls.push(this)
    }
  } }
})

beforeEach(() => {
  let ticket = 0
  width = 480
  hidden = false
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    pending.set(++ticket, callback)
    return ticket
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => { pending.delete(id) })
  vi.stubGlobal('ResizeObserver', class {
    constructor(onSize: () => void) { observeSize = onSize }
    observe() {}
    disconnect = disconnect
  })
  vi.stubGlobal('IntersectionObserver', class {
    constructor(onChange: (entries: { isIntersecting: boolean }[]) => void) {
      intersect = visible => onChange([{ isIntersecting: visible }])
    }
    observe() {}
    disconnect() {}
  })
})
afterEach(() => {
  cleanupRender(rendered)
  rendered = null
  controls.length = 0
  pending.clear()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

const mesh: StlMesh = {
  vertices: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
  triangles: [[0, 1, 2]],
}
const preview = (color = '#a17130', label = 'Preview') =>
  createElement(StlMeshPreview, { mesh, color, label, materialPreset: 'metal', unavailableMessage: 'Unavailable' })

async function waitForControls(count: number) {
  await act(async () => {
    await vi.waitFor(() => expect(controls).toHaveLength(count), { timeout: 20_000 })
  })
}

async function mount() {
  const result = rendered = renderForTest(preview())
  Object.defineProperties(result.container.firstElementChild!, {
    clientWidth: { get: () => width },
    clientHeight: { value: 240 },
  })
  await waitForControls(1)
  return result
}

function paint() {
  const frames = [...pending.values()]
  pending.clear()
  act(() => { frames.forEach(frame => frame(16)) })
}

it('coalesces real orbit changes, parks when hidden and uses the last size on return', async () => {
  await mount()
  paint()
  expect(draw).toHaveBeenCalledOnce()
  for (let i = 0; i < 20; i++) controls[0].dispatchEvent({ type: 'change' })
  expect(draw).toHaveBeenCalledOnce()
  paint()
  expect(draw).toHaveBeenCalledTimes(2)
  expect(pending.size).toBe(0)
  hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  width = 720
  observeSize()
  intersect(false)
  hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  expect(pending.size).toBe(0)
  expect(setSize).toHaveBeenCalledOnce()
  intersect(true)
  paint()
  expect(setSize).toHaveBeenLastCalledWith(720, 240)
  expect(draw.mock.calls.at(-1)?.[1].aspect).toBe(3)
  expect(draw).toHaveBeenCalledTimes(3)
  width = 0
  observeSize()
  paint()
  controls[0].dispatchEvent({ type: 'change' })
  paint()
  expect(draw).toHaveBeenCalledTimes(3)
  expect(pending.size).toBe(0)
})

it('changes the preview material without rebuilding the renderer or losing the orbit', async () => {
  const result = await mount()
  paint()
  const control = controls[0]
  const disposeControls = vi.spyOn(control, 'dispose')
  control.target.set(1, 2, 3)
  result.rerender(preview('#ffcc00', 'Yellow preview'))
  await act(async () => { await vi.dynamicImportSettled() })
  paint()
  expect(controls).toHaveLength(1)
  expect(controls[0].target.toArray()).toEqual([1, 2, 3])
  expect(result.container.querySelector('canvas')?.getAttribute('aria-label')).toBe('Yellow preview')
  const model = draw.mock.calls.at(-1)?.[0].children[0] as { material?: MeshStandardMaterial }
  expect(model.material?.color.getHexString()).toBe('ffcc00')
  expect(model.material?.metalness).toBe(.8)
  expect(release).not.toHaveBeenCalled()
  control.dispatchEvent({ type: 'change' })
  cleanupRender(rendered)
  rendered = null
  control.dispatchEvent({ type: 'change' })
  expect(release).toHaveBeenCalledOnce()
  expect(disconnect).toHaveBeenCalledOnce()
  expect(disposeControls).toHaveBeenCalledOnce()
  expect(pending.size).toBe(0)
})

it('releases controls, observers and resources after a failed first draw and can retry', async () => {
  const geometry = vi.spyOn(BufferGeometry.prototype, 'dispose')
  const material = vi.spyOn(MeshStandardMaterial.prototype, 'dispose')
  draw.mockImplementationOnce(() => { throw new Error('draw failed') })
  const result = await mount()
  const disposeControls = vi.spyOn(controls[0], 'dispose')
  paint()
  expect(result.container.querySelector('[role=status]')?.textContent).toBe('Unavailable')
  expect(result.container.querySelector('canvas')).toBeNull()
  expect(disconnect).toHaveBeenCalledOnce()
  expect(disposeControls).toHaveBeenCalledOnce()
  expect(geometry).toHaveBeenCalledOnce()
  expect(material).toHaveBeenCalledOnce()
  expect(release).toHaveBeenCalledOnce()
  controls[0].dispatchEvent({ type: 'change' })
  expect(pending.size).toBe(0)
  result.rerender(preview('#00ff00'))
  await waitForControls(2)
  paint()
  expect(result.container.querySelector('[role=status]')).toBeNull()
  expect(result.container.querySelector('canvas')).not.toBeNull()
  expect(draw).toHaveBeenCalledTimes(2)
})
