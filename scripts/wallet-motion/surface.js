// All measurements are in mm. A patch maps (right, down, towards camera)
// to a 3D position. Both faces, edge, hardware and seams share that map.
import * as T from 'three'
import { snapGeometry } from '../../src/features/editor/wallet-reference/preview-geometry'

export const rad = Math.PI / 180
export const clamp = (v) => Math.max(0, Math.min(1, v))
export const blend = (a, b, t) => a + (b - a) * t
const V = T.Vector3

// Rounded corners of a rectangular patch. Denser samples around the radii.
function rounded(u, v, width, length, topR, endR) {
  const r = v < 0.5 ? topR : endR
  const x = (u - 0.5) * width,
    y = v * length
  const dx = Math.max(0, Math.abs(x) - width / 2 + r),
    dy = Math.max(0, Math.abs(y - length / 2) - length / 2 + r)
  const k = dx * dy > 0 ? 1 - Math.max(dx, dy) / Math.hypot(dx, dy) : 0
  return [x - Math.sign(x) * dx * k, y - Math.sign(y - length / 2) * dy * k]
}

export function atelier(group, M, spec) {
  const points = []
  const mesh = (name, geo, mat) => {
    if (geo.attributes.position.array.some(Number.isNaN)) throw Error('Invalid geometry in ' + name)
    const obj = new T.Mesh(geo, mat)
    obj.name = name
    group.add(obj)
    return obj
  }
  function panel(name, map, x, y, w, h, opt = {}) {
    const {
      r = 2,
      end = r,
      t = 1.05,
      mat = M.leather,
      edge = M.edge,
      z = 0,
      nx = 24,
      ny = Math.max(14, Math.ceil(h / 2)),
      seam = '',
      inset = spec.seamInsetMm,
      back = false,
      bulge = 0.4,
    } = opt
    function position(u, v, offset, d) {
      const [a, b] = rounded(u, v, w - 2 * d, h - 2 * d, Math.max(0, r - d), Math.max(0, end - d))
      const near = Math.min((0.5 - Math.abs(u - 0.5)) * w, Math.min(v, 1 - v) * h)
      const pillow = bulge * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
      return map(x + a, y + b + d, z + offset * (0.5 + 0.5 * clamp((near + d) / 1.5)) + pillow)
    }
    const geo = new T.BufferGeometry()
    const pos = [],
      uv = [],
      indices = []
    const stride = nx + 1,
      count = (nx + 1) * (ny + 1)
    const steps = (n, i) => (0.5 * i) / n + 0.25 * (1 - Math.cos((Math.PI * i) / n))
    for (let face = 0; face < 2; face++) {
      for (let j = 0; j <= ny; j++) {
        for (let i = 0; i <= nx; i++) {
          const u = steps(nx, i),
            v = steps(ny, j)
          const point = position(u, v, face ? -t / 2 : t / 2, 0)
          pos.push(point.x, point.y, point.z)
          uv.push((u * w) / 62, 1 - (v * h) / 62)
          const a = j * stride + i + count * face,
            b = a + stride
          if (i < nx && j < ny) {
            if (face) indices.push(a, a + 1, b, b, a + 1, b + 1)
            else indices.push(a, b, a + 1, b, b + 1, a + 1)
          }
        }
      }
    }
    geo.addGroup(0, indices.length, 0)
    const rim = (a, b) => {
      const i = pos.length / 3
      for (const j of [a, b, a + count, b + count]) {
        pos.push(pos[3 * j], pos[3 * j + 1], pos[3 * j + 2])
        uv.push(0, 0)
      }
      indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
    }
    for (let i = 0; i < nx; i++) {
      rim(i, i + 1)
      rim(count - i - 1, count - i - 2)
    }
    for (let j = 0; j < ny; j++) {
      rim((j + 1) * stride, j * stride)
      rim(j * stride + nx, (j + 1) * stride + nx)
    }
    geo.addGroup(geo.groups[0].count, indices.length - geo.groups[0].count, 1)
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh(name, geo, [mat, edge])
    for (const dir of seam) {
      const horizontal = dir === 't' || dir === 'b'
      const n = Math.max(1, Math.round(((horizontal ? w : h) - 2 * inset) / spec.stitchPitchMm))
      const p = (f) =>
        position(
          horizontal ? f : Number(dir === 'r'),
          horizontal ? Number(dir === 'b') : f,
          (back ? -1 : 1) * (t * 0.5 + 0.1),
          inset,
        )
      for (let j = 0; j < n; j++) points.push([p((j + 0.08) / n), p((j + 0.9) / n)])
    }
  }
  function sew() {
    const data = []
    for (const [p, q] of points) {
      const line = q.clone().sub(p)
      const middle = p.clone().lerp(q, 0.5)
      const quaternion = new T.Quaternion().setFromUnitVectors(new V(1, 0, 0), line.clone().normalize())
      const mat = new T.Matrix4().compose(middle, quaternion, new V(line.length(), 0.55, 0.55))
      const corners = []
      for (let i = 0; i < 8; i++)
        corners.push(new V((i & 1) - 0.5, ((i >> 1) & 1) - 0.5, ((i >> 2) & 1) - 0.5).applyMatrix4(mat))
      for (const k of [
        0, 3, 1, 0, 2, 3, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
      ])
        data.push(...corners[k].toArray())
    }
    if (data.length) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(data, 3))
      g.computeVertexNormals()
      mesh('Thread', g, M.thread)
    }
  }
  function stud(map, y, z, positive, front = 1) {
    const at = map(0, y, z)
    const direction = map(0, y, z + front)
      .sub(at)
      .normalize()
    const obj = mesh(positive ? 'Stud' : 'Socket', snapGeometry(positive, spec.snapDiameterMm), M.nickel)
    obj.quaternion.setFromUnitVectors(new V(0, 1, 0), direction)
    obj.position.copy(at)
  }
  return { panel, sew, stud, mesh }
}
