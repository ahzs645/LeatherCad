/**
 * A pattern shown to somebody: the finished piece, and then how it goes together, one slide
 * after another. About one piece it shows where that sits, what it looks like on its own, and
 * only the steps it takes part in. Everything is read off the making steps.
 */

import { say, type CuttingList, type Said } from '../ops/cutting-list'
import { bodiesAfter, type MakingStep } from '../ops/making-steps'
import type { OpenedLeather } from './three-bridge-types'

/** How a piece is coloured. A faint one lets what lies behind it be seen. */
export type PieceLook = { color: string; outline: string; isFaint?: boolean }
export type Presented = {
  /** Null leaves the leather as it is made. */
  looks: ReadonlyMap<string, PieceLook> | null
  openedAt: (closed: number) => OpenedLeather | null
}

export type Slide = {
  id: string
  said: Said
  details: readonly Said[]
  /** The making step the model stands at. Null is the finished piece. */
  stepIndex: number | null
  /** Of the finished piece: how far it is shut to begin with, and after it has moved. */
  closed?: readonly [from: number, to: number]
  /** Only this piece, lying flat. */
  aloneId?: string
  /** Whether a piece comes down onto its place. */
  lowers: boolean
  colors: 'made' | 'pieces' | 'focus'
}

/** Apart in lightness as well as in hue, so that they can be told from each other in any light. */
const PIECE_COLORS = ['#8d5a34', '#e3bd83', '#3f7f78', '#b5473a', '#6f86b8', '#d98e2b', '#7a5a86', '#9fb06a', '#4f5b66', '#d9a5a0'] as const
const OUTLINE = '#3a3129'
const FOCUS: PieceLook = { color: '#d9732a', outline: OUTLINE }
const AROUND: PieceLook = { color: '#b9ab98', outline: '#6f6252', isFaint: true }

export const pieceColor = (index: number) => PIECE_COLORS[index % PIECE_COLORS.length]

/** Takes part itself, or hangs on what is being put in its place. */
function concerns(step: MakingStep, pieceId: string, before: readonly MakingStep[], known: readonly string[]) {
  return step.parts.pieceIds.includes(pieceId) || (step.glue !== undefined && bodiesAfter(before, known)([step.glue.pieceId]).includes(pieceId))
}

export function slidesOf({ steps, pieces }: Pick<CuttingList, 'steps' | 'pieces'>, focusId: string | null, { opens }: { opens: boolean }): Slide[] {
  const piece = pieces.find(({ id }) => id === focusId)
  const known = pieces.map(({ id }) => id)
  const cut = steps.findIndex(({ does }) => does.cuts)
  const finished = { stepIndex: null, details: [], lowers: false }
  const slides: Slide[] = [{ ...finished, id: 'finished', said: say('The finished piece'), closed: [1, opens && !piece ? 0 : 1], colors: 'made' }]
  if (piece) {
    slides.push({ ...finished, id: 'where', said: say('Where {piece} sits', { piece: piece.name }), closed: [1, opens ? 0 : 1], colors: 'focus' })
    if (cut >= 0) slides.push({ id: 'alone', said: say('{piece} on its own', { piece: piece.name }), details: [], stepIndex: cut, aloneId: piece.id, lowers: false, colors: 'focus' })
  } else if (cut >= 0) {
    slides.push({ id: 'pieces', said: say('The {count} pieces', { count: String(pieces.length) }), details: [], stepIndex: cut, lowers: false, colors: 'pieces' })
  }
  steps.forEach((step, stepIndex) => {
    if (step.stage !== 'join' || step.isHidden || step.id === 'dry-fit') return
    const before = steps.slice(0, stepIndex).filter(({ isHidden }) => !isHidden)
    if (piece && !concerns(step, piece.id, before, known)) return
    slides.push({ id: step.id, said: step.said, details: step.details, stepIndex, lowers: step.glue !== undefined, colors: piece ? 'focus' : 'pieces' })
  })
  slides.push({ ...finished, id: 'done', said: say(opens ? 'Folded shut' : 'Done'), closed: [opens ? 0 : 1, 1], colors: 'made' })
  return slides
}

export function looksOf({ colors }: Pick<Slide, 'colors'>, pieceIds: readonly string[], focusId: string | null): Presented['looks'] {
  if (colors === 'made') return null
  return new Map(pieceIds.map((id, index) => [id, colors === 'pieces' ? { color: pieceColor(index), outline: OUTLINE } : id === focusId ? FOCUS : AROUND]))
}

const [HOLD_MS, LOWER_MS] = [700, 1300]
export const SLIDE_MS = { still: 3200, lowers: HOLD_MS + LOWER_MS + 1400, read: 2000 } as const

/** How high a piece still hangs this long after its slide came up: 1 at first, 0 once it lies in its place. */
export function liftAt(ms: number) {
  const share = Math.min(1, Math.max(0, (ms - HOLD_MS) / LOWER_MS))
  return 1 - share * share * (3 - 2 * share)
}
