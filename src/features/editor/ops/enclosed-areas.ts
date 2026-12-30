import { interiorPoint, planarRegions, pointInPolygon } from '@atelier/geometry'
import type { LineType, Point, Shape } from '../cad/cad-types'
import type { InterfacePreferences } from './interface-preferences'
import { boundaryShapes, detectOutlines, type OutlineChain } from './outline-detection'
import { shapeToPolyline } from './polygon-ops'

export type AreaMode = InterfacePreferences['areaMode']

/** An area that can be pointed at: a joined outline, or what the lines around a spot enclose. */
export type EnclosedArea = {
  id: string
  polygon: Point[]
  /** The shapes it is bounded by. */
  shapeIds: string[]
  area: number
  /** A point inside. */
  at: Point
  /** The joined outline this is, when it is one. */
  outline: OutlineChain | null
}

/** Lines that stop this close to another still close the area. */
const MEETING_TOLERANCE_MM = 0.05

const idsKey = (ids: string[]) => [...ids].sort().join('+')

export const smallestAt = <T extends { polygon: Point[]; area: number }>(areas: readonly T[], point: Point): T | null =>
  areas.reduce<T | null>((best, area) => (pointInPolygon(point, area.polygon) && (!best || area.area < best.area) ? area : best), null)

function outlineAreas(chains: OutlineChain[]): EnclosedArea[] {
  return chains.flatMap((outline) => {
    const at = outline.isClosed && outline.area > 0 ? interiorPoint(outline.polygon) : null
    return at ? [{ id: outline.id, polygon: outline.polygon, shapeIds: outline.shapeIds, area: outline.area, at, outline }] : []
  })
}

function areasBetweenLines(shapes: Shape[], lineTypes: LineType[], outlines: EnclosedArea[]): EnclosedArea[] {
  const lines = boundaryShapes(shapes, lineTypes).map((shape) => ({ id: shape.id, points: shapeToPolyline(shape) }))
  const outlinesByShapes = new Map(outlines.map((outline) => [idsKey(outline.shapeIds), outline]))
  return planarRegions(lines, { tolerance: MEETING_TOLERANCE_MM, minArea: 0.25 }).flatMap((region) => {
    const shapeIds = [...new Set(region.sources)]
    // An outline nothing crosses is the same area either way.
    const outline = outlinesByShapes.get(idsKey(shapeIds))
    if (outline && Math.abs(outline.area - region.area) < 0.01 * outline.area) return [outline]
    const at = interiorPoint(region.polygon)
    return at ? [{ id: `${idsKey(shapeIds)}@${at.x.toFixed(1)},${at.y.toFixed(1)}`, polygon: region.polygon, shapeIds, area: region.area, at, outline: null }] : []
  })
}

type Detected = { lineTypes: LineType[]; outlines: EnclosedArea[]; between: EnclosedArea[] | null; pointable: EnclosedArea[] | null }

// Hovering asks for the same drawing's areas on every pointer move.
const cache = new WeakMap<Shape[], Detected>()

const sameItems = (left: LineType[], right: LineType[]) => left.length === right.length && left.every((entry, index) => entry === right[index])

function detected(shapes: Shape[], lineTypes: LineType[]): Detected {
  const cached = cache.get(shapes)
  if (cached && sameItems(cached.lineTypes, lineTypes)) return cached
  const fresh: Detected = { lineTypes, outlines: outlineAreas(detectOutlines(shapes, lineTypes)), between: null, pointable: null }
  cache.set(shapes, fresh)
  return fresh
}

/** Every joined outline. */
export const joinedAreas = (shapes: Shape[], lineTypes: LineType[]) => detected(shapes, lineTypes).outlines

/** Every area the lines divide the drawing into, joined or crossing. */
export function dividedAreas(shapes: Shape[], lineTypes: LineType[]): EnclosedArea[] {
  const entry = detected(shapes, lineTypes)
  entry.between ??= areasBetweenLines(shapes, lineTypes, entry.outlines)
  return entry.between
}

/**
 * The areas that can be pointed at. A joined outline counts as a whole even when
 * lines cross it, unless the areas between the lines are asked for. Areas that
 * no outline accounts for can be pointed at either way.
 */
export function pointableAreas(shapes: Shape[], lineTypes: LineType[], mode: AreaMode): EnclosedArea[] {
  const divided = dividedAreas(shapes, lineTypes)
  if (mode === 'between') return divided
  const entry = detected(shapes, lineTypes)
  if (!entry.pointable) {
    const joined = new Set(entry.outlines.flatMap((outline) => outline.shapeIds))
    const onlyCrossing = divided.filter((area) =>
      !area.outline && (area.shapeIds.every((id) => !joined.has(id)) || !entry.outlines.some((outline) => pointInPolygon(area.at, outline.polygon))))
    entry.pointable = [...entry.outlines, ...onlyCrossing]
  }
  return entry.pointable
}
