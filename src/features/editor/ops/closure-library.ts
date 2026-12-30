/** Magnets and magnetic closures that shops sell, and how one of them becomes a marker on the leather. */

import type { HardwareMarker } from '../cad/cad-types'
import { csvRows } from './csv'
import { isSet, TAPE } from './hardware-parts'

export type LibraryItem = {
  id: string
  supplier: string
  model: string
  family: string
  shape: string
  longMm: number
  wideMm: number
  boreMm: number | null
  /** Not every maker says. */
  thickMm: number | null
  /** What the thickness is of, where it is not the magnet itself. */
  thickOf: string
  sleeveMm: number | null
  mate: string
  prongs: { apartMm: number; longMm: number } | null
  grade: string
  finish: string
  poles: string
  /** How the pull was measured: on bare steel, or both halves of a closure together. */
  pullOf: 'steel' | 'closure' | null
  pullKgf: number | null
  /** Of tape, for each cm². */
  gfPerCm2: number | null
  isStarter: boolean
  use: string
  notes: string
  check: string
  source: string
}

const SQUARE_SHAPES = ['Rectangle', 'Square', 'Cube', 'Strip']
export const isSteel = ({ family }: Pick<LibraryItem, 'family'>) => family === 'Keeper'
/** Its poles are at the sides, so two of them do not hold face to face. */
export const isSideways = ({ check }: Pick<LibraryItem, 'check'>) => check.includes('sideways')

export function readClosures(text: string): LibraryItem[] {
  const [head, ...rows] = csvRows(text)
  return rows.flatMap((row): LibraryItem[] => {
    const field = (name: string) => row[head.indexOf(name)] ?? ''
    const number = (name: string) => (field(name) !== '' && Number.isFinite(Number(field(name))) ? Number(field(name)) : null)
    const longMm = number('long_mm')
    if (!field('id') || !longMm) return []
    const [apartMm, prongMm, pullOf] = [number('prongs_apart_mm'), number('prongs_long_mm'), field('pull_of')]
    return [{
      id: field('id'), supplier: field('supplier'), model: field('model'), family: field('family'), shape: field('shape'),
      longMm, wideMm: number('wide_mm') ?? longMm, boreMm: number('bore_mm'), thickMm: number('thick_mm'), thickOf: field('thick_of'), sleeveMm: number('sleeve_mm'),
      mate: field('mate'), prongs: apartMm && prongMm ? { apartMm, longMm: prongMm } : null, grade: field('grade'), finish: field('finish'), poles: field('poles'),
      pullOf: pullOf === 'steel' || pullOf === 'closure' ? pullOf : null, pullKgf: number('pull_kgf'), gfPerCm2: number('gf_cm2'),
      isStarter: field('starter') === '1', use: field('use'), notes: field('notes'), check: field('check'), source: field('source'),
    }]
  })
}

/** A thickness to draw where the maker gives none. */
const USUAL_THICK_MM = 2

/** As it lies on the leather. Tape is as long as it is cut. */
export function markerOf(item: LibraryItem, tapeMm = 60): Partial<HardwareMarker> {
  const isBar = SQUARE_SHAPES.includes(item.shape)
  const isTape = item.family === TAPE
  return {
    kind: 'magnet', label: item.model, holeDiameterMm: 0,
    lengthMm: isTape ? tapeMm : item.longMm, widthMm: isTape ? item.longMm : item.wideMm, thicknessMm: item.thickMm ?? USUAL_THICK_MM,
    outline: isBar ? 'bar' : undefined, boreMm: item.boreMm ?? undefined, prongs: item.prongs ?? undefined, steel: isSteel(item) || undefined,
    sleeve: item.sleeveMm && item.family === 'Sew-in' ? { acrossMm: item.sleeveMm, round: !/square/i.test(item.finish) } : undefined,
    product: {
      id: item.id, supplier: item.supplier, model: item.model, family: item.family, ...(item.grade ? { grade: item.grade } : {}), ...(item.finish ? { finish: item.finish } : {}),
      ...(item.pullOf === 'steel' && item.pullKgf && !isSideways(item) ? { pullKgf: item.pullKgf } : {}),
    },
  }
}

export type LibraryFilter = {
  text: string
  /** Loose magnets, sewn in, snaps that show, or everything else: how a maker chooses. */
  way: WayId | ''
  shape: 'round' | 'bar' | 'ring' | ''
  supplier: string
  /** No longer than this, and no thicker. */
  mostLongMm: number | null
  mostThickMm: number | null
  leastKgf: number | null
  onlyStarters: boolean
}
export const NO_FILTER: LibraryFilter = { text: '', way: '', shape: '', supplier: '', mostLongMm: null, mostThickMm: null, leastKgf: null, onlyStarters: false }

export const WAYS = {
  loose: { label: 'Glued in between the leather', families: ['Loose magnet', 'Adhesive', 'Rubber coated', 'Countersunk'] },
  sewn: { label: 'Sewn in', families: ['Sew-in', 'Hidden pair', 'Sew-on snap'] },
  shown: { label: 'Snaps that show', families: ['Prong snap', 'Bevel snap', 'Self-aligning snap', 'Adjustable snap', 'Recessed snap', 'Pin snap', 'Rivet snap', 'Grommet', 'Decorative clasp'] },
  clip: { label: 'Money clips', families: ['Money clip'] },
  phone: { label: 'Phone rings', families: ['Phone array'] },
  tape: { label: 'Tape by the length', families: [TAPE] },
  steel: { label: 'Steel for the other side', families: ['Keeper'] },
} as const satisfies Record<string, { label: string; families: readonly string[] }>
export type WayId = keyof typeof WAYS
export const WAY_IDS = Object.keys(WAYS) as WayId[]

const shapeOf = ({ shape }: LibraryItem) => (shape === 'Ring' ? 'ring' : SQUARE_SHAPES.includes(shape) ? 'bar' : 'round')
const plain = (text: string) => text.toLowerCase().replace(/[×*]/g, 'x').replace(/(\d)\s*x\s*(?=\d)/g, '$1x').replace(/,/g, '.')

/** Every word has to be in it somewhere: a model, a shop, a finish, "12x2" or "N52". */
export function searchLibrary(items: readonly LibraryItem[], filter: LibraryFilter): LibraryItem[] {
  const words = plain(filter.text).split(/\s+/).filter(Boolean)
  const families: readonly string[] | null = filter.way ? WAYS[filter.way].families : null
  return items.filter((item) => {
    if (families && !families.includes(item.family)) return false
    if (filter.shape && shapeOf(item) !== filter.shape) return false
    if (filter.supplier && item.supplier !== filter.supplier) return false
    if (filter.onlyStarters && !item.isStarter) return false
    if (filter.mostLongMm !== null && (item.sleeveMm ?? item.longMm) > filter.mostLongMm) return false
    if (filter.mostThickMm !== null && (item.thickMm === null || item.thickMm > filter.mostThickMm)) return false
    if (filter.leastKgf !== null && (item.pullKgf ?? 0) < filter.leastKgf) return false
    if (words.length === 0) return true
    const hay = plain([item.id, item.supplier, item.model, item.family, item.shape, item.grade, item.finish, item.use, sizeText(item)].join(' '))
    return words.every((word) => hay.includes(word))
  })
}

export function sizeText({ shape, longMm, wideMm, boreMm, thickMm, sleeveMm }: LibraryItem): string {
  const face = shape === 'Strip' ? `${longMm} wide` : SQUARE_SHAPES.includes(shape) ? `${longMm} × ${wideMm}` : `⌀${longMm}${boreMm ? `/${boreMm}` : ''}`
  return `${face}${thickMm === null ? '' : ` × ${thickMm}`} mm${sleeveMm ? ` in ${sleeveMm} mm` : ''}`
}

/** How many to buy for one closing. */
export const perClosing = (item: LibraryItem) => (isSet(item.family) || item.family === 'Phone array' ? 1 : 2)
