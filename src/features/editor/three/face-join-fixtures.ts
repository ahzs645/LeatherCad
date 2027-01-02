/** Patterns whose pieces are joined face to face, as documents that open in the editor too. */

import pencilCase from '../../../../docs/fixtures/published-patterns/round-pencil-case.doc.json?raw'
import { withMirroredSingleRefs } from '../assembly/seam-spans'
import type {
  DocFile, FaceJoin, FaceLine, FaceSewing, FoldLine, HardwareKind, HardwareMarker, PatternPiece, PieceEdgeSpan, Point,
  SeamConnection, Shape,
} from '../cad/cad-types'
import { createDefaultLineTypes } from '../cad/line-types'
import { DEFAULT_THREE_PREVIEW_SETTINGS } from '../editor-constants'
import { parseImportedJsonDocument } from '../editor-json-import'
import { createDefaultPatternPiece } from '../ops/pattern-piece-ops'

type Pair = readonly [number, number]
/** A corner, or the middle of an arc to the next corner. */
type Step = Pair | { arc: Pair }

const LAYER = 'layer-1'
const at = ([x, y]: Pair): Point => ({ x, y })

function outline(id: string, name: string, steps: Step[]): { piece: PatternPiece; shapes: Shape[] } {
  const base = { layerId: LAYER, lineTypeId: 'type-cut' }
  const shapes: Shape[] = []
  steps.forEach((step, index) => {
    if ('arc' in step) return
    const next = steps[(index + 1) % steps.length]
    const shapeId = `${id}-${shapes.length}`
    if ('arc' in next) {
      const end = steps[(index + 2) % steps.length] as Pair
      shapes.push({ id: shapeId, type: 'arc', ...base, start: at(step), mid: at(next.arc), end: at(end) })
    } else {
      shapes.push({ id: shapeId, type: 'line', ...base, start: at(step), end: at(next) })
    }
  })
  return { piece: { ...createDefaultPatternPiece(shapes[0].id, LAYER, name), id }, shapes }
}
const rectangle = (id: string, name: string, x: number, y: number, width: number, height: number) =>
  outline(id, name, [[x, y], [x + width, y], [x + width, y + height], [x, y + height]])

const line = (id: string, start: Pair, end: Pair): Shape =>
  ({ id, type: 'line', layerId: LAYER, lineTypeId: 'type-stitch', start: at(start), end: at(end) })
const fold = (id: string, start: Pair, end: Pair, angleDeg = 0, direction: FoldLine['direction'] = 'valley'): FoldLine =>
  ({ id, name: id, start: at(start), end: at(end), angleDeg, maxAngleDeg: 180, direction })

type Fixing = {
  id: string
  kind?: HardwareKind
  piece: string
  at: Pair
  onto: string
  on: Pair
  side?: 'front' | 'back'
  faceDown?: boolean
  turnDeg?: number
}
export function fixing({ id, kind = 'rivet', piece, at: here, onto, on, side = 'front', faceDown, turnDeg }: Fixing) {
  const marker = (markerId: string, point: Pair): HardwareMarker =>
    ({ id: markerId, layerId: LAYER, point: at(point), kind, label: kind, holeDiameterMm: 3, spacingMm: 0, visible: true })
  const join: FaceJoin = {
    id, kind: 'fixing', pieceId: piece, ontoPieceId: onto, side, markerId: `${id}-a`, ontoMarkerId: `${id}-b`,
    ...(faceDown ? { faceDown } : {}), ...(turnDeg === undefined ? {} : { turnDeg }),
  }
  return { join, markers: [marker(`${id}-a`, here), marker(`${id}-b`, on)] }
}

const whole = (shapeId: string): FaceLine => ({ shapeId })
export const sewn = (id: string, piece: string, lines: Array<string | FaceLine>, onto: string, ontoLines: Array<string | FaceLine>, rest: Partial<FaceSewing> = {}): FaceSewing => ({
  id, kind: 'sewn', pieceId: piece, ontoPieceId: onto, side: 'front',
  lines: lines.map((entry) => (typeof entry === 'string' ? whole(entry) : entry)),
  ontoLines: ontoLines.map((entry) => (typeof entry === 'string' ? whole(entry) : entry)),
  ...rest,
})

/** A seam between whole edges, named by shape. A trailing minus runs against the drawing. */
function edgeSeam(id: string, from: [string, string], to: [string, string], reversed: boolean): SeamConnection {
  const span = ([pieceId, shapeId]: [string, string]): PieceEdgeSpan =>
    ({ pieceId, edgeIndex: Number(shapeId.slice(shapeId.lastIndexOf('-') + 1)), boundaryShapeId: shapeId, t0: 0, t1: 1 })
  const [a, b] = [span(from), span(to)]
  return withMirroredSingleRefs({ id, kind: 'sewn', from: a, to: b, reversed }, [a], [b])
}

function document(name: string, thicknessMm: number, parts: {
  outlines: Array<ReturnType<typeof outline>>
  lines?: Shape[]
  folds?: FoldLine[]
  seams?: SeamConnection[]
  fixings?: Array<ReturnType<typeof fixing>>
  sewings?: FaceSewing[]
}): DocFile {
  const { outlines, lines = [], folds = [], seams = [], fixings = [], sewings = [] } = parts
  return {
    version: 1,
    units: 'mm',
    documentName: name,
    layers: [{ id: LAYER, name: 'Pattern', visible: true, locked: false }],
    activeLayerId: LAYER,
    lineTypes: createDefaultLineTypes(),
    activeLineTypeId: 'type-cut',
    objects: [...outlines.flatMap(({ shapes }) => shapes), ...lines],
    foldLines: folds,
    stitchHoles: [],
    patternPieces: outlines.map(({ piece }) => piece),
    seamConnections: seams,
    hardwareMarkers: fixings.flatMap(({ markers }) => markers),
    faceJoins: [...sewings, ...fixings.map(({ join }) => join)],
    threePreviewSettings: { ...DEFAULT_THREE_PREVIEW_SETTINGS, mode: 'assembled', thicknessMm },
  }
}

const TOTE: Pair[] = [
  [0, 0], [210, 0], [210, 160], [170, 160], [170, 240], [210, 240],
  [210, 400], [0, 400], [0, 240], [40, 240], [40, 160], [0, 160],
]
const toteBody = {
  outline: outline('bag', 'Bag', TOTE),
  folds: [
    [40, 0, 40, 160], [40, 240, 40, 400], [170, 0, 170, 160], [170, 240, 170, 400], [40, 160, 170, 160], [40, 240, 170, 240],
  ].map(([x0, y0, x1, y1], index) => fold(`crease-${index}`, [x0, y0], [x1, y1], 0, 'mountain')),
  seams: [
    edgeSeam('right', ['bag', 'bag-1'], ['bag', 'bag-5'], true), edgeSeam('left', ['bag', 'bag-11'], ['bag', 'bag-7'], true),
  ],
}

/** A tote in one piece with a riveted handle on its front and another on its back. */
export function toteWithHandles(): DocFile {
  const handle = (id: string, x: number, low: number, high: number) => [
    fixing({ id: `${id}-1`, piece: id, at: [x + 8, 8], onto: 'bag', on: [75, low] }),
    fixing({ id: `${id}-2`, piece: id, at: [x + 8, 22], onto: 'bag', on: [75, high] }),
    fixing({ id: `${id}-3`, piece: id, at: [x + 8, 278], onto: 'bag', on: [135, high] }),
    fixing({ id: `${id}-4`, piece: id, at: [x + 8, 292], onto: 'bag', on: [135, low] }),
  ]
  return document('Tote with handles', 1.8, {
    outlines: [toteBody.outline, rectangle('front-handle', 'Front handle', 240, 0, 16, 300), rectangle('back-handle', 'Back handle', 270, 0, 16, 300)],
    folds: toteBody.folds,
    seams: toteBody.seams,
    fixings: [...handle('front-handle', 240, 34, 20), ...handle('back-handle', 270, 366, 380)],
  })
}

/** The same bag with one strap over the shoulder, from the one side to the other. */
export function toteWithShoulderStrap(): DocFile {
  return document('Tote with shoulder strap', 1.8, {
    outlines: [toteBody.outline, rectangle('strap', 'Strap', 240, 0, 20, 700)],
    folds: toteBody.folds,
    seams: toteBody.seams,
    fixings: [
      fixing({ id: 'left-low', piece: 'strap', at: [250, 8], onto: 'bag', on: [20, 40] }),
      fixing({ id: 'left-high', piece: 'strap', at: [250, 24], onto: 'bag', on: [20, 24] }),
      fixing({ id: 'right-high', piece: 'strap', at: [250, 676], onto: 'bag', on: [190, 24] }),
      fixing({ id: 'right-low', piece: 'strap', at: [250, 692], onto: 'bag', on: [190, 40] }),
    ],
  })
}

/** A pocket sewn along three sides to lines drawn on a flat panel. */
export function patchPocket(): DocFile {
  return document('Patch pocket', 1.5, {
    outlines: [rectangle('panel', 'Panel', 0, 0, 200, 150), rectangle('pocket', 'Pocket', 240, 0, 80, 70)],
    lines: [line('sew-right', [140, 50], [140, 120]), line('sew-low', [140, 120], [60, 120]), line('sew-left', [60, 120], [60, 50])],
    sewings: [sewn('patch', 'pocket', ['pocket-1', 'pocket-2', 'pocket-3'], 'panel', ['sew-left', 'sew-low', 'sew-right'])],
  })
}

/** A lining sewn round its edge over a patch that is there already. The patch lies under it, or beside it. */
export function linedPatch(beside = false): DocFile {
  const x = beside ? 166 : 80
  const row = (id: string, left: number, top: number, width: number, height: number) => [
    line(`${id}-0`, [left, top], [left + width, top]), line(`${id}-1`, [left + width, top], [left + width, top + height]),
    line(`${id}-2`, [left + width, top + height], [left, top + height]), line(`${id}-3`, [left, top + height], [left, top]),
  ]
  const sides = (id: string) => [0, 1, 2, 3].map((side) => `${id}-${side}`)
  return document('Lined patch', 2, {
    outlines: [rectangle('panel', 'Panel', 0, 0, 200, 120), rectangle('patch', 'Patch', 240, 0, 30, 60), rectangle('lining', 'Lining', 300, 0, 160, 100)],
    lines: [...row('on-patch', x, 30, 30, 60), ...row('on-lining', 4, 10, 160, 100)],
    sewings: [sewn('patch seam', 'patch', sides('patch'), 'panel', sides('on-patch')), sewn('lining seam', 'lining', sides('lining'), 'panel', sides('on-lining'))],
  })
}

/** A pouch folded once, with a tab riveted to its back that snaps on its front. */
export function pouchWithTab(tabLength = 90): DocFile {
  return document('Pouch with a tab', 1.5, {
    outlines: [rectangle('pouch', 'Pouch', 0, 0, 120, 200), rectangle('tab', 'Tab', 150, 0, 24, tabLength)],
    folds: [fold('bottom', [0, 100], [120, 100], 180, 'valley')],
    fixings: [
      fixing({ id: 'tab-1', piece: 'tab', at: [162, 8], onto: 'pouch', on: [60, 172] }),
      fixing({ id: 'tab-2', piece: 'tab', at: [162, 20], onto: 'pouch', on: [60, 184] }),
      fixing({ id: 'snap', kind: 'snap', piece: 'tab', at: [162, tabLength - 10], onto: 'pouch', on: [60, 28] }),
    ],
  })
}

/** The same pouch with the tab sewn on by its end, edge to edge, and only the snap on the face. */
export function pouchWithSewnTab(): DocFile {
  const tab = outline('tab', 'Tab', [[150, 0], [174, 0], [174, 70], [150, 70]])
  const pouch = outline('pouch', 'Pouch', [[0, 0], [120, 0], [120, 200], [72, 200], [48, 200], [0, 200]])
  return document('Pouch with a sewn tab', 1.5, {
    outlines: [pouch, tab],
    folds: [fold('bottom', [0, 100], [120, 100], 180, 'valley')],
    seams: [edgeSeam('tab end', ['tab', 'tab-0'], ['pouch', 'pouch-3'], true)],
    fixings: [fixing({ id: 'snap', kind: 'snap', piece: 'tab', at: [162, 60], onto: 'pouch', on: [60, 28] })],
  })
}

/** A pouch whose front is sewn to its back on three sides, with a flap over it and a tongue sewn to the end of the flap. */
export function pouchWithFlap(foldDeg = 90): DocFile {
  const back = outline('back', 'Back and flap', [[0, 0], [120, 0], [120, 60], [120, 150], [0, 150], [0, 60]])
  return document('Pouch with a flap', 1.5, {
    outlines: [back, rectangle('front', 'Front', 140, 60, 120, 90), rectangle('tongue', 'Tongue', 140, 0, 120, 20)],
    folds: [fold('flap', [0, 60], [120, 60], foldDeg)],
    seams: [
      edgeSeam('right', ['front', 'front-3'], ['back', 'back-2'], true), edgeSeam('low', ['front', 'front-2'], ['back', 'back-3'], true),
      edgeSeam('left', ['front', 'front-1'], ['back', 'back-4'], true), edgeSeam('tongue end', ['tongue', 'tongue-2'], ['back', 'back-0'], true),
    ],
  })
}

/**
 * The round pencil case with what its sample leaves loose: a strap round each end
 * and a stiffener under the edge of the flap. The holes in a strap lie further apart
 * than those in the case, because it runs round the outside.
 */
export function joinedPencilCase(): DocFile {
  const { doc } = parseImportedJsonDocument(pencilCase)
  const pieceByName = (name: string) => doc.patternPieces!.find((piece) => piece.name === name)!.id
  const body = pieceByName('Body')
  const thicknessMm = doc.threePreviewSettings?.thicknessMm ?? 1.8
  const stretch = 1 + thicknessMm / 27.5
  const strap = (name: string, x: number, on: number) => [45, 80, 115, 150].map((down, index) =>
    fixing({ id: `${name} ${index}`, piece: pieceByName(name), at: [x, 150 + index * 35 * stretch], onto: body, on: [on, down] }))
  const fixings = [...strap('Strap A', 227.5, 45), ...strap('Strap B', 257.5, 155)]
  const markers = fixings.flatMap(({ markers: pair }) => pair).map((marker) => ({ ...marker, layerId: doc.activeLayerId }))
  const support = (name: string, drawnAt: number, y: number) => {
    const own = doc.objects.find((shape) => shape.type === 'line' && shape.start.x === 222.5 && shape.start.y === drawnAt)!.id
    const target = { ...line(`${name} line`, [17.5, y], [182.5, y]), layerId: doc.activeLayerId }
    return { target, join: sewn(name, pieceByName(name), [own], body, [target.id], { side: 'back' }) }
  }
  const supports = [support('Support A', 82.5, 20), support('Support B', 97.5, 90)]
  return {
    ...doc,
    documentName: 'Round pencil case, joined',
    objects: [...doc.objects, ...supports.map(({ target }) => target)],
    hardwareMarkers: markers,
    faceJoins: [...supports.map(({ join }) => join), ...fixings.map(({ join }) => join)],
  }
}

/**
 * A compact wallet: one strip folded four times, so that its front panel and then
 * its flap lie over the back. A card pocket is sewn to the front panel by its two
 * sides, two more pieces are stacked inside the back, and the flap snaps to the
 * card pocket, which nothing but the folds can bring together.
 */
export function trifoldWallet(foldDeg = 0): DocFile {
  const [flap, topSpine, back, bottomSpine, panel] = [52, 14, 66, 10, 62]
  const lines = [flap, topSpine, back, bottomSpine].map((_, index, all) => all.slice(0, index + 1).reduce((sum, part) => sum + part, 0))
  const end = lines[3] + panel
  // Down the right side, across the end, and up the left, one edge to a panel.
  const body = outline('body', 'Body', [
    [0, 12], { arc: [51, 0] }, [102, 12], [102, lines[1]], [102, lines[2]], [102, end - 50], [102, end],
    [0, end], [0, end - 50], [0, lines[2]], [0, lines[1]],
  ])
  const pocket = outline('card-pocket', 'Card pocket', [
    [140, 0], { arc: [165, 4] }, [191, 0], { arc: [217, -4] }, [242, 0], [242, 50], [201, 50], { arc: [191, 40] }, [181, 50], [140, 50],
  ])
  const inside = (id: string, name: string, y: number, height: number) => rectangle(id, name, 140, y, 102, height)
  const facing = outline('facing', 'Flap facing', [[140, 212], { arc: [191, 200] }, [242, 212], { arc: [191, 226] }])
  const mark = (id: string, height: number): Shape[] => [
    line(`${id}-right`, [102, lines[2] - height], [102, lines[2]]),
    line(`${id}-low`, [102, lines[2]], [0, lines[2]]),
    line(`${id}-left`, [0, lines[2]], [0, lines[2] - height]),
  ]
  return document('Trifold wallet', 1.2, {
    outlines: [body, pocket, inside('divider', 'Divider', 70, 56), inside('coin-front', 'Coin pocket front', 140, 48), facing],
    lines: [...mark('divider-line', 56), ...mark('coin-line', 48)],
    folds: lines.map((y, index) => fold(`spine-${index + 1}`, [0, y], [102, y], foldDeg)),
    sewings: [
      sewn('pocket sides', 'card-pocket', ['card-pocket-2', 'card-pocket-6'], 'body', ['body-4', 'body-6'], { turned: true }),
      sewn('divider seam', 'divider', ['divider-1', 'divider-2', 'divider-3'], 'body', ['divider-line-right', 'divider-line-low', 'divider-line-left'], { side: 'back' }),
      sewn('coin seam', 'coin-front', ['coin-front-1', 'coin-front-2', 'coin-front-3'], 'body', ['coin-line-right', 'coin-line-low', 'coin-line-left'], { side: 'back' }),
      sewn('facing seam', 'facing', ['facing-0'], 'body', ['body-0'], { side: 'back' }),
    ],
    fixings: [fixing({ id: 'snap', kind: 'snap', piece: 'body', at: [51, 23], onto: 'card-pocket', on: [191, 25]})],
  })
}

/**
 * A billfold: bills lie full length behind the lining and bend round the spine with
 * the leather, and a card slot sits on the lining to either side of it.
 */
export function billfold(foldDeg = 90, spineMm = 14): DocFile {
  const [wide, half] = [95, 104]
  const long = half * 2 + spineMm
  const slot = (id: string, name: string, x: number, from: number) => ({
    outline: rectangle(id, name, x, 0, 58, 94),
    lines: [line(`${id}-near`, [143, from], [201, from]), line(`${id}-floor`, [143, from + 94], [143, from]), line(`${id}-far`, [201, from + 94], [143, from + 94])],
    sewing: sewn(`${id} seam`, id, [`${id}-0`, `${id}-3`, `${id}-2`], 'lining', [`${id}-near`, `${id}-floor`, `${id}-far`]),
  })
  const slots = [slot('left-slot', 'Left card slot', 280, 4), slot('right-slot', 'Right card slot', 360, long - 98)]
  return document('Billfold', 1.2, {
    outlines: [rectangle('body', 'Outside', 0, 0, wide, long), rectangle('lining', 'Bill lining', 140, 0, wide, long), ...slots.map((entry) => entry.outline)],
    lines: slots.flatMap((entry) => entry.lines),
    folds: [fold('spine-1', [0, half], [wide, half], foldDeg, 'mountain'), fold('spine-2', [0, half + spineMm], [wide, half + spineMm], foldDeg, 'mountain')],
    sewings: [
      sewn('lining seam', 'lining', ['lining-0', 'lining-3', 'lining-2'], 'body', ['body-0', 'body-3', 'body-2']),
      ...slots.map((entry) => entry.sewing),
    ],
  })
}

/**
 * A wallet with a coin pocket whose flap is a piece of its own, sewn in under the
 * pocket. It folds over the pocket's edge, snaps to it, and the body closes over
 * that. Lying flat on the page it would reach under the card panel.
 */
export function flapWallet(): DocFile {
  const held = (id: string, x: number, onX: number, from: number, to: number, onFrom: number) => [
    line(`${id}-near`, [x + 3, from], [x + 3, to]), line(`${id}-far`, [x + 97, from], [x + 97, to]),
    line(`${id}-near-on`, [onX + 3, onFrom], [onX + 3, onFrom + to - from]), line(`${id}-far-on`, [onX + 97, onFrom], [onX + 97, onFrom + to - from]),
  ]
  const sewing = (id: string) => sewn(`${id} seam`, id, [`${id}-near`, `${id}-far`], 'body', [`${id}-near-on`, `${id}-far-on`])
  return document('Wallet with a flap inside', 1.2, {
    outlines: [
      rectangle('body', 'Body', 0, 0, 100, 160), rectangle('flap', 'Flap', 140, 0, 100, 110),
      rectangle('pocket', 'Pocket', 280, 0, 100, 60), rectangle('panel', 'Card panel', 420, 0, 100, 70),
    ],
    lines: [...held('flap', 140, 0, 3, 55, 3), ...held('pocket', 280, 0, 3, 55, 3), ...held('panel', 420, 0, 3, 67, 93)],
    folds: [fold('middle', [0, 80], [100, 80], 180, 'mountain'), { ...fold('over', [140, 60], [240, 60], 180), radiusMm: 1.2 }],
    sewings: [sewing('flap'), sewing('pocket'), sewing('panel')],
    fixings: [fixing({ id: 'snap', kind: 'snap', piece: 'flap', at: [190, 100], onto: 'pocket', on: [330, 20], faceDown: true })],
  })
}
