/**
 * Where a placement puts the leather of a piece, in millimetres.
 *
 * Frame as in the viewport: x is document x, z is document y, y is up. This is
 * the one reading of a `PiecePlacement3D` that needs no scene, so a solver and a
 * test can ask where a point ends up before anything is drawn.
 */

import { bentSheet, SurfaceMap, type SheetBend } from '@atelier/geometry'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import type { FoldLine, PieceBend, PieceFit, PiecePlacement3D, Point } from '../cad/cad-types'
import { regionContains, splitPieceByFolds, type AssembledFoldRegion, type FoldHingeStep } from './assembled-fold-regions'
import type { PieceMeshData } from './piece-mesh-data'

export type PiecePose = {
  /** From the piece's flat frame, bent if it is bent, to the assembly. */
  matrix: Matrix4
  bend: SheetBend | null
  /** The parts creases divide it into, each a flat plate. Not with a bend. */
  regions?: readonly AssembledFoldRegion[]
  /** Leather curved both ways. Over anything else. */
  shape?: SurfaceMap
}

export function sheetBendFor(bend: PieceBend): SheetBend {
  return {
    origin: bend.origin,
    angle: MathUtils.degToRad(bend.directionDeg),
    start: bend.startMm,
    spans: bend.spans.map(({ lengthMm, turnDeg }) => ({ length: lengthMm, turn: MathUtils.degToRad(turnDeg) })),
  }
}

export function pieceBendFor(bend: SheetBend): PieceBend {
  return {
    origin: { x: bend.origin.x, y: bend.origin.y },
    directionDeg: MathUtils.radToDeg(bend.angle),
    startMm: bend.start,
    spans: bend.spans.map(({ length, turn }) => ({ lengthMm: length, turnDeg: MathUtils.radToDeg(turn) })),
  }
}

/** Mean of the outline's corners: the point a placement turns the piece about. */
export function placementPivot(mesh: Pick<PieceMeshData, 'outer'>) {
  const pivot = new Vector3()
  for (const { x, y } of mesh.outer) {
    pivot.x += x / mesh.outer.length
    pivot.z += y / mesh.outer.length
  }
  return pivot
}

/** Names an outline by its shape, wherever on the page it lies. */
export function outlineKey(mesh: Pick<PieceMeshData, 'outer' | 'holes'>) {
  const pivot = placementPivot(mesh)
  let [low, high] = [0x811c9dc5, 0x01000193]
  let count = 0
  for (const loop of [mesh.outer, ...mesh.holes]) {
    for (const { x, y } of loop) {
      for (const value of [x - pivot.x, y - pivot.z]) {
        // To a twentieth of a millimetre, so that saving a drawing does not change it.
        const code = Math.round(value * 20) | 0
        low = Math.imul(low ^ code, 0x01000193)
        high = Math.imul(high ^ code, 0x85ebca6b)
        count += 1
      }
    }
  }
  return `${count}-${(low >>> 0).toString(36)}${(high >>> 0).toString(36)}`
}

/** A stored fit, or null once the outline or a fold it was worked out for has changed. */
export function currentFit(
  fit: PieceFit | undefined,
  mesh: Pick<PieceMeshData, 'outer' | 'holes'>,
  drawnFolds: readonly FoldLine[] = [],
): PieceFit | null {
  if (!fit || fit.outlineKey !== outlineKey(mesh)) return null
  const turning = turningFolds(drawnFolds)
  const unchanged = Object.keys(fit.drawnFolds).length === turning.length &&
    turning.every((fold) => Math.abs((fit.drawnFolds[fold.id] ?? Infinity) - fold.angleDeg) < 0.05)
  return unchanged ? fit : null
}

/** The folds that shape a piece. One lying open at 0 degrees leaves it flat. */
export function turningFolds(folds: readonly FoldLine[]) {
  return folds.filter((fold) => Math.abs(fold.angleDeg) >= 0.5)
}

/** The creases a fit asks for, as fold lines where the piece lies on the page. */
export function suggestedFoldLines(mesh: Pick<PieceMeshData, 'pieceId' | 'outer'>, fit: PieceFit): FoldLine[] {
  const pivot = placementPivot(mesh)
  const onPage = ({ x, y }: Point) => ({ x: x + pivot.x, y: y + pivot.z })
  return fit.suggestedFolds.map(({ start, end, angleDeg }, index) => ({
    id: `suggested:${mesh.pieceId}:${index}`,
    name: `Fold ${index + 1}`,
    pieceId: mesh.pieceId,
    start: onPage(start),
    end: onPage(end),
    angleDeg: Math.abs(angleDeg),
    maxAngleDeg: 180,
    direction: angleDeg < 0 ? 'mountain' : 'valley',
  }))
}

/** The curved leather of a fit, in the piece's flat frame, or undefined when it has none. */
export function fitSurface(mesh: Pick<PieceMeshData, 'outer'>, { shape }: PieceFit): SurfaceMap | undefined {
  if (!shape) return undefined
  const pivot = placementPivot(mesh)
  return new SurfaceMap({
    rest: shape.restMm.map((value, index) => value + (index % 2 === 0 ? pivot.x : pivot.z)),
    triangles: shape.triangles,
    positions: shape.positionsMm.map((value, index) => value + [pivot.x, 0, pivot.z][index % 3]),
  })
}

export function poseFromPlacement(
  mesh: PieceMeshData,
  placement: PiecePlacement3D,
  drawnFolds: readonly FoldLine[] = [],
): PiecePose {
  const pivot = placementPivot(mesh)
  const { translationMm, rotationDeg, flipped } = placement
  const fit = currentFit(placement.fit, mesh, drawnFolds)
  const folds = [...drawnFolds, ...(fit ? suggestedFoldLines(mesh, fit) : [])]
  const bend = folds.length > 0 || fit?.shape ? undefined : placement.bend
  const matrix = new Matrix4()
    .makeRotationFromEuler(
      new Euler(
        MathUtils.degToRad(rotationDeg.x),
        MathUtils.degToRad(rotationDeg.y),
        MathUtils.degToRad(rotationDeg.z),
        'XYZ',
      ),
    )
    .setPosition(pivot.x + translationMm.x, translationMm.y, pivot.z - translationMm.z)
  if (flipped) {
    matrix.multiply(new Matrix4().makeScale(-1, 1, 1))
  }
  matrix.multiply(new Matrix4().makeTranslation(-pivot.x, 0, -pivot.z))
  return {
    matrix,
    bend: bend ? sheetBendFor(bend) : null,
    regions: folds.length > 0 ? splitPieceByFolds(mesh.outer, folds) : undefined,
    shape: fit ? fitSurface(mesh, fit) : undefined,
  }
}

/**
 * The turn a crease gives the part beyond it, about its line in the flat frame.
 *
 * The same way round as the drape that draws the leather: a positive angle lifts
 * the part whose crease runs with it on the document's left, and lowers the other.
 */
export function hingeMatrix({ start, end, angleDeg }: Pick<FoldHingeStep, 'start' | 'end' | 'angleDeg'>) {
  const axis = new Vector3(end.x - start.x, 0, end.y - start.y).normalize()
  return new Matrix4()
    .makeTranslation(start.x, 0, start.y)
    .multiply(new Matrix4().makeRotationAxis(axis, -MathUtils.degToRad(angleDeg)))
    .multiply(new Matrix4().makeTranslation(-start.x, 0, -start.y))
}

function distanceToOutline(point: Point, polygon: Point[]) {
  let nearest = Infinity
  polygon.forEach((a, index) => {
    const b = polygon[(index + 1) % polygon.length]
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const length = dx * dx + dy * dy
    const t = length > 0 ? MathUtils.clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / length, 0, 1) : 0
    nearest = Math.min(nearest, Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t))
  })
  return nearest
}

/** A clipped plate can keep a sliver of its neighbour's edge, out along the crease and back. */
function withoutSpikes(polygon: Point[]) {
  const points = [...polygon]
  for (let index = 0; index < points.length && points.length > 3; ) {
    const before = points[(index + points.length - 1) % points.length]
    const [at, after] = [points[index], points[(index + 1) % points.length]]
    const [ax, ay, bx, by] = [at.x - before.x, at.y - before.y, after.x - at.x, after.y - at.y]
    const [cross, dot] = [ax * by - ay * bx, ax * bx + ay * by]
    if (Math.abs(cross) < 1e-6 && dot <= 1e-9) {
      points.splice(index, 1)
      index = Math.max(0, index - 1)
    } else {
      index += 1
    }
  }
  return points
}

/** Where creases alone carry each part of a piece, as if every one were sharp. */
function foldedSheet(regions: readonly AssembledFoldRegion[]) {
  const plates = regions.map(({ polygon, hinges }) => ({
    polygon: withoutSpikes(polygon),
    matrix: hinges.reduce((matrix, hinge) => matrix.multiply(hingeMatrix(hinge)), new Matrix4()),
  }))
  const plateAt = (point: Point) => {
    // A seam runs along the very edge of a plate, where inside and out are a coin toss.
    let best = plates[0]
    let bestOff = Infinity
    for (const plate of plates) {
      const off = regionContains({ polygon: plate.polygon, hinges: [] }, point) ? 0 : distanceToOutline(point, plate.polygon)
      if (off < bestOff - 1e-6) [best, bestOff] = [plate, off]
    }
    return best.matrix
  }
  return {
    point: (point: Point, height: number) => new Vector3(point.x, height, point.y).applyMatrix4(plateAt(point)),
    normal: (point: Point) => new Vector3(0, 1, 0).transformDirection(plateAt(point)),
  }
}

/** Put any number of points of one piece in place, and read its front normal there. */
export function posedPiece({ matrix, bend, regions, shape }: PiecePose) {
  if (shape) {
    const frameAt = (point: Point) => shape.frame((shape.locate(point) ?? shape.locateNearest(point))!)
    return {
      point: (point: Point, height = 0) => {
        const { position, normal } = frameAt(point)
        return new Vector3(...position).addScaledVector(new Vector3(...normal), height).applyMatrix4(matrix)
      },
      normal: (point: Point) => new Vector3(...frameAt(point).normal).transformDirection(matrix),
    }
  }
  const sheet = bend ? bentSheet(bend) : null
  const folded = !bend && regions && regions.length > 1 ? foldedSheet(regions) : null
  return {
    point: (point: Point, height = 0) =>
      (sheet
        ? new Vector3(...sheet.place(point, height).position)
        : folded
          ? folded.point(point, height)
          : new Vector3(point.x, height, point.y)
      ).applyMatrix4(matrix),
    normal: (point: Point) =>
      (sheet
        ? new Vector3(...sheet.place(point).normal)
        : folded
          ? folded.normal(point)
          : new Vector3(0, 1, 0)
      ).transformDirection(matrix),
  }
}
