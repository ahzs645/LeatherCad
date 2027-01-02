import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Vector2, Vector3 } from 'three'
import type { StitchHole } from '../cad/cad-types'
import { createPieceShape, type PieceMeshData } from '../three/piece-mesh'

type Axis = 'x' | 'z'
const EPS = 1e-5

/** Slice the *triangles*, not the outline. A fold can cross a hole, a notch or the radiused edge itself. */
function divide(poly: Vector3[], axis: Axis, plane: number) {
  const lower: Vector3[] = []
  const upper: Vector3[] = []
  let a = poly.at(-1)!
  for (const b of poly) {
    const s = a[axis] - plane
    const t = b[axis] - plane
    if ((s > EPS && t < -EPS) || (s < -EPS && t > EPS)) {
      const mid = a.clone().lerp(b, s / (s - t))
      lower.push(mid)
      upper.push(mid)
    }
    if (t <= EPS) lower.push(b)
    if (t >= -EPS) upper.push(b)
    a = b
  }
  return { lower, upper }
}

function subdivide(poly: Vector3[], axis: Axis, stations: number[], append: (points: Vector3[]) => void) {
  const min = Math.min(...poly.map((p) => p[axis]))
  const max = Math.max(...poly.map((p) => p[axis]))
  let rest = poly
  for (const station of stations) {
    if (station <= min + EPS) continue
    if (station >= max - EPS || rest.length < 3) break
    const { lower, upper } = divide(rest, axis, station)
    append(lower)
    rest = upper
  }
  append(rest)
}

/**
 * Mesh coordinates before assembly are (pattern x, height from the centre plane, pattern y), in mm.
 * Three's bevel is inset so that the outside of the rounded edge still lies on the cutting line.
 */
export function leatherGeometry(piece: PieceMeshData, gauge: number, axis: Axis, cuts: number[], across: number[] = [], grainBehind = false) {
  const bevel = Math.min(gauge * 0.3, 0.28)
  const flat = new ExtrudeGeometry(createPieceShape(piece, 1, 0, 0), {
    depth: gauge - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2,
  })
  flat.translate(0, 0, bevel - gauge / 2).rotateX(-Math.PI / 2)
  const original = flat.getAttribute('position')
  const stations = [...new Set(cuts)].sort((a, b) => a - b)
  const cross = [...new Set(across)].sort((a, b) => a - b)
  const points: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const mesh = new BufferGeometry()
  // Rejoin vertices at each station so the normals follow the curve across the hinge.
  // The caps come as one group. Give the flesh side a group of its own.
  const grain = grainBehind ? -1 : 1
  const faces = flat.groups.flatMap((group) => {
    if (group.materialIndex !== 0) return [{ ...group, side: 0 }]
    return [1, -1].map((side) => ({ ...group, materialIndex: side === grain ? 0 : 2, side }))
  })
  for (const group of faces) {
    const start = indices.length
    const shared = new Map<string, number>()
    function vertex(p: Vector3) {
      const key = [p.x, p.y, p.z].map((x) => Math.round(x / EPS)).join()
      const found = shared.get(key)
      if (found !== undefined) return found
      const id = points.length / 3
      shared.set(key, id)
      points.push(p.x, p.y, p.z)
      uvs.push(p.x / 24, p.z / 24)
      return id
    }
    function append(poly: Vector3[]) {
      if (poly.length < 3) return
      // Points in a row along an edge can leave a strip with no surface, and so no normal.
      const size = new Vector3()
      for (let i = 2; i < poly.length; i++) size.add(poly[i - 1].clone().sub(poly[0]).cross(poly[i].clone().sub(poly[0])))
      if (size.length() < 1e-4) return
      const a = vertex(poly[0])
      for (let i = 2; i < poly.length; i++) {
        const b = vertex(poly[i - 1])
        const c = vertex(poly[i])
        if (a !== b && a !== c && b !== c) indices.push(a, b, c)
      }
    }
    for (let i = group.start; i < group.start + group.count; i += 3) {
      const poly = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(original, i + k))
      if (group.side && Math.sign(poly[0].y) !== group.side) continue
      if (!cross.length) subdivide(poly, axis, stations, append)
      else subdivide(poly, axis, stations, (strip) => subdivide(strip, axis === 'x' ? 'z' : 'x', cross, append))
    }
    mesh.addGroup(start, indices.length - start, group.materialIndex)
  }
  flat.dispose()
  mesh.setAttribute('position', new Float32BufferAttribute(points, 3))
  mesh.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  mesh.setIndex(indices)
  return mesh
}

/** Two waxed thread runs, each stitch diving into the actual pair of consecutive punch marks. */
export function threadGeometry(holes: StitchHole[], gauge: number, pitch: number) {
  const chains = new Map<string, StitchHole[]>()
  for (const hole of holes) {
    const key = hole.chainId || hole.shapeId
    if (!chains.has(key)) chains.set(key, [])
    chains.get(key)!.push(hole)
  }
  const points: number[] = []
  const indices: number[] = []
  const radius = Math.min(pitch * 0.065, 0.24)
  const sides = 5
  const profile = Array.from({ length: sides }, (_, i) => {
    const a = i * 2 * Math.PI / sides
    return { across: radius * Math.cos(a), rise: radius * Math.sin(a) }
  })
  for (const chain of chains.values()) {
    chain.sort((a, b) => a.sequence - b.sequence)
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1].point
      const b = chain[i].point
      const length = Math.hypot(b.x - a.x, b.y - a.y)
      if (length < 0.2 || length > pitch * 1.8) continue
      const dx = (b.x - a.x) / length
      const dz = (b.y - a.y) / length
      for (const side of [1, -1]) {
        for (const t of [0, 0.18, 0.82, 1]) {
          const end = t === 0 || t === 1
          const h = (gauge / 2 + radius * (end ? -0.8 : 0.5)) * side
          const base = points.length / 3
          for (let j = 0; j < sides; j++) {
            const offset = profile[j].across + (t - 0.5) * side * 0.32
            points.push(a.x + dx * t * length - dz * offset, h + profile[j].rise, a.y + dz * t * length + dx * offset)
            if (t === 0) continue
            const p = base + j
            const q = base + (j + 1) % sides
            indices.push(p - sides, p, q - sides, q - sides, p, q)
          }
        }
      }
    }
  }
  if (!indices.length) return null
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(points, 3))
  mesh.setIndex(indices)
  return mesh
}

/** A rolled socket rim and a flanged press stud, both recessed into their layer. */
export function snapGeometry(stud: boolean, diameter: number) {
  const rim = [[0, -0.1], [0.88, -0.1], [0.96, 0], [1, 0.14], [0.98, 0.3], [0.9, 0.42], [0.78, 0.36]]
  const details = stud
    ? [[0.6, 0.32], [0.37, 0.35], [0.32, 0.55], [0.32, 0.94], [0.39, 1.08],
        [0.4, 1.32], [0.36, 1.5], [0.27, 1.63], [0.1, 1.72], [0, 1.73]]
    : [[0.7, 0.45], [0.65, 0.82], [0.6, 0.94], [0.51, 0.98], [0.44, 0.89],
        [0.43, 0.73], [0.48, 0.4], [0.4, 0.15], [0.32, 0.08], [0, 0.08]]
  // Paired profiles are seated 1 mm apart. The tip enters the socket
  // without protruding through the reverse of a thin facing.
  return new LatheGeometry([...rim, ...details].map(([r, h]) => new Vector2(r * diameter / 2, h * (stud ? 0.52 : 0.68))), 36)
}
