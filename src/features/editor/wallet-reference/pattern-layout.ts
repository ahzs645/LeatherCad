import type { WalletSpec } from './spec'

/** From the edge of the pouch lid to the middle of its snap. */
export const pouchSnapInset = ({ seamInsetMm, snapDiameterMm }: WalletSpec) =>
  Math.max(12, seamInsetMm + snapDiameterMm / 2 + 1.5)

// The native opening tool treats two creases more than 45 mm apart as
// separate flaps. Leave room for rounding after translating the cuts.
const WIDEST_PAIR = 45 - 1e-9

// The lower leaf wraps the pouch, its return, the lining and the cards.
// The upper one then wraps that stack plus its own facing layers. Split
// excess ease equally between spines to keep the empty snap faces within
// 1 mm of each other without losing length from the cutting line.
function trifoldSpines(g: number, t: number, ease: number) {
  const inner = Math.max(g + 7 * t + ease, 10 * t)
  const extra = 3 * t + ease
  const transfer = Math.max(0, (extra - 2 * t - 1) / 2, inner + extra - WIDEST_PAIR)
  return { innerSpineMm: inner + transfer, outerSpineMm: inner + extra - transfer }
}

/** The coin leaf and its page lie on a lining of their own, over the back slip. */
function bookSpines(g: number, t: number, ease: number) {
  // Shut, the lining and the coin leaf lie between the flap and the lower leaf.
  // Extra room goes to both spines alike, so that the snap stays in reach. A little
  // squeeze in the stack brings its two faces within the millimetre the editor allows.
  const between = 3 * t - 0.1
  const innerSpineMm = Math.min(Math.max(g + 8 * t + ease, 15 * t), WIDEST_PAIR - between)
  return { innerSpineMm, outerSpineMm: innerSpineMm + between }
}

/**
 * Finished targets and a neutral-axis mock-up. The maker's loaded thickness
 * is not a hinge or a cutting dimension. Leave room for the empty leather
 * stack even if a very thick hide and a very small gusset are selected.
 */
export function walletDimensions(spec: WalletSpec) {
  const { heightMm: h, thicknessMm: t, gussetMm: g, seamInsetMm: s, foldAllowanceMm: ease } = spec
  const book = spec.design === 'book'
  const flapMm = Math.round(h * (book ? 62 / 80 : 41 / 75) * 10) / 10
  const snap = spec.snapDiameterMm / 2
  const studY = Math.max(12, s + snap + 4)
  const { innerSpineMm, outerSpineMm } = book ? bookSpines(g, t, ease) : trifoldSpines(g, t, ease)
  const centerY = flapMm + outerSpineMm
  const leafY = centerY + h + innerSpineMm
  // The book leaf ends below the coin lid. Keep the whole socket on it.
  const socketY = leafY + h - (flapMm - studY)
  const leafMm = book ? Math.round(Math.max(h * 0.62, socketY - leafY + snap + s + 3) * 10) / 10 : h - 7
  const openMm = leafY + leafMm
  // The stitched band that carries the stud along the edge of the flap.
  const bandMm = Math.max(21.5, studY + snap + 3.5)
  const pouchY = centerY + 4
  const pouchHeightMm = h - 10
  const pouchMouthY = pouchY + 7
  const pouchBaseY = pouchY + pouchHeightMm
  const pouchFloorY = pouchBaseY - s
  const baseSpineMm = 2 * t
  // Leave the coin socket a margin below the mouth, whatever the size of the snap.
  const lidMm = Math.round(Math.max(h * (book ? 0.34 : 40 / 75), book ? pouchSnapInset(spec) + snap + 10.5 : 0) * 10) / 10
  const lidSpineMm = (book ? 5 : 4) * t
  // Keep a full tool width and the thickness of the folded web outside each rail.
  const gussetWingMm = Math.max(2 * s + g / 2, s + 2 + 2 * t)
  const pageHingeX = spec.hand === 'right' ? 1 + s : spec.widthMm - 1 - s
  return {
    flapMm, studY, socketY, bandMm, outerSpineMm, centerY, innerSpineMm, leafY, leafMm, openMm,
    pouchY, pouchHeightMm, pouchMouthY, pouchFloorY, baseSpineMm, lidMm, lidSpineMm, gussetWingMm, pageHingeX, pouchBaseY,
  }
}

/**
 * (x, y) is the top left of a separate cut on the sheet. (u, v) is the
 * top left on the open shell, y down. depth runs towards the viewer from
 * the shell's middle plane. The two halves of each bellows are drawn flat.
 */
export type WalletPart = {
  name: string
  notes: string
  x: number
  y: number
  u: number
  v: number
  width: number
  height: number
  depth: number
  mirrorX?: boolean
  /** Cut from the second leather. */
  lining?: boolean
  /** Lies with its grain side away from the viewer. */
  grainBehind?: boolean
}

export type WalletLayout = Record<string, WalletPart>

/** Leave space between cuts for labels and for individually moving pieces. */
function pack(layout: WalletLayout) {
  const gap = 16
  const area = Object.values(layout).reduce((sum, p) => sum + (p.width + gap) * (p.height + gap), 0)
  const target = Math.max(layout.shell.height, Math.sqrt(area / 1.25))
  const columns: Array<{ x: number; width: number; y: number }> = []
  let right = 0
  for (const p of Object.values(layout).sort((a, b) => Number(b.width >= 40) - Number(a.width >= 40) || b.height - a.height)) {
    let column = columns.find((c) => c.width >= p.width && c.y + p.height <= target)
    if (!column) {
      column = { x: right, width: p.width, y: 0 }
      columns.push(column)
      right += p.width + gap
    }
    p.x = column.x
    p.y = column.y
    column.y += p.height + gap
  }
  return layout
}

/** The book's layers over the middle of the wrap, counted in gauges. */
export const BOOK = { slip: 1, lining: 2, pocket: 3, page: 4, leaf: 5 } as const

/** The back slip lies between the wrap and the lining. Its tab returns over the free edge. */
export function backSlip(spec: WalletSpec) {
  const { widthMm: w, heightMm: h, thicknessMm: t, seamInsetMm: s } = spec
  const { centerY } = walletDimensions(spec)
  // A card on its side, its stop seam and the free strip above it.
  const heightMm = 54 + s + 1.5
  // The two creases stand outside the edge, one gauge of leather each side of it.
  const creaseMm = [0.1, 0.1 + 2 * t] as const
  const tabMm = 2 * s + 5
  return {
    heightMm, creaseMm, topY: centerY + (h - heightMm) / 2,
    outsideMm: creaseMm[1] + tabMm, insideMm: w - 1,
    /** From the edge of the wrap to the row that holds both sides of the tab. */
    rowMm: s + 2.5,
  }
}

// Leave room beside the hidden ID lining for its own independent stitch row.
const bellowsEdge = (spec: WalletSpec) => spec.design === 'book' ? 3.5 : 1

export function patternLayout(spec: WalletSpec): WalletLayout {
  const { widthMm: w, heightMm: h, thicknessMm: t, seamInsetMm: s } = spec
  const { flapMm, centerY, openMm, bandMm, studY, pouchY, pouchHeightMm, pouchMouthY, pouchFloorY, baseSpineMm, lidMm, lidSpineMm, gussetWingMm } = walletDimensions(spec)
  const book = spec.design === 'book'
  const right = spec.hand === 'right'
  const parts: WalletLayout = {}
  const part = (id: string, name: string, notes: string, u: number, v: number, width: number, height: number, layers: number, mirrorX = false) => {
    parts[id] = { name, notes, u, v, width, height, depth: layers * t, x: 0, y: 0, ...(mirrorX ? { mirrorX } : {}) }
  }
  const inner = w - 2
  const opening = right ? 'right' : 'left'
  part('shell', 'Outer wrap', 'Crease the two spines on a paper mock-up. Check both snap pairs before piercing the leather.', 0, 0, w, openMm, 0)
  if (book) {
    part('lining', 'Full lining', `Set the stud through the end of this lining before sewing its band. Keep the ${opening} edge open for a flat note behind it.`, 1, 1, inner, openMm - 2, BOOK.lining)
    const slip = backSlip(spec)
    part('back-slip', 'Back tab and card slip', 'Crease the tab over the edge of the wrap and sew both sides of it in one row. The rest lies flat behind the lining and carries a card.', right ? w - slip.insideMm : -slip.outsideMm, slip.topY, slip.insideMm + slip.outsideMm, slip.heightMm, BOOK.slip)
    // The coin box stands on the page, so both of its rows have to be over it.
    const center = centerY + h / 2
    const reach = Math.max(center - pouchMouthY - s, pouchFloorY - s - 1 - center) + 2
    const pageHeight = Math.max(63, 57 + 2 * s, 2 * reach)
    const pageY = center - pageHeight / 2
    part('page', 'Turning page', `Sew it into the spine only. The ${opening} edge stays loose so that it turns between the notes.`, 1, pageY, inner, pageHeight, BOOK.page)
    const cardWidth = Math.min(86, inner - 7)
    part('page-pocket', 'Page card pocket', 'Sew the two short rows to the underside of the page. The spine closes the third side, and the curved mouth shows the edge of the cards.', right ? 1 : w - 1 - cardWidth, pageY, cardWidth, pageHeight, BOOK.pocket, true)
    const leafY = Math.max(bandMm - 4, studY + spec.snapDiameterMm / 2 + 1)
    part('bill-liner', 'Coin box leaf', `Sew the spine and the short corner below it. The ${opening} edge lifts like the page of a notebook.`, 1, leafY, inner, openMm - 1 - leafY, BOOK.leaf)
    for (const id of ['lining', 'back-slip', 'page', 'page-pocket']) parts[id].lining = true
  } else {
    part('flap-facing', 'Flap facing', 'Set the stud through this facing before sewing it to the wrap. Keep the outer surface unpierced.', 1, 1, inner, flapMm - 5, 1)
    const linerY = flapMm - 3
    part('bill-liner', 'Bill liner', `Keep the ${opening} edge open. Set the pouch and card work before closing the bill seam.`, 1, linerY, inner, openMm - 1 - linerY, 1)
    part('card-slip', 'Inner card slip', 'Leave the straight edge free for the two stacked cards. Test with cards before sewing.', 1, openMm - 52, inner, 51, 2)
    part('transit', 'Transit slip', 'Face out on the back. Bond the strip below the stop seam only.', 1, centerY + h - 58, inner, 57, -1, true)
    parts['flap-facing'].lining = parts['bill-liner'].lining = true
  }

  const back = book ? BOOK.leaf + 1 : 2
  const face = book ? BOOK.leaf + 5 : 5
  const edge = book ? 0.5 : 1
  const frontH = pouchHeightMm - (pouchMouthY - pouchY)
  part('pouch-back', 'Pouch back', 'Set the lid hinge first. Turn the lower tab up to form the floor.', 1, pouchY, inner, pouchHeightMm + baseSpineMm + 2 * s, back)
  part('pouch-front', book ? 'Coin box front' : 'Card pouch front', 'Set the socket first. Sew each bellows between this face and the back. Close the base last.', edge, pouchMouthY, w - 2 * edge, frontH, face)
  if (book) {
    part('id-lining', 'Hidden ID lining', 'Face the inside of the coin box. Cover the post and leave the thumb scoop free.', edge, pouchMouthY, w - 2 * edge, frontH, face - 1, true)
  }
  const tabMm = 2 * s + 3
  part('pouch-lid', 'Pouch lid', 'Crease the bridge and sew only the short anchor tab to the back. Leave the rounded end free.', 2, pouchY - lidMm - lidSpineMm, w - 4, lidMm + lidSpineMm + tabMm, back + 1)
  for (const side of ['left', 'right'] as const) {
    const width = 2 * gussetWingMm
    const rail = bellowsEdge(spec)
    part(`gusset-${side}`, side === 'left' ? 'Left bellows' : 'Right bellows', 'Crease the narrow center bridge into the pouch. The two outer edges join the back and front separately.', side === 'left' ? rail : w - rail - width, pouchMouthY, width, pouchFloorY - pouchMouthY, back + 1)
  }
  parts.shell.grainBehind = true
  if (book) parts['pouch-back'].grainBehind = true
  return pack(parts)
}

/** On the floor's returned tab the flat drawing runs the other way.
 * Measure the opening on the upright face between the two sewn rails.
 * Allow 0.6 mm for a hole and its thread at each wall, as in What fits.
 */
export function boxOpening(spec: WalletSpec) {
  const { pouchFloorY, pouchMouthY } = walletDimensions(spec)
  const rail = bellowsEdge(spec) + spec.seamInsetMm
  return { widthMm: spec.widthMm - 2 * (rail + 0.6), heightMm: pouchFloorY - pouchMouthY - 0.6 }
}

/** A trial article for checking clear rails. Used by the report and the viewer. */
export function boxFit(spec: WalletSpec) {
  const box = boxOpening(spec)
  const insert = spec.design === 'book'
    ? { label: '¥500 coin', widthMm: 26.5, heightMm: 26.5, thicknessMm: 1.81 }
    : { label: 'Sample card', widthMm: 90, heightMm: 50, thicknessMm: 0.35 }
  const clears = box.widthMm >= insert.widthMm + 1 && box.heightMm >= insert.heightMm && spec.gussetMm >= insert.thicknessMm
  return { ...box, insert, clears }
}
