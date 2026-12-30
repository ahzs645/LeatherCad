import { distance } from '../cad/cad-geometry'
import type { Layer, LineShape, LineType, Point, Shape } from '../cad/cad-types'
import { applyCorners, type CornerStyle } from './geometry/corner-ops'
import { detectOutlines, type OutlineChain } from './outline-detection'
import { closedChainAt, offsetChain, sideOfChain } from './outline-offset'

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

// Hovering asks for the same drawing's outlines on every pointer move.
const outlineCache = new WeakMap<Shape[], { lineTypesById: Record<string, LineType>; chains: OutlineChain[] }>()

function outlinesOf(shapes: Shape[], lineTypesById: Record<string, LineType>) {
  const cached = outlineCache.get(shapes)
  if (cached && cached.lineTypesById === lineTypesById) return cached.chains
  const chains = detectOutlines(shapes, Object.values(lineTypesById))
  outlineCache.set(shapes, { lineTypesById, chains })
  return chains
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
}

export function offsetEdit({ shapes, selectedShapeIds, lineTypesById, lineTypeId, distanceMm, point, outward }: OffsetParams): EditResult {
  if (!(distanceMm > 0)) return failed('Offset distance must be above 0')
  let chains: OutlineChain[]
  if (selectedShapeIds.length > 0) {
    const selected = new Set(selectedShapeIds)
    chains = detectOutlines(shapes.filter((shape) => selected.has(shape.id)), [])
    if (chains.length === 0) return failed('Text cannot be offset')
  } else {
    const chain = point ? closedChainAt(shapes, point, outlinesOf(shapes, lineTypesById)) : null
    if (!chain) return failed('Point inside a closed outline, or click a line to offset it')
    chains = [chain]
  }

  const byId = new Map(shapes.map((shape) => [shape.id, shape]))
  const created: Shape[] = []
  const sides = new Set<string>()
  for (const chain of chains) {
    const source = byId.get(chain.shapeIds[0])
    if (!source) continue
    const side = point ? sideOfChain(chain, point) : outward ? 1 : -1
    const result = offsetChain(chain, shapes, distanceMm, side, {
      layerId: source.layerId,
      lineTypeId: lineTypeId || source.lineTypeId,
      groupId: source.groupId,
    })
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
  const lines = shapes.filter((shape): shape is LineShape => shape.type === 'line' && !shape.stitchHoleMarker)
  const selected = new Set(selectedShapeIds)
  let targets = lines.filter((line) => selected.has(line.id))
  if (targets.length < 2) {
    if (!point) return failed('Select two or more lines that meet, or point at a corner')
    targets = linesAtCorner(lines, point, pickRadiusMm)
    if (targets.length < 2) return failed('Point at a corner where two straight lines meet')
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
    updated: [...result.trimmedLinesById.values()],
    removedIds: result.removedLineIds,
  }
}

function linesAtCorner(lines: LineShape[], point: Point, radiusMm: number): LineShape[] {
  const ends = lines.flatMap((line) => [{ line, at: line.start }, { line, at: line.end }])
  const near = ends
    .map((end) => ({ ...end, gap: distance(end.at, point) }))
    .filter((end) => end.gap <= radiusMm)
    .sort((a, b) => a.gap - b.gap)
  for (const first of near) {
    const partner = near.find((end) => end.line.id !== first.line.id && distance(end.at, first.at) <= 0.15)
    if (partner) return [first.line, partner.line]
  }
  return []
}
