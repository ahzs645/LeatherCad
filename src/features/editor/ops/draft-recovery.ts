import { createWriteQueue } from '@atelier/core'
import { getEditorLocalDataClient } from '../localdb/editor-local-data-client'
import { safeLocalStorageGet, safeLocalStorageRemove, safeLocalStorageSet } from './safe-storage'

export type DraftReason = 'autosave' | 'signin'
export type DraftSnapshot = {
  version: 1
  id: string
  savedAt: number
  reason: DraftReason
  localDocumentId: string | null
  serializedDoc: string
}
export type RecoveryDraft = { key: string; raw: string; snapshot: DraftSnapshot | null; error?: string; warning?: string; unavailable?: boolean }
export type DraftWriteResult = { localStorage: boolean; indexedDb: boolean }
export const DRAFT_KEYS = { autosave: 'leathercad-recovery-autosave-v2', signin: 'leathercad-recovery-signin-v1' } as const
const LEGACY_KEY = 'leathercad-autosave-v1'
const writes = createWriteQueue()
let lastTimestamp = 0

/** Every open tab keeps its draft in a slot of its own, so two tabs do not save
 * over each other. The first slot is the one there was before there were more. */
const DRAFT_SLOTS = 8
const SLOT_KEY = 'leathercad-draft-slot'
let slot = 1
let claimed: Promise<void> | null = null
const slotKey = (index: number) => index === 1 ? DRAFT_KEYS.autosave : `${DRAFT_KEYS.autosave}-tab-${index}`
export const draftKey = (reason: DraftReason) => reason === 'autosave' ? slotKey(slot) : DRAFT_KEYS[reason]

/** Holds the slot for as long as this tab is open; the browser lets go of it when the tab closes. */
function holdSlot(index: number, waitMs = 0, accept?: () => Promise<boolean>): Promise<boolean> {
  return new Promise(resolve => {
    const options = waitMs ? { signal: AbortSignal.timeout(waitMs) } : { ifAvailable: true }
    navigator.locks.request(slotKey(index), options, async lock => {
      if (!lock || (accept && !await accept())) return
      resolve(true)
      await new Promise<void>(() => undefined)
    }).then(() => resolve(false), () => resolve(false))
  })
}

/** A tab that is loaded again gets its own slot back. Another tab gets the
 * newest draft nobody has open, or, for a drawing it was opened with, an empty slot. */
export function claimDraftSlot(withDrawing = false): Promise<void> {
  claimed ??= (async () => {
    if (typeof navigator === 'undefined' || !navigator.locks) return
    const take = (index: number) => {
      slot = index
      try { sessionStorage.setItem(SLOT_KEY, String(index)) } catch { /* It is only found again by its age. */ }
    }
    let before = 0
    try { before = Number(sessionStorage.getItem(SLOT_KEY)) } catch { /* As a new tab. */ }
    // Try an uncontended lock without a timer. A busy main thread can delay
    // delivery of an already granted lock long enough to abort it on reload.
    // Only wait for the previous page to let go if the lock really is busy.
    // Earlier versions put overflow tabs in slot nine. Let them reclaim it.
    if (!withDrawing && Number.isInteger(before) && before >= 1 && before <= DRAFT_SLOTS + 1) {
      if (await holdSlot(before) || await holdSlot(before, 400)) return take(before)
    }
    const keys = Array.from({ length: DRAFT_SLOTS }, (_, index) => slotKey(index + 1))
    const settings = client()?.settings
    const timestamps = settings?.timestamps
    const times = timestamps ? await databaseOperation(() => timestamps(keys)).catch(() => null) : null
    const slots = keys.map((key, i) => {
      const local = parseSnapshot(safeLocalStorageGet(key) ?? '', 'autosave')?.savedAt ?? 0
      const stored = times?.get(key) ?? 0
      return { index: i + 1, key, local, savedAt: Math.max(local, stored) }
    }).sort((a, b) => (withDrawing ? a.savedAt - b.savedAt : b.savedAt - a.savedAt) || a.index - b.index)
    const cleared: number[] = []
    for (const { index, key, local, savedAt } of slots) {
      // Previously a clear left an empty string with a recent timestamp.
      // Check a database-only candidate before preferring it to a real drawing.
      const accept = !withDrawing && settings && !local && savedAt > 0 ? async () => {
        const empty = await databaseOperation(async () => !(await settings.get(key))).catch(() => false)
        if (empty) cleared.push(index)
        return !empty
      } : undefined
      if (await holdSlot(index, 0, accept)) return take(index)
    }
    for (const index of cleared) if (await holdSlot(index)) return take(index)
    // Never assign the same unlocked overflow slot to several tabs.
    throw new Error('No draft slot is available. Close another LeatherCad tab and check stored drafts again, or download this drawing.')
  })().catch(error => {
    claimed = null
    throw error
  })
  return claimed
}

/** A blocked database upgrade must not hold the local editor or redirect UI
 * indefinitely. Late results never change the acknowledgment already returned. */
function databaseOperation<T>(run: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Local database did not respond')), 2500)
    void Promise.resolve().then(run).then(
      value => { clearTimeout(timer); resolve(value) },
      error => { clearTimeout(timer); reject(error instanceof Error ? error : new Error('Local database failed')) },
    )
  })
}

function client() {
  try { return getEditorLocalDataClient() } catch { return null }
}

function parseSnapshot(raw: string, reason: DraftReason): DraftSnapshot | null {
  try {
    const value = JSON.parse(raw) as Partial<DraftSnapshot>
    if (value.version !== 1 || typeof value.id !== 'string' || !value.id ||
      !Number.isFinite(value.savedAt) || value.reason !== reason ||
      !(value.localDocumentId === null || typeof value.localDocumentId === 'string') ||
      typeof value.serializedDoc !== 'string') return null
    return value as DraftSnapshot
  } catch { return null }
}

/** Each slot keeps its last acknowledged draft until a user resolves recovery.
 * Callers pause autosave while recovery is pending; sign-in has a separate slot. */
export function persistDraftSnapshot(snapshot: DraftSnapshot): Promise<DraftWriteResult> {
  return writes.enqueue(async () => {
    const key = draftKey(snapshot.reason), raw = JSON.stringify(snapshot)
    const newer = parseSnapshot(safeLocalStorageGet(key) ?? '', snapshot.reason)
    // A synchronous page-exit flush may overtake a queued database write. Never
    // let that older job overwrite the acknowledged final edits afterward.
    if (newer && newer.savedAt > snapshot.savedAt) return { localStorage: true, indexedDb: false }
    const localStorage = safeLocalStorageSet(key, raw)
    let indexedDb = false
    try {
      const local = client()
      if (local) { await databaseOperation(() => local.settings.set(key, raw, snapshot.savedAt)); indexedDb = true }
    } catch { /* The other acknowledged store can still preserve this draft. */ }
    if (!localStorage && !indexedDb) throw new Error('Could not save a recovery draft. Download your drawing before leaving this page.')
    return { localStorage, indexedDb }
  })
}

export function createDraftSnapshot(serializedDoc: string, reason: DraftReason, localDocumentId: string | null = null): DraftSnapshot {
  lastTimestamp = Math.max(Date.now(), lastTimestamp + 1)
  return { version: 1, id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, savedAt: lastTimestamp, reason, localDocumentId, serializedDoc }
}

/** Page exit cannot await IndexedDB. A synchronous localStorage acknowledgment
 * is the only successful result here; callers warn if this final attempt fails. */
export function persistExitDraft(serializedDoc: string, localDocumentId: string | null = null): boolean {
  return safeLocalStorageSet(draftKey('autosave'), JSON.stringify(createDraftSnapshot(serializedDoc, 'autosave', localDocumentId)))
}

async function readSlot(reason: DraftReason) {
  const key = draftKey(reason)
  let incomplete = false, browser: string | null = null, database: string | null = null
  try { browser = localStorage.getItem(key) } catch { incomplete = true }
  try {
    const local = client()
    if (local) database = await databaseOperation(() => local.settings.get(key))
  } catch { incomplete = true }
  const raws: string[] = []
  if (browser) raws.push(browser)
  if (database && database !== browser) raws.push(database)
  return { browser, database, draft: selectDraft(key, reason, raws, incomplete) }
}

function selectDraft(key: string, reason: DraftReason, raws: string[], incomplete: boolean): RecoveryDraft | null {
  const warning = incomplete ? 'Another browser store could not be checked. This may not be the newest draft; check again or choose this copy explicitly.' : undefined
  if (!raws.length) return incomplete ? { key, raw: '', snapshot: null, unavailable: true } : null
  const valid = raws.map(value => ({ raw: value, snapshot: parseSnapshot(value, reason) }))
    .filter((entry): entry is { raw: string; snapshot: DraftSnapshot } => entry.snapshot !== null)
    .sort((a, b) => b.snapshot.savedAt - a.snapshot.savedAt)
  if (valid[0]) {
    lastTimestamp = Math.max(lastTimestamp, valid[0].snapshot.savedAt)
    return { key, ...valid[0], warning }
  }
  return { key, raw: raws[0], snapshot: null, error: 'This saved draft is damaged. Download it before discarding it.', warning }
}

export async function readRecoveryDrafts(): Promise<RecoveryDraft[]> {
  await writes.idle()
  const [{ draft: signin }, { draft: autosave }] = await Promise.all([readSlot('signin'), readSlot('autosave')])
  let incomplete = Boolean(signin?.unavailable || autosave?.unavailable || signin?.warning || autosave?.warning)
  const usable = (items: Array<RecoveryDraft | null>) => {
    const result = items.filter((item): item is RecoveryDraft => item !== null && !item.unavailable)
    if (!result.length && incomplete) throw new Error('Saved drafts could not be fully checked. Automatic saving and sign-in are paused; download your current drawing or check again.')
    return incomplete ? result.map(item => ({ ...item, warning: item.warning ?? 'Another browser store could not be checked. Choose a copy explicitly or check again.' })) : result
  }
  // What was saved before there were slots belongs to the first.
  if ((autosave && !autosave.unavailable) || slot !== 1) return usable([signin, autosave])
  let legacy = safeLocalStorageGet(LEGACY_KEY)
  try {
    const local = client()
    legacy = (local ? await databaseOperation(() => local.documents.getAutoSaveSnapshot()) : null) || legacy
  } catch { incomplete = true }
  const old = legacy ? { key: LEGACY_KEY, raw: legacy, snapshot: {
    version: 1 as const, id: 'legacy-autosave', savedAt: 0, reason: 'autosave' as const, localDocumentId: null, serializedDoc: legacy,
  } } : null
  return usable([signin, old])
}

/** Clear both copies, including the legacy slot. Do not dismiss a failed clear:
 * otherwise its stale database copy can unexpectedly reappear next session. */
export function discardRecoveryDrafts(reasons: DraftReason[] = ['autosave', 'signin']): Promise<void> {
  return writes.enqueue(async () => {
    let failed = false
    const keys = reasons.map(draftKey)
    for (const key of [...keys, ...(reasons.includes('autosave') && slot === 1 ? [LEGACY_KEY] : [])]) {
      try { localStorage.removeItem(key) } catch { if (safeLocalStorageGet(key)) failed = true }
    }
    try {
      const local = client()
      if (local) {
        await databaseOperation(() => Promise.all(keys.map(key => local.settings.set(key, '', 0))))
        if (reasons.includes('autosave') && slot === 1) await databaseOperation(() => local.documents.clearAutoSaveSnapshot())
      }
    } catch { failed = true }
    if (failed) throw new Error('Could not discard every stored copy. Keep this page open to download your draft, or try again.')
  })
}

/** Consume only the sign-in marker after a replacement autosave is durable. */
export function consumeSignInDraft(id: string): Promise<void> {
  return writes.enqueue(async () => {
    const { draft, browser, database } = await readSlot('signin')
    if (draft?.snapshot?.id !== id) return
    // Sign-in is shared across tabs. Each copy may have changed during the read.
    let failed = Boolean(draft.warning)
    try {
      if (browser && localStorage.getItem(draft.key) === browser) localStorage.removeItem(draft.key)
    } catch { failed = true }
    if (database) {
      try {
        const settings = client()?.settings
        if (!settings) failed = true
        else await databaseOperation(async () => {
          if (settings.removeIfUnchanged) await settings.removeIfUnchanged(draft.key, database)
          else if (await settings.get(draft.key) === database) await settings.set(draft.key, '')
        })
      } catch { failed = true }
    }
    if (failed) throw new Error('The draft was restored, but its sign-in recovery marker could not be cleared.')
  })
}

/** Marks that a draft is being put back on the screen. If the app stops while it
 * does, the mark is still there next time, and the draft is asked about first. */
const reopeningKey = () => `leathercad-reopening-draft-${slot}`
export const markReopening = () => { safeLocalStorageSet(reopeningKey(), '1') }
export const clearReopening = () => { safeLocalStorageRemove(reopeningKey()) }
export const stoppedWhileReopening = () => safeLocalStorageGet(reopeningKey()) !== null
