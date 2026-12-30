import type { TracedPath } from '@atelier/geometry'
import { uid } from '../../cad/cad-geometry'
import type { Point, Shape, TracingOverlay } from '../../cad/cad-types'

/** Where the flat picture goes in the drawing. */
export type Placement = { rotationDeg: number; offset: Point; about: Point }

export function placePoint(p: Point, { rotationDeg, offset, about }: Placement): Point {
  const turn = (rotationDeg * Math.PI) / 180
  const x = p.x - about.x
  const y = p.y - about.y
  return { x: offset.x + x * Math.cos(turn) - y * Math.sin(turn), y: offset.y + x * Math.sin(turn) + y * Math.cos(turn) }
}

/** Traced paths as ordinary shapes. Neighbours share their end points exactly, so outlines are closed. */
export function shapesFromPaths(paths: readonly TracedPath[], placement: Placement, layerId: string, lineTypeId: string): Shape[] {
  const at = (p: Point) => placePoint(p, placement)
  const base = () => ({ id: uid(), layerId, lineTypeId })
  return paths.flatMap((path): Shape[] => {
    if (path.circle) {
      const { center, radius } = path.circle
      return [{ ...base(), type: 'ellipse', center: at(center), radiusX: radius, radiusY: radius, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }]
    }
    return path.pieces.map((piece): Shape => {
      const start = at(piece.from)
      const end = at(piece.to)
      if (piece.kind === 'line') return { ...base(), type: 'line', start, end }
      if (piece.kind === 'arc') return { ...base(), type: 'arc', start, mid: at(piece.mid), end }
      return { ...base(), type: 'cubic', start, control1: at(piece.control1), control2: at(piece.control2), end }
    })
  })
}

/** How a tracing overlay already in the drawing holds its picture: the flat picture is its pixels times the scale. */
export function overlayPlacement(overlay: TracingOverlay, mmPerPixel: number): Placement {
  return {
    rotationDeg: overlay.rotationDeg,
    offset: { x: overlay.offsetX, y: overlay.offsetY },
    about: { x: (overlay.width / 2) * mmPerPixel, y: (overlay.height / 2) * mmPerPixel },
  }
}

/** The scale an overlay was given, or null while it is as it came in. */
export function overlayScale(overlay: TracingOverlay): number | null {
  if (overlay.scale !== 1) return overlay.scale
  return overlay.dpi ? 25.4 / overlay.dpi : null
}

/** An SVG path for the preview. */
export function tracedPathData(path: TracedPath): string {
  if (path.circle) {
    const { center, radius: r } = path.circle
    return `M${center.x - r} ${center.y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`
  }
  const parts = path.pieces.map((piece, k) => {
    const start = k === 0 ? `M${piece.from.x} ${piece.from.y}` : ''
    if (piece.kind === 'line') return `${start}L${piece.to.x} ${piece.to.y}`
    if (piece.kind === 'cubic') return `${start}C${piece.control1.x} ${piece.control1.y} ${piece.control2.x} ${piece.control2.y} ${piece.to.x} ${piece.to.y}`
    const { from, mid, to, center, radius } = piece
    const forward = (mid.x - from.x) * (to.y - mid.y) - (mid.y - from.y) * (to.x - mid.x) > 0
    // More than half way round when the middle of the arc lies on the far side of the centre from its ends.
    const large = (mid.x - center.x) * ((from.x + to.x) / 2 - center.x) + (mid.y - center.y) * ((from.y + to.y) / 2 - center.y) < 0
    return `${start}A${radius} ${radius} 0 ${large ? 1 : 0} ${forward ? 1 : 0} ${to.x} ${to.y}`
  })
  return parts.join('') + (path.closed ? 'Z' : '')
}
