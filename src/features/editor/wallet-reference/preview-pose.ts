/** All articulation settings are fractions. A GLB contains one pose, including any separation. */
export type WalletPose = { open: number; pocket: number; page: number; explode: number }

const clamp = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0

export function walletPose({ open = 1, pocket = 0, page = 0, explode = 0 }: Partial<WalletPose> = {}): WalletPose {
  // Release the outside snap, then lift the lower leaf, before reaching into the pouch.
  const opened = clamp(open)
  const available = clamp(opened * 10 - 9)
  return { open: opened, pocket: clamp(pocket) * available, page: clamp(page) * available, explode: clamp(explode) }
}

export type Section = { along: number; height: number; angle: number }
export type Spine = { cuts: number[]; at: (distance: number, height: number) => Section }

/**
 * Side section of a strip with two parallel quarter turns. Positions refer to
 * the two creases in the *cut* pattern. Each bend consumes the same length at
 * every angle. Its straight ends have a common tangent with the next segment.
 * At full closure this places a mark at s over first + second - s, with the
 * centre planes exactly (second - first) apart. That preserves the registration
 * of the two snap halves while rounding the corners.
 */
export function spine(first: number, second: number, closure: number, radiusMm: number): Spine {
  const radius = Math.min((second - first) / 2, radiusMm)
  if (!(radius > 0)) throw new Error('Wallet creases must enclose a positive spine.')
  const arc = radius * Math.PI / 2
  const start = first + radius - arc
  const middle = second - first - 2 * radius
  const last = start + arc + middle
  const cuts = [start, last].flatMap((from) => Array.from({ length: 9 }, (_, i) => from + arc * i / 8))
  const turn = clamp(closure) * Math.PI / 2
  if (turn < 1e-7) return { cuts, at: (s, h) => ({ along: s, height: h, angle: 0 }) }
  const r = arc / turn
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const atLast = start + r * s + middle * c
  const heightLast = r * (1 - c) + middle * s
  return {
    cuts,
    at(distance, height) {
      if (distance <= start) return { along: distance, height, angle: 0 }
      if (distance < start + arc) {
        const angle = (distance - start) / r
        return { along: start + (r - height) * Math.sin(angle), height: r - (r - height) * Math.cos(angle), angle }
      }
      const before = distance < last
      const run = before ? distance - last : Math.max(0, distance - last - arc)
      const angle = turn + (before ? 0 : Math.min(turn, (distance - last) / r))
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      return {
        along: atLast + r * (sin - s) + run * cos - height * sin,
        height: heightLast + r * (c - cos) + run * sin + height * cos,
        angle,
      }
    },
  }
}
