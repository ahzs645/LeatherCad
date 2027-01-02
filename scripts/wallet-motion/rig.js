import * as T from 'three'
import { walletDefaults } from '../../src/features/editor/wallet-reference/spec'
import { walletMaterials } from '../../src/features/editor/wallet-reference/preview-materials'
import { atelier, blend, clamp, rad } from './surface.js'

// Visual hypotheses, deliberately separate from finished paper dimensions.
// A roll spans a finite neutral strip even when the leaf is entirely flat.
export const forms = {
  t: { top: 13, bottom: 9, lid: 5.3, topRun: 69, bottomRun: 77, spread: 32 },
  b: { top: 15, bottom: 11, lid: 6.2, topRun: 77, bottomRun: 81, spread: 61 },
}
export function palette(id) {
  const small = id === 't'
  const spec = walletDefaults(small ? 'trifold' : 'book')
  spec.leatherColor = small ? '#351922' : '#18191c'
  spec.threadColor = small ? '#76453e' : '#525054'
  // That clip shows one leather and steel snaps.
  spec.liningColor = spec.leatherColor
  spec.metal = 'nickel'
  const M = walletMaterials(spec, true)
  M.leather.roughness = small ? 0.48 : 0.52
  M.leather.normalScale.set(0.19, -0.19)
  M.nubuck = M.leather.clone()
  M.nubuck.roughness = 0.82
  M.nubuck.color.multiplyScalar(0.85)
  M.satin = M.leather.clone()
  M.satin.color.multiplyScalar(1.55)
  const paint = (color, roughness = 0.65, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  M.paper = paint('#c8b383')
  M.ink = paint('#77623a')
  M.cream = paint('#f5f2ea')
  M.gray = paint('#37393e')
  M.rose = paint('#995372')
  M.blue = paint('#1c4184')
  M.coin = paint('#b19d70', 0.41, 0.8)
  // Flaps reverse as they turn through the camera.
  for (const m of Object.values(M)) if (m?.isMaterial) m.side = T.DoubleSide
  return { spec, M }
}

export function roll(length, radius, degrees) {
  const arc = Math.min(length, Math.PI * radius)
  if (degrees === 0) return [length, 0, 0]
  const a = (degrees * rad * arc) / (Math.PI * radius),
    R = (radius * 180) / degrees
  return [Math.sin(a) * R + (length - arc) * Math.cos(a), (1 - Math.cos(a)) * R + (length - arc) * Math.sin(a), a]
}

// x points right, v runs down the wallet, z points out of the pocket.
// The sheet, rear pocket and inner lining use one continuous curved spine.
export function makeWallet(id, pose, colors, form = forms[id]) {
  const small = id === 't'
  const { M, spec } = colors
  const { widthMm: W, heightMm: H } = spec
  const { top: U, bottom: D, topRun: ut, bottomRun: dt, lid: R } = form
  const { upper, lower, lid, page, gap, lift, pull, turn, note, split } = pose
  const root = new T.Group()
  root.name = small ? 'Mini trifold' : 'Stra mini'
  const fixed = new T.Group()
  root.add(fixed)
  const { panel, stud, sew, mesh } = atelier(fixed, M, spec)
  const start = U - ut,
    stop = H - D + dt
  const V = (x, v, z) => new T.Vector3(x, H / 2 - v, z)
  function body(x, v, z) {
    const up = v < U
    const a = up ? U : H - D
    const sign = up ? -1 : 1
    const [run, dz, angle] = roll(Math.max(0, sign * (v - a)), up ? U : D, up ? upper : lower)
    const y = sign * (v - a) > 0 ? a + sign * (run - z * Math.sin(angle)) : v
    const warp = small ? 0 : clamp((page - 5) / 35)
    const flex = 0.8 * (1 - ((2 * x) / W) ** 2)
    return V(x, y + warp * (v - H / 2) * x * 0.0021, dz + (z - flex) * Math.cos(angle))
  }
  panel('One-piece outside wrap', body, 0, start, W, stop - start, {
    t: 1.8,
    r: spec.radiusMm,
    end: small ? 2 : 8,
    ny: 116,
    bulge: 0,
  })
  panel('Inner lining', body, 0, start + 0.6, W - 1, stop - start - 1.2, {
    r: spec.radiusMm,
    end: small ? 2 : 8,
    t: 0.6,
    z: 1.1,
    seam: small ? '' : 'tlrb',
    bulge: 0,
  })
  panel('Blind press stud facing', body, 0, start + 0.3, W - 0.8, 19, {
    r: spec.radiusMm - 1,
    end: 3,
    t: 0.85,
    z: 1.85,
    seam: 'tlr',
    back: false,
  })
  stud(body, start + (small ? 15 : 12), 2.51, true)
  // This seam follows the outside, across the rounded corners.
  panel('Outer flap', body, 0, start - 0.15, W + 0.1, ut - 18, {
    r: spec.radiusMm,
    end: 1,
    z: -1.14,
    t: 0.62,
    bulge: 0,
    seam: 'tlr',
    back: true,
  })
  panel('Return facing', body, 0, stop - (small ? 44 : 39), W - 0.7, small ? 44 : 39, {
    r: small ? 1 : 8,
    end: small ? 2 : 7,
    z: -1.25,
    t: 0.85,
    seam: '',
    back: true,
    bulge: 0,
  })
  stud(body, stop - (small ? 10 : 11), -1.94, false, -1)
  if (!small)
    for (const sign of [-1, 1]) {
      const trim = (x, v, z) => body(sign * (W / 2 - v), x + H / 2, z)
      panel('Short edge tab', trim, 0, 0.5, 54, 9, { r: 2, end: 4, t: 0.8, z: -1.4, seam: 't', back: true, bulge: 0 })
    }
  if (small) {
    const grip = pose.slotLift || 0
    // Two different cards sit behind the lip, and a third on the reverse.
    for (let i = 0; i < 2; i++) {
      panel(
        i ? 'Rose card' : 'Inner card',
        body,
        i ? 1 : 0,
        stop - 56 - grip - i * 0.2 - (i ? 0 : lift + 1.8),
        85.6,
        53.98,
        { r: 3.2, t: 0.72, z: 2 + i * 0.85, mat: i ? M.rose : M.cream, edge: M.cream, bulge: 0 },
      )
    }
    panel('Lower card lip', body, 0, stop - 44 - grip, W - 0.8, 44 + grip, {
      t: 1.15,
      z: 3.95,
      r: 1.4,
      end: 2,
      seam: 'lr',
    })
    const reverse = (x, v, z) => V(x, v, z - 1.4)
    panel('Transit card', reverse, 0, 10 - pull, 85.6, 54, {
      t: 0.78,
      z: -0.42,
      r: 3,
      mat: M.blue,
      edge: M.blue,
      bulge: 0,
    })
    panel('Quick access pocket', reverse, 0, 21, W - 1, 44, {
      r: 1,
      end: 3,
      z: -1.35,
      t: 1.15,
      seam: 'lr',
      back: true,
      bulge: -0.5,
    })
  } else {
    // The two staggered edges visible across the closed face.
    const margin = stop - 37.5
    panel('Stepped outer return', body, 0, margin, W - 0.15, stop - margin, {
      t: 0.6,
      z: -1.78,
      r: 8,
      end: 7,
      seam: 'tlrb',
      back: true,
      bulge: 0,
    })
    // Seat the socket on the exposed side of the extra layer.
    const socket = fixed.children.find((o) => o.name === 'Socket')
    socket.position.copy(body(0, stop - 11, -2.36))
    panel('Side slip', body, 4, 8, 84, 64, { r: 4, t: 0.8, z: 1.95 })
    panel('Side card', body, 7, 12, 78, 54, { r: 3, mat: M.cream, edge: M.cream, z: 2.95, t: 0.8 })
    panel('Side slip outer', body, -3, 7, 82, 66, { r: 3, t: 1.2, z: 3.95, seam: 'tb' })
  }
  // Divider turns around the *long* sewn edge. Its upper and lower ends
  // follow the flex of the cash compartment while they are being turned.
  const pivot = -W / 2 + (small ? 3 : 5.5)
  const theta = page * rad
  const base = small ? 2 : 5
  function leaf(x, v, z) {
    const dz = (x - pivot) * Math.sin(theta) + z * Math.cos(theta)
    const dx = (x - pivot) * Math.cos(theta) - z * Math.sin(theta)
    const p = body(pivot + dx, v, base)
    p.z += dz
    if (page > 0) {
      const falloff = clamp(page / 40) * clamp((x - pivot) / W)
      const bend = v < 5 ? 5 - v : Math.max(0, v - H + 5)
      p.x += Math.sin(theta) * bend * falloff * 0.11 - 5 * falloff * Math.sin(theta)
      p.y += (v < H / 2 ? -1 : 1) * bend * falloff * 0.045
    }
    return p
  }
  if (!small || split > 0) {
    const bounds = [start + 18, stop - 13]
    panel('Flexible note divider', leaf, 0, bounds[0], W - 6, bounds[1] - bounds[0], {
      t: 1.3,
      r: 6,
      end: 6,
      seam: 'tlrb',
      z: 0,
      ny: 88,
    })
  }
  if (small && split > 0) {
    const noteMap = (x, v, z) => body(x, v, 2 + Math.sin(theta) * (x + 43) * 0.49 + z)
    panel('Cash insert', noteMap, 0, -29, 74, 139, { mat: M.cream, edge: M.cream, r: 1, z: 1 })
  }
  if (!small && page > 12) {
    // Blank, stylised paper substitutes. No reconstruction of a banknote.
    const paper = (x, v, z) => {
      const f = clamp((x + 37) / 76)
      const flex = (1 - f) * 5 + Math.sin(Math.PI * f) * 3
      return body(x, v, z + 4.8 + flex)
    }
    const turning = (x, v, z) => {
      const f = clamp((x + 37) / 76),
        curl = Math.sin(f * Math.PI)
      const angle = theta * turn * 0.92
      const h = clamp(page / 48)
      const p = body(-37 + (x + 37) * Math.cos(angle) + curl * 6 * h, v, 5)
      p.z += (x + 37) * Math.sin(angle) + curl * 10 * h + z
      return p
    }
    function bill(map, z) {
      panel('Paper insert', map, 0, -38, 76, 156, { mat: M.paper, edge: M.paper, t: 0.21, z, r: 1, ny: 70, bulge: 0 })
      for (const x of [-33, 33])
        panel('Margin', map, x, -33, 0.75, 146, {
          mat: M.ink,
          edge: M.ink,
          t: 0.1,
          z: z + 0.22,
          r: 0,
          nx: 2,
          bulge: 0,
        })
      for (const y of [-25, 94])
        panel('Watermark', map, 0, y, 23, 17, { r: 8.5, z: z + 0.3, t: 0.14, mat: M.ink, edge: M.ink, bulge: 0 })
    }
    if (note > 0) bill(paper, 0.1)
    if (turn > 0.01 && page > 22) bill(turning, 0.65)
  }
  const chest = (x, v, z) => leaf(x, v, z + 1)
  const lip = small ? 11 : 9
  const floor = H - (small ? 9 : 8)
  const wide = W - (small ? 6 : 10)
  const deep = form.spread * gap
  const frontZ = small ? 8 : 9
  // Extend both side gussets and the floor as the box is pulled open.
  // The mouth moves further than the base of the coin tray.
  function surround(x, v, z) {
    const q = clamp((v - lip) / (floor - lip))
    return chest(x * (1 - 0.12 * gap * q), v + deep * (0.26 - 0.29 * q), frontZ + deep * (0.9 - 0.51 * q) + z)
  }
  for (const sign of [-1, 1]) {
    const side = (x, v, z) => {
      const f = (x + 10) / 20
      const crease = (1 - gap) * 5 * (1 - Math.abs(f * 2 - 1)) + gap * (sign > 0 ? 11.5 : 7.5) * Math.sin(Math.PI * f)
      const a = chest(sign * (wide * 0.5 - 1 - crease + z), v, 0)
      const p = a.lerp(surround(sign * (wide * 0.5 - 1 - crease + z), v, 0), f)
      p.y += gap * 13 * Math.sin(f * Math.PI) * clamp((floor - v) / (floor - lip))
      return p
    }
    panel('Fold-in side gusset', side, 0, lip, 20, floor - lip, {
      t: 0.94,
      r: 1.7,
      mat: gap > 0.1 ? M.satin : M.nubuck,
      bulge: 0,
    })
  }
  const baseFold = (x, v, z) => {
    const a = chest(x, floor + z, 0)
    return a.lerp(surround(x, floor + z, 0), v / 30)
  }
  panel('Coin tray floor', baseFold, 0, 0, wide - 2, 30, { t: 1, r: 0.6, mat: M.nubuck })
  if (small && pose.insert > 0.01) {
    panel('Front card', surround, 0, lip - pose.insert, 85.6, 54, {
      r: 3,
      z: -1.1,
      t: 0.75,
      mat: pose.frame >= 64 ? M.cream : M.gray,
      edge: M.cream,
      bulge: 0,
    })
  }
  if (!small && page > 0) {
    const strip = (x, v, z) => chest(x, v, z + 5)
    panel('Turning card', strip, 4, 11, 80, 54, { r: 3, z: 0.2, t: 1, mat: M.cream, edge: M.cream })
  }
  panel('Coin pocket', surround, 0, lip, wide, floor - lip, {
    r: 1,
    end: 3,
    t: 1.12,
    seam: small ? 'lr' : 'tlrb',
    mat: M.satin,
  })
  if (!small) {
    panel('Card in front slip', surround, 0, lip - 1.2 - lift, 79, 54, {
      t: 0.76,
      z: 1.27,
      r: 3.1,
      mat: M.cream,
      edge: M.cream,
      bulge: 0,
    })
    panel('Front slip', surround, 0, lip, wide - 0.2, floor - lip, { r: 1.4, end: 3, z: 2.3, t: 1.15, seam: 'tlrb' })
  } else {
    panel('Reinforcement', surround, 0, floor - 6, 21, 5.8, { t: 0.4, z: 0.73, r: 1, seam: 'b' })
  }
  stud(surround, lip + 15, small ? 1.05 : 3.36, false)
  const tip = small ? -35 : -38
  const cap = (x, v, z) => {
    const start = R + (small ? 5 : 3.7)
    const [run, dz, a] = roll(Math.max(0, start - v), R, lid)
    return chest(x, Math.max(start, v) - run + z * Math.sin(a), 1 + dz + z * Math.cos(a))
  }
  panel('Independent pocket lid', cap, 0, tip, wide + 0.35, R + 6 - tip, {
    r: small ? 11 : 8,
    end: 1,
    t: 1.3,
    seam: 'tlr',
    ny: 40,
  })
  panel('Lid reverse', cap, 0, tip + 0.2, wide - 0.1, R + 5.6 - tip, {
    z: -0.77,
    r: small ? 11 : 8,
    end: 1,
    t: 0.58,
    seam: 'tlr',
    back: true,
    ny: 40,
  })
  stud(cap, tip + (small ? 13 : 14), 1.12, true)
  if (!small && gap > 0.24) {
    const coins = [
      [-26, 17, 10.3],
      [-3, 20, 9.3],
      [10, 27, 10.8],
      [24, 23, 10.3],
      [-28, 21, 9.3],
    ]
    for (const [x, z, r] of coins.slice(0, pose.coins)) {
      const coin = mesh('Coin', new T.CylinderGeometry(r, r, 1.5, 40), M.coin)
      const scatter = clamp((pose.frame - 149) / 7)
      coin.position.copy(
        chest(blend(-17 + x * 0.17, x, scatter), floor - r - 1 - 0.07 * z - (1 - scatter) * (z - 12), 4 + z * gap),
      )
      coin.rotation.x = (68 - z * 0.86 + x * 0.48) * rad
      coin.rotation.z = x * 0.68 * rad
      const rim = mesh('Coin rim', new T.TorusGeometry(r - 1, 0.36, 6, 36), M.coin)
      coin.add(rim)
      rim.rotation.x = -Math.PI / 2
      rim.position.y = 0.76
      const ring = mesh('Coin rim', new T.TorusGeometry(r - 2, 0.18, 6, 36), M.coin)
      coin.add(ring)
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.77
      const stamp = mesh('Coin rim', new T.CylinderGeometry(r * 0.28, r * 0.31, 0.36, 12), M.coin)
      coin.add(stamp)
      stamp.position.y = 0.78
    }
  }
  sew()
  return root
}
