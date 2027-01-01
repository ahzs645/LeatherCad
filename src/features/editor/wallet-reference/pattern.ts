import type { DocFile, FoldInstructionNode } from '../cad/cad-types'
import { createDefaultLineTypes, CUT_LINE_TYPE_ID } from '../cad/line-types'
import { DEFAULT_THREE_PREVIEW_SETTINGS } from '../editor-constants'
import { outline, patternDraft, roundedEnd, type Run } from './pattern-draft'
import { patternLayout, walletDimensions, type WalletLayout, type WalletPart } from './pattern-layout'
import type { WalletSpec } from './spec'

export { boxOpening, patternLayout, walletDimensions, type WalletLayout, type WalletPart } from './pattern-layout'

function border(id: string, { width: w, height: h }: WalletPart, spec: WalletSpec): Run {
  const radius = spec.radiusMm
  switch (id) {
    case 'shell': return outline(w, h, radius, spec.design === 'book' ? radius : 3)
    case 'socket-facing': return outline(w, h, radius - 1, radius - 1)
    case 'flap-facing': return outline(w, h, radius - 1, 2)
    case 'pouch-lid': return outline(w, h, Math.min(radius, 10), 2)
    case 'pouch-back': return outline(w, h, 2, 2)
    case 'pouch-front': return outline(w, h, 2, Math.min(radius, 8))
    case 'card-slip':
    case 'transit': return outline(w, h, 1, 2)
    case 'bill-liner': return outline(w, h, 1, spec.design === 'book' ? radius - 1 : 2)
    case 'id-lining':
      return [[0, 0], [w / 2 - 16, 0], [w / 2 + 16, 0, w / 2, 6], [w, 0], ...outline(w, h, 0, Math.min(radius, 8)).slice(2)]
    case 'page-pocket': return spec.hand === 'right'
      ? [[0, 0], [w - 16, 0], [w, 16], [w, h], [0, h]]
      : [[0, 16], [16, 0], [w, 0], [w, h], [0, h]]
    case 'page':
    case 'retainer-top':
    case 'retainer-bottom': return outline(w, h, 3, 3)
    default: return outline(w, h)
  }
}

type Draft = ReturnType<typeof patternDraft>

function wrap(draft: Draft, spec: WalletSpec, parts: WalletLayout) {
  const { widthMm: w, heightMm: h, seamInsetMm: s, radiusMm: radius } = spec
  const { flapMm, centerY, leafY, openMm } = walletDimensions(spec)
  const book = spec.design === 'book'
  const { sew, fold, snap } = draft
  // Split off the two outer leaves before the narrow spines. This keeps
  // the center stationary when the editor chooses the smaller side to move.
  fold('shell', 'outer-start', 'Wrap · flap edge', [0, flapMm], [w, flapMm], 'mountain')
  fold('shell', 'inner-end', 'Inside · lower leaf', [0, leafY], [w, leafY])
  fold('shell', 'outer-end', 'Wrap · back edge', [0, centerY], [w, centerY], 'mountain')
  fold('shell', 'inner-start', 'Inside · back edge', [0, centerY + h], [w, centerY + h])
  for (const pieceId of book ? ['flap-facing', 'socket-facing'] : ['flap-facing']) {
    const p = parts[pieceId]
    const top = pieceId === 'flap-facing'
    const leave = top ? s : Math.max(s, radius - 1)
    const track = roundedEnd(1 + s, w - 1 - s, p.v + s, p.v + p.height - leave, radius - 1 - s)
    sew(`${pieceId}-seam`, p.name, pieceId, 'shell', [track], { side: top ? 'front' : 'back' })
  }
  // Both ends are measured from their own hinge. The upper flap turns
  // down from the top of the closed wallet and the lower leaf turns up.
  const studY = Math.max(12, s + spec.snapDiameterMm / 2 + 4)
  const socketY = leafY + h - (flapMm - studY)
  snap('outer', 'flap-facing', studY, book ? 'socket-facing' : 'shell', socketY, book ? 'front' : 'back')

  const right = spec.hand === 'right'
  const width = 1 + s
  const bound = right ? width : w - width
  const free = w - bound
  const { v: top, height } = parts['bill-liner']
  const end = top + height - s
  if (book) {
    // One spine through three sheets, clear of the socket facing on the back.
    const page = parts.page
    const pageEnd = Math.min(page.v + page.height - s, parts['socket-facing'].v - 2)
    const bindLiner = sew('page-hinge', 'Long page hinge', 'page', 'shell', [[[bound, page.v + s], [bound, pageEnd]]])
    const band = parts['page-pocket']
    const from = right ? band.u + s : band.u + band.width - s
    const to = right ? band.u + band.width - s : band.u + s
    const y0 = band.v + s
    const y1 = band.v + band.height - s
    sew('band-seam', 'Two-card band', 'page-pocket', 'page', [
      [[to + (right ? -16 : 16), y0], [from, y0], [from, y1], [to, y1]],
    ])
    for (const id of ['retainer-top', 'retainer-bottom']) {
      const p = parts[id]
      const v = p.v + (id === 'retainer-top' ? s : p.height - s)
      sew(`${id}-seam`, p.name, id, 'shell', [[[p.u + s, v], [p.u + p.width - s, v]]])
    }
    bindLiner('bill-seam', 'Free bill sleeve', 'bill-liner')
  } else {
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
  const offset = Math.max(12, s + spec.snapDiameterMm / 2 + 1.5)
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
  wrap(draft, spec, parts)
  pouch(draft, spec, parts)
  const book = spec.design === 'book'
  const { openMm } = walletDimensions(spec)
  const dimensions = `${spec.widthMm} × ${spec.heightMm} mm closed target · ${Number(openMm.toFixed(2))} mm open wrap`
  return {
    version: 1, units: 'mm', documentName: book ? 'Book-fold wallet' : 'Mini trifold wallet',
    activeLayerId: draft.drawing.layers[0].id, activeLineTypeId: CUT_LINE_TYPE_ID, lineTypes: createDefaultLineTypes(),
    ...draft.drawing, seamConnections: [], piecePlacements3d: [], stitchThreadColor: spec.threadColor,
    projectMemo: [
      dimensions,
      `Reference study, ${spec.hand}-side bill access. Interior cuts, stack allowances and hardware positions are inferred.`,
      book ? 'Keep the two ends of the page flexible. Insert the ID lining before closing the coin pouch.' : 'Leave the transit mouth free. Check that the hold-up seam leaves enough card exposed.',
      'Make a full-size paper model. Trial the stack with the intended contents and leather before cutting. Verify post holes on scrap.',
      'Close the pouch first, lift the lower leaf, then wrap the upper flap. Check both snap pairs before piercing.',
    ].join('\n'),
    making: { holes: 'flat', threadEnds: 'inside', threadMm: Math.min(0.65, spec.stitchPitchMm / 6) },
    threePreviewSettings: {
      ...DEFAULT_THREE_PREVIEW_SETTINGS, mode: 'assembled', thicknessMm: spec.thicknessMm,
      leatherFolds: 'exact', usePhysicsRelaxation: false, showSeams: false, showStressOverlay: false,
      ...(book ? { drawnFor: 'japan' as const } : {}),
      foldTimeline: [
        step('close-pouch', 'Close the inner pouch', 'lid-start', 'lid-end'),
        step('lift-leaf', 'Lift the lower leaf', 'inner-start', 'inner-end'),
        step('wrap-flap', 'Wrap the outer flap', 'outer-start', 'outer-end'),
      ],
    },
  }
}
