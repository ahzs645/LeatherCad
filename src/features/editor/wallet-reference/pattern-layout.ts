import type { WalletSpec } from './spec'

/**
 * Finished targets and a neutral-axis mock-up. The maker's loaded thickness
 * is not a hinge or a cutting dimension. Leave room for the empty leather
 * stack even if a very thick hide and a very small gusset are selected.
 */
export function walletDimensions(spec: WalletSpec) {
  const { heightMm: h, thicknessMm: t, gussetMm: g, seamInsetMm: s, foldAllowanceMm: ease } = spec
  const book = spec.design === 'book'
  const flapMm = Math.round(h * (book ? 55 / 80 : 41 / 75) * 10) / 10
  // The lower leaf wraps the pouch, its return, the lining and the cards.
  // The upper one then wraps that stack plus two (or three) facing layers.
  // Split excess ease equally between spines to keep the empty snap faces
  // within 1 mm of each other without losing length from the cutting line.
  const inner = Math.max(g + 7 * t + ease, (book ? 14 : 10) * t)
  const extra = 3 * t + ease
  // At the heaviest book setting the two cover creases would be 45.5 mm
  // apart. The native opening tool treats pairs over 45 mm as separate flaps.
  const widestPair = 45 - 1e-9 // Leave room for rounding after translating the cuts.
  const transfer = Math.max(0, (extra - (book ? 3 : 2) * t - 1) / 2, inner + extra - widestPair)
  const innerSpineMm = inner + transfer
  const outerSpineMm = inner + extra - transfer
  const centerY = flapMm + outerSpineMm
  const leafY = centerY + h + innerSpineMm
  const leafMm = h - 7
  const openMm = leafY + leafMm
  const pouchY = centerY + 4
  const pouchHeightMm = h - 10
  const pouchMouthY = pouchY + 7
  const pouchBaseY = pouchY + pouchHeightMm
  const pouchFloorY = pouchBaseY - s
  const baseSpineMm = 2 * t
  const lidMm = Math.round(h * (book ? 0.46 : 40 / 75) * 10) / 10
  const lidSpineMm = (book ? 5 : 4) * t
  // Keep a full tool width and the thickness of the folded web outside each rail.
  const gussetWingMm = Math.max(2 * s + g / 2, s + 2 + 2 * t)
  const pageHingeX = spec.hand === 'right' ? 1 + s : spec.widthMm - 1 - s
  return {
    flapMm, outerSpineMm, centerY, innerSpineMm, leafY, leafMm, openMm,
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

// Leave room beside the hidden ID lining for its own independent stitch row.
const bellowsEdge = (spec: WalletSpec) => spec.design === 'book' ? 3.5 : 1

export function patternLayout(spec: WalletSpec): WalletLayout {
  const { widthMm: w, heightMm: h, thicknessMm: t, seamInsetMm: s } = spec
  const { flapMm, centerY, openMm, pouchY, pouchHeightMm, pouchMouthY, pouchFloorY, baseSpineMm, lidMm, lidSpineMm, gussetWingMm } = walletDimensions(spec)
  const book = spec.design === 'book'
  const right = spec.hand === 'right'
  const parts: WalletLayout = {}
  const part = (id: string, name: string, notes: string, u: number, v: number, width: number, height: number, layers: number, mirrorX = false) => {
    parts[id] = { name, notes, u, v, width, height, depth: layers * t, x: 0, y: 0, ...(mirrorX ? { mirrorX } : {}) }
  }
  const inner = w - 2
  const linerY = flapMm + (book ? 1 : -3)
  const linerLength = openMm - 1 - linerY
  const opening = right ? 'right' : 'left'
  part('shell', 'Outer wrap', 'Crease the two spines on a paper mock-up. Check both snap pairs before piercing the leather.', 0, 0, w, openMm, 0)
  part('flap-facing', 'Flap facing', 'Set the stud through this facing before sewing it to the wrap. Keep the outer surface unpierced.', 1, 1, inner, flapMm - (book ? 2 : 5), 1)
  part('bill-liner', 'Bill liner', `Keep the ${opening} edge open. Set the pouch and card work before closing the bill seam.`, 1, linerY, inner, linerLength, book ? 3 : 1)

  if (book) {
    const cardHeight = Math.max(63, 57 + 2 * s)
    const cardWidth = Math.min(81, inner - 9)
    const pageY = Math.max(linerY + 16, centerY + 3 * t)
    part('page', 'Turning divider', `Leave the ${opening} side loose so this leaf can turn, with clearance for the note ends.`, 1, pageY, inner, openMm - 17 - pageY, 1)
    part('page-pocket', 'Two-card band', 'Sew three sides only. The diagonal corner exposes the short edge of the cards.', right ? 4 : w - 4 - cardWidth, Math.max(pageY + 1, centerY + (h - cardHeight) / 2), cardWidth, cardHeight, 2)
    const stopWidth = Math.min(28, w / 4)
    const margin = Math.max(3, spec.radiusMm - 1)
    const stopX = right ? w - stopWidth - margin : margin
    part('retainer-top', 'Upper note stop', 'Catch the end of the notes under the loose edge without closing the page.', stopX, linerY + 1, stopWidth, 14, 1)
    part('retainer-bottom', 'Lower note stop', 'Leave the edge toward the notes open. Check the banknote width before sewing.', stopX, openMm - 16, stopWidth, 14, 1)
    const height = flapMm + 9
    part('socket-facing', 'Socket facing', 'Conceal the post against the reverse of the lower leaf. Keep the second rounded edge visible.', 1, openMm - 1 - height, inner, height, -1, true)
  } else {
    part('card-slip', 'Inner card slip', 'Leave the straight edge free for the two stacked cards. Test with cards before sewing.', 1, openMm - 52, inner, 51, 2)
    part('transit', 'Transit slip', 'Face out on the back. Bond the strip below the stop seam only.', 1, centerY + h - 58, inner, 57, -1, true)
  }

  const back = book ? 4 : 2
  const face = book ? 8 : 5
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
