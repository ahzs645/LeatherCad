import type { Vector3 } from 'three'
import type { DocFile } from '../cad/cad-types'
import { NOTE_STOP_MM } from './pattern'
import { backSlip, BOOK, patternLayout, walletDimensions } from './pattern-layout'
import type { Seats } from './preview-inserts'
import { spine, walletPose, type WalletPose } from './preview-pose'
import type { WalletSpec } from './spec'

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const rise = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))

/** A sheet laid over the edge of another comes down to what is behind it within this much. */
const DRAPE_MM = 5

/**
 * Carry the same cut surface, punches and hardware together. The fold locations
 * come from the CAD file. Layer order and registration come from the shared
 * generator layout. This is a kinematic mock-up of an empty wallet.
 */
export function walletAssembly(doc: DocFile, spec: WalletSpec, state: Partial<WalletPose>, seats?: Seats) {
  const pose = walletPose(state)
  const layout = patternLayout(spec)
  const d = walletDimensions(spec)
  const { thicknessMm: t, widthMm: w, seamInsetMm: seam } = spec
  const book = spec.design === 'book'
  const horizontal = (id: string) => doc.foldLines
    .filter((f) => f.pieceId === id && Math.abs(f.start.y - f.end.y) < 0.01)
    .map((f) => f.start.y - layout[id].y + layout[id].v).sort((a, b) => a - b)
  const [a, b, c, e] = horizontal('shell')
  const [f, g] = horizontal('pouch-lid')
  const [floorStart, floorEnd] = horizontal('pouch-back')
  const floorTurn = spine(floorStart, floorEnd, 1, t * 0.75)
  const middle = (b + c) / 2
  const radius = (book ? 4.25 : 2.5) * t
  const outer = spine(-b, -a, 1 - clamp(pose.open * 2), radius)
  const inner = spine(c, e, 1 - clamp(pose.open * 2 - 1), radius)
  const lid = spine(-g, -f, 1 - 0.77 * clamp(pose.pocket * 1.5), t * 1.1)
  // The illustrated snap seats in 1 mm. A thinner bridge can only use the
  // space left between its surrounding sheets; no hardware size is inferred.
  const lidGap = Math.min(1, d.innerSpineMm - (book ? 14 : 9) * t)
  const lidAir = layout['pouch-lid'].depth + g - f - layout['pouch-front'].depth - t
  const floorDepth = layout[book ? 'id-lining' : 'pouch-front'].depth
  const floor = d.pouchFloorY
  const reach = floor - d.pouchMouthY
  const tilt = Math.asin(clamp((pose.pocket - 0.32) / 0.68) * spec.gussetMm / reach)
  const half = d.gussetWingMm
  const rounding = Math.min(t * 0.8, (half - seam) * 0.45)
  const direction = spec.hand === 'right' ? 1 : -1
  const hinge = d.pageHingeX
  const slip = backSlip(spec)
  const freeEdge = direction > 0 ? w : 0
  const tab = spine(...slip.creaseMm, 1, t)
  /** The turning sheets bend from the spine to the first row of the coin box. */
  const roll = 2 * seam + 2
  const foot = d.openMm - 1 - seam

  /** Layers under the lining and under the coin leaf. Both come down beside the page and the slip. */
  function under(id: string, v: number) {
    const over = (top: number, height: number) => clamp(1 - Math.max(top - v, v - top - height) / DRAPE_MM)
    const page = over(layout.page.v, layout.page.height)
    return id === 'bill-liner' ? 1 + 3 * page : over(slip.topY, slip.heightMm)
  }

  function part(id: string) {
    const p = layout[id]
    if (!p) throw new Error('Unknown wallet part ' + id)
    const gusset = id === 'gusset-left' || id === 'gusset-right'
    const box = id.startsWith('pouch-') || gusset || id === 'id-lining'
    const turning = id === 'bill-liner' || box
    const page = id === 'page' || id === 'page-pocket'
    const turn = !book ? 0 : Math.PI * (
      turning ? 0.62 * clamp(pose.page * 1.8) : page ? 0.54 * clamp((pose.page - 0.56) / 0.44) : 0
    )
    const pivot = (page ? BOOK.page : BOOK.leaf) * t
    const drapes = book && (id === 'lining' || id === 'bill-liner')
    const tabbed = id === 'back-slip'
    const lift = id === 'pouch-lid' ? layout['pouch-front'].depth / t + 1 : p.depth / t
    const cuts = gusset
      ? [seam, 2 * half - seam, ...Array.from({ length: 9 }, (_, i) => half + rounding * (i / 4 - 1))].map((x) => p.x + x)
      : (id === 'pouch-lid' ? [...lid.cuts.map((s) => -s), f - 4, f - 9]
        : id === 'pouch-back' ? floorTurn.cuts : [...outer.cuts.map((s) => -s), a - 5, a - 10, ...inner.cuts]).map((y) => p.y + y - p.v)
    // Stations across the sheet, where the spine, the tab or the drape needs them.
    const columns: number[] = []
    const flatX = (u: number) => p.x + (p.mirrorX ? p.width - u + p.u : u - p.u)
    if (book && (page || id === 'bill-liner')) {
      columns.push(...Array.from({ length: 9 }, (_, i) => flatX(hinge + direction * roll * i / 8)))
    }
    if (id === 'bill-liner' && book) {
      columns.push(...Array.from({ length: 28 }, (_, i) => flatX(hinge + direction * (roll + 3 + i * 3))))
      cuts.push(...Array.from({ length: 40 }, (_, i) => p.y + foot + seam - i * 2 - p.v))
    }
    if (drapes) {
      for (const [top, height] of [[slip.topY, slip.heightMm], [layout.page.v, layout.page.height]]) {
        for (const v of [top, top - DRAPE_MM, top + height, top + height + DRAPE_MM]) cuts.push(p.y + v - p.v)
      }
    }
    if (tabbed) columns.push(...tab.cuts.map((q) => flatX(freeEdge + direction * q)))

    const seat = seats?.byPiece.get(id)
    const paper = p.depth <= 0 || id === 'flap-facing' || id === 'lining' || tabbed ? seats?.paper : undefined
    const across = columns
    for (const pressure of [seat, paper]) {
      if (!pressure) continue
      across.push(...pressure.x.map((u) => p.x + (p.mirrorX ? p.width - u + p.u : u - p.u)))
      cuts.push(...pressure.y.map((v) => p.y + v - p.v))
    }

    function project(x: number, h: number, y: number, out: Vector3) {
      let u = p.u + (p.mirrorX ? p.width - (x - p.x) : x - p.x)
      let v = p.v + (y - p.y)
      // Apply a seat in flat part coordinates before rotating its hinge.
      let height = (drapes ? under(id, v) * t + t : p.depth) + (p.mirrorX ? -h : h)
      if (tabbed) {
        // Over the free edge and back along the outside of the wrap.
        const bend = tab.at(direction * (u - freeEdge), -h)
        u = freeEdge + direction * bend.along
        height = p.depth - bend.height
      }
      height += seat?.lift(u, v) ?? 0
      if (id === 'pouch-lid') {
        // Give the mating snap a little room between the faces of the closed lid.
        const bend = lid.at(-v, h - (lidGap - lidAir) * rise((f - v) / 9) * (1 - pose.pocket))
        v = -bend.along
        height = p.depth + bend.height
      } else if (id === 'pouch-back') {
        const bend = floorTurn.at(v, h)
        v = bend.along
        height = p.depth + bend.height
      } else if (id === 'pouch-front' || id === 'id-lining') {
        const fromFront = height - floorDepth
        height = floorDepth + (floor - v) * Math.sin(tilt) + fromFront * Math.cos(tilt)
        v = floor - (floor - v) * Math.cos(tilt) + fromFront * Math.sin(tilt)
      } else if (gusset) {
        // The pleat is deepest at the floor seam. Its two sewn edges follow
        // the stationary back and the moving front, even while the lip opens.
        const sign = id === 'gusset-left' ? 1 : -1
        const edge = sign > 0 ? p.u : p.u + p.width
        const along = sign * (u - edge)
        const dist = Math.min(along, 2 * half - along)
        const aperture = (floor - v) * Math.sin(tilt)
        const angle = Math.asin(aperture / (2 * (half - seam)))
        const projected = Math.max(0, dist - seam)
        if (dist <= half - rounding) {
          const back = along < half
          const lift = projected * Math.sin(angle)
          u = edge + sign * (dist + projected * (Math.cos(angle) - 1) - h * Math.sin(angle))
          height = p.depth + (back ? lift : t + aperture - lift) + (back ? h : -h) * Math.cos(angle)
        } else {
          const theta = Math.PI / 2 + (along - half) / rounding * (Math.PI / 2 - angle)
          const r = (t / 2 + rounding * Math.sin(angle)) / Math.cos(angle)
          const inset = seam + (half - seam - rounding) * Math.cos(angle) - r * Math.sin(angle)
          // Compress the inside very slightly at the crease. A zero radius
          // would collapse a whole line of vertices into a single point.
          const through = Math.max(0.04, r - h)
          u = edge + sign * (inset + through * Math.sin(theta))
          height = p.depth + (t + aperture) / 2 - through * Math.cos(theta)
        }
        v += (floor - v) * (1 - Math.cos(tilt)) * clamp((along - seam) / (2 * (half - seam)))
        u -= sign * pose.explode * 19
      }
      height += paper?.lift(u, v) ?? 0
      const away = direction * (u - hinge)
      if (turn && (box || away > 0)) {
        // The foot of the coin leaf is sewn a little way in. It curls up from that corner.
        const angle = id !== 'bill-liner' ? turn
          : turn * rise((away / (NOTE_STOP_MM + 4) + (foot - v) / 40 - 1))
        if (angle > 1e-5) {
          const bent = box ? angle : angle * clamp(away / roll)
          const r = roll / angle
          const rest = box ? away - roll : Math.max(0, away - roll)
          const dh = height - pivot
          u = hinge + direction * ((r - dh) * Math.sin(bent) + rest * Math.cos(bent))
          height = pivot + r - (r - dh) * Math.cos(bent) + rest * Math.sin(bent)
        }
      }
      // The box is secured to the central panel and has its own hinges.
      if (!box && v < middle) {
        if ((id === 'shell' || id === 'flap-facing' || id === 'lining') && v < a) {
          const air = b - a - (e - c) - 2 * t
          height -= Math.max(0, 1 - air) * rise((a - v) / 10) * clamp(1 - 2 * pose.open)
        }
        const bend = outer.at(-v, height)
        v = -bend.along
        height = bend.height
      } else if (!box) {
        const bend = inner.at(v, height)
        v = bend.along
        height = bend.height
      }
      return out.set(u - w / 2, height + pose.explode * lift * 10, v - middle)
    }
    return { axis: gusset ? 'x' as const : 'z' as const, cuts, across, project }
  }
  return { part, pose, lidGap }
}
