import type { TracedPath } from '@atelier/geometry'
import { uid } from '../../cad/cad-geometry'
import type { Layer, LineType, Point, Shape, TracingOverlay } from '../../cad/cad-types'
import { overlayPlacement, shapesFromPaths, type Placement } from './photo-trace-shapes'
import type { FlatArea } from './photo-trace-types'

/** Room between what is drawn already and a new photo beside it. */
const GAP_MM = 20

/** A new photo goes in the middle of an empty drawing, or to the right of what is there. */
export function placeBeside(area: FlatArea, bounds: { maxX: number; minY: number } | null): Placement {
  const about = { x: area.x + area.width / 2, y: area.y + area.height / 2 }
  const offset = bounds ? { x: bounds.maxX + GAP_MM + area.width / 2, y: bounds.minY + area.height / 2 } : { x: 0, y: 0 }
  return { rotationDeg: 0, offset, about }
}

/** Outlines are for cutting, so that pieces and offsets can use them; drawn lines keep the line type in use. */
export function suggestedLineType(mode: 'outline' | 'lines', lineTypes: readonly LineType[], activeId: string): string {
  const active = lineTypes.find((type) => type.id === activeId)
  if (mode === 'outline' && active?.role !== 'cut') return lineTypes.find((type) => type.role === 'cut')?.id ?? activeId
  return active?.id ?? lineTypes[0]?.id ?? activeId
}

export function newLayer(layers: readonly Layer[], name: string): Layer {
  const highest = layers.reduce((most, layer, index) => Math.max(most, Number.isFinite(layer.stackLevel) ? (layer.stackLevel as number) : index), -1)
  return { id: uid(), name, visible: true, locked: false, stackLevel: highest + 1 }
}

export type PhotoTraceChange = {
  shapes: Shape[]
  overlays: TracingOverlay[]
  activeOverlayId: string | null
  /** The middle of what was made and how much of the drawing shows all of it. */
  center: Point
  spanMm: number
}

export function photoTraceChange({ paths, area, layerId, lineTypeId, overlays, source, keepsOverlay, mmPerPixel, picture, placement }: {
  paths: readonly TracedPath[]
  area: FlatArea
  layerId: string
  lineTypeId: string
  overlays: readonly TracingOverlay[]
  /** The overlay the photo came from, if it was in the drawing already. */
  source: TracingOverlay | null
  /** It stays, at its true size, rather than being replaced by a straightened picture. */
  keepsOverlay: boolean
  /** Millimetres to a pixel of that overlay. */
  mmPerPixel: number
  /** The straightened picture to keep, if any. */
  picture: { name: string; sourceUrl: string; width: number; height: number; mmPerPixel: number } | null
  placement: Placement
}): PhotoTraceChange {
  const where = source && keepsOverlay ? overlayPlacement(source, mmPerPixel) : placement
  const shapes = shapesFromPaths(paths, where, layerId, lineTypeId)
  let next = [...overlays]
  let activeOverlayId = source?.id ?? null
  if (source && keepsOverlay) {
    next = next.map((overlay) => (overlay.id === source.id
      ? { ...overlay, scale: mmPerPixel, dpi: Math.round((25.4 / mmPerPixel) * 1000) / 1000, visible: true }
      : overlay))
  } else if (picture) {
    // The tilted original would lie under the straightened one and match nothing.
    next = next.map((overlay) => (overlay.id === source?.id ? { ...overlay, visible: false } : overlay))
    const overlay: TracingOverlay = {
      id: uid(),
      name: picture.name,
      kind: 'image',
      sourceUrl: picture.sourceUrl,
      visible: true,
      locked: true,
      opacity: 0.6,
      scale: picture.mmPerPixel,
      dpi: Math.round((25.4 / picture.mmPerPixel) * 1000) / 1000,
      rotationDeg: where.rotationDeg,
      offsetX: where.offset.x,
      offsetY: where.offset.y,
      width: picture.width,
      height: picture.height,
      isObjectUrl: false,
    }
    next = [overlay, ...next]
    activeOverlayId = overlay.id
  }
  const middle = { x: area.x + area.width / 2 - where.about.x, y: area.y + area.height / 2 - where.about.y }
  const turn = (where.rotationDeg * Math.PI) / 180
  return {
    shapes,
    overlays: next,
    activeOverlayId,
    center: {
      x: where.offset.x + middle.x * Math.cos(turn) - middle.y * Math.sin(turn),
      y: where.offset.y + middle.x * Math.sin(turn) + middle.y * Math.cos(turn),
    },
    spanMm: Math.max(area.width, area.height) * 1.1,
  }
}
