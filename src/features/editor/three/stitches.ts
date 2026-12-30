/**
 * A sewn row as it is seen on one face of the leather.
 *
 * A saddle stitch is made with two needles. Each thread shows on a face in every second
 * gap, and the other thread fills the gaps between, so either face has an unbroken row.
 * Every stitch goes down into the hole at each of its ends and pulls into the leather a
 * little. Through slits it lies aslant: pulled tight it takes the short way, from the near
 * end of one slit to the near end of the next. Through round holes it lies straight.
 */

import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3, type Group, type MeshStandardMaterial } from 'three'
import type { Point, StitchHole } from '../cad/cad-types'
import { resolveStitchHoleHeightMm, resolveStitchHoleRenderAngleDeg, resolveStitchHoleRenderShape, resolveStitchHoleWidthMm } from '../ops/stitch-hole-render'
import { usualThreadMm } from '../ops/thread-size'

const [ALONG, AROUND] = [10, 8]
/** Heights of the middle of the thread over the leather, in thicknesses of its half. */
const [MIDDLE_LIFT, END_DROP] = [0.45, 1.3]
/** The stitches of the back, pierced from the front, slant less. */
const BACK_SLANT = 0.35
/** Longer than this many usual stitches is not a stitch but a gap in the row. */
const LONGEST_STITCH = 2.2
/** No longer than this slits are followed. */
const MOST_SLIT_MM = 2.4
/** How far towards the end of a slit the thread is pulled. The rest of it closes over the thread again. */
const PULLED = 0.6
/** A slit is no wider open than this once it is sewn. */
const OPEN_SLIT_MM = 0.35

let unit: BufferGeometry | null = null
/** One stitch along Y from -½ to ½, a half thickness of 1 across, its hump towards Z. */
function stitchShape() {
  if (unit) return unit
  const [positions, normals, uvs, indices]: number[][] = [[], [], [], []]
  for (let step = 0; step <= ALONG; step += 1) {
    const at = step / ALONG
    const hump = Math.sin(Math.PI * at) ** 0.45
    const lift = -END_DROP + (END_DROP + MIDDLE_LIFT) * hump
    const thick = 0.86 + 0.14 * hump
    for (let turn = 0; turn <= AROUND; turn += 1) {
      const angle = (turn / AROUND) * 2 * Math.PI
      const [across, up] = [Math.cos(angle), Math.sin(angle)]
      positions.push(across * thick, at - 0.5, up * thick + lift)
      normals.push(across, 0, up)
      uvs.push(turn / AROUND, at)
      if (step < ALONG && turn < AROUND) {
        const corner = step * (AROUND + 1) + turn
        const next = corner + AROUND + 1
        indices.push(corner, next, corner + 1, corner + 1, next, next + 1)
      }
    }
  }
  unit = new BufferGeometry()
  unit.setAttribute('position', new Float32BufferAttribute(positions, 3))
  unit.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  unit.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  unit.setIndex(indices)
  return unit
}

export type Surface = {
  /** A point of the pattern on the face, so far over it. */
  at: (point: Point, over: number) => Vector3
  /** Away from the leather there. */
  up: (point: Point) => Vector3
}

export type Sewing = { surface: Surface; side: 1 | -1; scale: number; /** As thick as goes with the row when nothing is said. */ threadMm?: number; thread: MeshStandardMaterial; hole: MeshStandardMaterial; name: string }

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
const middle = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1]

/** How far from the middle of its hole the thread lies. */
const pulledTo = (hole: StitchHole, threadMm: number) =>
  (resolveStitchHoleRenderShape(hole) === 'round' ? 0 : Math.max(0, Math.min(resolveStitchHoleHeightMm(hole), MOST_SLIT_MM) / 2 - threadMm / 2) * PULLED)

/** Where the thread comes up out of one hole and goes down the next, on the pattern. */
export function stitchEnds(holes: readonly StitchHole[], side: 1 | -1, threadMm: number): Array<readonly [Point, Point]> {
  const gaps = holes.slice(1).map((hole, index) => distance(holes[index].point, hole.point))
  if (gaps.length === 0) return []
  const usual = middle(gaps)
  const towards = (hole: StitchHole, to: Point): Point => {
    const reach = pulledTo(hole, threadMm) * (side === 1 ? 1 : BACK_SLANT)
    const angle = (resolveStitchHoleRenderAngleDeg(hole) * Math.PI) / 180
    // A slit runs along its own Y.
    const along = { x: -Math.sin(angle), y: Math.cos(angle) }
    const nearer = Math.sign(along.x * (to.x - hole.point.x) + along.y * (to.y - hole.point.y))
    return { x: hole.point.x + along.x * reach * nearer, y: hole.point.y + along.y * reach * nearer }
  }
  return gaps.flatMap((gap, index) => {
    if (gap < 1e-3 || gap > usual * LONGEST_STITCH) return []
    const [from, to] = [holes[index], holes[index + 1]]
    return [[towards(from, to.point), towards(to, from.point)] as const]
  })
}

/** Draws the holes of rows as they are punched, and the thread through them. */
export function addSewing(group: Group, chains: ReadonlyArray<{ id: string; holes: StitchHole[] }>, { surface, side, scale, threadMm, thread, hole, name }: Sewing) {
  const holes = chains.flatMap((chain) => chain.holes)
  if (holes.length === 0) return
  const openSize = (one: StitchHole) => (resolveStitchHoleRenderShape(one) === 'round'
    ? new Vector3(resolveStitchHoleWidthMm(one) / 2, 0, resolveStitchHoleHeightMm(one) / 2)
    : new Vector3(Math.min(resolveStitchHoleWidthMm(one), OPEN_SLIT_MM) / 2, 0, pulledTo(one, threadMm ?? 0.55) + 0.3))
  const marks = new InstancedMesh(new CylinderGeometry(1, 1, 1, 12), hole, holes.length)
  marks.name = `${name}-holes`
  const [matrix, turned, basis, across, along] = [new Matrix4(), new Quaternion(), new Matrix4(), new Vector3(), new Vector3()]
  holes.forEach((one, index) => {
    const angle = (resolveStitchHoleRenderAngleDeg(one) * Math.PI) / 180
    const up = surface.up(one.point)
    along.subVectors(surface.at({ x: one.point.x - Math.sin(angle), y: one.point.y + Math.cos(angle) }, 0), surface.at(one.point, 0)).addScaledVector(up, 0)
    along.addScaledVector(up, -along.dot(up)).normalize()
    across.crossVectors(up, along)
    turned.setFromRotationMatrix(basis.makeBasis(across, up, along))
    matrix.compose(surface.at(one.point, 0.0004), turned, openSize(one).multiplyScalar(scale).setY(0.0008))
    marks.setMatrixAt(index, matrix)
  })
  marks.instanceMatrix.needsUpdate = true
  group.add(marks)

  for (const chain of chains) {
    const gaps = chain.holes.slice(1).map(({ point }, index) => distance(chain.holes[index].point, point))
    const sizeMm = threadMm ?? (gaps.length > 0 ? usualThreadMm(middle(gaps)) : 0)
    const ends = stitchEnds(chain.holes, side, sizeMm)
    if (ends.length === 0) continue
    const half = (sizeMm / 2) * scale
    const stitches = new InstancedMesh(stitchShape().clone(), thread, ends.length)
    stitches.name = `${name}-${chain.id}`
    ends.forEach(([from, to], index) => {
      const [start, end] = [surface.at(from, 0), surface.at(to, 0)]
      along.subVectors(end, start)
      const length = along.length()
      along.normalize()
      const up = surface.up({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
      across.crossVectors(along, up).normalize()
      up.crossVectors(across, along)
      turned.setFromRotationMatrix(basis.makeBasis(across, along, up))
      matrix.compose(start.add(end).multiplyScalar(0.5), turned, new Vector3(half, length, half))
      stitches.setMatrixAt(index, matrix)
    })
    stitches.instanceMatrix.needsUpdate = true
    stitches.castShadow = true
    group.add(stitches)
  }
}
