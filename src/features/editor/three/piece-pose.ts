/**
 * Where a placement puts the leather of a piece, in millimetres.
 *
 * Frame as in the viewport: x is document x, z is document y, y is up. This is
 * the one reading of a `PiecePlacement3D` that needs no scene, so a solver and a
 * test can ask where a point ends up before anything is drawn.
 */

import { bentSheet, type SheetBend } from '@atelier/geometry'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import type { PieceBend, PiecePlacement3D, Point } from '../cad/cad-types'
import type { PieceMeshData } from './piece-mesh-data'

export type PiecePose = {
  /** From the piece's flat frame, bent if it is bent, to the assembly. */
  matrix: Matrix4
  bend: SheetBend | null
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

export function poseFromPlacement(mesh: PieceMeshData, placement: PiecePlacement3D): PiecePose {
  const pivot = placementPivot(mesh)
  const { translationMm, rotationDeg, flipped, bend } = placement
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
  return { matrix, bend: bend ? sheetBendFor(bend) : null }
}

/** Put any number of points of one piece in place, and read its front normal there. */
export function posedPiece({ matrix, bend }: PiecePose) {
  const sheet = bend ? bentSheet(bend) : null
  return {
    point: (point: Point, height = 0) =>
      (sheet
        ? new Vector3(...sheet.place(point, height).position)
        : new Vector3(point.x, height, point.y)
      ).applyMatrix4(matrix),
    normal: (point: Point) =>
      (sheet ? new Vector3(...sheet.place(point).normal) : new Vector3(0, 1, 0)).transformDirection(matrix),
  }
}
