import { useSyncExternalStore } from 'react'
import type { GeneratorValues } from './generator-fields'
import { safeLocalStorageGet, safeLocalStorageSet } from './safe-storage'
import type { WizardType } from './wizard-types'

const KEY = 'leathercad.generator-sizes.v1'

type SavedSizes = { name: string; values: GeneratorValues }
type Kept = {
  /** The generator that was open last. */
  type?: string
  last: Record<string, GeneratorValues>
  sets: Record<string, SavedSizes[]>
  /** False once the browser refused to write: the sizes then last until the page is closed. */
  lasting: boolean
}

const record = (value: unknown): Record<string, unknown> => (value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {})

/** The values themselves are checked against the generator's settings when they are used. */
function read(raw: string | null): Kept {
  let from: Record<string, unknown> = {}
  try {
    from = record(JSON.parse(raw ?? '{}'))
  } catch {
    // Unreadable: start afresh.
  }
  const sets = Object.entries(record(from.sets)).map(([type, saved]) => [
    type,
    (Array.isArray(saved) ? saved : []).map(record).filter((set) => typeof set.name === 'string' && set.name !== '').map((set) => ({ name: set.name as string, values: record(set.values) as GeneratorValues })),
  ])
  return {
    type: typeof from.type === 'string' ? from.type : undefined,
    last: Object.fromEntries(Object.entries(record(from.last)).map(([type, values]) => [type, record(values)])) as Kept['last'],
    sets: Object.fromEntries(sets) as Kept['sets'],
    lasting: true,
  }
}

const listeners = new Set<() => void>()
let kept: Kept | undefined
const emit = () => {
  for (const listener of listeners) listener()
}

export function getGeneratorSizes(): Kept {
  kept ??= read(safeLocalStorageGet(KEY))
  return kept
}

function write(next: Omit<Kept, 'lasting'>) {
  const { type, last, sets } = next
  kept = { type, last, sets, lasting: safeLocalStorageSet(KEY, JSON.stringify({ type, last, sets })) }
  emit()
}

/** Another tab saved something. */
function handleStorage(event: StorageEvent) {
  if (event.key !== KEY && event.key !== null) return
  kept = undefined
  emit()
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener('storage', handleStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', handleStorage)
  }
}

export const useGeneratorSizes = () => useSyncExternalStore(subscribe, getGeneratorSizes, getGeneratorSizes)

export function rememberSizes(type: WizardType, values: GeneratorValues) {
  const now = getGeneratorSizes()
  write({ ...now, type, last: { ...now.last, [type]: values } })
}

/** Saving under a name that exists replaces that set. */
export function saveSizes(type: WizardType, name: string, values: GeneratorValues) {
  const now = getGeneratorSizes()
  const others = (now.sets[type] ?? []).filter((set) => set.name !== name)
  write({ ...now, sets: { ...now.sets, [type]: [...others, { name, values }] } })
}

export function deleteSizes(type: WizardType, name: string) {
  const now = getGeneratorSizes()
  write({ ...now, sets: { ...now.sets, [type]: (now.sets[type] ?? []).filter((set) => set.name !== name) } })
}
