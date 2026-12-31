import type { Capacity } from '../fit/capacity'
import type { Use } from '../fit/fill'
import { MOST_OF_ONE } from '../fit/contents'
import { moneyOf, type MoneyId } from '../fit/pocket-items'
import type { ItemFit, Pocket } from '../fit/pockets'
import { valueLabel, type NoteCheck } from '../fit/note-list'
import type { MoneySize, WidenedStrip } from '../fit/resize'
import type { ClosingReport, InTheWay } from '../fit/room'
import { fillText, inEnglish, type Translate } from '../ops/fill-text'
import { formatDisplayDistance, type DisplayUnit } from '../ops/unit-ops'

export const sized = (mm: number, unit: DisplayUnit) =>
  formatDisplayDistance(mm, unit, unit === 'in' ? 2 : Math.abs(mm) >= 20 ? 0 : 1).replace(unit, ` ${unit}`)

export function describeFit(fit: ItemFit, unit: DisplayUnit, t: Translate = inEnglish) {
  if (!fit.fits) {
    const over = { size: sized(Math.max(0.1, fit.overMm ?? 0), unit) }
    if (fit.blockedBy === 'width') return fillText(t('Too wide by {size}'), over)
    if (fit.blockedBy === 'spine') return fillText(t('Too wide by {size}: the spine would have to fold it'), over)
    if (fit.blockedBy === 'loose') return t('Would fall out at the sides')
    if (fit.blockedBy === 'depth') return t('Sticks out too far to stay in')
    return fillText(t(fit.blockedBy === 'fold' ? 'Too long by {size}: it would cross the fold' : 'Too long by {size}: stitches are in the way'), over)
  }
  return [
    t(fit.layers === 2 ? 'Fits, folded once' : 'Fits'),
    fit.overCreases > 0 ? t('bends over the fold') : fit.pastLeatherMm > 1 ? fillText(t('{size} past the edge'), { size: sized(fit.pastLeatherMm, unit) }) : '',
    fit.sideRoomMm < 3 ? t('snug') : '',
  ].filter(Boolean).join(' · ')
}

/** How many go in beside what is in there already. */
export function describeCapacity({ flat, bulging, limit }: Capacity, t: Translate = inEnglish): string {
  const many = (count: number) => (count >= MOST_OF_ONE ? fillText(t('{count} or more'), { count: MOST_OF_ONE }) : String(count))
  if (bulging === 0) return t(limit === 'way' ? 'Would stop it closing' : 'No room left for one')
  if (flat === 0) return fillText(t('Up to {count}, and it bulges'), { count: many(bulging) })
  return bulging === flat ? fillText(t('Up to {count}'), { count: many(flat) }) : fillText(t('Up to {flat} flat, {bulging} bulging'), { flat: many(flat), bulging: many(bulging) })
}

export function describePocket(pocket: Pocket, unit: DisplayUnit, t: Translate = inEnglish) {
  return fillText(
    t(pocket.isGap ? 'Gap, sewn along one side: {width} wide, {depth} deep. Only the closed leather holds things in it.'
      : pocket.slidesThrough ? '{width} wide between the stitches, {depth} deep, open at both ends' : '{width} wide between the stitches, {depth} deep'),
    { width: sized(pocket.widthMm, unit), depth: sized(pocket.mouthMm[0], unit) },
  )
}

export const USES: Record<Use, string> = { notes: 'notes', cards: 'cards and IDs', coins: 'coins' }

export const describeUses = (uses: readonly Use[], t: Translate = inEnglish) =>
  (uses.length === 0 ? t('Nothing usual goes in with it closing.') : fillText(t('Good for {uses}.'), { uses: uses.map((use) => t(USES[use])).join(', ') }))

export const noteSize = ({ longMm, shortMm }: { longMm: number; shortMm: number }, unit: DisplayUnit) => {
  const edge = (mm: number) => (unit === 'in' ? (mm / 25.4).toFixed(2) : String(Math.round(mm * 10) / 10))
  return `${edge(longMm)} × ${edge(shortMm)}`
}

/** Why a note goes into no pocket, within a table row. */
export const describeNoteFit = (fit: ItemFit, unit: DisplayUnit, t: Translate = inEnglish) => { const said = describeFit(fit, unit, t); return said[0].toLowerCase() + said.slice(1) }

/** How many notes of a list go in, how they lie, and which pockets take them. */
export function describeNoteCheck({ notes, flat, folded, misses, tightest, byPocket }: NoteCheck, unit: DisplayUnit, t: Translate = inEnglish): string[] {
  if (notes.length === 0) return [t('No note to try.')]
  const [all, good] = [notes.length, flat + folded]
  const ways = [flat > 0 ? fillText(t('{count} unfolded'), { count: flat }) : '', folded > 0 ? fillText(t('{count} folded once'), { count: folded }) : ''].filter(Boolean).join(', ')
  return [
    fillText(t(misses.length === 0 ? 'All {all} notes fit: {ways}.' : good === 0 ? 'None of the {all} notes fits.'
      : misses.length === 1 ? '{good} of {all} notes fit: {ways}. {misses} does not.' : '{good} of {all} notes fit: {ways}. {misses} do not.'), { all, good, ways, misses: misses.length }),
    ...(tightest ? [fillText(t('Tightest: {note}, {size}, with {room} to spare beside it in {pocket}.'), {
      note: `${tightest.note.market} ${valueLabel(tightest.note.value)}`, size: noteSize(tightest.note, unit), room: sized(tightest.fit.sideRoomMm, unit), pocket: tightest.pocket.name,
    })] : []),
    ...byPocket.map(({ pocket, fits, flat: unfolded, showsMm }) => (fits === 0 ? fillText(t('{pocket}: none.'), { pocket: pocket.name }) : fillText(t('{pocket}: {found}.'), {
      pocket: pocket.name,
      found: [
        fits, unfolded === fits ? t('unfolded') : unfolded === 0 ? t('folded once') : fillText(t('{count} of them unfolded'), { count: unfolded }),
        showsMm > 1 ? fillText(t('up to {size} showing'), { size: sized(showsMm, unit) }) : '',
      ].filter(Boolean).join(', '),
    }))),
  ]
}

/** Says whether it closes, by how much, and what to change when it does not. */
export function describeInTheWay({ itemLabel, pocketName, count, outMm }: InTheWay, unit: DisplayUnit, t: Translate = inEnglish): string {
  return fillText(t(count > 1 ? '{item} ({count}) in {pocket} stick out {size}, right where it folds.' : '{item} in {pocket} sticks out {size}, right where it folds.'),
    { item: t(itemLabel), count, pocket: pocketName, size: sized(outMm, unit) })
}

/** Why it stops on the way, in one line. */
export function describeStop({ overMm, inTheWay }: Pick<ClosingReport, 'overMm' | 'inTheWay'>, unit: DisplayUnit, t: Translate = inEnglish): string {
  return inTheWay[0] ? describeInTheWay(inTheWay[0], unit, t) : fillText(t('What is in it is {size} too thick.'), { size: sized(overMm, unit) })
}

export function describeClosing({ verdict, overMm, rooms, inTheWay }: ClosingReport, isEmpty: boolean, unit: DisplayUnit, t: Translate = inEnglish): string[] {
  if (inTheWay.length > 0) return [t('Does not close.'), ...inTheWay.map((entry) => describeInTheWay(entry, unit, t)), t('Put it in another pocket, or make this one wider or deeper.')]
  if (rooms.length === 0) return [t('No fold or gusset here sets how thick it may get.')]
  const [tightest] = rooms
  if (isEmpty) return [fillText(t('Room for {size} of contents.'), { size: sized(Math.max(0, Math.min(...rooms.map(({ airMm }) => airMm))), unit) })]
  const lines = [
    fillText(t(verdict === 'flat' ? 'Closes flat, with {size} to spare.' : verdict === 'bulges' ? 'Closes, but bulges: {size} too thick to lie flat.' : 'Does not close: {size} too thick.'),
      { size: sized(verdict === 'flat' ? Math.max(0, -overMm) : overMm, unit) }),
  ]
  if (verdict !== 'flat' && tightest.spine) {
    const { foldNames: [first, second], widthMm } = tightest.spine
    lines.push(fillText(t('It would lie flat with {size} more between {first} and {second} (now {width}).'), { size: sized(Math.ceil(overMm * 2) / 2, unit), first, second, width: sized(widthMm, unit) }))
  }
  return lines
}

const both = (names: string[], t: Translate) => names.reduce((first, last) => fillText(t('{first} and {last}'), { first, last }))

export function describeWidened({ strips, unmatched }: { strips: WidenedStrip[]; unmatched: string[] }, unit: DisplayUnit, t: Translate = inEnglish): string[] {
  return [
    ...strips.map(({ foldNames: [first, second], fromMm, toMm }) => fillText(t('Widened between {first} and {second}: {from} to {to}.'), { first, second, from: sized(fromMm, unit), to: sized(toMm, unit) })),
    ...(unmatched.length === 0 ? [] : [fillText(t(unmatched.length === 1 ? '{names} is sewn on there and still has its old length.' : '{names} are sewn on there and still have their old length.'), { names: both(unmatched, t) })]),
  ]
}

export function describeMoneySize({ tallerMm, widerMm, pocketName, pieceNames, warnings }: MoneySize, from: MoneyId, to: MoneyId, unit: DisplayUnit, t: Translate = inEnglish): string[] {
  const label = (id: MoneyId) => t(moneyOf(id)!.label)
  const change = (mm: number, more: string, less: string) => (mm === 0 ? [] : [fillText(t(mm > 0 ? more : less), { size: sized(Math.abs(mm), unit) })])
  const changes = [...change(tallerMm, '{size} taller', '{size} shorter'), ...change(widerMm, '{size} wider', '{size} narrower')]
  if (changes.length === 0) return [fillText(t('{to} money needs the same size as {from}. Nothing had to change.'), { to: label(to), from: label(from) })]
  return [
    fillText(t(widerMm === 0 ? 'Sized for {money} money: {pocket} and what goes with it {changes}, the width stays.' : 'Sized for {money} money: {pocket} and what goes with it {changes}.'),
      { money: label(to), pocket: pocketName, changes: both(changes, t) }),
    fillText(t('Changed: {pieces}.'), { pieces: pieceNames.join(', ') }),
    ...warnings.map((warning) => fillText(t('{text}.'), { text: warning })),
  ]
}
