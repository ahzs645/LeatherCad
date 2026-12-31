import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const database = vi.hoisted(() => new Map<string, string>())
vi.mock('../localdb/editor-local-data-client', () => ({ getEditorLocalDataClient: () => ({
  settings: { set: async (key: string, value: string) => { database.set(key, value) }, get: async (key: string) => database.get(key) ?? null },
  documents: { getAutoSaveSnapshot: async () => null, clearAutoSaveSnapshot: async () => undefined },
}) }))

/** One browser: its storage and locks are shared, and each tab has its own session. */
const held = new Set<string>()
const memory = () => {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) }, removeItem: (key: string) => { values.delete(key) } }
}
async function openTab(session = memory(), withDrawing = false) {
  const mine = new Set<string>()
  vi.stubGlobal('sessionStorage', session)
  vi.stubGlobal('navigator', { locks: { request: async (name: string, _options: object, run: (lock: object | null) => unknown) => {
    if (held.has(name)) { run(null); return }
    held.add(name); mine.add(name); run({ name })
  } } })
  vi.resetModules()
  const drafts = await import('./draft-recovery')
  await drafts.claimDraftSlot(withDrawing)
  return {
    session,
    save: (name: string) => drafts.persistDraftSnapshot(drafts.createDraftSnapshot(name, 'autosave')),
    found: async () => (await drafts.readRecoveryDrafts()).map(({ snapshot }) => snapshot?.serializedDoc),
    close: () => { for (const name of mine) held.delete(name) },
  }
}
beforeEach(() => { held.clear(); database.clear(); vi.stubGlobal('localStorage', memory()) })
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

describe('drafts of tabs that are open together', () => {
  it('do not save over each other, and each tab finds its own when it is loaded again', async () => {
    const first = await openTab()
    await first.save('wallet')
    const second = await openTab()
    expect(await second.found()).toEqual([])
    await second.save('belt')
    expect(await first.found()).toEqual(['wallet'])
    first.close(); second.close()
    expect(await (await openTab(first.session)).found()).toEqual(['wallet'])
    expect(await (await openTab(second.session)).found()).toEqual(['belt'])
  })

  it('open again newest first in new tabs', async () => {
    const first = await openTab()
    const second = await openTab()
    await first.save('older'); await new Promise((resolve) => setTimeout(resolve, 5)); await second.save('newer')
    first.close(); second.close()
    expect(await (await openTab()).found()).toEqual(['newer'])
    expect(await (await openTab()).found()).toEqual(['older'])
  })

  it('stay where they are when a tab is opened with a drawing', async () => {
    const first = await openTab()
    await first.save('wallet'); first.close()
    const given = await openTab(memory(), true)
    expect(await given.found()).toEqual([])
    await given.save('given')
    expect(await (await openTab()).found()).toEqual(['wallet'])
  })
})
