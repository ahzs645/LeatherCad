import { getBounds, round } from '../cad/cad-geometry'
import type { DocFile, FoldLine, HardwareMarker, PatternPiece, Shape } from '../cad/cad-types'
import { runPath } from '../io/io-svg-export'
import { joinTouching } from '../ops/cutter-plan'
import { createStitchHolePrimitive, type StitchHolePrimitive } from '../ops/stitch-hole-render'

export const ink = {
  cut: '#283c39',
  stitch: '#b1602e',
  hole: '#743214',
  fold: '#275e96',
  snap: '#96365b',
}

export type DraftBounds = { minX: number; minY: number; width: number; height: number }

export type DraftPart = {
  piece: PatternPiece
  bounds: DraftBounds
  cuts: string[]
  stitches: string[]
  holes: StitchHolePrimitive[]
  folds: FoldLine[]
  snaps: HardwareMarker[]
}

function paths(shapes: Shape[]) {
  return joinTouching(shapes, 0.001).map(runPath)
}

/** Generated wallet documents have one layer per part. Both views use the
 * authored curves, hole profiles, crease locations and snap centres in mm. */
export function draftParts(doc: DocFile): DraftPart[] {
  const roles = new Map(doc.lineTypes.map(type => [type.id, type.role]))
  const layerOf = new Map(doc.objects.map(shape => [shape.id, shape.layerId]))
  return (doc.patternPieces ?? []).map(piece => {
    const shapes = doc.objects.filter(shape => shape.layerId === piece.layerId && shape.type !== 'text')
    const cuts = shapes.filter(shape => roles.get(shape.lineTypeId) === 'cut')
    return {
      piece,
      bounds: getBounds(cuts, 0),
      cuts: paths(cuts),
      stitches: paths(shapes.filter(shape => roles.get(shape.lineTypeId) === 'stitch')),
      holes: (doc.stitchHoles ?? []).filter(hole => layerOf.get(hole.shapeId) === piece.layerId)
        .map(hole => createStitchHolePrimitive(hole)),
      folds: doc.foldLines.filter(fold => fold.pieceId === piece.id),
      snaps: (doc.hardwareMarkers ?? []).filter(marker => marker.layerId === piece.layerId),
    }
  })
}

export function partBounds(parts: DraftPart[]): DraftBounds {
  const minX = Math.min(...parts.map(p => p.bounds.minX))
  const minY = Math.min(...parts.map(p => p.bounds.minY))
  const width = Math.max(...parts.map(p => p.bounds.minX + p.bounds.width)) - minX
  const height = Math.max(...parts.map(p => p.bounds.minY + p.bounds.height)) - minY
  return { minX, minY, width, height }
}

export function dimensions(bounds: DraftBounds) {
  return `${round(bounds.width)} × ${round(bounds.height)} mm`
}

export function snapLabels({ snaps }: DraftPart) {
  return snaps.map(marker => {
    const half = marker.half === 'body' ? 'Socket' : 'Stud'
    return marker.installationSide === 'grain' || marker.installationSide === 'flesh'
      ? `${half} on ${marker.installationSide}`
      : half
  }).join(', ')
}

export function pieceLabel(part: DraftPart) {
  return [`${part.piece.name} ×${part.piece.quantity}`, snapLabels(part)].filter(Boolean).join(' · ')
}
