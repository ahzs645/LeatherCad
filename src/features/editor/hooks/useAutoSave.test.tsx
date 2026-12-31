import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../test/render'
import { DRAFT_KEYS, readRecoveryDrafts } from '../ops/draft-recovery'
import { useAutoSave } from './useAutoSave'

const database = vi.hoisted(() => ({ values: new Map<string, string>(), set: vi.fn() }))
vi.mock('../localdb/editor-local-data-client', () => ({ getEditorLocalDataClient: () => ({
  settings: { set: database.set, get: async (key: string) => database.values.get(key) ?? null },
}) }))

let rendered: ReturnType<typeof renderForTest> | null
beforeEach(() => {
  vi.useFakeTimers()
  const memory = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, value) },
  })
  database.values.clear()
  database.set.mockReset().mockImplementation(async (key: string, value: string) => { database.values.set(key, value) })
})
afterEach(() => {
  cleanupRender(rendered)
  rendered = null
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function mount(name: string) {
  const status = vi.fn(), failure = vi.fn()
  function Harness({ drawing, enabled }: { drawing: string; enabled: boolean }) {
    useAutoSave({ enabled, intervalMs: 50, buildDoc: () => ({ drawing }), setStatus: status,
      isUntouched: raw => raw === '{"drawing":"Sample"}', onFailure: failure })
    return null
  }
  rendered = renderForTest(createElement(Harness, { drawing: name, enabled: true }))
  return { status, failure, edit: (drawing: string, enabled = true) => rendered?.rerender(createElement(Harness, { drawing, enabled })) }
}

function holdNextWrite() {
  let finish!: (fail?: boolean) => void
  database.set.mockImplementationOnce((key: string, value: string) => new Promise<void>((resolve, reject) => {
    finish = fail => {
      if (fail) reject(new Error('quota'))
      else { database.values.set(key, value); resolve() }
    }
  }))
  return (fail = false) => finish(fail)
}
const exit = () => window.dispatchEvent(new Event('pagehide'))
const nextTick = () => vi.advanceTimersByTimeAsync(50)
const restored = async () => (await readRecoveryDrafts())[0].snapshot?.serializedDoc

describe('autosave while a prior write is pending', () => {
  it.each(['Saved', 'Sample'])('preserves Undo back to %s before leaving', async initial => {
    const view = mount(initial)
    await nextTick()
    const finish = holdNextWrite()
    view.edit('Temporary')
    await nextTick()
    expect(localStorage.getItem(DRAFT_KEYS.autosave)).toContain('Temporary')
    view.edit(initial)
    exit()
    finish()
    expect(await restored()).toBe(JSON.stringify({ drawing: initial }))
  })

  it('ignores stale acknowledgement after a newer exit save and a return to the page', async () => {
    const view = mount('Earlier')
    const finish = holdNextWrite()
    await nextTick()
    view.edit('Latest')
    exit()
    finish()
    expect(await restored()).toBe('{"drawing":"Latest"}')
    view.edit('Earlier')
    exit()
    expect(await restored()).toBe('{"drawing":"Earlier"}')
    expect(view.status).not.toHaveBeenCalled()
  })

  it('passes a hidden tab’s last changes to IndexedDB after a slow save', async () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError') })
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    const view = mount('Earlier')
    const finish = holdNextWrite()
    await nextTick()
    view.edit('Latest')
    document.dispatchEvent(new Event('visibilitychange'))
    document.dispatchEvent(new Event('visibilitychange'))
    finish()
    await vi.advanceTimersByTimeAsync(0)
    expect(await restored()).toBe('{"drawing":"Latest"}')
    expect(database.set).toHaveBeenCalledTimes(2)
  })

  it('ignores an older quota failure after the exit copy succeeds', async () => {
    const view = mount('Earlier')
    const finish = holdNextWrite()
    vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw new DOMException('Full', 'QuotaExceededError') })
    await nextTick()
    view.edit('Latest')
    exit()
    finish(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(await restored()).toBe('{"drawing":"Latest"}')
    expect(view.failure).not.toHaveBeenCalled()
  })

  it('does not run the queued retry after saving is disabled', async () => {
    const view = mount('Earlier')
    const finish = holdNextWrite()
    await nextTick()
    view.edit('Latest')
    await nextTick()
    view.edit('Latest', false)
    finish()
    await vi.advanceTimersByTimeAsync(0)
    expect(database.set).toHaveBeenCalledTimes(1)
    expect(view.status).not.toHaveBeenCalled()
  })
})
