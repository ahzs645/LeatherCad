import type { DocFile, FoldInstructionNode } from '../cad/cad-types'
import { createDefaultLineTypes, CUT_LINE_TYPE_ID } from '../cad/line-types'
import { DEFAULT_THREE_PREVIEW_SETTINGS } from '../editor-constants'
import { outline, patternDraft, roundedEnd, type Run } from './pattern-draft'
import { backSlip, patternLayout, pouchSnapInset, walletDimensions, type WalletLayout, type WalletPart } from './pattern-layout'
import type { WalletSpec } from './spec'

export { boxOpening, patternLayout, walletDimensions, type WalletLayout, type WalletPart } from './pattern-layout'

const POCKET_MOUTH_MM = 9

/** Drawn as it lies on the open wallet. Pieces that lie face down are turned over on the sheet. */
function border(id: string, { width: w, height: h, mirrorX }: WalletPart, spec: WalletSpec): Run {
  const radius = spec.radiusMm
  const book = spec.design === 'book'
  switch (id) {
    case 'shell': return outline(w, h, radius, book ? radius : 3)
    case 'lining': return outline(w, h, radius - 1, radius - 1)
    case 'flap-facing': return outline(w, h, radius - 1, 2)
    case 'pouch-lid': return outline(w, h, Math.min(radius, 10), 2)
    case 'pouch-back': return outline(w, h, 2, 2)
    case 'pouch-front': return outline(w, h, 2, Math.min(radius, 8))
    case 'card-slip':
    case 'transit': return outline(w, h, 1, 2)
    case 'bill-liner': return book ? outline(w, h, radius - 1, radius - 1) : outline(w, h, 1, 2)
    case 'id-lining':
      return [[0, 0], [w / 2 - 16, 0], [w / 2 + 16, 0, w / 2, 6], [w, 0], ...outline(w, h, 0, Math.min(radius, 8)).slice(2)]
    case 'page-pocket': {
      const d = POCKET_MOUTH_MM
      // The mouth on the right of the cut, with the bound edge on the left.
      const mouth: Run = [[0, 0], [w, 0], [w - d, h, w - d, h * 0.55], [0, h]]
      return (spec.hand === 'right') !== Boolean(mirrorX) ? mouth
        : [[w, 0], [w, h], [d, h], [0, 0, d, h * 0.55]]
    }
    case 'back-slip': {
      const across = spec.hand === 'right' ? (x: number) => x : (x: number) => w - x
      // Square behind the lining, rounded on the back of the wallet.
      const run: Run = [[0, 0], [w - 4, 0], [w, 4, w - 1.17, 1.17], [w, h - 4], [w - 4, h, w - 1.17, h - 1.17], [0, h]]
      return run.map(([x, y, a, b]): Run[number] => [across(x), y, a === undefined ? a : across(a), b])
    }
    case 'page': return outline(w, h, 3, 3)
    default: return outline(w, h)
  }
}

/** How far along the foot the coin leaf is sewn. Notes rest on it; the rest of the leaf lifts. */
export const NOTE_STOP_MM = 28

type Draft = ReturnType<typeof patternDraft>

function creases(draft: Draft, spec: WalletSpec) {
  const { widthMm: w, heightMm: h } = spec
  const { flapMm, centerY, leafY } = walletDimensions(spec)
  const { fold } = draft
  // Split off the two outer leaves before the narrow spines. This keeps
  // the center stationary when the editor chooses the smaller side to move.
  fold('shell', 'outer-start', 'Wrap · flap edge', [0, flapMm], [w, flapMm], 'mountain')
  fold('shell', 'inner-end', 'Inside · lower leaf', [0, leafY], [w, leafY])
  fold('shell', 'outer-end', 'Wrap · back edge', [0, centerY], [w, centerY], 'mountain')
  fold('shell', 'inner-start', 'Inside · back edge', [0, centerY + h], [w, centerY + h])
}

/** Two leaves that turn about one sewn spine, on a lining that is open behind. */
function book(draft: Draft, spec: WalletSpec, parts: WalletLayout) {
  const { widthMm: w, seamInsetMm: s, radiusMm: radius, stitchPitchMm: pitch } = spec
  const { studY, socketY, bandMm, openMm } = walletDimensions(spec)
  const { sew, fold, snap } = draft
  const right = spec.hand === 'right'
  const side = right ? 1 : -1
  const bound = right ? 1 + s : w - 1 - s
  const free = w - bound
  const edge = right ? w : 0

  // The tab folds over the free edge. One row holds both of its sides to the wrap.
  const slip = backSlip(spec)
  const [crease, back] = slip.creaseMm.map((mm) => edge + side * mm)
  const ends = [slip.topY + s, slip.topY + slip.heightMm - s] as const
  // Drawn so that the tab is on the same side of its creases for either hand. That side moves.
  const [head, tail] = right ? [slip.topY + slip.heightMm, slip.topY] : [slip.topY, slip.topY + slip.heightMm]
  fold('back-slip', 'tab-back', 'Tab · back', [back, head], [back, tail], 'mountain')
  fold('back-slip', 'tab-edge', 'Tab · over the edge', [crease, head], [crease, tail], 'mountain')
  const seat = edge - side * slip.rowMm
  const over = crease + back - seat
  const closeTab = sew('tab-seat', 'Back tab · inside', 'back-slip', 'shell', [[[seat, ends[0]], [seat, ends[1]]]])
  closeTab('tab-seam', 'Back tab · outside', 'back-slip', {
    runs: [[[over, ends[0]], [over, ends[1]]]], side: 'back',
  })

  // The stud is set in a stitched band across the end of the flap.
  const top = 1 + s
  const tip = Math.max(0.1, radius - 1 - s)
  const foot = Math.max(0.1, Math.min(6, bandMm - top - tip - 1))
  const k = 1 - Math.SQRT1_2
  const band: Run = [
    [bound, bandMm], [free - side * foot, bandMm], [free, bandMm - foot, free - side * foot * k, bandMm - foot * k],
    [free, top + tip], [free - side * tip, top, free - side * tip * k, top + tip * k],
    [bound + side * tip, top], [bound, top + tip, bound + side * tip * k, top + tip * k],
  ]
  if (bandMm - pitch > top + tip + 1) band.push([bound, bandMm - pitch])
  sew('lining-band', 'Stud band', 'lining', 'shell', [band])
  snap('outer', 'lining', studY, 'shell', socketY, 'back')

  // One spine through all the sheets. The page needs only the middle of it and
  // the coin leaf also keeps the short corner at the foot, which holds the notes.
  const leaf = parts['bill-liner']
  const [from, to] = ends
  const low = openMm - 1 - s
  const corner = Math.max(0.1, radius - 1 - s)
  const spineTop = Math.max(leaf.v + Math.max(s, radius - 1), bandMm + pitch)
  const stop = bound + side * NOTE_STOP_MM
  const spine: Run[] = [
    [[bound, spineTop], [bound, from - pitch]],
    [[bound, from], [bound, to]],
    [[bound, to + pitch], [bound, low - corner], [bound + side * corner, low, bound + side * corner * k, low - corner * k], [stop, low]],
  ]
  const bind = sew('lining-spine', 'Spine · lining', 'lining', 'shell', spine)
  bind('slip-spine', 'Spine · card slip', 'back-slip', { only: [1] })
  sew('lining-foot', 'Foot of the lining', 'lining', 'shell', [[[stop + side * pitch, low], [bound + 0.8 * (free - bound), low]]])
  sew('slip-base', 'Card slip stop', 'lining', 'back-slip', [[[bound + side * pitch, ends[1]], [edge - side * 24, ends[1]]]])
  bind('pocket-spine', 'Spine · page pocket', 'page-pocket', { only: [1], faceDown: true })
  bind('page-hinge', 'Long page hinge', 'page', { only: [1] })

  // The spine is the third side of the card pocket.
  const pocket = parts['page-pocket']
  const near = bound + side * pitch
  const far = bound + side * (pocket.width - 2 * s)
  // On a tall wallet the page grows with the coin box. Keep the rows a card apart.
  const middle = pocket.v + pocket.height / 2
  const half = Math.max(63, 57 + 2 * s) / 2 - s
  sew('band-seam', 'Page card pocket', 'page-pocket', 'page', [
    [[far - side * 3, middle - half], [near, middle - half]],
    [[near, middle + half], [far - side * POCKET_MOUTH_MM, middle + half]],
  ], { side: 'back' })
  bind('bill-seam', 'Coin box leaf', 'bill-liner')
}

function miniTrifold(draft: Draft, spec: WalletSpec, parts: WalletLayout) {
  const { widthMm: w, seamInsetMm: s, radiusMm: radius } = spec
  const { openMm, studY, socketY } = walletDimensions(spec)
  const { sew, snap } = draft
  const facing = parts['flap-facing']
  sew('flap-facing-seam', facing.name, 'flap-facing', 'shell', [
    roundedEnd(1 + s, w - 1 - s, facing.v + s, facing.v + facing.height - s, radius - 1 - s),
  ])
  // Both ends are measured from their own hinge. The upper flap turns
  // down from the top of the closed wallet and the lower leaf turns up.
  snap('outer', 'flap-facing', studY, 'shell', socketY, 'back')

  const right = spec.hand === 'right'
  const width = 1 + s
  const bound = right ? width : w - width
  const free = w - bound
  const { v: top, height } = parts['bill-liner']
  const end = top + height - s
  // A long L rather than a closed end under the main flap. Long banknotes
  // can pass the top edge of the bill panel, as in the reference.
  sew('bill-seam', 'Side-access bills', 'bill-liner', 'shell', [[[bound, top + s], [bound, end]]])
  const start = bound + (right ? 1 : -1) * spec.stitchPitchMm
  sew('bill-base', 'Bill pocket stop', 'bill-liner', 'shell', [[[start, end], [free, end]]])
  const inset = 3.2 + s
  sew('card-seam', 'Stacked cards', 'card-slip', 'bill-liner', [
    roundedEnd(inset, w - inset, openMm - 2 * width, parts['card-slip'].v + s, 1),
  ])
  const rear = parts.transit
  sew('transit-seam', 'Transit card stop', 'transit', 'shell', [
    roundedEnd(inset, w - inset, rear.v + 44, rear.v + s, 1),
  ], { side: 'back' })
}

function pouch(draft: Draft, spec: WalletSpec, parts: WalletLayout) {
  const { widthMm: w, seamInsetMm: s } = spec
  const { pouchY, pouchMouthY, pouchFloorY, pouchBaseY, baseSpineMm, lidMm, lidSpineMm, gussetWingMm } = walletDimensions(spec)
  const { sew, fold, snap, stitch } = draft
  const baseInset = 3 * s + 3
  sew('back-seam', 'Mount pouch', 'pouch-back', 'bill-liner', [
    [[baseInset, pouchMouthY + s], [w - baseInset, pouchMouthY + s]],
    [[baseInset, pouchFloorY - s - 1], [w - baseInset, pouchFloorY - s - 1]],
  ])
  const lip = parts['pouch-lid']
  const hingeY = pouchY + s + 1.5
  sew('lid-seam', 'Lid anchor', 'pouch-lid', 'pouch-back', [[[2 + s, hingeY], [w - 2 - s, hingeY]]])
  const start = pouchY - lidSpineMm
  fold('pouch-lid', 'lid-end', 'Lid · hinge edge', [2, pouchY], [w - 2, pouchY])
  fold('pouch-lid', 'lid-start', 'Lid · cover edge', [2, start], [w - 2, start])
  stitch('pouch-lid', 'lid-border', roundedEnd(2 + s, w - 2 - s, lip.v + s, start - s, Math.min(spec.radiusMm, 10) - s))
  const lined = spec.design === 'book'
  // Attach both stationary wings before laying the front over them. The
  // native assembly follows this order and counts the intervening leather.
  const bellows = (['left', 'right'] as const).map((side) => {
    const id = `gusset-${side}`
    const part = parts[id]
    const railX = side === 'left' ? part.u + s : part.u + part.width - s
    const railTop = Math.max(pouchMouthY + s, lip.v + lip.height + 1.5)
    const rail: Run = [[railX, railTop], [railX, pouchFloorY - (lined ? 8 : 5)]]
    sew(`${id}-back`, `${part.name} · back`, id, 'pouch-back', [rail])
    // Two quarter turns give the folded web a finite thickness.
    const hinge = part.u + gussetWingMm
    const shift = (side === 'left' ? 1 : -1) * spec.thicknessMm / 2
    for (const leg of ['inner', 'outer']) {
      const x = hinge + (leg === 'inner' ? shift : -shift)
      fold(id, `${id}-${leg}`, `${part.name} · ${leg} fold`, [x, pouchMouthY], [x, pouchFloorY], side === 'left' ? 'mountain' : 'valley')
    }
    return { id, rail }
  })
  const innerFace = lined ? 'id-lining' : 'pouch-front'
  for (const { id, rail } of bellows) {
    sew(`${id}-front`, `${parts[id].name} · front`, innerFace, id, [rail], {
      side: 'back', faceDown: lined, mirrorWing: true,
    })
  }
  const turnAt = pouchBaseY + baseSpineMm
  fold('pouch-back', 'base-end', 'Floor · turn up', [1, turnAt], [w - 1, turnAt])
  fold('pouch-back', 'base-start', 'Floor · back', [1, pouchBaseY], [w - 1, pouchBaseY])
  const startOfBase = parts['gusset-left'].u + gussetWingMm + 1.5
  sew('box-bottom', 'Pouch base seam', innerFace, 'pouch-back', [
    [[startOfBase, pouchFloorY], [w - startOfBase, pouchFloorY]],
  ], { side: 'back', faceDown: lined, returnY: turnAt + s })
  if (lined) {
    const x = parts['id-lining'].u + s
    sew('id-seam', 'Lined ID slot', 'pouch-front', 'id-lining', [
      roundedEnd(x, w - x, pouchFloorY - 5, pouchMouthY + s, 0),
    ], { side: 'back' })
  }
  const offset = pouchSnapInset(spec)
  snap('pouch', 'pouch-lid', lip.v + offset, 'pouch-front', pouchY + lidMm - offset, 'front')
}

function step(id: string, label: string, ...foldIds: string[]): FoldInstructionNode {
  return { id, label, commands: foldIds.map((foldLineId) => ({ foldLineId, targetAngleDeg: 90, duration: 1 })) }
}

/** Build a native document. The result contains no bitmap, file path or source metadata. */
export function buildWalletPattern(spec: WalletSpec): DocFile {
  const parts = patternLayout(spec)
  const draft = patternDraft(parts, spec)
  for (const [id, part] of Object.entries(parts)) draft.cut(id, border(id, part, spec))
  creases(draft, spec)
  const isBook = spec.design === 'book'
  if (isBook) book(draft, spec, parts)
  else miniTrifold(draft, spec, parts)
  pouch(draft, spec, parts)
  const { openMm } = walletDimensions(spec)
  const dimensions = `${spec.widthMm} × ${spec.heightMm} mm closed target · ${Number(openMm.toFixed(2))} mm open wrap`
  return {
    version: 1, units: 'mm', documentName: isBook ? 'Book-fold wallet' : 'Mini trifold wallet',
    activeLayerId: draft.drawing.layers[0].id, activeLineTypeId: CUT_LINE_TYPE_ID, lineTypes: createDefaultLineTypes(),
    ...draft.drawing, leatherImageFills: draft.leathers(), seamConnections: [], piecePlacements3d: [], stitchThreadColor: spec.threadColor,
    projectMemo: [
      dimensions,
      `Reference study, ${spec.hand}-side bill access. Interior cuts, stack allowances and hardware positions are inferred.`,
      isBook ? 'Sew the back slip, the lining and the page before the coin leaf. Insert the ID lining before closing the coin pouch.' : 'Leave the transit mouth free. Check that the hold-up seam leaves enough card exposed.',
      'Make a full-size paper model. Trial the stack with the intended contents and leather before cutting. Verify post holes on scrap.',
      'Close the pouch first, lift the lower leaf, then wrap the upper flap. Check both snap pairs before piercing.',
    ].join('\n'),
    making: { holes: 'flat', threadEnds: 'inside', threadMm: Math.min(0.65, spec.stitchPitchMm / 6) },
    threePreviewSettings: {
      ...DEFAULT_THREE_PREVIEW_SETTINGS, mode: 'assembled', thicknessMm: spec.thicknessMm,
      leatherFolds: 'exact', usePhysicsRelaxation: false, showSeams: false, showStressOverlay: false,
      ...(isBook ? { drawnFor: 'japan' as const } : {}),
      foldTimeline: [
        step('close-pouch', 'Close the inner pouch', 'lid-start', 'lid-end'),
        step('lift-leaf', 'Lift the lower leaf', 'inner-start', 'inner-end'),
        step('wrap-flap', 'Wrap the outer flap', 'outer-start', 'outer-end'),
      ],
    },
  }
}
