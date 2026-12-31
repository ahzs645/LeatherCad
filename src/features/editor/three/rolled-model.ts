/**
 * The finished piece drawn with leather that bends.
 *
 * The model is built lying open and flat, with its stitches, its fittings and what
 * is in its pockets. From there every point of it is carried along by the strip it
 * all lies on, which `leather-roll` gives a shape for each moment of closing. So the
 * model is built once, and only moved while the slider is dragged.
 */

import { Box3, BufferAttribute, BufferGeometry, Group, InstancedMesh, Line, LineSegments, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { Point } from '../cad/cad-types'
import type { AssembledPieceModel } from './assembled-model-builder'
import { rollStrip, type RollFastener, type RollShape } from './leather-roll'
import type { ModelTransform } from './model-builder-types'
import type { RollPlan } from './opening'

/** A triangle no longer than this bends well enough by its corners. */
const LONGEST_MM = 2.2
const STATION_MM = 1

/** Where a rolled mesh lay when flat, for finding the spot on the pattern that was pointed at. */
export type FlatLeather = { rolledFrom?: Float32Array }

type Bending = { geometry: BufferGeometry; flat: Float32Array; local: Float32Array; normals: Float32Array | null }
type Stiff = { object: Object3D; index: number; matrix: Matrix4; undo: Matrix4; at: Vector3 }

export type RolledModel = {
  pose: (closed: number) => void
  /** How far it closes: 1, or less where something in it stops it. */
  reach: () => number
  /** Where a point of the flat model has gone, in the space of the group. */
  carry: (point: Vector3) => Vector3
}

export function rollModel({ group, plan, models, pointOn, faceJoins, matrix, transform, thicknessMm, temper, isOverfull = false }: {
  group: Group
  plan: RollPlan
  models: ReadonlyMap<string, AssembledPieceModel>
  /** Where a point of a piece lies in the space of the group while all is flat. */
  pointOn: (model: AssembledPieceModel, point: Point, height: number) => Vector3
  faceJoins: readonly ResolvedFaceJoin[]
  /** From the page to the assembly, for the strip lying flat. */
  matrix: Matrix4
  transform: ModelTransform
  thicknessMm: number
  temper?: number
  /** Whether there is more in it than it closes round. */
  isOverfull?: boolean
}): RolledModel {
  const { scale } = transform
  // Along the strip, up from its front, and along its folds: millimetres of the page to the space of the group.
  const toGroup = new Matrix4().makeScale(scale, scale, scale)
    .multiply(new Matrix4().makeTranslation(-transform.centerX, 0, -transform.centerY))
    .multiply(matrix)
    .multiply(new Matrix4().makeBasis(new Vector3(plan.along.x, 0, plan.along.y), new Vector3(0, 1, 0), new Vector3(-plan.along.y, 0, plan.along.x)))
  const toStrip = toGroup.clone().invert()
  group.updateMatrixWorld(true)
  const fromWorld = group.matrixWorld.clone().invert()

  const bending: Bending[] = []
  const stiff: Stiff[] = []
  const solid: { local: Float32Array; pieceId: string | null }[] = []
  const braces: { from: number; to: number; layers: number }[] = []
  const boards: Box3[] = []
  const visit = (object: Object3D, pieceId: string | null, isStiff: boolean) => {
    const owner = (object.userData.pieceId as string | undefined) ?? pieceId
    const rigid = isStiff || object.userData.stiff === true
    if (rigid || object instanceof InstancedMesh) {
      const parent = new Matrix4().multiplyMatrices(fromWorld, object instanceof InstancedMesh ? object.matrixWorld : object.parent!.matrixWorld)
      // A bar is drawn where it lies, not round its own middle.
      const middle = !(object instanceof InstancedMesh) && object instanceof Mesh ? new Box3().setFromBufferAttribute((object.geometry as BufferGeometry).getAttribute('position') as BufferAttribute).getCenter(new Vector3()) : new Vector3()
      const keep = (index: number, own: Matrix4) => {
        const whole = parent.clone().multiply(own)
        stiff.push({ object, index, matrix: whole, undo: parent.clone().invert(), at: middle.clone().applyMatrix4(whole).applyMatrix4(toStrip) })
      }
      if (object instanceof InstancedMesh) {
        for (let index = 0; index < object.count; index += 1) {
          const own = new Matrix4()
          object.getMatrixAt(index, own)
          keep(index, own)
        }
        object.frustumCulled = false
      } else {
        if (typeof object.userData.stiffAs === 'number' && object instanceof Mesh) {
          // A plate in the leather keeps it from bending there.
          const reach = new Box3().setFromBufferAttribute((object.geometry as BufferGeometry).getAttribute('position') as BufferAttribute)
            .applyMatrix4(new Matrix4().multiplyMatrices(toStrip, new Matrix4().multiplyMatrices(fromWorld, object.matrixWorld)))
          braces.push({ from: reach.min.x, to: reach.max.x, layers: object.userData.stiffAs })
        }
        object.updateMatrix()
        object.matrixAutoUpdate = false
        keep(-1, object.matrix.clone())
      }
      return
    }
    if (object instanceof Mesh || object instanceof LineSegments || object instanceof Line) {
      const whole = new Matrix4().multiplyMatrices(fromWorld, object.matrixWorld)
      const cut = object instanceof Mesh ? 3 : 2
      const made = cutAlong(object.geometry as BufferGeometry, whole, toStrip, cut, object instanceof Line && !(object instanceof LineSegments))
      if (made) {
        ;(object.geometry as BufferGeometry).dispose()
        object.geometry = made.geometry
        // What is drawn is in the space of the group from here on.
        object.matrixAutoUpdate = false
        object.matrix.copy(new Matrix4().multiplyMatrices(fromWorld, object.parent!.matrixWorld).invert())
        ;(object.userData as FlatLeather).rolledFrom = made.flat
        bending.push(made)
        if (cut === 3) solid.push({ local: made.local, pieceId: owner })
        if (typeof object.userData.stiffAs === 'number') {
          const reach = new Box3().setFromArray(made.local)
          braces.push({ from: reach.min.x, to: reach.max.x, layers: object.userData.stiffAs })
          boards.push(reach)
        }
      }
    }
    for (const child of [...object.children]) visit(child, owner, rigid)
  }
  for (const child of [...group.children]) visit(child, null, false)

  // What is sewn to the end of the strip makes it longer.
  let [start, end] = [plan.start, plan.end]
  for (const { local, pieceId } of solid) {
    if (!pieceId) continue
    for (let at = 0; at < local.length; at += 3) {
      start = Math.min(start, local[at])
      end = Math.max(end, local[at])
    }
  }
  const stations = Math.max(2, Math.ceil((end - start) / STATION_MM) + 1)
  const spacing = (end - start) / (stations - 1)
  const [front, back, layers] = [thicknessMm / 2, thicknessMm / 2, 0].map((value) => new Float64Array(stations).fill(value))
  const seen = new Map<string, Uint8Array>()
  const measure = (local: Float32Array, pieceId: string | null) => {
    for (let at = 0; at < local.length; at += 9) {
      let [low, high, top, bottom] = [Infinity, -Infinity, -Infinity, Infinity]
      for (let corner = at; corner < at + 9; corner += 3) {
        low = Math.min(low, local[corner]); high = Math.max(high, local[corner])
        top = Math.max(top, local[corner + 1]); bottom = Math.min(bottom, local[corner + 1])
      }
      for (let station = Math.max(0, Math.ceil((low - start) / spacing - 0.5)); station <= Math.min(stations - 1, Math.floor((high - start) / spacing + 0.5)); station += 1) {
        front[station] = Math.max(front[station], top)
        back[station] = Math.max(back[station], -bottom)
        if (pieceId) {
          if (!seen.has(pieceId)) seen.set(pieceId, new Uint8Array(stations))
          seen.get(pieceId)![station] = 1
        }
      }
    }
  }
  for (const { local, pieceId } of solid) measure(local, pieceId)
  const braced = new Float64Array(stations)
  for (const { from, to, layers: many } of braces) {
    for (let station = 0; station < stations; station += 1) {
      const at = start + station * spacing
      if (at >= from && at <= to) braced[station] += many
    }
  }
  for (const marks of seen.values()) marks.forEach((mark, station) => { layers[station] += mark })

  const inStrip = (pieceId: string, point: Point, side: number) => {
    const model = models.get(pieceId)
    if (!model) return null
    const { x, y } = pointOn(model, point, side * model.halfThickness).applyMatrix4(toStrip)
    return { at: x, height: y }
  }
  const fasteners: RollFastener[] = (isOverfull ? [] : faceJoins).filter(({ id }) => plan.joinIds.includes(id)).flatMap((join) => {
    const touching = (join.side === 'front' ? -1 : 1) * (join.faceDown ? -1 : 1)
    const spot = join.spots[0]
    const [a, b] = [inStrip(join.pieceId, spot.at, touching), inStrip(join.ontoPieceId, spot.on, join.side === 'front' ? 1 : -1)]
    return a && b ? [{ a, b }] : []
  })
  const shapeAt = rollStrip({
    start, end, spacing, front: [...front], back: [...back], layers: [...layers], braces: [...braced], folds: plan.folds, stepCount: plan.stepCount,
    still: plan.still, fasteners, temper, isOverfull,
    bars: boards.filter(({ min, max }) => max.x > end + 1 || min.x < start - 1).map(({ min, max }) => ({ from: min.x, to: max.x, heights: [min.y, max.y] })),
  })

  let shape: RollShape = shapeAt(0)
  // It lies on what is outside when shut, and opens up from there.
  const isFaceDown = Math.sign(plan.folds[0].turn) * toGroup.elements[5] < 0
  const isUpright = Math.abs(toGroup.elements[5]) < 0.7 * scale || plan.folds.some(({ turn }) => turn * plan.folds[0].turn < 0)
  const outTo = toGroup.clone()
  if (isFaceDown && !isUpright) outTo.multiply(new Matrix4().makeTranslation(plan.still, 0, 0)).multiply(new Matrix4().makeRotationZ(Math.PI)).multiply(new Matrix4().makeTranslation(-plan.still, 0, 0))
  const e = outTo.elements
  const pose = (closed: number) => {
    shape = shapeAt(closed)
    for (const { geometry, local, normals } of bending) {
      const position = geometry.getAttribute('position') as BufferAttribute
      const out = position.array as Float32Array
      const facing = geometry.getAttribute('normal') as BufferAttribute | undefined
      const turned = facing?.array as Float32Array | undefined
      for (let at = 0; at < local.length; at += 3) {
        const { x, y, heading } = shape.at(local[at], local[at + 1])
        const z = local[at + 2]
        out[at] = e[0] * x + e[4] * y + e[8] * z + e[12]
        out[at + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
        out[at + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
        if (turned && normals) {
          const [c, s] = [Math.cos(heading), Math.sin(heading)]
          const nx = normals[at] * c - normals[at + 1] * s
          const ny = normals[at] * s + normals[at + 1] * c
          const nz = normals[at + 2]
          turned[at] = (e[0] * nx + e[4] * ny + e[8] * nz) / scale
          turned[at + 1] = (e[1] * nx + e[5] * ny + e[9] * nz) / scale
          turned[at + 2] = (e[2] * nx + e[6] * ny + e[10] * nz) / scale
        }
      }
      position.needsUpdate = true
      if (facing) facing.needsUpdate = true
      geometry.boundingBox = null
      geometry.computeBoundingSphere()
    }
    const moved = new Set<InstancedMesh>()
    for (const { object, index, matrix: whole, undo, at } of stiff) {
      const next = undo.clone().multiply(motionAt(at)).multiply(whole)
      if (object instanceof InstancedMesh) {
        object.setMatrixAt(index, next)
        moved.add(object)
      } else {
        object.matrix.copy(next)
      }
    }
    for (const object of moved) object.instanceMatrix.needsUpdate = true
  }
  /** The move of whatever is too hard to bend, taken where its middle is. */
  const motionAt = (at: Vector3) => {
    const { x, y, heading } = shape.at(at.x, at.y)
    return outTo.clone()
      .multiply(new Matrix4().compose(new Vector3(x, y, at.z), new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), heading), new Vector3(1, 1, 1)))
      .multiply(new Matrix4().makeTranslation(-at.x, -at.y, -at.z))
      .multiply(toStrip)
  }
  const carry = (point: Vector3) => {
    const at = point.clone().applyMatrix4(toStrip)
    const { x, y } = shape.at(at.x, at.y)
    return new Vector3(x, y, at.z).applyMatrix4(outTo)
  }
  return { pose, carry, reach: shapeAt.reach }
}

type Corner = { at: number[]; local: Vector3 }

/** A copy with its own corners for every face, none of them long the way the strip runs. */
function cutAlong(source: BufferGeometry, whole: Matrix4, toStrip: Matrix4, corners: 2 | 3, joined: boolean): Bending | null {
  const names = Object.keys(source.attributes).filter((name) => name !== 'position' && name !== 'normal')
  const position = source.getAttribute('position')
  if (!position || position.count === 0) return null
  const normal = corners === 3 ? source.getAttribute('normal') : undefined
  const attributes = names.map((name) => source.getAttribute(name))
  const sizes = attributes.map(({ itemSize }) => itemSize)
  const normalMatrix = new Matrix4().extractRotation(new Matrix4().multiplyMatrices(toStrip, whole))
  const inStrip = new Matrix4().multiplyMatrices(toStrip, whole)
  const made = new Map<number, Corner>()
  const corner = (index: number): Corner => {
    let found = made.get(index)
    if (!found) {
      const local = new Vector3().fromBufferAttribute(position, index).applyMatrix4(inStrip)
      const facing = normal ? new Vector3().fromBufferAttribute(normal, index).transformDirection(normalMatrix) : null
      found = { local, at: [...(facing ? [facing.x, facing.y, facing.z] : []), ...attributes.flatMap((attribute) => Array.from({ length: attribute.itemSize }, (_, part) => attribute.getComponent(index, part)))] }
      made.set(index, found)
    }
    return found
  }
  const between = (a: Corner, b: Corner, share: number): Corner => ({
    local: a.local.clone().lerp(b.local, share), at: a.at.map((value, index) => value + (b.at[index] - value) * share),
  })
  const out: Corner[] = []
  const add = (face: Corner[]) => {
    const reach = face.map(({ local }) => local.x)
    const [low, high] = [Math.min(...reach), Math.max(...reach)]
    if (high - low <= LONGEST_MM) {
      out.push(...face)
      return
    }
    // Everything is cut at the same places, or neighbours would come apart as they bend.
    const line = Math.min(Math.ceil((low + 1e-6) / LONGEST_MM + Math.floor((high - low) / LONGEST_MM / 2)) * LONGEST_MM, Math.floor((high - 1e-6) / LONGEST_MM) * LONGEST_MM)
    if (line <= low + 1e-6 || line >= high - 1e-6) {
      out.push(...face)
      return
    }
    if (corners === 2) {
      const middle = between(face[0], face[1], (line - reach[0]) / (reach[1] - reach[0]))
      add([face[0], middle])
      add([middle, face[1]])
      return
    }
    const parts: [Corner[], Corner[]] = [[], []]
    face.forEach((from, index) => {
      const to = face[(index + 1) % 3]
      const [a, b] = [from.local.x - line, to.local.x - line]
      if (a <= 1e-6) parts[0].push(from)
      if (a >= -1e-6) parts[1].push(from)
      if (Math.min(a, b) < -1e-6 && Math.max(a, b) > 1e-6) {
        const middle = between(from, to, a / (a - b))
        parts[0].push(middle)
        parts[1].push(middle)
      }
    })
    for (const part of parts) for (let index = 1; index + 1 < part.length; index += 1) add([part[0], part[index], part[index + 1]])
  }
  const count = source.index ? source.index.count : position.count
  const indexAt = (at: number) => (source.index ? source.index.getX(at) : at)
  const groups = source.groups.length > 0 ? source.groups : [{ start: 0, count, materialIndex: 0 }]
  const geometry = new BufferGeometry()
  for (const { start, count: size, materialIndex } of groups) {
    const from = out.length
    for (let at = start; at + corners - 1 < Math.min(count, start + size); at += joined ? 1 : corners) {
      add(Array.from({ length: corners }, (_, step) => corner(indexAt(at + step))))
    }
    if (source.groups.length > 0) geometry.addGroup(from, out.length - from, materialIndex)
  }
  const local = new Float32Array(out.length * 3)
  const flat = new Float32Array(out.length * 3)
  const toGroup = toStrip.clone().invert()
  const point = new Vector3()
  out.forEach((entry, index) => {
    local.set([entry.local.x, entry.local.y, entry.local.z], index * 3)
    point.copy(entry.local).applyMatrix4(toGroup)
    flat.set([point.x, point.y, point.z], index * 3)
  })
  geometry.setAttribute('position', new BufferAttribute(flat.slice(), 3))
  let from = 0
  let normals: Float32Array | null = null
  if (normal) {
    normals = new Float32Array(out.flatMap(({ at }) => at.slice(0, 3)))
    geometry.setAttribute('normal', new BufferAttribute(normals.slice(), 3))
    from = 3
  }
  names.forEach((name, index) => {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(out.flatMap(({ at }) => at.slice(from, from + sizes[index]))), sizes[index]))
    from += sizes[index]
  })
  return { geometry, flat, local, normals }
}
