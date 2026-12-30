import type { PatternPiece } from '../cad/cad-types'
import { isNearlyClosed, type OutlineOpening } from '../ops/outline-bridging'
import type { OutlineChain } from '../ops/outline-detection'
import type { AssemblyDiagnostic } from './assembly-diagnostics'

/** Below this a gap would read as "0.0 mm". */
const SHOWN_TENTH_MM = 0.05

/**
 * Which outlines do not close, whose they are, and where the gaps lie.
 *
 * One entry an outline, its widest gap first. An open path that belongs to no
 * piece is only mentioned when it is all but closed: a lone cut line is not a
 * broken outline.
 */
export function buildOutlineDiagnostics(params: {
  patternPieces: PatternPiece[]
  chains: OutlineChain[]
  openings: OutlineOpening[]
}): AssemblyDiagnostic[] {
  const groups = new Map<string, { owner: PatternPiece | null; openings: OutlineOpening[] }>()
  for (const opening of params.openings) {
    const owner = params.patternPieces.find((piece) =>
      [piece.boundaryShapeId, ...piece.internalShapeIds].some((shapeId) => opening.shapeIds.includes(shapeId))) ?? null
    if (!owner && !opening.bridged && !isNearlyClosed(opening, params.chains)) {
      continue
    }
    const key = `${owner?.id ?? [...opening.shapeIds].sort()[0]}:${opening.bridged}`
    const group = groups.get(key) ?? { owner, openings: [] }
    group.openings.push(opening)
    groups.set(key, group)
  }

  return [...groups].map(([key, { owner, openings }]) => {
    const [widest, ...others] = openings.sort((left, right) => right.gapMm - left.gapMm)
    const { bridged } = widest
    const name = owner ? `The outline of "${owner.name}"` : 'An outline'
    const width = `${Math.max(widest.gapMm, SHOWN_TENTH_MM).toFixed(1)} mm`
    const count = others.length > 0 ? ` at ${openings.length} corners, the widest ${width}` : ` by ${width}`
    return {
      id: `piece-outline-open-${key}`,
      code: 'piece.outline_open',
      severity: bridged ? 'warning' : 'error',
      gate: 'draft-edit',
      message: `${name} is open${count}. ${bridged
        ? 'The 3D view bridges it; close it before cutting.'
        : 'It cannot be shown as leather until it closes.'}`,
      entityRefs: [
        ...(owner ? [{ kind: 'piece' as const, id: owner.id, label: owner.name }] : []),
        ...widest.shapeIds.map((id) => ({ kind: 'shape' as const, id })),
      ],
      metrics: { gapMm: widest.gapMm, bridged },
      locations: [widest, ...others].map(({ start, end }) => ({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 })),
      blocking: !bridged,
    }
  })
}
