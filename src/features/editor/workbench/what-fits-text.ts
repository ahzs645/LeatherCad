import type { ItemFit, Pocket } from '../fit/pockets'
import type { ClosingReport } from '../fit/room'
import { formatDisplayDistance, type DisplayUnit } from '../ops/unit-ops'

export const sized = (mm: number, unit: DisplayUnit) =>
  formatDisplayDistance(mm, unit, unit === 'in' ? 2 : Math.abs(mm) >= 20 ? 0 : 1).replace(unit, ` ${unit}`)

const FOLDED = ['', '', ', folded once']

export function describeFit(fit: ItemFit, unit: DisplayUnit) {
  if (!fit.fits) {
    const over = sized(Math.max(0.1, fit.overMm ?? 0), unit)
    if (fit.blockedBy === 'width') return `Too wide by ${over}`
    if (fit.blockedBy === 'depth') return 'Sticks out too far to stay in'
    return fit.blockedBy === 'fold' ? `Too long by ${over}: it would cross the fold` : `Too long by ${over}: stitches are in the way`
  }
  const notes = [
    fit.overCreases > 0 ? 'bends over the fold' : fit.pastLeatherMm > 1 ? `${sized(fit.pastLeatherMm, unit)} past the edge` : '',
    fit.sideRoomMm < 3 ? 'snug' : '',
  ].filter(Boolean)
  return `Fits${FOLDED[fit.layers] ?? ''}${notes.length > 0 ? ` · ${notes.join(' · ')}` : ''}`
}

export function describePocket(pocket: Pocket, unit: DisplayUnit) {
  return `${sized(pocket.widthMm, unit)} wide between the stitches, ${sized(pocket.mouthMm[0], unit)} deep${pocket.slidesThrough ? ', open at both ends' : ''}`
}

/** Says whether it closes, by how much, and what to change when it does not. */
export function describeClosing({ verdict, overMm, rooms }: ClosingReport, isEmpty: boolean, unit: DisplayUnit): string[] {
  if (rooms.length === 0) return ['No fold or gusset here sets how thick it may get.']
  const [tightest] = rooms
  if (isEmpty) return [`Room for ${sized(Math.max(0, Math.min(...rooms.map(({ airMm }) => airMm))), unit)} of contents.`]
  const lines = [
    verdict === 'flat' ? `Closes flat, with ${sized(Math.max(0, -overMm), unit)} to spare.`
      : verdict === 'bulges' ? `Closes, but bulges: ${sized(overMm, unit)} too thick to lie flat.`
        : `Does not close: ${sized(overMm, unit)} too thick.`,
  ]
  if (verdict !== 'flat' && tightest.spine) {
    const { foldNames, widthMm } = tightest.spine
    const wider = Math.ceil(overMm * 2) / 2
    lines.push(`It would lie flat with ${sized(wider, unit)} more between ${foldNames[0]} and ${foldNames[1]} (now ${sized(widthMm, unit)}).`)
  }
  return lines
}
