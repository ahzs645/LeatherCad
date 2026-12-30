import { distance } from '../cad/cad-geometry'
import type { Layer, LineType, Point, Shape, StitchHole, StitchHoleDefaults } from '../cad/cad-types'
import { applyCorners, type CornerStyle } from './geometry/corner-ops'
import { isCorner } from './geometry/curved-corner'
import { shapeEnds } from './geometry/shape-intersections'
import { detectOutlines, type OutlineChain } from './outline-detection'
import { pointableAreas, smallestAt, type AreaMode } from './enclosed-areas'
import { offsetAreaPolygon, offsetChain, sideOfChain } from './outline-offset'
import { normalizeStitchHoleSequences } from './stitch-hole-ops'
import { stitchRun, type StitchRunSettings } from './stitch-run'

/**
 * The offset and corner commands as plain functions, so the hover preview and
 * the click that follows it are always the same calculation.
 */
export type EditResult = {
  ok: boolean
  message: string
  /** New shapes. */
  created: Shape[]
  /** Existing shapes in their changed form. */
  updated: Shape[]
  removedIds: Set<string>
}

const failed = (message: string): EditResult => ({ ok: false, message, created: [], updated: [], removedIds: new Set() })
const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`
const mm = (value: number) => String(Number(value.toFixed(2)))

export function applyEditResult(shapes: Shape[], result: EditResult): Shape[] {
  const updates = new Map(result.updated.map((shape) => [shape.id, shape]))
  return [
    ...shapes.filter((shape) => !result.removedIds.has(shape.id)).map((shape) => updates.get(shape.id) ?? shape),
    ...result.created,
  ]
}

export function editableShapes(shapes: Shape[], layers: Layer[]): Shape[] {
  const locked = new Set(layers.filter((layer) => layer.locked).map((layer) => layer.id))
  return shapes.filter((shape) => !shape.locked && !locked.has(shape.layerId))
}

type OffsetParams = {
  shapes: Shape[]
  selectedShapeIds: string[]
  lineTypesById: Record<string, LineType>
  lineTypeId: string
  distanceMm: number
  /** Where the pointer is; picks the side, or the outline when nothing is selected. */
  point?: Point | null
  /** Used without a pointer: true puts a closed outline's offset on the outside. */
  outward?: boolean
  areaMode?: AreaMode
}

export function offsetEdit({ shapes, selectedShapeIds, lineTypesById, lineTypeId, distanceMm, point, outward, areaMode = 'outline' }: OffsetParams): EditResult {
  if (!(distanceMm > 0)) return failed('Offset distance must be above 0')
  const byId = new Map(shapes.map((shape) => [shape.id, shape]))
  const styleOf = (source: Shape) => ({ layerId: source.layerId, lineTypeId: lineTypeId || source.lineTypeId, groupId: source.groupId })
  let chains: OutlineChain[]
  if (selectedShapeIds.length > 0) {
    const selected = new Set(selectedShapeIds)
    chains = detectOutlines(shapes.filter((shape) => selected.has(shape.id)), [])
    if (chains.length === 0) return failed('Text cannot be offset')
  } else {
    const area = point ? smallestAt(pointableAreas(shapes, Object.values(lineTypesById), areaMode), point) : null
    if (!area) return failed('Point inside a closed area, or click a line to offset it')
    if (!area.outline) {
      const source = byId.get(area.shapeIds[0])
      const result = source ? offsetAreaPolygon(area.polygon, distanceMm, -1, styleOf(source)) : null
      if (!result) return failed(`${mm(distanceMm)} mm does not fit inside this area`)
      return {
        ok: true,
        message: `Offset ${mm(distanceMm)} mm inside: ${plural(result.created.length, 'shape')} added`,
        created: result.created,
        updated: [],
        removedIds: new Set(),
      }
    }
    chains = [area.outline]
  }

  const created: Shape[] = []
  const sides = new Set<string>()
  for (const chain of chains) {
    const source = byId.get(chain.shapeIds[0])
    if (!source) continue
    const side = point ? sideOfChain(chain, point) : outward ? 1 : -1
    const result = offsetChain(chain, shapes, distanceMm, side, styleOf(source))
    if (!result) continue
    created.push(...result.created)
    sides.add(chain.isClosed ? (side > 0 ? 'outside' : 'inside') : 'beside')
  }
  if (created.length === 0) return failed(`${mm(distanceMm)} mm does not fit inside this shape`)
  return {
    ok: true,
    message: `Offset ${mm(distanceMm)} mm ${[...sides].join(' and ')}: ${plural(created.length, 'shape')} added`,
    created,
    updated: [],
    removedIds: new Set(),
  }
}

type CornerParams = {
  shapes: Shape[]
  selectedShapeIds: string[]
  amountMm: number
  style: CornerStyle
  /** With fewer than two lines selected, the corner nearest this point is used. */
  point?: Point | null
  pickRadiusMm?: number
}

export function cornerEdit({ shapes, selectedShapeIds, amountMm, style, point, pickRadiusMm = 0 }: CornerParams): EditResult {
  const sides = shapes.filter((shape) => shape.type !== 'text' && !(shape.type === 'line' && shape.stitchHoleMarker))
  const selected = new Set(selectedShapeIds)
  let targets = sides.filter((shape) => selected.has(shape.id))
  if (targets.length < 2) {
    if (!point) return failed('Select two or more lines that meet, or point at a corner')
    targets = sidesAtCorner(sides, point, pickRadiusMm)
    if (targets.length < 2) return failed('Point at a corner where two lines meet')
  }
  if (!(amountMm > 0)) return failed('Corner size must be above 0')
  const result = applyCorners(targets, amountMm, style)
  if (result.appliedCornerCount === 0) return failed('These lines do not form a corner')
  const verb = style === 'round' ? 'Rounded' : 'Cut'
  const reduced = result.reducedToMm === null ? '' : `, reduced to ${mm(result.reducedToMm)} mm where a side is short`
  return {
    ok: true,
    message: `${verb} ${plural(result.appliedCornerCount, 'corner')} at ${mm(amountMm)} mm${reduced}`,
    created: result.connectors,
    updated: [...result.trimmedById.values()],
    removedIds: result.removedIds,
  }
}

function sidesAtCorner(sides: Shape[], point: Point, radiusMm: number): Shape[] {
  const ends = sides.flatMap((side) => (shapeEnds(side) ?? []).map((at, index) => ({ side, at, end: index === 0 ? 'start' as const : 'end' as const })))
  const near = ends
    .map((end) => ({ ...end, gap: distance(end.at, point) }))
    .filter((end) => end.gap <= radiusMm)
    .sort((a, b) => a.gap - b.gap)
  for (const first of near) {
    const partner = near.find((end) => end.side.id !== first.side.id && distance(end.at, first.at) <= 0.15 &&
      // Where a line runs on smoothly into the next there is nothing to cut.
      isCorner(first.side, first.end, end.side, end.end))
    if (partner) return [first.side, partner.side]
  }
  return []
}

/** The connected run a shape belongs to: same layer and line type, joined end to end. */
export function connectedRunIds(shapes: Shape[], shape: Shape): string[] {
  const peers = shapes.filter((entry) => entry.lineTypeId === shape.lineTypeId && entry.layerId === shape.layerId)
  return detectOutlines(peers, []).find((chain) => chain.shapeIds.includes(shape.id))?.shapeIds ?? [shape.id]
}

export type StitchEditResult = { ok: boolean; message: string; holes: StitchHole[]; stitchedIds: Set<string> }

type StitchParams = {
  shapes: Shape[]
  shapeIds: string[]
  settings: StitchRunSettings
  defaults: StitchHoleDefaults
  stitchHoles: StitchHole[]
}

export function stitchEdit({ shapes, shapeIds, settings, defaults, stitchHoles }: StitchParams): StitchEditResult {
  const wanted = new Set(shapeIds)
  const targets = shapes.filter((shape) => wanted.has(shape.id) && !(shape.type === 'line' && shape.stitchHoleMarker))
  const holes: StitchHole[] = []
  const stitchedIds = new Set<string>()
  let skipped = 0
  let low = Infinity
  let high = 0
  for (const chain of detectOutlines(targets, [])) {
    const result = stitchRun(chain, targets, settings, defaults, [...stitchHoles.filter((hole) => !wanted.has(hole.shapeId)), ...holes])
    if (!result) continue
    holes.push(...result.holes)
    skipped += result.skipped
    low = Math.min(low, result.pitchRangeMm[0])
    high = Math.max(high, result.pitchRangeMm[1])
    for (const id of chain.shapeIds) stitchedIds.add(id)
  }
  if (holes.length === 0) return { ok: false, message: 'Point at a line to stitch', holes, stitchedIds }
  const pitch = high - low < 0.005 ? `${mm(high)} mm apart` : `${mm(low)} to ${mm(high)} mm apart`
  return {
    ok: true,
    message: `${plural(holes.length, 'hole')}, ${pitch}${skipped > 0 ? `, ${skipped} left out where another line has one` : ''}`,
    holes,
    stitchedIds,
  }
}

/** The new holes replace whatever was on the same lines. */
export function applyStitchEdit(stitchHoles: StitchHole[], edit: StitchEditResult): StitchHole[] {
  return normalizeStitchHoleSequences([...stitchHoles.filter((hole) => !edit.stitchedIds.has(hole.shapeId)), ...edit.holes])
}
