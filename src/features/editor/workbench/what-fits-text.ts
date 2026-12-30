import type { Capacity } from '../fit/capacity'
import type { Use } from '../fit/fill'
import { MOST_OF_ONE } from '../fit/contents'
import { moneyOf, type MoneyId } from '../fit/pocket-items'
import type { ItemFit, Pocket } from '../fit/pockets'
import { valueLabel, type NoteCheck } from '../fit/note-list'
import type { MoneySize, WidenedStrip } from '../fit/resize'
import type { ClosingReport, InTheWay } from '../fit/room'
import { formatDisplayDistance, type DisplayUnit } from '../ops/unit-ops'

export const sized = (mm: number, unit: DisplayUnit) =>
  formatDisplayDistance(mm, unit, unit === 'in' ? 2 : Math.abs(mm) >= 20 ? 0 : 1).replace(unit, ` ${unit}`)

const FOLDED = ['', '', ', folded once']

export function describeFit(fit: ItemFit, unit: DisplayUnit) {
  if (!fit.fits) {
    const over = sized(Math.max(0.1, fit.overMm ?? 0), unit)
    if (fit.blockedBy === 'width') return `Too wide by ${over}`
    if (fit.blockedBy === 'spine') return `Too wide by ${over}: the spine would have to fold it`
    if (fit.blockedBy === 'loose') return 'Would fall out at the sides'
    if (fit.blockedBy === 'depth') return 'Sticks out too far to stay in'
    return fit.blockedBy === 'fold' ? `Too long by ${over}: it would cross the fold` : `Too long by ${over}: stitches are in the way`
  }
  const notes = [
    fit.overCreases > 0 ? 'bends over the fold' : fit.pastLeatherMm > 1 ? `${sized(fit.pastLeatherMm, unit)} past the edge` : '',
    fit.sideRoomMm < 3 ? 'snug' : '',
  ].filter(Boolean)
  return `Fits${FOLDED[fit.layers] ?? ''}${notes.length > 0 ? ` · ${notes.join(' · ')}` : ''}`
}

const many = (count: number) => (count >= MOST_OF_ONE ? `${MOST_OF_ONE} or more` : String(count))

/** How many go in beside what is in there already. */
export function describeCapacity({ flat, bulging, limit }: Capacity): string {
  if (bulging === 0) return limit === 'way' ? 'Would stop it closing' : 'No room left for one'
  if (flat === 0) return `Up to ${many(bulging)}, and it bulges`
  return bulging === flat ? `Up to ${many(flat)}` : `Up to ${many(flat)} flat, ${many(bulging)} bulging`
}

export function describePocket(pocket: Pocket, unit: DisplayUnit) {
  if (pocket.isGap) return `Gap, sewn along one side: ${sized(pocket.widthMm, unit)} wide, ${sized(pocket.mouthMm[0], unit)} deep. Only the closed leather holds things in it.`
  return `${sized(pocket.widthMm, unit)} wide between the stitches, ${sized(pocket.mouthMm[0], unit)} deep${pocket.slidesThrough ? ', open at both ends' : ''}`
}

const USES: Record<Use, string> = { notes: 'notes', cards: 'cards and IDs', coins: 'coins' }

export const describeUses = (uses: readonly Use[]) => (uses.length === 0 ? 'Nothing usual goes in with it closing.' : `Good for ${uses.map((use) => USES[use]).join(', ')}.`)

export const noteSize = ({ longMm, shortMm }: { longMm: number; shortMm: number }, unit: DisplayUnit) => {
  const edge = (mm: number) => (unit === 'in' ? (mm / 25.4).toFixed(2) : String(Math.round(mm * 10) / 10))
  return `${edge(longMm)} × ${edge(shortMm)}`
}

/** Why a note goes into no pocket, within a table row. */
export const describeNoteFit = (fit: ItemFit, unit: DisplayUnit) => { const said = describeFit(fit, unit); return said[0].toLowerCase() + said.slice(1) }

/** How many notes of a list go in, how they lie, and which pockets take them. */
export function describeNoteCheck({ notes, flat, folded, misses, tightest, byPocket }: NoteCheck, unit: DisplayUnit): string[] {
  if (notes.length === 0) return ['No note to try.']
  const [all, good] = [notes.length, flat + folded]
  const ways = [flat > 0 ? `${flat} unfolded` : '', folded > 0 ? `${folded} folded once` : ''].filter(Boolean).join(', ')
  return [
    misses.length === 0 ? `All ${all} notes fit: ${ways}.` : good === 0 ? `None of the ${all} notes fits.` : `${good} of ${all} notes fit: ${ways}. ${misses.length} ${misses.length === 1 ? 'does' : 'do'} not.`,
    ...(tightest ? [`Tightest: ${tightest.note.market} ${valueLabel(tightest.note.value)}, ${noteSize(tightest.note, unit)}, with ${sized(tightest.fit.sideRoomMm, unit)} to spare beside it in ${tightest.pocket.name}.`] : []),
    ...byPocket.map(({ pocket, fits, flat: unfolded, showsMm }) => (fits === 0 ? `${pocket.name}: none.` : `${pocket.name}: ${fits}${
      unfolded === fits ? ', unfolded' : unfolded === 0 ? ', folded once' : `, ${unfolded} of them unfolded`}${showsMm > 1 ? `, up to ${sized(showsMm, unit)} showing` : ''}.`)),
  ]
}

/** Says whether it closes, by how much, and what to change when it does not. */
export function describeInTheWay({ itemLabel, pocketName, count, outMm }: InTheWay, unit: DisplayUnit): string {
  return `${count > 1 ? `${itemLabel} (${count})` : itemLabel} in ${pocketName} ${count > 1 ? 'stick' : 'sticks'} out ${sized(outMm, unit)}, right where it folds.`
}

/** Why it stops on the way, in one line. */
export function describeStop({ overMm, inTheWay }: Pick<ClosingReport, 'overMm' | 'inTheWay'>, unit: DisplayUnit): string {
  return inTheWay[0] ? describeInTheWay(inTheWay[0], unit) : `What is in it is ${sized(overMm, unit)} too thick.`
}

export function describeClosing({ verdict, overMm, rooms, inTheWay }: ClosingReport, isEmpty: boolean, unit: DisplayUnit): string[] {
  if (inTheWay.length > 0) return ['Does not close.', ...inTheWay.map((entry) => describeInTheWay(entry, unit)), 'Put it in another pocket, or make this one wider or deeper.']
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

const unmatchedLine = (names: string[]) => (names.length === 0 ? [] : [`${names.join(' and ')} ${names.length === 1 ? 'is' : 'are'} sewn on there and still ${names.length === 1 ? 'has its' : 'have their'} old length.`])

export function describeWidened({ strips, unmatched }: { strips: WidenedStrip[]; unmatched: string[] }, unit: DisplayUnit): string[] {
  return [
    ...strips.map(({ foldNames, fromMm, toMm }) => `Widened between ${foldNames[0]} and ${foldNames[1]}: ${sized(fromMm, unit)} to ${sized(toMm, unit)}.`),
    ...unmatchedLine(unmatched),
  ]
}

export function describeMoneySize({ tallerMm, widerMm, pocketName, pieceNames, warnings }: MoneySize, from: MoneyId, to: MoneyId, unit: DisplayUnit): string[] {
  const label = (id: MoneyId) => moneyOf(id)!.label
  const change = (mm: number, more: string, less: string) => (mm === 0 ? '' : `${sized(Math.abs(mm), unit)} ${mm > 0 ? more : less}`)
  const changes = [change(tallerMm, 'taller', 'shorter'), change(widerMm, 'wider', 'narrower')].filter(Boolean)
  if (changes.length === 0) return [`${label(to)} money needs the same size as ${label(from)}. Nothing had to change.`]
  return [
    `Sized for ${label(to)} money: ${pocketName} and what goes with it ${changes.join(' and ')}${widerMm === 0 ? ', the width stays' : ''}.`,
    `Changed: ${pieceNames.join(', ')}.`,
    ...warnings.map((warning) => `${warning}.`),
  ]
}
