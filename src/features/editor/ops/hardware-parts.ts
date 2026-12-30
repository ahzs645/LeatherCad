/**
 * Clasps, magnets and metal trim: their usual sizes, and what each half cuts into the
 * leather or only marks on it. The drawing, the exports and the 3D view all ask here.
 */

import type { HardwareHalf, HardwareKind, HardwareMarker, HardwareMetal, Point, Shape } from '../cad/cad-types'
import { HARDWARE_PRESETS } from '../editor-constants'
import { HARDWARE_HOLE_PREFIX } from './cutter-plan'

export type PartKind = 'clasp' | 'magnet' | 'trim' | 'plate'
export type HardwarePartSettings = Required<Pick<HardwareMarker, 'half' | 'lengthMm' | 'widthMm' | 'thicknessMm' | 'reachMm' | 'rotationDeg' | 'face'>>
/** What only some magnets have. */
export type MagnetExtras = Partial<Pick<HardwareMarker, 'outline' | 'boreMm' | 'sleeve' | 'prongs' | 'steel' | 'product'>>
/** As a tool places the next one. */
export type NextPart = HardwarePartSettings & MagnetExtras & Partial<Pick<HardwareMarker, 'label' | 'metal'>>

/** A flat piece of metal: on the leather for all to see, or hidden between two layers of it. */
export const isBar = (kind: HardwareKind): kind is 'trim' | 'plate' => kind === 'trim' || kind === 'plate'

export const isPart = (kind: HardwareKind): kind is PartKind => kind === 'clasp' || kind === 'magnet' || isBar(kind)
/** Clasps and magnets come in two halves. */
export const isPair = (kind: HardwareKind) => kind === 'clasp' || kind === 'magnet'

/** Plate sizes and magnet diameters that shops sell. Where they come from is in the docs. */
export const HARDWARE_SIZES: Record<'clasp' | 'magnet', Array<Pick<HardwarePartSettings, 'lengthMm' | 'widthMm' | 'thicknessMm'>>> = {
  clasp: [{ lengthMm: 28, widthMm: 16, thicknessMm: 1.2 }, { lengthMm: 33, widthMm: 18, thicknessMm: 1.2 }, { lengthMm: 38, widthMm: 22, thicknessMm: 1.2 }],
  magnet: [10, 12, 14, 18].map((size) => ({ lengthMm: size, widthMm: size, thicknessMm: 2 })),
}

export const HARDWARE_PART_DEFAULTS: Record<PartKind, HardwarePartSettings> = {
  clasp: { half: 'flap', ...HARDWARE_SIZES.clasp[0], reachMm: 2.5, rotationDeg: 0, face: 'front' },
  // Let in from the flesh side, so the grain stays whole.
  magnet: { half: 'flap', ...HARDWARE_SIZES.magnet[1], reachMm: 0, rotationDeg: 0, face: 'back' },
  trim: { half: 'flap', lengthMm: 60, widthMm: 6, thicknessMm: 0.8, reachMm: 0, rotationDeg: 0, face: 'front' },
  // Half a millimetre of steel is stiff, and does not show through 1 mm of leather once its corners are rounded.
  plate: { half: 'flap', lengthMm: 50, widthMm: 8, thicknessMm: 0.5, reachMm: 0, rotationDeg: 0, face: 'back' },
}

/**
 * Metals for a bar or a hidden plate. How stiff one is goes with its elastic modulus
 * (GPa, textbook values). The thickness to start from is a judgement: softer ones thicker.
 */
export const METALS: Record<HardwareMetal, { label: string; modulus: number; usualMm: number; color: string }> = {
  stainless: { label: 'Stainless steel', modulus: 193, usualMm: 0.5, color: '#c9ccd1' },
  steel: { label: 'Steel', modulus: 205, usualMm: 0.5, color: '#b3b7bd' },
  aluminium: { label: 'Aluminium', modulus: 69, usualMm: 0.8, color: '#d8dadd' },
  brass: { label: 'Brass', modulus: 100, usualMm: 0.6, color: '#c9a24b' },
  plastic: { label: 'Plastic sheet', modulus: 2.5, usualMm: 1, color: '#e6e4de' },
}
export const isMetal = (value: unknown): value is HardwareMetal => typeof value === 'string' && Object.hasOwn(METALS, value)
/** Stiffness beside that of half a millimetre of steel: it goes with the thickness cubed. */
export const stiffnessOf = ({ metal, thicknessMm }: { metal?: HardwareMetal; thicknessMm: number }) =>
  (METALS[metal ?? 'stainless'].modulus / METALS.stainless.modulus) * (thicknessMm / 0.5) ** 3

export const partOf = (marker: Pick<HardwareMarker, 'kind'> & Partial<HardwarePartSettings>): HardwarePartSettings => {
  const base = HARDWARE_PART_DEFAULTS[isPart(marker.kind) ? marker.kind : 'clasp']
  return {
    half: marker.half ?? base.half,
    lengthMm: marker.lengthMm ?? base.lengthMm,
    widthMm: marker.widthMm ?? base.widthMm,
    thicknessMm: marker.thicknessMm ?? base.thicknessMm,
    reachMm: marker.reachMm ?? base.reachMm,
    rotationDeg: marker.rotationDeg ?? base.rotationDeg,
    face: marker.face ?? base.face,
  }
}

export const otherHalf = (half: HardwareHalf | undefined): HardwareHalf => (half === 'body' ? 'flap' : 'body')

/** What a marker gets when its kind is changed: the hole, name and sizes of the new one. */
export function kindPatch(kind: HardwareKind, was: HardwareMarker): Partial<HardwareMarker> {
  const preset = kind === 'custom' ? null : HARDWARE_PRESETS[kind]
  const oldName = was.kind === 'custom' ? 'Hardware' : HARDWARE_PRESETS[was.kind].label
  const part: Partial<HardwarePartSettings> = isPart(kind)
    ? HARDWARE_PART_DEFAULTS[kind]
    : { half: undefined, lengthMm: undefined, widthMm: undefined, thicknessMm: undefined, reachMm: undefined, rotationDeg: undefined, face: undefined }
  const metal = isBar(kind) ? {} : { metal: undefined }
  const holeless = isPart(kind) || isPart(was.kind)
  return {
    kind,
    ...(isPart(kind) || isPart(was.kind) ? part : {}),
    ...(was.metal ? metal : {}),
    ...(holeless ? { holeDiameterMm: preset?.holeDiameterMm ?? 4 } : {}),
    // A name of the maker's own stays.
    ...(was.label === oldName ? { label: preset?.label ?? 'Hardware' } : {}),
  }
}

/** Sizes that both halves have in common. */
const SHARED: ReadonlyArray<keyof HardwarePartSettings> = ['lengthMm', 'widthMm', 'thicknessMm', 'reachMm']
const EXTRAS = ['outline', 'boreMm', 'sleeve', 'prongs', 'product'] as const satisfies ReadonlyArray<keyof MagnetExtras>
export function sharedSizes(patch: Partial<HardwareMarker>): Partial<HardwareMarker> {
  // A steel plate stands in for one of two magnets. The other stays what it is.
  if (patch.steel) return {}
  const shared: Array<[string, unknown]> = [
    ...SHARED.flatMap((key) => (patch[key] === undefined ? [] : [[key, patch[key]] as [string, unknown]])),
    // Taken away on one half is taken away on the other.
    ...EXTRAS.flatMap((key) => (key in patch ? [[key, patch[key]] as [string, unknown]] : [])),
    ...(patch.product && patch.label ? [['label', patch.label] as [string, unknown]] : []),
  ]
  return Object.fromEntries(shared)
}

/** A size set by hand is no longer the one that was picked from the library. */
export function ownMagnet(was: Pick<HardwareMarker, 'kind'> & Partial<HardwareMarker>, patch: Partial<HardwareMarker>): Partial<HardwareMarker> {
  const isSize = 'lengthMm' in patch || 'widthMm' in patch || 'thicknessMm' in patch || 'outline' in patch
  if (was.kind !== 'magnet' || !was.product || 'product' in patch || !isSize) return patch
  // Tape is cut to length.
  if (was.product.family === TAPE && !('widthMm' in patch) && !('thicknessMm' in patch) && !('outline' in patch)) return patch
  return { product: undefined, boreMm: undefined, sleeve: undefined, prongs: undefined, ...(was.label === was.product.model ? { label: HARDWARE_PRESETS.magnet.label } : {}), ...patch }
}
export const TAPE = 'Flexible tape'

const REACH_MM: Record<string, [number, number]> = {
  lengthMm: [2, 1000], widthMm: [2, 200], thicknessMm: [0.2, 20], reachMm: [0, 20],
}

/** The sizes of a marker in a file, as far as they make sense. */
export function parsePart(candidate: Record<string, unknown>, kind: HardwareKind): Partial<HardwareMarker> {
  if (!isPart(kind)) return {}
  const numbers = Object.fromEntries(Object.entries(REACH_MM).flatMap(([key, [least, most]]) => {
    const value = candidate[key]
    return typeof value === 'number' && Number.isFinite(value) ? [[key, Math.min(most, Math.max(least, value))]] : []
  }))
  const { half, face, rotationDeg, metal } = candidate
  return {
    ...(isBar(kind) && isMetal(metal) ? { metal } : {}),
    ...(kind === 'magnet' ? parseExtras(candidate) : {}),
    ...partOf({
      kind,
      ...numbers,
      ...(half === 'flap' || half === 'body' || half === 'lining' ? { half } : {}),
      ...(face === 'front' || face === 'back' ? { face } : {}),
      ...(typeof rotationDeg === 'number' && Number.isFinite(rotationDeg) ? { rotationDeg } : {}),
    }),
  }
}

const lengthIn = (value: unknown, most: number) => (typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= most ? value : undefined)
const textIn = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, 80) : undefined)
const recordIn = (value: unknown) => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {})

function parseExtras(candidate: Record<string, unknown>): MagnetExtras {
  const [sleeve, prongs, made] = [recordIn(candidate.sleeve), recordIn(candidate.prongs), recordIn(candidate.product)]
  const [boreMm, acrossMm, apartMm, longMm] = [lengthIn(candidate.boreMm, 999), lengthIn(sleeve.acrossMm, 1000), lengthIn(prongs.apartMm, 100), lengthIn(prongs.longMm, 50)]
  const [id, supplier, model, family] = [made.id, made.supplier, made.model, made.family].map(textIn)
  const [grade, finish, pullKgf] = [textIn(made.grade), textIn(made.finish), lengthIn(made.pullKgf, 1000)]
  return {
    ...(candidate.outline === 'bar' ? { outline: 'bar' as const } : {}),
    ...(boreMm ? { boreMm } : {}),
    ...(acrossMm ? { sleeve: { acrossMm, round: sleeve.round !== false } } : {}),
    ...(apartMm && longMm ? { prongs: { apartMm, longMm } } : {}),
    ...(candidate.steel === true ? { steel: true } : {}),
    ...(id && supplier && model && family ? { product: { id, supplier, model, family, ...(grade ? { grade } : {}), ...(finish ? { finish } : {}), ...(pullKgf ? { pullKgf } : {}) } } : {}),
  }
}

/** Families whose two halves are made for each other and sold together. The rest are bought one by one. */
const SETS: ReadonlySet<string> = new Set(['Hidden pair', 'Prong snap', 'Bevel snap', 'Self-aligning snap', 'Adjustable snap', 'Recessed snap', 'Pin snap', 'Rivet snap', 'Sew-on snap', 'Grommet', 'Decorative clasp', 'Money clip'])
export const isSet = (family: string | undefined) => family !== undefined && SETS.has(family)
/** Metal that is meant to be seen: it stands on the leather and is not let into it. */
export const isShown = ({ kind, prongs, product }: Partial<HardwareMarker>) =>
  kind === 'magnet' && (prongs !== undefined || (isSet(product?.family) && product!.family !== 'Hidden pair' && product!.family !== 'Money clip' && product!.family !== 'Sew-on snap'))
/** Has four corners: a bar or plate, or a magnet that is one. */
export const isBox = ({ kind, outline }: Pick<HardwareMarker, 'kind' | 'outline'>) => isBar(kind) || (kind === 'magnet' && outline === 'bar')

/** A marker carried along with its leather, turning as it turns. */
export function movedMarker(marker: HardwareMarker, move: (point: Point) => Point): HardwareMarker {
  const point = move(marker.point)
  if (!isPart(marker.kind)) return { ...marker, point }
  const angle = (partOf(marker).rotationDeg * Math.PI) / 180
  const tip = move({ x: marker.point.x + Math.cos(angle), y: marker.point.y + Math.sin(angle) })
  const turned = (Math.atan2(tip.y - point.y, tip.x - point.x) * 180) / Math.PI
  return { ...marker, point, rotationDeg: Math.round(turned * 1000) / 1000 }
}

// ---------------------------------------------------------------------------
// Outlines, about the middle of the part with its length along x
// ---------------------------------------------------------------------------

/** A turn lock's window beside its plate, as measured on one of 38 by 22 mm. */
const WINDOW_LENGTH_SHARE = 19 / 38
const WINDOW_WIDTH_SHARE = 12 / 22
/** The base of the post has to lie inside the window for the flap to lie flat. */
const BASE_CLEARANCE_MM = 1

type Size = { lengthMm: number; widthMm: number }

/** Everything about a clasp of one size, for the leather and the metal alike. */
export function claspSizes({ lengthMm, widthMm }: Size) {
  const window = { lengthMm: lengthMm * WINDOW_LENGTH_SHARE, widthMm: widthMm * WINDOW_WIDTH_SHARE }
  const base = { lengthMm: window.lengthMm - BASE_CLEARANCE_MM, widthMm: window.widthMm - BASE_CLEARANCE_MM }
  return {
    window,
    base,
    /** Passes the window lying along it and stops at the plate when turned across. */
    knob: { lengthMm: window.lengthMm - 1.5, widthMm: window.widthMm * 0.55 },
    /** How far from the middle the prongs go through, and how long their slits are. */
    plateProngs: { x: (lengthMm + window.lengthMm) / 4, y: widthMm * 0.18, slitMm: Math.max(2, widthMm * 0.18) },
    baseProngs: { x: base.lengthMm * 0.36, slitMm: Math.max(2.5, base.widthMm * 0.5) },
  }
}

type LocalShape =
  | { type: 'line'; from: Point; to: Point }
  | { type: 'arc'; from: Point; mid: Point; to: Point }
  | { type: 'circle'; radiusMm: number }

const at = (x: number, y: number): Point => ({ x, y })

/** A slot with round ends. */
function oblong({ lengthMm, widthMm }: Size): LocalShape[] {
  const [half, radius] = [lengthMm / 2, Math.min(widthMm, lengthMm) / 2]
  const straight = half - radius
  if (straight < 0.01) return [{ type: 'circle', radiusMm: radius }]
  return [
    { type: 'line', from: at(-straight, -radius), to: at(straight, -radius) },
    { type: 'arc', from: at(straight, -radius), mid: at(half, 0), to: at(straight, radius) },
    { type: 'line', from: at(straight, radius), to: at(-straight, radius) },
    { type: 'arc', from: at(-straight, radius), mid: at(-half, 0), to: at(-straight, -radius) },
  ]
}

function rectangle({ lengthMm, widthMm }: Size): LocalShape[] {
  const corners = [at(-lengthMm / 2, -widthMm / 2), at(lengthMm / 2, -widthMm / 2), at(lengthMm / 2, widthMm / 2), at(-lengthMm / 2, widthMm / 2)]
  return corners.map((from, index) => ({ type: 'line', from, to: corners[(index + 1) % 4] }))
}

const slit = (x: number, y: number, lengthMm: number): LocalShape => ({ type: 'line', from: at(x, y - lengthMm / 2), to: at(x, y + lengthMm / 2) })

/** Drawn this wide. The real ones are not on the makers' lists. */
const PRONG_WIDE_MM = 4

function localParts(marker: HardwareMarker): { cuts: LocalShape[]; marks: LocalShape[] } {
  const part = partOf(marker)
  if (marker.kind === 'magnet') {
    const { boreMm, sleeve, prongs } = marker
    // Only marked: press them into the leather to see where the slits go, as makers' prongs differ in width.
    const slits = prongs ? [-1, 1].map((side) => slit((side * prongs.apartMm) / 2, 0, PRONG_WIDE_MM)) : []
    return { cuts: [], marks: [
      ...(isBox(marker) ? rectangle(part) : [{ type: 'circle' as const, radiusMm: part.lengthMm / 2 }]),
      ...(boreMm ? [{ type: 'circle' as const, radiusMm: boreMm / 2 }] : []),
      ...(sleeve ? (sleeve.round ? [{ type: 'circle' as const, radiusMm: sleeve.acrossMm / 2 }] : rectangle({ lengthMm: sleeve.acrossMm, widthMm: sleeve.acrossMm })) : []),
      ...slits,
    ] }
  }
  if (isBar(marker.kind)) return { cuts: [], marks: rectangle(part) }
  if (marker.kind !== 'clasp') {
    return { cuts: marker.holeDiameterMm > 0 ? [{ type: 'circle', radiusMm: marker.holeDiameterMm / 2 }] : [], marks: [] }
  }
  const { window, base, plateProngs, baseProngs } = claspSizes(part)
  if (part.half === 'body') {
    return { cuts: [-1, 1].map((side) => slit(side * baseProngs.x, 0, baseProngs.slitMm)), marks: oblong(base) }
  }
  const prongs = [-1, 1].flatMap((side) => [-1, 1].map((end) => slit(side * plateProngs.x, end * plateProngs.y, plateProngs.slitMm)))
  return { cuts: [...oblong(window), ...prongs], marks: part.half === 'lining' ? [] : oblong(part) }
}

export const HARDWARE_MARK_PREFIX = 'hardware-mark-'

/** The outlines of a marker as shapes where it lies: what is cut, and what is only marked. */
export function hardwareShapes(marker: HardwareMarker, lineTypeIds: { cut: string; mark: string }): { cuts: Shape[]; marks: Shape[] } {
  const angle = (partOf(marker).rotationDeg * Math.PI) / 180
  const [c, s] = isPart(marker.kind) ? [Math.cos(angle), Math.sin(angle)] : [1, 0]
  const place = ({ x, y }: Point): Point => ({ x: marker.point.x + x * c - y * s, y: marker.point.y + x * s + y * c })
  const shaped = (locals: LocalShape[], prefix: string, lineTypeId: string) => locals.map((local, index): Shape => {
    // The one circle of a rivet keeps the id it always had.
    const base = { id: `${prefix}${marker.id}${locals.length > 1 ? `-${index}` : ''}`, layerId: marker.layerId, lineTypeId }
    if (local.type === 'line') return { ...base, type: 'line', start: place(local.from), end: place(local.to) }
    if (local.type === 'arc') return { ...base, type: 'arc', start: place(local.from), mid: place(local.mid), end: place(local.to) }
    return { ...base, type: 'ellipse', center: marker.point, radiusX: local.radiusMm, radiusY: local.radiusMm, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }
  })
  const { cuts, marks } = localParts(marker)
  return { cuts: shaped(cuts, HARDWARE_HOLE_PREFIX, lineTypeIds.cut), marks: shaped(marks, HARDWARE_MARK_PREFIX, lineTypeIds.mark) }
}

/** Points round a slot with round ends, about its middle. */
export function oblongPoints({ lengthMm, widthMm }: Size, steps = 8): Point[] {
  const radius = Math.min(widthMm, lengthMm) / 2
  const straight = lengthMm / 2 - radius
  return [1, -1].flatMap((end) => Array.from({ length: steps + 1 }, (_, index) => {
    const turn = -Math.PI / 2 + (index * Math.PI) / steps
    return at(end * (straight + Math.cos(turn) * radius), end * Math.sin(turn) * radius)
  }))
}

/** The opening a clasp leaves in its piece, or null for what cuts none to look through. */
export function windowOf(marker: HardwareMarker): Point[] | null {
  const part = partOf(marker)
  if (marker.kind !== 'clasp' || part.half === 'body') return null
  const angle = (part.rotationDeg * Math.PI) / 180
  return oblongPoints(claspSizes(part).window).map(({ x, y }) => at(
    marker.point.x + x * Math.cos(angle) - y * Math.sin(angle), marker.point.y + x * Math.sin(angle) + y * Math.cos(angle),
  ))
}

/** The outside of the metal, or of the magnet, where it lies on the page. */
export function footprintOf(marker: HardwareMarker): Point[] {
  const part = partOf(marker)
  const angle = (part.rotationDeg * Math.PI) / 180
  const sleeve = marker.kind === 'magnet' ? marker.sleeve : undefined
  const size = marker.kind === 'clasp' && part.half === 'body' ? claspSizes(part).base : sleeve ? { lengthMm: sleeve.acrossMm, widthMm: sleeve.acrossMm } : part
  const outline = (sleeve ? !sleeve.round : isBox(marker))
    ? [at(-0.5, -0.5), at(0, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(0, 0.5), at(-0.5, 0.5)].map(({ x, y }) => at(x * size.lengthMm, y * size.widthMm))
    : oblongPoints(size)
  return outline.map(({ x, y }) => at(
    marker.point.x + x * Math.cos(angle) - y * Math.sin(angle), marker.point.y + x * Math.sin(angle) + y * Math.cos(angle),
  ))
}

/** Across and how thick, as a shop writes it. */
export function magnetSize(marker: Pick<HardwareMarker, 'kind'> & Partial<HardwareMarker>): string {
  const { lengthMm, widthMm, thicknessMm } = partOf(marker)
  return `${marker.outline === 'bar' ? `${lengthMm} × ${widthMm}` : `⌀${lengthMm}${marker.boreMm ? `/${marker.boreMm}` : ''}`} × ${thicknessMm} mm`
}

/** What stands beside a marker on the drawing. */
export function hardwareLabel(marker: HardwareMarker, t: (text: string) => string = (text) => text): string {
  if (!isPart(marker.kind)) return `${marker.label} (${marker.holeDiameterMm.toFixed(1)}mm)`
  const { lengthMm, widthMm, thicknessMm, half } = partOf(marker)
  const size = marker.kind === 'magnet' ? magnetSize(marker)
    : `${lengthMm} × ${widthMm}${marker.metal ? ` × ${thicknessMm}` : ''} mm${marker.metal ? `, ${t(METALS[marker.metal].label)}` : ''}`
  return `${marker.label}${isPair(marker.kind) ? `, ${t(HALF_NAMES[marker.kind === 'magnet' ? 'magnet' : 'clasp'][half])}` : ''} (${size})`
}

export const HALF_NAMES: Record<'clasp' | 'magnet', Record<HardwareHalf, string>> = {
  clasp: { flap: 'window plate', body: 'post', lining: 'window in a lining' },
  magnet: { flap: 'on the flap', body: 'under the flap', lining: 'on the flap' },
}

/** A sentence for whoever carries cards in it. */
export const MAGNET_CARD_HINT = 'Magnets can wipe cards with a magnetic stripe and hotel key cards.'
