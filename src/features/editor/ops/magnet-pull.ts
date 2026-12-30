/**
 * What is left of a magnet's pull once leather lies between. Makers measure on bare
 * steel; from the size of the magnet follows how fast that falls off with distance.
 * An estimate: glue, bent leather and halves that do not meet squarely all take more.
 *
 * Both faces of a magnet count as sheets of magnetic charge. Two round ones pull by
 * ∫ J1(kR)² e^(−kd) dk/k (Ravaud and others, 2010), and two oblong ones by the closed
 * form of Akoun and Yonnet (1984). Only the share is used, so the grade falls out.
 */

import type { HardwareMarker } from '../cad/cad-types'
import { partOf } from './hardware-parts'

/** The first Bessel function: by its series, and further out by its wave (Abramowitz and Stegun 9.4.4 and 9.4.6). */
function bessel1(x: number) {
  if (x < 3) {
    const y = (x / 3) ** 2
    return x * (0.5 + y * (-0.56249985 + y * (0.21093573 + y * (-0.03954289 + y * (0.00443319 + y * (-0.00031761 + y * 0.00001109))))))
  }
  const y = 3 / x
  const size = 0.79788456 + y * (0.00000156 + y * (0.01659667 + y * (0.00017105 + y * (-0.00249511 + y * (0.00113653 - y * 0.00020033)))))
  const turn = x - 2.35619449 + y * (0.12499612 + y * (0.0000565 + y * (-0.00637879 + y * (0.00074348 + y * (0.00079824 - y * 0.00029166)))))
  return (size * Math.cos(turn)) / Math.sqrt(x)
}

type Size = { lengthMm: number; widthMm: number; thicknessMm: number; boreMm?: number; isBar: boolean }

/** Pull between two like sheets of charge one above the other, but for a constant. */
function sheets(size: Size, apart: number) {
  if (size.isBar) {
    let sum = 0
    const z = Math.max(apart, 1e-6)
    const half = (side: number) => [[0, 2], [side, -1], [-side, -1]] as const
    for (const [u, across] of half(size.lengthMm)) for (const [v, along] of half(size.widthMm)) {
      const r = Math.hypot(u, v, z)
      sum += across * along * (-u * z * Math.log(r - u) - v * z * Math.log(r - v) + u * v * Math.atan((u * v) / (r * z)) - r * z)
    }
    return sum
  }
  const [outer, inner] = [size.lengthMm / 2, (size.boreMm ?? 0) / 2]
  const [most, steps] = [60 / outer, 1200]
  let sum = 0
  for (let step = 0; step < steps; step += 1) {
    const k = ((step + 0.5) * most) / steps
    const face = outer * bessel1(k * outer) - (inner > 0 ? inner * bessel1(k * inner) : 0)
    sum += (face * face * Math.exp(-k * apart)) / k
  }
  // The rest of the way, where J1² is a wave about 1/(πx).
  return sum * (most / steps) + (Math.exp(-most * apart) * (outer + inner)) / (Math.PI * most)
}

const pair = (size: Size, gapMm: number) => sheets(size, gapMm) - 2 * sheets(size, gapMm + size.thicknessMm) + sheets(size, gapMm + 2 * size.thicknessMm)

/** The share of its pull that two like magnets keep through a gap, or one on thick steel. */
export function pullShare(magnet: Pick<HardwareMarker, 'kind'> & Partial<HardwareMarker>, gapMm: number, onSteel = false): number {
  const { lengthMm, widthMm, thicknessMm } = partOf(magnet)
  const size: Size = { lengthMm, widthMm, thicknessMm, boreMm: magnet.boreMm, isBar: magnet.outline === 'bar' }
  // In steel a magnet meets its own mirror image, as far behind the surface as it is in front of it.
  return Math.min(1, Math.max(0, pair(size, onSteel ? 2 * gapMm : gapMm) / pair(size, 0)))
}

/** What two halves should pull through the leather between them, or null where the maker gives no pull on steel to go by. */
export function pullThrough(halves: readonly (Pick<HardwareMarker, 'kind'> & Partial<HardwareMarker>)[], leatherMm: number): { bareKgf: number; kgf: number } | null {
  const magnets = halves.filter(({ steel }) => !steel)
  // Two unlike magnets are held to what the weaker one does.
  const pulls = magnets.flatMap((magnet) => (magnet.product?.pullKgf ? [{ bareKgf: magnet.product.pullKgf, kgf: magnet.product.pullKgf * pullShare(magnet, leatherMm, magnets.length < halves.length) }] : []))
  return magnets.length > 0 && pulls.length === magnets.length ? pulls.reduce((weak, entry) => (entry.kgf < weak.kgf ? entry : weak)) : null
}
