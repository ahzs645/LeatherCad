/** A list of bank notes somebody brings along, and which of them go into the pockets. */

import { isNoteSize, noteId, pocketItem, type PocketItem } from './pocket-items'
import { fitItem, type ItemFit, type Pocket } from './pockets'

/** Notes in everyday use, less common ones too, or old and doubtful ones as well. */
export const NOTE_KINDS = ['usual', 'less common', 'historical'] as const
export type NoteKind = (typeof NOTE_KINDS)[number]
export type ListedNote = { code: string; market: string; value: number; longMm: number; shortMm: number; kind: NoteKind }
export type NoteList = { name: string; notes: ListedNote[]; skipped: number }

const COLUMNS = {
  market: ['market', 'country', 'region'],
  code: ['market_id', 'currency_code', 'code', 'currency'],
  value: ['denomination', 'face_value', 'value'],
  longMm: ['long_mm', 'length_mm', 'width_mm', 'long', 'length'],
  shortMm: ['short_mm', 'height_mm', 'short', 'height'],
  kind: ['scope', 'group'],
}
const KINDS: Record<string, NoteKind> = { extended: 'less common', 'less common': 'less common', review: 'historical', historical: 'historical' }

/** Fields may be quoted, with commas, line ends and doubled quotes in them. */
function rowsOf(text: string): string[][] {
  const rows: string[][] = [[]]
  let field = ''
  let isQuoted = false
  const separator = /^[^\n",]*;/.test(text) ? ';' : /^[^\n",]*\t/.test(text) ? '\t' : ','
  const end = () => { rows[rows.length - 1].push(field.trim()); field = '' }
  for (let at = 0; at < text.length; at += 1) {
    const letter = text[at]
    if (isQuoted) {
      if (letter !== '"') field += letter
      else if (text[at + 1] === '"') { field += '"'; at += 1 } else isQuoted = false
    } else if (letter === '"') isQuoted = true
    else if (letter === separator) end()
    else if (letter === '\n') { end(); rows.push([]) } else if (letter !== '\r') field += letter
  }
  end()
  return rows.filter((row) => row.some(Boolean))
}

export function readNoteList(name: string, text: string): { ok: true; list: NoteList } | { ok: false; reason: string } {
  const [head, ...rows] = rowsOf(text.replace(/^\uFEFF/, ''))
  const heads = (head ?? []).map((title) => title.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''))
  const at = Object.fromEntries(Object.entries(COLUMNS).map(([key, names]) => [key, names.map((entry) => heads.indexOf(entry)).find((index) => index >= 0) ?? -1])) as Record<keyof typeof COLUMNS, number>
  const missing = (['market', 'value', 'longMm', 'shortMm'] as const).filter((key) => at[key] < 0).map((key) => COLUMNS[key][0])
  if (missing.length > 0) return { ok: false, reason: `No column for ${missing.join(', ')}. Save the list as CSV with the columns market, denomination, long_mm and short_mm` }
  const notes = rows.flatMap((row): ListedNote[] => {
    const [market, value, long, short] = [row[at.market] ?? '', Number(row[at.value] || NaN), Number(row[at.longMm] || NaN), Number(row[at.shortMm] || NaN)]
    const [longMm, shortMm] = [Math.max(long, short), Math.min(long, short)]
    if (!market || !Number.isFinite(value) || !isNoteSize(longMm, shortMm)) return []
    return [{ code: (at.code >= 0 && row[at.code]) || market, market, value, longMm, shortMm, kind: KINDS[(row[at.kind] ?? '').toLowerCase()] ?? 'usual' }]
  })
  if (notes.length === 0) return { ok: false, reason: 'No note in it with a size in millimetres' }
  return { ok: true, list: { name, notes, skipped: rows.length - notes.length } }
}

export type NoteMarket = { code: string; market: string; notes: ListedNote[] }

/** The countries on a list by name, with the notes asked for. */
export function marketsOf(notes: readonly ListedNote[], upTo: NoteKind = 'historical'): NoteMarket[] {
  const markets = new Map<string, NoteMarket>()
  for (const note of notes) {
    if (NOTE_KINDS.indexOf(note.kind) > NOTE_KINDS.indexOf(upTo)) continue
    const market = markets.get(note.code) ?? { code: note.code, market: note.market, notes: [] }
    market.notes.push(note)
    markets.set(note.code, market)
  }
  return [...markets.values()].sort((a, b) => a.market.localeCompare(b.market))
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Codes or parts of names with commas between: any of them will do. A code counts only as a whole. */
export function searchMarkets(markets: readonly NoteMarket[], text: string): NoteMarket[] {
  const terms = text.split(',').map(plain).filter(Boolean)
  if (terms.length === 0) return [...markets]
  const codes = new Set(markets.map(({ code }) => plain(code)))
  return markets.filter(({ code, market }) => terms.some((term) => (codes.has(term) ? plain(code) === term : plain(market).includes(term))))
}

export const valueLabel = (value: number) => value.toLocaleString('en', { maximumFractionDigits: 2 })

/** One thing to put in for each size a country has, named after the notes that have it. */
export function itemsOf({ code, notes }: Pick<NoteMarket, 'code' | 'notes'>): PocketItem[] {
  const sizes = new Map<string, ListedNote[]>()
  for (const note of [...notes].sort((a, b) => a.value - b.value)) {
    const key = `${note.longMm}x${note.shortMm}`
    sizes.set(key, [...(sizes.get(key) ?? []), note])
  }
  return [...sizes.values()].map((same) => {
    const values = [...new Set(same.map(({ value }) => valueLabel(value)))]
    const said = values.length > 4 ? `${values.slice(0, 2).join(', ')} … ${values[values.length - 1]}` : values.join(', ')
    return pocketItem(noteId(`${code} ${said}`, same[0].longMm, same[0].shortMm))!
  })
}

/** The size that takes every one of these: the longest and the tallest of them. */
export function largestOf(label: string, notes: readonly ListedNote[]) {
  return noteId(label, Math.max(...notes.map(({ longMm }) => longMm)), Math.max(...notes.map(({ shortMm }) => shortMm)))
}

export type CheckedNote = { note: ListedNote; pocket: Pocket; fit: ItemFit }
export type NoteCheck = {
  notes: CheckedNote[]
  flat: number
  folded: number
  misses: CheckedNote[]
  /** Of those that go in, the one with least to spare beside it. */
  tightest: CheckedNote | null
  /** What each pocket takes on its own: how many, how many of them without a fold, and how much of one shows at most. */
  byPocket: Array<{ pocket: Pocket; fits: number; flat: number; showsMm: number }>
}

/** Every note in the pocket that takes it best: flat before folded, held by its pocket before only by the closed leather. */
export function checkNotes(pockets: readonly Pocket[], notes: readonly ListedNote[]): NoteCheck {
  const known = new Map<string, ItemFit[]>()
  const fitsOf = ({ longMm, shortMm }: ListedNote) => {
    const key = `${longMm}x${shortMm}`
    const fits = known.get(key) ?? pockets.map((pocket) => fitItem(pocket, pocketItem(noteId('note', longMm, shortMm))!))
    known.set(key, fits)
    return fits
  }
  const worse = (fit: ItemFit, pocket: Pocket) => (fit.fits ? fit.layers * 100 + (pocket.isGap ? 10 : 0) + (pocket.slidesThrough ? 5 : 0) + Math.min(4, fit.showsMm / 20) : 1e6 + (fit.overMm ?? 0))
  const checked = pockets.length === 0 ? [] : notes.map((note): CheckedNote => {
    const fits = fitsOf(note)
    const best = fits.reduce((least, fit, index) => (worse(fit, pockets[index]) < worse(fits[least], pockets[least]) ? index : least), 0)
    return { note, pocket: pockets[best], fit: fits[best] }
  })
  const good = checked.filter(({ fit }) => fit.fits)
  return {
    notes: checked,
    flat: good.filter(({ fit }) => fit.layers === 1).length,
    folded: good.filter(({ fit }) => fit.layers > 1).length,
    misses: checked.filter(({ fit }) => !fit.fits),
    tightest: good.reduce<CheckedNote | null>((least, entry) => (!least || entry.fit.sideRoomMm < least.fit.sideRoomMm ? entry : least), null),
    byPocket: pockets.map((pocket, index) => {
      const taken = notes.map((note) => fitsOf(note)[index]).filter(({ fits }) => fits)
      return { pocket, fits: taken.length, flat: taken.filter(({ layers }) => layers === 1).length, showsMm: Math.max(0, ...taken.map(({ showsMm }) => showsMm)) }
    }),
  }
}
