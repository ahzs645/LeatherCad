/**
 * Bills, cards and coins in the pockets, at their real size.
 *
 * They are laid on the leather that carries the pocket and bend with it. The
 * leather above them is lifted by as much as they are thick, and stays down at
 * its stitches.
 */

import { meshSheet, pointInPolygon } from '@atelier/geometry'
import { BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import type { PieceFace, PiecePlacement3D, Point } from '../cad/cad-types'
import { liftOf, onCarrier, type Stack } from '../fit/contents'
import type { Lying, Pocket } from '../fit/pockets'
import type { ClosingReport } from '../fit/room'
import type { PieceMeshData } from './piece-mesh-data'
import { shapedPlacement } from './shaped-placement'

export type FilledPockets = {
  pockets: readonly Pocket[]
  stacks: readonly Stack[]
  /** Pieces sewn down that hold nothing themselves. What goes on under one from a pocket lifts it too. */
  loose?: readonly Lying[]
  heightsMm: ReadonlyMap<string, number>
  closing: Pick<ClosingReport, 'verdict'>
}

/** Where a flat point of the carrying leather is in the assembly, in mm, some way above its middle. */
export type OnLeather = (pieceId: string, point: Point, heightMm: number) => Vector3 | null

const SHEETS_SHOWN = 14
/** A plastic card is about as stiff as so many separate layers of leather. */
const CARD_AS_LAYERS = 15
const outward = (side: PieceFace) => (side === 'front' ? 1 : -1)

/** Whether a pocket's leather has its front the way the leather under it has: 1, or -1 where it is turned over. */
function facingOf({ onto }: Lying) {
  const [o, a, b] = [onto({ x: 0, y: 0 }), onto({ x: 1, y: 0 }), onto({ x: 0, y: 1 })]
  return Math.sign((a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x))
}

/**
 * Follow the leather, and go straight on where a thing sticks out past its edge.
 * Nothing is drawn out there, so its last few millimetres say which way that is.
 */
export function beyondEdge({ outer }: Pick<PieceMeshData, 'outer'>, place: (point: Point, heightMm: number) => Vector3) {
  return (point: Point, heightMm: number) => {
    if (pointInPolygon(point, outer)) return place(point, heightMm)
    let edge = { point: outer[0], off: Infinity }
    outer.forEach((a, index) => {
      const b = outer[(index + 1) % outer.length]
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const length = dx * dx + dy * dy
      const t = length > 0 ? Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length)) : 0
      const near = { x: a.x + dx * t, y: a.y + dy * t }
      const off = Math.hypot(point.x - near.x, point.y - near.y)
      if (off < edge.off) edge = { point: near, off }
    })
    if (edge.off < 1e-6) return place(point, heightMm)
    const way = { x: (point.x - edge.point.x) / edge.off, y: (point.y - edge.point.y) / edge.off }
    const inside = (mm: number) => place({ x: edge.point.x - way.x * mm, y: edge.point.y - way.y * mm }, heightMm)
    const [near, far] = [inside(0.05), inside(1.05)]
    return near.clone().addScaledVector(near.clone().sub(far), edge.off + 0.05)
  }
}

/** How far what is in the pocket of a piece lifts that piece, by place on it. */
export function liftWithin(filled: FilledPockets, pieceId: string): (point: Point) => number {
  const pocket = filled.pockets.find((entry) => entry.pieceId === pieceId)
  const lifts = filled.stacks.filter((stack) => stack.pocket === pocket).map(liftOf)
  return (point) => (pocket ? lifts.reduce((sum, liftAt) => sum + liftAt(pocket.onto(point)), 0) : 0)
}

/** Placements for the leather above what is in the pockets, lifted off it. */
export function liftedPlacements(filled: FilledPockets, meshes: ReadonlyMap<string, PieceMeshData>, onLeather: OnLeather): PiecePlacement3D[] {
  const covers: readonly Lying[] = [...filled.pockets, ...(filled.loose ?? [])]
  const heightOf = ({ id }: Pick<Lying, 'id'>) => filled.heightsMm.get(id) ?? 0
  const liftsUnder = new Map(covers.map((pocket) => [pocket.id, filled.stacks.filter(({ pocket: other }) =>
    other.ontoPieceId === pocket.ontoPieceId && other.side === pocket.side && heightOf(other) <= heightOf(pocket) + 1e-6).map(liftOf)]))
  /** How far a lining is pushed up, towards its own front, and with it all that is sewn to it. */
  const raised = (pieceId: string, point: Point, depth = 0): number => {
    const lining = covers.find((pocket) => pocket.pieceId === pieceId)
    if (!lining || depth > 8) return 0
    const on = lining.onto(point)
    const lift = outward(lining.side) * liftsUnder.get(lining.id)!.reduce((sum, liftAt) => sum + liftAt(on), 0)
    return facingOf(lining) * (lift + raised(lining.ontoPieceId, on, depth + 1))
  }
  const isRaised = (pieceId: string, depth = 0): boolean => {
    const lining = covers.find((pocket) => pocket.pieceId === pieceId)
    return lining !== undefined && depth <= 8 && (liftsUnder.get(lining.id)!.length > 0 || isRaised(lining.ontoPieceId, depth + 1))
  }
  return covers.flatMap((pocket) => {
    const mesh = meshes.get(pocket.pieceId)
    const height = heightOf(pocket)
    const lifts = liftsUnder.get(pocket.id)!
    if (!mesh || (lifts.length === 0 && !isRaised(pocket.ontoPieceId))) return []
    const { rest, triangles } = meshSheet({ outer: mesh.outer, holes: mesh.holes, spacing: Math.max(2.5, Math.min(mesh.bounds.width, mesh.bounds.height) / 14) })
    const spots = Array.from({ length: rest.length / 2 }, (_, index) => pocket.onto({ x: rest[index * 2], y: rest[index * 2 + 1] }))
    // A piece that is no pocket may well have nothing under it.
    if (!filled.pockets.some(({ id }) => id === pocket.id) && !isRaised(pocket.ontoPieceId) && !spots.some((on) => lifts.some((lift) => lift(on) > 0.01))) return []
    const positions = new Float64Array((rest.length / 2) * 3)
    for (let index = 0; index < rest.length / 2; index += 1) {
      const on = spots[index]
      const at = onLeather(pocket.ontoPieceId, on, outward(pocket.side) * (height + lifts.reduce((sum, lift) => sum + lift(on), 0)) + raised(pocket.ontoPieceId, on))
      if (!at) return []
      positions.set([at.x, at.y, at.z], index * 3)
    }
    const facingUp = triangles.map((_, index, all) => all[index - (index % 3) + (2 - (index % 3))])
    return [shapedPlacement(mesh, { rest, triangles: facingUp, positions })]
  })
}

/** Draw every stack. `world` turns assembly millimetres into the scene. */
export function addContents(group: Group, filled: FilledPockets, params: { onLeather: OnLeather; thicknessMm: number; scale: number; world: (at: Vector3) => Vector3 }) {
  const { onLeather, thicknessMm, scale, world } = params
  for (const stack of filled.stacks) {
    const { pocket, item } = stack
    const height = filled.heightsMm.get(pocket.id) ?? thicknessMm
    // What lies in the pockets below pushes this one up as well.
    const below = filled.pockets.filter((other) => other !== pocket && other.ontoPieceId === pocket.ontoPieceId && other.side === pocket.side && (filled.heightsMm.get(other.id) ?? 0) < height - 1e-6)
      .flatMap((other) => filled.stacks.filter((entry) => entry.pocket === other)).reduce((sum, entry) => sum + entry.thickMm, 0)
    const floorMm = height - thicknessMm / 2 + below + stack.baseMm
    const at = (inPocket: Point, up: number) => {
      const place = onLeather(pocket.ontoPieceId, onCarrier(pocket, inPocket), outward(pocket.side) * (floorMm + up))
      return place && world(place)
    }
    const holder = new Group()
    holder.name = `contents-${pocket.id}-${item.id}`
    if (stack.places) {
      const material = new MeshStandardMaterial({ color: item.color, metalness: 0.75, roughness: 0.35 })
      const shape = new CylinderGeometry((item.longMm / 2) * scale, (item.longMm / 2) * scale, item.thicknessMm * scale * 0.96, 40)
      for (const place of stack.places) {
        const [low, high] = [0, item.thicknessMm].map((up) => at(place.at, place.layer * item.thicknessMm + up))
        if (!low || !high) continue
        const coin = new Mesh(shape, material)
        coin.userData.stiff = true
        coin.position.copy(low).lerp(high, 0.5)
        coin.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), high.clone().sub(low).normalize()))
        holder.add(coin)
      }
    } else {
      const sheets = Math.min(SHEETS_SHOWN, stack.count * stack.fit.layers)
      const materials = [1, 0.86].map((shade) => {
        const material = new MeshStandardMaterial({ color: item.color, roughness: item.soft ? 0.9 : 0.45, side: DoubleSide })
        material.color.multiplyScalar(shade)
        return material
      })
      for (let sheet = 0; sheet < sheets; sheet += 1) {
        const [low, high] = [sheet, sheet + 0.94].map((step) => (stack.thickMm * step) / sheets)
        const geometry = slab(stack, low, high, at)
        if (!geometry) continue
        const drawn = new Mesh(geometry, materials[sheet % 2])
        // Cards stay flat and hold the leather flat with them. Paper goes along with it.
        if (!item.soft) drawn.userData.stiffAs = (CARD_AS_LAYERS * stack.count * stack.fit.layers) / sheets
        holder.add(drawn)
      }
    }
    group.add(holder)
  }
}

/** A thin sheet with its own thickness, bent the way its leather is. */
function slab({ from, to, item }: Stack, low: number, high: number, at: (point: Point, up: number) => Vector3 | null) {
  const [along, across] = [Math.max(2, Math.ceil((to.x - from.x) / 2)), 4]
  // A bill is paper all the way to its corners. Cards have round ones.
  const round = item.soft ? 0 : Math.min(3.2, (to.x - from.x) / 4)
  const corners: Vector3[] = []
  for (const up of [low, high]) {
    for (let i = 0; i <= along; i += 1) {
      const x = from.x + ((to.x - from.x) * i) / along
      const near = Math.min(x - from.x, to.x - x)
      const pinch = near < round ? round - Math.sqrt(Math.max(0, round * round - (round - near) ** 2)) : 0
      for (let j = 0; j <= across; j += 1) {
        const point = at({ x, y: from.y + pinch + ((to.y - from.y - 2 * pinch) * j) / across }, up)
        if (!point) return null
        corners.push(point)
      }
    }
  }
  const [row, layer] = [across + 1, (along + 1) * (across + 1)]
  const faces: number[] = []
  const quad = (a: number, b: number, c: number, d: number) => faces.push(a, b, c, a, c, d)
  for (let i = 0; i < along; i += 1) {
    for (let j = 0; j < across; j += 1) {
      const a = i * row + j
      quad(a, a + 1, a + row + 1, a + row)
      quad(layer + a, layer + a + row, layer + a + row + 1, layer + a + 1)
    }
    for (const j of [0, across]) quad(i * row + j, (i + 1) * row + j, layer + (i + 1) * row + j, layer + i * row + j)
  }
  for (const i of [0, along]) for (let j = 0; j < across; j += 1) quad(i * row + j, i * row + j + 1, layer + i * row + j + 1, layer + i * row + j)
  // Every face gets its own corners, so that the edges stay sharp.
  const positions = new Float32Array(faces.length * 3)
  faces.forEach((corner, index) => positions.set([corners[corner].x, corners[corner].y, corners[corner].z], index * 3))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}
