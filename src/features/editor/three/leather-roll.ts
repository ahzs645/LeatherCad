/**
 * How a strip of leather lies when it is folded, seen from the side.
 *
 * Leather does not hinge. It rolls: the turn of a fold spreads over the leather
 * that is free to bend, pockets sewn on make it stiffer, the parts rest on what
 * lies under them, and a snap pulls the last bit down. The strip is a chain of
 * short lengths that cannot stretch, and the shape is the one with the least
 * strain that keeps clear of everything in between.
 *
 * Millimetres throughout. `s` runs along the strip, the other axis is up from its
 * front face. Turning left, to the front, is positive.
 */

export type RollFold = {
  /** Where along the strip. */
  at: number
  /** Radians when shut, positive to the front. */
  turn: number
  /** Which of the steps it moves with, in the order they close. */
  step: number
}

export type RollFastener = {
  /** The faces that meet: where along the strip, and how high above its middle. */
  a: { at: number; height: number }
  b: { at: number; height: number }
}

export type RollStrip = {
  start: number
  end: number
  /** Thickness of everything on each side of the strip's middle, its own half included, `spacing` apart. */
  spacing: number
  front: readonly number[]
  back: readonly number[]
  /** Layers of leather, which is what makes it stiff. Bills and coins are not. */
  layers: readonly number[]
  /** What is stiff in itself, such as cards and plates, as so many single layers of leather. */
  braces?: readonly number[]
  folds: readonly RollFold[]
  stepCount: number
  /** The part that stays put, somewhere between two folds. */
  still: number
  fasteners: readonly RollFastener[]
  /** More is in it than goes in: it shuts as far as that lets it, and nothing holds it there. */
  isOverfull?: boolean
  /** Stiff things that stick out past an end of the strip: from where on it, to where beyond, and how high above its middle. */
  bars?: readonly { from: number; to: number; heights: readonly number[] }[]
  /** From 0 for soft to 1 for firm. */
  temper?: number
}

/** The strip at any moment of closing, and how far it closes: 1, or less where something stops it. */
export type RollShapes = ((closed: number) => RollShape) & { reach: () => number }

export type RollShape = {
  /** Where the strip is `height` above its middle at `s`, and which way it runs there. */
  at: (s: number, height?: number) => { x: number; y: number; heading: number }
}

const LENGTH_MM = 1.5
/** Leather that has been folded for a while does not lie flat again. */
const MEMORY = 0.3
/** How hard each thing pulls, against leather that bends with a stiffness of about one. */
const [CONTACT, FASTEN, HAND, REST_HAND, PRESS, HOLD] = [2, 1, 60, 1, 0.002, 0.01]
/** Pressed this far into what is in it, it does not go on. Leather and paper give a little. */
const BLOCKED_MM = 1.5
/** Beyond this stiff is stiff. */
const MOST_BRACED = 60
const ROUNDS = 60
/** Next to a fold even the part that stays put gives a little. */
const STILL_FREE_MM = 8
const FRAMES_PER_STEP = 14

const eased = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

type Panel = { from: number; to: number; heading: number; height: number }

let latest: { strip: string; shapes: RollShapes } | null = null

/**
 * Every shape from open to shut, `closed` from 0 to 1. Worked out once, and read from then on:
 * also when the same piece is drawn again in another colour.
 */
export function rollStrip(strip: RollStrip): RollShapes {
  const asked = JSON.stringify(strip)
  if (latest?.strip !== asked) latest = { strip: asked, shapes: workOut(strip) }
  return latest.shapes
}

function workOut(strip: RollStrip): RollShapes {
  const length = strip.end - strip.start
  const count = Math.max(8, Math.round(length / LENGTH_MM))
  const step = length / count
  const middleOf = (index: number) => strip.start + (index + 0.5) * step
  const read = (values: readonly number[], s: number) => {
    const at = Math.min(values.length - 1, Math.max(0, (s - strip.start) / strip.spacing))
    const low = Math.floor(at)
    const high = Math.min(values.length - 1, low + 1)
    return values[low] + (values[high] - values[low]) * (at - low)
  }
  const [front, back, layers] = [strip.front, strip.back, strip.layers].map((values) => Array.from({ length: count }, (_, index) => read(values, middleOf(index))))
  const braces = strip.braces
  const braced = Array.from({ length: count }, (_, index) => (braces ? Math.min(MOST_BRACED, read(braces, middleOf(index))) : 0))
  const folds = [...strip.folds].sort((a, b) => a.at - b.at)
  const temper = strip.temper ?? 0.5
  const stiffness = layers.map((many, index) => Math.min(9, Math.max(1, many) ** 2) * (0.5 + temper) + braced[index])

  // The parts between the folds, and how each stands in the end if every fold were sharp.
  const edges = [strip.start, ...folds.map(({ at }) => at), strip.end]
  const stillPanel = Math.max(0, edges.findIndex((edge, index) => index < edges.length - 1 && strip.still >= edge && strip.still <= edges[index + 1]))
  const headings = edges.slice(1).map((_, index) => {
    const between = index >= stillPanel ? folds.slice(stillPanel, index) : folds.slice(index, stillPanel)
    return (index >= stillPanel ? 1 : -1) * between.reduce((sum, { turn }) => sum + turn, 0)
  })
  // A fold is a small bend, so leather folded right over lies above what it was folded onto.
  const rise = headings.slice(1).map((heading, index) => Math.sign(folds[index].turn) * (Math.cos(headings[index]) - Math.cos(heading)))
  const heights = headings.map(() => 0)
  const half = headings.map((heading, index) => (Math.sin(heading) * (edges[index + 1] - edges[index])) / 2)
  for (let index = stillPanel + 1; index < headings.length; index += 1) heights[index] = heights[index - 1] + half[index - 1] + rise[index - 1] + half[index]
  for (let index = stillPanel - 1; index >= 0; index -= 1) heights[index] = heights[index + 1] - half[index + 1] - rise[index] - half[index]
  const panels: Panel[] = headings.map((heading, index) => ({
    from: Math.round((edges[index] - strip.start) / step), to: Math.round((edges[index + 1] - strip.start) / step),
    heading, height: heights[index],
  }))
  const still = panels[stillPanel]
  // Folded all one way it lies on a table meanwhile, on the side nothing folds to.
  const table = folds.every(({ turn }) => turn >= 0) ? 1 : folds.every(({ turn }) => turn <= 0) ? -1 : 0
  const tableAt = Math.max(...(table > 0 ? back : front).slice(still.from, Math.max(still.from + 1, still.to)))
  const stillAt = Math.min(count - 1, Math.max(0, Math.floor((strip.still - strip.start) / step)))

  /** Lies flat on the others when it is shut: 1 with its front up, -1 with its back up, 0 for a spine. */
  const lies = panels.map(({ heading }) => (Math.abs(Math.cos(heading)) > 0.9 ? Math.sign(Math.cos(heading)) : 0))
  const pairs = panels.flatMap((lower, a) => panels.flatMap((upper, b) =>
    (a !== b && lies[a] !== 0 && lies[b] !== 0 && lower.height < upper.height - 0.5 ? [{ lower, upper, lowerUp: lies[a], upperUp: lies[b] }] : [])))
  const spines = panels.flatMap((panel, index) => (lies[index] === 0 && index > 0 && index < panels.length - 1
    ? [{ panel, beside: panels.filter((__, other) => lies[other] !== 0), inward: Math.sign(folds[index - 1].turn) }] : []))

  const headingAt = (shares: readonly number[], index: number) => {
    const between = index >= stillPanel ? folds.slice(stillPanel, index) : folds.slice(index, stillPanel)
    return (index >= stillPanel ? 1 : -1) * between.reduce((sum, { turn, step: moves }) => sum + turn * shares[moves], 0)
  }
  // What a fold remembers, spread over the leather around it.
  const memory = new Float64Array(count + 1)
  for (const { at, turn } of folds) {
    // Millimetres either way.
    const reach = 7
    const weights = Array.from({ length: count + 1 }, (_, joint) => Math.max(0, 1 - Math.abs(strip.start + joint * step - at) / reach))
    const total = weights.reduce((sum, weight) => sum + weight, 0) || 1
    weights.forEach((weight, joint) => { memory[joint] += (turn * MEMORY * weight) / total })
  }

  const x = new Float64Array(count + 1)
  const y = new Float64Array(count + 1)
  // Every contact query in a round reads the same segment directions and midpoints.
  // Keep these buffers private to the solve. Returned poses take their own copy.
  const cosines = new Float64Array(count)
  const sines = new Float64Array(count)
  const midX = new Float64Array(count)
  const midY = new Float64Array(count)
  const place = (angles: Float64Array) => {
    for (let index = 0; index < count; index += 1) {
      cosines[index] = Math.cos(angles[index])
      sines[index] = Math.sin(angles[index])
    }
    const from = strip.start + (stillAt + 0.5) * step
    x[stillAt] = from - (step / 2) * cosines[stillAt]
    y[stillAt] = -(step / 2) * sines[stillAt]
    for (let index = stillAt; index < count; index += 1) {
      x[index + 1] = x[index] + step * cosines[index]
      y[index + 1] = y[index] + step * sines[index]
    }
    for (let index = stillAt - 1; index >= 0; index -= 1) {
      x[index] = x[index + 1] - step * cosines[index]
      y[index] = y[index + 1] - step * sines[index]
    }
    for (let index = 0; index < count; index += 1) {
      midX[index] = (x[index] + x[index + 1]) / 2
      midY[index] = (y[index] + y[index + 1]) / 2
    }
  }

  const slope = new Float64Array(count)
  const matrix = new Float64Array(count * count)
  const first = new Int32Array(count)
  const row = new Float64Array(count)

  /** Adds how a point on length `index`, `height` off it, moves with every angle, seen along (ux, uy). */
  const addMotion = (index: number, height: number, ux: number, uy: number, sign: number) => {
    const swing = (at: number, size: number) => { row[at] += sign * size * (-sines[at] * ux + cosines[at] * uy) }
    if (index > stillAt) {
      swing(stillAt, step / 2)
      for (let at = stillAt + 1; at < index; at += 1) swing(at, step)
      swing(index, step / 2)
    } else if (index < stillAt) {
      swing(stillAt, -step / 2)
      for (let at = index + 1; at < stillAt; at += 1) swing(at, -step)
      swing(index, -step / 2)
    }
    row[index] += sign * height * (-cosines[index] * ux - sines[index] * uy)
  }
  const spring = (weight: number, off: number) => {
    let low = 0
    while (low < count && row[low] === 0) low += 1
    for (let a = low; a < count; a += 1) {
      if (row[a] === 0) continue
      slope[a] += weight * off * row[a]
      for (let b = low; b <= a; b += 1) matrix[a * count + b] += weight * row[a] * row[b]
    }
    row.fill(0)
  }

  const solve = (angles: Float64Array, shares: readonly number[]) => {
    const targets = panels.map((_, index) => headingAt(shares, index))
    const shut = strip.isOverfull ? 0 : Math.min(...shares)
    for (let round = 0; round < ROUNDS; round += 1) {
      place(angles)
      slope.fill(0)
      matrix.fill(0)
      for (let joint = 1; joint < count; joint += 1) {
        const weight = (stiffness[joint - 1] * stiffness[joint] * 2) / (stiffness[joint - 1] + stiffness[joint]) / step
        const off = angles[joint] - angles[joint - 1] - memory[joint]
        slope[joint] += weight * off
        slope[joint - 1] -= weight * off
        matrix[joint * count + joint] += weight
        matrix[(joint - 1) * count + joint - 1] += weight
        matrix[joint * count + joint - 1] -= weight
      }
      // Hands hold the parts at the angle they are at, and let go once it is shut.
      panels.forEach((panel, index) => {
        if (lies[index] === 0) return
        const isStill = panel === still
        const [from, to] = [panel.from, Math.max(panel.from + 1, panel.to)]
        const size = to - from
        const nearSpine = Math.max(1, Math.round(size * 0.35))
        for (let at = from; at < to; at += 1) {
          // The leather next to a fold is left to find its own way.
          const free = Math.min(index > 0 ? at - from : Infinity, index < panels.length - 1 ? to - 1 - at : Infinity) < (isStill ? Math.min(nearSpine, STILL_FREE_MM / step) : nearSpine)
          if (free) continue
          const weight = (isStill ? HAND * 400 : HAND + (REST_HAND - HAND) * eased(0.92, 1, shut)) / size
          slope[at] += weight * (angles[at] - targets[index])
          matrix[at * count + at] += weight
        }
        if (isStill) return
        const own = Math.min(...(index > stillPanel ? folds.slice(stillPanel, index) : folds.slice(index, stillPanel)).map(({ step: moves }) => shares[moves]))
        const press = PRESS * eased(0.85, 1, own) * Math.sign(panel.height || 1)
        if (press === 0) return
        for (let at = from; at < to; at += 3) {
          addMotion(at, 0, 0, 1, 1)
          for (let k = 0; k < count; k += 1) { slope[k] += press * 3 * step * row[k]; row[k] = 0 }
        }
      })
      if (table) {
        for (let index = 0; index < count; index += 1) {
          const height = cosines[index] * table > 0 ? -back[index] : front[index]
          const above = table * (midY[index] + cosines[index] * height) + tableAt
          if (above >= 0) continue
          addMotion(index, height, 0, table, 1)
          spring(CONTACT * step, above)
        }
      }
      const nearest = new Map<number, { gap: number; under: number; ux: number; uy: number }>()
      for (const { lower, upper, lowerUp, upperUp } of pairs) {
        for (let j = upper.from; j < upper.to; j += 1) {
          const under = upperUp > 0 ? -back[j] : front[j]
          const [mx, my] = [midX[j], midY[j]]
          const [px, py] = [mx - sines[j] * under, my + cosines[j] * under]
          let best = -1
          let bestOff = step * 0.75
          for (let i = lower.from; i < lower.to; i += 1) {
            const along = Math.abs((px - midX[i]) * cosines[i] + (py - midY[i]) * sines[i])
            if (along < bestOff) [best, bestOff] = [i, along]
          }
          if (best < 0) continue
          const [ux, uy] = [-sines[best] * lowerUp, cosines[best] * lowerUp]
          // Only where the two faces look at each other.
          if ((-sines[j] * ux + cosines[j] * uy) * upperUp < 0.75) continue
          const over = lowerUp > 0 ? front[best] : back[best]
          const [qx, qy] = [midX[best], midY[best]]
          const gap = (px - qx) * ux + (py - qy) * uy - over
          // The end of a part curls up where it turns into a fold: nothing is held down onto that.
          if (Math.abs(uy) > 0.97 && gap > 0 && gap < (nearest.get(j)?.gap ?? Infinity)) nearest.set(j, { gap, under, ux, uy })
          if (gap >= 0 || gap < -6) continue
          addMotion(j, under, ux, uy, 1)
          addMotion(best, 0, ux, uy, -1)
          spring(CONTACT * step, gap)
        }
      }
      // Once shut it is kept shut, by its outer half: thin leather would spring open again.
      panels.forEach((panel, index) => {
        if (panel === still || lies[index] === 0) return
        const isAfter = index > stillPanel
        const own = Math.min(...(isAfter ? folds.slice(stillPanel, index) : folds.slice(index, stillPanel)).map(({ step: moves }) => shares[moves]))
        const hold = HOLD * eased(0.88, 1, own)
        const middle = Math.round((panel.from + panel.to) / 2)
        if (hold === 0) return
        for (let j = isAfter ? middle : panel.from; j < (isAfter ? panel.to : middle); j += 2) {
          // Only what is on top is moved, or it would lift the end of what it lies on.
          const found = nearest.get(j)
          if (!found) continue
          addMotion(j, found.under, found.ux, found.uy, 1)
          spring(hold * 2 * step, found.gap)
        }
      })
      // A stack right up against a fold keeps the spine off it, and so does an edge that reaches into it.
      for (const { panel, beside, inward } of spines) {
        for (let i = panel.from; i < panel.to; i += 1) {
          const [ux, uy] = [-sines[i] * inward, cosines[i] * inward]
          const over = inward > 0 ? front[i] : back[i]
          const [qx, qy] = [midX[i], midY[i]]
          let [worst, best] = [0, -1]
          for (const other of beside) {
            for (let j = other.from; j < other.to; j += 1) {
              const high = inward > 0 ? front[j] : -back[j]
              const [mx, my] = [midX[j], midY[j]]
              const [px, py] = [mx - sines[j] * high, my + cosines[j] * high]
              if (Math.abs((px - qx) * cosines[i] + (py - qy) * sines[i]) > step * 0.75) continue
              const gap = (px - qx) * ux + (py - qy) * uy - over
              if (gap < worst && gap > -6) [worst, best] = [gap, j]
            }
          }
          if (best < 0) continue
          addMotion(best, inward > 0 ? front[best] : -back[best], ux, uy, 1)
          addMotion(i, 0, ux, uy, -1)
          spring(CONTACT * step, worst)
        }
      }
      const held = eased(0.86, 1, shut)
      if (held > 0) {
        for (const { a, b } of strip.fasteners) {
          const [i, j] = [a, b].map(({ at }) => Math.min(count - 1, Math.max(0, Math.floor((at - strip.start) / step))))
          const off = [
            midX[i] - sines[i] * a.height - midX[j] + sines[j] * b.height,
            midY[i] + cosines[i] * a.height - midY[j] - cosines[j] * b.height,
          ]
          for (const [axis, [ux, uy]] of [[1, 0], [0, 1]].entries()) {
            addMotion(i, a.height, ux, uy, 1)
            addMotion(j, b.height, ux, uy, -1)
            spring(FASTEN * held, off[axis])
          }
        }
      }
      const most = descend(matrix, slope, first)
      const share = Math.min(1, 0.12 / Math.max(most, 1e-9))
      for (let index = 0; index < count; index += 1) angles[index] -= slope[index] * share
      if (most < 2e-4) return
    }
  }

  /** How far any of it is inside any other, corners and all. */
  const pressedIn = (angles: Float64Array) => {
    place(angles)
    const apart = Math.ceil(14 / step)
    let deep = 0
    for (let i = 0; i < count; i += 1) {
      const [mx, my] = [midX[i], midY[i]]
      for (const height of [front[i], -back[i]]) {
        const [px, py] = [mx - sines[i] * height, my + cosines[i] * height]
        for (let j = 0; j < count; j += 1) {
          if (Math.abs(i - j) < apart) continue
          const [dx, dy] = [px - midX[j], py - midY[j]]
          const [c, s] = [cosines[j], sines[j]]
          if (Math.abs(dx * c + dy * s) > step / 2) continue
          const up = dy * c - dx * s
          deep = Math.max(deep, Math.min(front[j] - up, up + back[j]))
        }
      }
    }
    return deep
  }

  /** Whether anything that sticks out past an end goes through the leather. */
  const isPierced = (angles: Float64Array) => {
    place(angles)
    const apart = Math.ceil(14 / step)
    return (strip.bars ?? []).some(({ from, to, heights }) => {
      const isAfter = to > strip.end
      const end = isAfter ? count - 1 : 0
      const [c, s] = [cosines[end], sines[end]]
      const far = isAfter ? to - strip.end : from - strip.start
      const [ex, ey] = isAfter ? [x[count], y[count]] : [x[0], y[0]]
      return heights.some((height) => {
        const [ax, ay] = [ex - s * height, ey + c * height]
        const [bx, by] = [c * far, s * far]
        for (let j = 0; j < count; j += 1) {
          if (Math.abs(end - j) < apart) continue
          const [dx, dy] = [x[j + 1] - x[j], y[j + 1] - y[j]]
          const cross = bx * dy - by * dx
          if (Math.abs(cross) < 1e-9) continue
          const [qx, qy] = [x[j] - ax, y[j] - ay]
          const [t, u] = [(qx * dy - qy * dx) / cross, (qx * by - qy * bx) / cross]
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true
        }
        return false
      })
    })
  }

  const frames = strip.stepCount * FRAMES_PER_STEP
  const known: Float64Array[] = []
  let isBlocked = false
  const sharesAt = (frame: number) => Array.from({ length: strip.stepCount }, (_, index) => Math.min(1, Math.max(0, (frame / frames) * strip.stepCount - index)))
  const anglesAt = (frame: number) => {
    while (known.length <= frame) {
      const angles = known.length > 0 ? known[known.length - 1].slice() : new Float64Array(count)
      if (!isBlocked) solve(angles, sharesAt(known.length))
      if (strip.isOverfull && !isBlocked && known.length > 0) isBlocked = pressedIn(angles) > BLOCKED_MM || isPierced(angles)
      known.push(isBlocked ? known[known.length - 1] : angles)
    }
    return known[frame]
  }

  const reach = () => {
    if (!strip.isOverfull) return 1
    anglesAt(frames)
    const stopped = known.findIndex((angles, frame) => frame > 0 && angles === known[frame - 1])
    return stopped < 0 ? 1 : (stopped - 1) / frames
  }

  return Object.assign((closed: number): RollShape => {
    const at = Math.min(1, Math.max(0, closed)) * frames
    const low = Math.min(frames - 1, Math.floor(at))
    const [before, after] = [anglesAt(low), anglesAt(low + 1)]
    const angles = before.map((angle, index) => angle + (after[index] - angle) * (at - low))
    place(angles)
    const points = Array.from(x, (value, index) => [value, y[index]] as const)
    return {
      at: (s, height = 0) => {
        const along = (s - strip.start) / step
        const index = Math.min(count - 1, Math.max(0, Math.floor(along)))
        // The turn is spread over each length, so that light runs smoothly over the leather.
        const from = along - index - 0.5
        const other = Math.min(count - 1, Math.max(0, index + (from < 0 ? -1 : 1)))
        const heading = angles[index] + (angles[other] - angles[index]) * Math.min(0.5, Math.abs(from))
        const [px, py] = points[index]
        const off = (along - index) * step
        return {
          x: px + Math.cos(angles[index]) * off - Math.sin(heading) * height,
          y: py + Math.sin(angles[index]) * off + Math.cos(heading) * height,
          heading,
        }
      },
    }
  }, { reach })
}

/** Solves for the way down, in place, and says how far the furthest goes. */
function descend(matrix: Float64Array, slope: Float64Array, first: Int32Array) {
  const size = slope.length
  // A row that begins with zeros keeps that prefix during Cholesky factorization.
  // When there are few contacts, most rows only couple neighbouring joints.
  // Keep the original order of the remaining products, including dense rows.
  for (let a = 0; a < size; a += 1) {
    const row = a * size
    matrix[row + a] += 0.02
    let start = 0
    while (start < a && matrix[row + start] === 0) start += 1
    first[a] = start
    for (let b = start; b <= a; b += 1) {
      let sum = matrix[row + b]
      const other = b * size
      for (let k = Math.max(start, first[b]); k < b; k += 1) sum -= matrix[row + k] * matrix[other + k]
      matrix[row + b] = a === b ? Math.sqrt(Math.max(sum, 1e-9)) : sum / matrix[other + b]
    }
  }
  for (let a = 0; a < size; a += 1) {
    for (let k = first[a]; k < a; k += 1) slope[a] -= matrix[a * size + k] * slope[k]
    slope[a] /= matrix[a * size + a]
  }
  let most = 0
  for (let a = size - 1; a >= 0; a -= 1) {
    for (let k = a + 1; k < size; k += 1) slope[a] -= matrix[k * size + a] * slope[k]
    slope[a] /= matrix[a * size + a]
    most = Math.max(most, Math.abs(slope[a]))
  }
  return most
}
