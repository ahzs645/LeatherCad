import type { MakingPlan, PatternPiece, StepChange } from '../cad/cad-types'

const LONGEST_TEXT = 500
const MOST_STEPS = 500
const textOf = (value: unknown) => (typeof value === 'string' ? value.slice(0, LONGEST_TEXT) : '')
const oneOf = <T extends string>(value: unknown, ...choices: T[]) => choices.find((choice) => choice === value)

function parseChange(value: unknown): StepChange | null {
  const { note, isHidden, isDone } = (value ?? {}) as Partial<Record<keyof StepChange, unknown>>
  const change: StepChange = { ...(textOf(note) ? { note: textOf(note) } : {}), ...(isHidden === true ? { isHidden } : {}), ...(isDone === true ? { isDone } : {}) }
  return Object.keys(change).length > 0 ? change : null
}

/** Nothing at all is saved for a drawing whose steps were left as they are. */
export function parseMakingPlan(value: unknown): MakingPlan | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const { holes, corners, threadEnds, threadMm, changes, own, order } = value as Partial<Record<keyof MakingPlan, unknown>>
  const changed = Object.entries(typeof changes === 'object' && changes !== null ? changes : {}).slice(0, MOST_STEPS).flatMap(([id, entry]) => { const change = parseChange(entry); return change ? [[id, change] as const] : [] })
  const added = (Array.isArray(own) ? own : []).slice(0, MOST_STEPS).flatMap((entry: { id?: unknown; text?: unknown } | null) => (typeof entry?.id === 'string' && textOf(entry.text) ? [{ id: entry.id, text: textOf(entry.text) }] : []))
  const ids = (Array.isArray(order) ? order : []).slice(0, MOST_STEPS).filter((id): id is string => typeof id === 'string')
  return tidied({
    holes: oneOf(holes, 'flat', 'glued'), corners: oneOf(corners, 'flat', 'glued'), threadEnds: oneOf(threadEnds, 'melted', 'glued', 'inside'),
    threadMm: typeof threadMm === 'number' && threadMm >= 0.1 && threadMm <= 5 ? threadMm : undefined,
    changes: Object.fromEntries(changed), own: added, order: [...new Set(ids)],
  })
}

/** Without what says nothing. */
function tidied(plan: MakingPlan): MakingPlan | undefined {
  const kept = Object.entries(plan).filter(([, value]) => (Array.isArray(value) ? value.length > 0 : typeof value === 'object' ? Object.keys(value).length > 0 : value !== undefined))
  return kept.length > 0 ? Object.fromEntries(kept) : undefined
}

export const withPlan = (plan: MakingPlan | undefined, change: Partial<MakingPlan>) => tidied({ ...plan, ...change })

export function withStep(plan: MakingPlan | undefined, id: string, change: StepChange): MakingPlan | undefined {
  const { [id]: before, ...others } = plan?.changes ?? {}
  const after = parseChange({ ...before, ...change })
  return withPlan(plan, { changes: after ? { ...others, [id]: after } : others })
}

export function withoutOwnStep(plan: MakingPlan | undefined, id: string): MakingPlan | undefined {
  const changes = Object.fromEntries(Object.entries(plan?.changes ?? {}).filter(([known]) => known !== id))
  return withPlan(plan, { changes, own: plan?.own?.filter((step) => step.id !== id), order: plan?.order?.filter((known) => known !== id) })
}

/** Skived this thin and this wide unless something else is said. Wallet makers' usual measures. */
export const USUAL_SKIVE = { toMm: 0.6, widthMm: 8 }
export const [THINNEST_SKIVE_MM, WIDEST_SKIVE_MM] = [0.1, 60]

export function parsePieceSkive(value: unknown): Pick<PatternPiece, 'skive'> {
  const { toMm, widthMm } = (value ?? {}) as Partial<Record<'toMm' | 'widthMm', unknown>>
  const isSound = (size: unknown): size is number => typeof size === 'number' && Number.isFinite(size) && size >= THINNEST_SKIVE_MM
  return isSound(toMm) && isSound(widthMm) ? { skive: { toMm: Math.min(10, toMm), widthMm: Math.min(WIDEST_SKIVE_MM, widthMm) } } : {}
}
