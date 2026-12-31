export type HistoryState<T> = {
  past: T[]
  future: T[]
}

const MAX_HISTORY_BYTES = 50 * 1024 * 1024

export function deepClone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value)
  }
  return JSON.parse(JSON.stringify(value)) as T
}

// Only immutable, history-owned copies are keys. Evicting an entry also
// releases its estimate, without adding a field to the saved document.
const snapshotSizes = new WeakMap<object, number>()

export function rememberSnapshotSize(snapshot: object, bytes: number) {
  snapshotSizes.set(snapshot, bytes)
}

export function estimateSnapshotSize(value: unknown): number {
  const key = value !== null && typeof value === 'object' ? value : null
  const cached = key && snapshotSizes.get(key)
  if (cached != null) return cached
  try {
    const bytes = JSON.stringify(value).length * 2
    if (key) rememberSnapshotSize(key, bytes)
    return bytes
  } catch {
    return Infinity
  }
}

/** Keep the newest entry even if it alone exceeds the soft byte budget. */
export function appendBounded<T>(
  past: readonly T[],
  entry: T,
  maxEntries: number,
  maxBytes: number,
  estimate: (value: T) => number,
): T[] {
  if (maxEntries < 1) return []
  let bytes = estimate(entry)
  let start = past.length
  const earliest = Math.max(0, start + 1 - maxEntries)
  while (start > earliest) {
    bytes += estimate(past[start - 1])
    if (bytes > maxBytes) break
    start--
  }
  const retained = past.slice(start)
  retained.push(entry)
  return retained
}

export function pushHistorySnapshot<T>(
  history: HistoryState<T>,
  previousSnapshot: T,
  maxPast = 120,
): HistoryState<T> {
  const cloned = deepClone(previousSnapshot)
  return {
    past: appendBounded(history.past, cloned, maxPast, MAX_HISTORY_BYTES, estimateSnapshotSize),
    future: [],
  }
}

export function applyUndo<T>(
  history: HistoryState<T>,
  currentSnapshot: T,
): { history: HistoryState<T>; snapshot: T | null } {
  if (history.past.length === 0) {
    return { history, snapshot: null }
  }

  const nextPast = history.past.slice(0, -1)
  const snapshot = deepClone(history.past[history.past.length - 1])
  return {
    history: {
      past: nextPast,
      future: [deepClone(currentSnapshot), ...history.future],
    },
    snapshot,
  }
}

export function applyRedo<T>(
  history: HistoryState<T>,
  currentSnapshot: T,
): { history: HistoryState<T>; snapshot: T | null } {
  if (history.future.length === 0) {
    return { history, snapshot: null }
  }

  const [nextSnapshot, ...remainingFuture] = history.future
  return {
    history: {
      past: [...history.past, deepClone(currentSnapshot)],
      future: remainingFuture,
    },
    snapshot: deepClone(nextSnapshot),
  }
}
