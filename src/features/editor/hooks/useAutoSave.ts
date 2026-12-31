import { useEffect, useLayoutEffect, useRef } from 'react'
import { writeAutoSaveSnapshot } from '../ops/autosave'
import { persistExitDraft } from '../ops/draft-recovery'

type UseAutoSaveParams<TDoc> = {
  enabled: boolean
  intervalMs?: number
  buildDoc: () => TDoc
  setStatus: (value: string) => void
  localDocumentId?: string | null
  /** A drawing nobody has worked on yet, such as the sample the app starts with. */
  isUntouched?: (serializedDoc: string) => boolean
  onFailure?: (serializedDoc: string, message: string) => void
}

type SaveAttempt = { raw: string; localDocumentId: string | null; acknowledged: boolean }

const DEFAULT_INTERVAL_MS = 60_000

/**
 * A saved status follows an acknowledged localStorage or IndexedDB write.
 * Startup recovery must resolve before this hook is enabled.
 */
export function useAutoSave<TDoc>(params: UseAutoSaveParams<TDoc>) {
  const { enabled, intervalMs = DEFAULT_INTERVAL_MS, buildDoc, setStatus } = params
  const buildDocRef = useRef(buildDoc)
  const setStatusRef = useRef(setStatus)
  const optionsRef = useRef(params)
  const latest = useRef<SaveAttempt | null>(null)

  useLayoutEffect(() => {
    buildDocRef.current = buildDoc
    setStatusRef.current = setStatus
    optionsRef.current = params
  })

  useEffect(() => {
    // As soon as a write starts it can replace the previous copy in either
    // store. Undo back to that drawing needs its own acknowledgement.
    const isKept = (raw: string, localDocumentId: string | null) => latest.current
      ? latest.current.acknowledged && latest.current.raw === raw && latest.current.localDocumentId === localDocumentId
      : Boolean(optionsRef.current.isUntouched?.(raw))
    if (!enabled || typeof window === 'undefined') {
      return
    }
    let saving = false, queued = false, disposed = false
    const tick = async () => {
      if (saving) { queued = true; return }
      saving = true
      let attempt: SaveAttempt | undefined
      let serialized = ''
      try {
        serialized = JSON.stringify(buildDocRef.current())
        const localDocumentId = optionsRef.current.localDocumentId ?? null
        if (isKept(serialized, localDocumentId)) return
        attempt = { raw: serialized, localDocumentId, acknowledged: false }
        latest.current = attempt
        await writeAutoSaveSnapshot(serialized, localDocumentId)
        // Page exit can already have stored a newer drawing synchronously.
        if (latest.current !== attempt) return
        attempt.acknowledged = true
        if (!disposed) setStatusRef.current(`Auto-saved at ${new Date().toLocaleTimeString()}`)
      } catch {
        if (!disposed && (!attempt || latest.current === attempt)) {
          const message = 'Auto-save failed. Download a backup of your drawing before leaving this page.'
          setStatusRef.current(message)
          optionsRef.current.onFailure?.(serialized, message)
        }
      } finally {
        saving = false
        // A hidden tab may never get another interval. Coalesce pending triggers
        // and capture the latest drawing once storage is available again.
        if (queued && !disposed) {
          queued = false
          void tick()
        }
      }
    }
    const handle = window.setInterval(() => { void tick() }, intervalMs)
    const handleVisibility = () => { if (document.visibilityState === 'hidden') void tick() }
    const saveAtExit = () => {
      try {
        const raw = JSON.stringify(buildDocRef.current()), localDocumentId = optionsRef.current.localDocumentId ?? null
        if (isKept(raw, localDocumentId)) return true
        const saved = persistExitDraft(raw, localDocumentId)
        if (saved) latest.current = { raw, localDocumentId, acknowledged: true }
        return saved
      }
      catch { return false }
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!saveAtExit()) { event.preventDefault(); event.returnValue = '' }
    }
    const handlePageHide = () => { saveAtExit() }
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('beforeunload', handleBeforeUnload)
    window.addEventListener('pagehide', handlePageHide)
    return () => {
      disposed = true; window.clearInterval(handle)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [enabled, intervalMs])
}
