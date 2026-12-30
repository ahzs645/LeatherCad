import { pointInPolygon } from '@atelier/geometry'
import type { LeatherArea, LeatherImageFill, LineType, Point, Shape } from '../cad/cad-types'
import { dividedAreas, joinedAreas, type EnclosedArea } from './enclosed-areas'
import { coverBox, toggleLeatherArea } from './leather-image-fill-ops'

/** One area with leather on it. */
export type LeatherCover = { fill: LeatherImageFill; area: EnclosedArea; whole: boolean }

const storedOf = (area: EnclosedArea): LeatherArea => ({ shapeIds: area.shapeIds, at: area.at })

export function boxOf(polygon: Point[]) {
  const xs = polygon.map((point) => point.x)
  const ys = polygon.map((point) => point.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return { minX, minY, width: Math.max(...xs) - minX, height: Math.max(...ys) - minY }
}

/**
 * The area as the drawing has it now. The shapes around it are what it is known
 * by, so it follows them when they move; if they were cut up since, the spot
 * inside it decides.
 */
function findArea(stored: LeatherArea, areas: EnclosedArea[]): EnclosedArea | null {
  const ids = new Set(stored.shapeIds)
  const same = areas.filter((area) => area.shapeIds.length === ids.size && area.shapeIds.every((id) => ids.has(id)))
  const candidates = same.length > 0 ? same : areas.filter((area) => pointInPolygon(stored.at, area.polygon) && area.shapeIds.some((id) => ids.has(id)))
  const holding = candidates.filter((area) => pointInPolygon(stored.at, area.polygon))
  const away = (area: EnclosedArea) => Math.hypot(area.at.x - stored.at.x, area.at.y - stored.at.y)
  return (holding.length > 0 ? holding : candidates).reduce<EnclosedArea | null>((best, area) => {
    if (!best) return area
    return (holding.length > 0 ? area.area < best.area : away(area) < away(best)) ? area : best
  }, null)
}

/** Everything covered, from the bottom up: whole outlines first, then areas between lines on top of them. */
export function leatherCovers(fills: LeatherImageFill[], shapes: Shape[], lineTypes: LineType[]): LeatherCover[] {
  const shown = fills.filter((fill) => fill.visible)
  const wholes = shown.flatMap((fill) => {
    if (fill.assignedShapeIds.length === 0) return []
    const ids = new Set(fill.assignedShapeIds)
    return joinedAreas(shapes, lineTypes)
      .filter((area) => area.shapeIds.some((id) => ids.has(id)))
      .map((area) => ({ fill, area, whole: true }))
  })
  const parts = shown.flatMap((fill) =>
    (fill.areas ?? []).flatMap((stored) => {
      const area = findArea(stored, dividedAreas(shapes, lineTypes))
      return area ? [{ fill, area, whole: false }] : []
    }))
  return [...wholes, ...parts]
}

export const topCoverAt = (covers: readonly LeatherCover[], point: Point): LeatherCover | null =>
  [...covers].reverse().find((cover) => pointInPolygon(point, cover.area.polygon)) ?? null

const withAreas = (fill: LeatherImageFill, areas: LeatherArea[]): LeatherImageFill => {
  if (areas.length > 0) return { ...fill, areas }
  const rest = { ...fill }
  delete rest.areas
  return rest
}

/** Covers an area with a leather, or bares it when that leather is what shows there. */
export function toggleLeather(fills: LeatherImageFill[], fillId: string, area: EnclosedArea, shapes: Shape[], lineTypes: LineType[]): LeatherImageFill[] {
  const active = fills.find((fill) => fill.id === fillId)
  if (!active) return fills
  const divided = dividedAreas(shapes, lineTypes)
  const without = (list: LeatherImageFill[], drop: (found: EnclosedArea) => boolean) =>
    list.map((fill) => {
      if (!fill.areas) return fill
      const kept = fill.areas.filter((stored) => {
        const found = findArea(stored, divided)
        return !found || !drop(found)
      })
      return kept.length === fill.areas.length ? fill : withAreas(fill, kept)
    })

  if (area.outline) {
    const partOfIt = (found: EnclosedArea) => found.shapeIds.some((id) => area.shapeIds.includes(id)) && pointInPolygon(found.at, area.polygon)
    return toggleLeatherArea(without(fills, partOfIt), fillId, area.shapeIds, boxOf(area.polygon), Boolean(active.areas))
  }

  const isIt = (found: EnclosedArea) => found.id === area.id
  const top = topCoverAt(leatherCovers(fills, shapes, lineTypes), area.at)
  if (top?.fill.id === fillId && !top.whole) return without(fills, isIt)
  if (top?.fill.id === fillId) {
    // Only this part comes off: the rest of the outline stays covered, part by part.
    const rest = divided.filter((entry) => entry.id !== area.id && pointInPolygon(entry.at, top.area.polygon) && entry.shapeIds.some((id) => top.area.shapeIds.includes(id)))
    return fills.map((fill) =>
      fill.id === fillId
        ? withAreas({ ...fill, assignedShapeIds: fill.assignedShapeIds.filter((id) => !top.area.shapeIds.includes(id)) }, [...(fill.areas ?? []), ...rest.map(storedOf)])
        : fill)
  }
  const cleared = without(fills, isIt)
  if (topCoverAt(leatherCovers(cleared, shapes, lineTypes), area.at)?.fill.id === fillId) return cleared
  return cleared.map((fill) => {
    if (fill.id !== fillId) return fill
    const first = fill.assignedShapeIds.length === 0 && !fill.areas && !fill.color
    return { ...withAreas(fill, [...(fill.areas ?? []), storedOf(area)]), visible: true, ...(first ? coverBox(fill, boxOf(area.polygon)) : {}) }
  })
}

/** Forgets shapes that no longer exist. */
export function keepLeatherOnShapes(fill: LeatherImageFill, exists: (shapeId: string) => boolean): LeatherImageFill {
  const assignedShapeIds = fill.assignedShapeIds.filter(exists)
  const areas = (fill.areas ?? [])
    .map((area) => (area.shapeIds.every(exists) ? area : { ...area, shapeIds: area.shapeIds.filter(exists) }))
    .filter((area) => area.shapeIds.length > 0)
  const unchanged = assignedShapeIds.length === fill.assignedShapeIds.length && areas.every((area, index) => area === fill.areas?.[index]) && areas.length === (fill.areas?.length ?? 0)
  return unchanged ? fill : withAreas({ ...fill, assignedShapeIds }, areas)
}

/** The same leather on shapes that were given new ids, as opening a file gives them. */
export function leatherOnRenamedShapes(fill: LeatherImageFill, newIds: ReadonlyMap<string, string>): LeatherImageFill {
  const renamed = (shapeIds: string[]) => shapeIds.flatMap((shapeId) => newIds.get(shapeId) ?? [])
  return withAreas(
    { ...fill, assignedShapeIds: renamed(fill.assignedShapeIds) },
    (fill.areas ?? []).map((area) => ({ ...area, shapeIds: renamed(area.shapeIds) })).filter((area) => area.shapeIds.length > 0),
  )
}
