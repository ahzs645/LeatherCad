/**
 * Patterns whose seams do not close by rolling, wrapping or swinging a piece.
 *
 * The seamed samples close with one straight bend a piece. These are the shapes
 * that need more: a crease nobody drew, or leather that curves both ways. They
 * are here to be tested against, and are not offered as samples.
 */

import type { Layer, Shape } from '../cad/cad-types'
import { CUT_LINE_TYPE_ID } from '../cad/line-types'
import { buildPatternDoc, type PatternSpec } from './seamed-sample-patterns'

type XY = [number, number]
type Edge = [id: string, ...points: XY[]]

const leather: Layer = { id: 'leather', name: 'Leather', visible: true, locked: false, stackLevel: 0 }

/** A closed outline from edges named in order: two points a line, three an arc, four a cubic. */
function outline(prefix: string, dx: number, dy: number, edges: Edge[]): Shape[] {
  return edges.map(([id, ...points]) => {
    const [start, second, third, fourth] = points.map(([x, y]) => ({ x: x + dx, y: y + dy }))
    const base = { id: `${prefix}-${id}`, layerId: leather.id, lineTypeId: CUT_LINE_TYPE_ID }
    if (fourth) return { ...base, type: 'cubic', start, control1: second, control2: third, end: fourth }
    return third
      ? { ...base, type: 'arc', start, mid: second, end: third }
      : { ...base, type: 'line', start, end: second }
  })
}

function rectangle(prefix: string, dx: number, dy: number, width: number, height: number): Shape[] {
  return outline(prefix, dx, dy, [
    ['top', [0, 0], [width, 0]],
    ['right', [width, 0], [width, height]],
    ['bottom', [width, height], [0, height]],
    ['left', [0, height], [0, 0]],
  ])
}

type Pattern = Omit<PatternSpec, 'layers' | 'pieces'> & { pieces: Array<[id: string, name: string, firstEdge: string]> }

function pattern({ pieces, ...spec }: Pattern) {
  return {
    id: spec.id,
    label: spec.label,
    doc: buildPatternDoc({
      ...spec,
      layers: [leather],
      pieces: pieces.map(([id, name, firstEdge]) => ({
        id, name, boundaryShapeId: `${id}-${firstEdge}`, layerId: leather.id,
      })),
    }),
  }
}

const side = (pieceId: string, ...edges: string[]) => ({ pieceId, shapeIds: edges.map((edge) => `${pieceId}-${edge}`) })
const part = (pieceId: string, edge: string, t0: number, t1: number) => ({
  pieceId, shapeIds: [`${pieceId}-${edge}`], portions: { [`${pieceId}-${edge}`]: { t0, t1 } },
})

// ── Creases nobody drew ─────────────────────────────────────────────────────

/** A tray cut as a cross: base 80x60, walls 40 high, four corners to sew. */
const [baseW, baseD, wall] = [80, 60, 40]
export const boxNet = pattern({
  id: 'box-net',
  label: 'Box from a cross',
  shapes: outline('box', 0, 0, [
    ['back', [0, -wall], [baseW, -wall]],
    ['back-right', [baseW, -wall], [baseW, 0]],
    ['right-back', [baseW, 0], [baseW + wall, 0]],
    ['right', [baseW + wall, 0], [baseW + wall, baseD]],
    ['right-front', [baseW + wall, baseD], [baseW, baseD]],
    ['front-right', [baseW, baseD], [baseW, baseD + wall]],
    ['front', [baseW, baseD + wall], [0, baseD + wall]],
    ['front-left', [0, baseD + wall], [0, baseD]],
    ['left-front', [0, baseD], [-wall, baseD]],
    ['left', [-wall, baseD], [-wall, 0]],
    ['left-back', [-wall, 0], [0, 0]],
    ['back-left', [0, 0], [0, -wall]],
  ]),
  pieces: [['box', 'Box', 'back']],
  seams: [
    { id: 'back-right', name: 'Back right corner', from: side('box', 'back-right'), to: side('box', 'right-back') },
    { id: 'front-right', name: 'Front right corner', from: side('box', 'right-front'), to: side('box', 'front-right') },
    { id: 'front-left', name: 'Front left corner', from: side('box', 'front-left'), to: side('box', 'left-front') },
    { id: 'back-left', name: 'Back left corner', from: side('box', 'left-back'), to: side('box', 'back-left') },
  ],
})

/** One strip folded in half and sewn up both sides, with a flap left over. */
export const foldOverPouch = pattern({
  id: 'fold-over-pouch',
  label: 'Fold-over pouch',
  // Front 80, back 80, flap 45.
  shapes: rectangle('body', 0, 0, 110, 205),
  pieces: [['body', 'Body', 'top']],
  seams: [
    { id: 'left', name: 'Left side', from: part('body', 'left', 45 / 205, 125 / 205), to: part('body', 'left', 125 / 205, 1) },
    { id: 'right', name: 'Right side', from: part('body', 'right', 0, 80 / 205), to: part('body', 'right', 80 / 205, 160 / 205) },
  ],
})

/** A sheath folded along its spine and sewn round the open edge. */
export const foldedSheath = pattern({
  id: 'folded-sheath',
  label: 'One-piece sheath',
  shapes: outline('sheath', 0, 0, [
    ['mouth-left', [0, 0], [-35, 0]],
    ['edge-left', [-35, 0], [-30, 80], [0, 150]],
    ['edge-right', [0, 150], [30, 80], [35, 0]],
    ['mouth-right', [35, 0], [0, 0]],
  ]),
  pieces: [['sheath', 'Sheath', 'mouth-left']],
  seams: [{ id: 'edge', name: 'Blade edge', from: side('sheath', 'edge-left'), to: side('sheath', 'edge-right') }],
})

/** A square-cornered bag whose gusset is sewn on side by side, not as one run. */
const [panelW, panelH, gussetD] = [140, 100, 45]
const gussetL = panelH * 2 + panelW
const gussetSeams = (panel: string, edge: 'top' | 'bottom') => {
  const cuts = [0, panelH / gussetL, (panelH + panelW) / gussetL, 1]
  return ['left', 'bottom', 'right'].map((name, index) => ({
    id: `${panel}-${name}`,
    name: `${panel === 'front' ? 'Front' : 'Back'} ${name}`,
    from: side(panel, name),
    to: part('gusset', edge, cuts[index], cuts[index + 1]),
  }))
}
export const splitGussetBag = pattern({
  id: 'split-gusset-bag',
  label: 'Bag with a gusset sewn side by side',
  shapes: [
    ...rectangle('front', -160, 0, panelW, panelH),
    ...rectangle('back', 20, 0, panelW, panelH),
    ...rectangle('gusset', -gussetL / 2, 140, gussetL, gussetD),
  ],
  pieces: [['front', 'Front', 'top'], ['back', 'Back', 'top'], ['gusset', 'Gusset', 'top']],
  seams: [...gussetSeams('front', 'top'), ...gussetSeams('back', 'bottom')],
})

// ── Leather that curves both ways ───────────────────────────────────────────

/** Six pointed gores sewn edge to edge into a ball. */
const GORES = 6
// A sine wave's width and its slope at the tips, so the six tips fill a full turn.
const goreHalfWidth = (Math.PI * 40) / GORES
const goreReach = goreHalfWidth / 0.75
const goreRise = goreReach / ((goreHalfWidth * Math.PI) / 126)
export const goredBall = pattern({
  id: 'gored-ball',
  label: 'Six-gore ball',
  shapes: Array.from({ length: GORES }, (_, index) => outline(`gore${index}`, index * 60, 0, [
    ['right', [0, 0], [goreReach, goreRise], [goreReach, 126 - goreRise], [0, 126]],
    ['left', [0, 126], [-goreReach, 126 - goreRise], [-goreReach, goreRise], [0, 0]],
  ])).flat(),
  pieces: Array.from({ length: GORES }, (_, index): [string, string, string] => [`gore${index}`, `Gore ${index + 1}`, 'right']),
  seams: Array.from({ length: GORES }, (_, index) => ({
    id: `seam${index}`,
    name: `Gore ${index + 1} to ${((index + 1) % GORES) + 1}`,
    from: side(`gore${index}`, 'right'),
    to: side(`gore${(index + 1) % GORES}`, 'left'),
  })),
})

/** A flat back and a front made larger, darted at its corners to stand off it. */
const DART = 9
export const dartedPouch = pattern({
  id: 'darted-pouch',
  label: 'Pouch with a darted front',
  shapes: [
    ...outline('back', 0, 0, [
      ['top', [0, 0], [100, 0]],
      ['right', [100, 0], [100, 95]],
      ['bottom', [100, 95], [0, 95]],
      ['left', [0, 95], [0, 0]],
    ]),
    // 100 across and 95 down once each 9 mm dart is shut, plus nothing over.
    ...outline('front', 150, 0, [
      ['top', [-DART, 0], [100 + DART, 0]],
      ['right', [100 + DART, 0], [100 + DART, 95]],
      ['dart-right-a', [100 + DART, 95], [82, 78]],
      ['dart-right-b', [82, 78], [100, 95 + DART]],
      ['bottom', [100, 95 + DART], [0, 95 + DART]],
      ['dart-left-a', [0, 95 + DART], [18, 78]],
      ['dart-left-b', [18, 78], [-DART, 95]],
      ['left', [-DART, 95], [-DART, 0]],
    ]),
  ],
  pieces: [['back', 'Back', 'top'], ['front', 'Front', 'top']],
  seams: [
    { id: 'dart-right', name: 'Right dart', from: side('front', 'dart-right-a'), to: side('front', 'dart-right-b') },
    { id: 'dart-left', name: 'Left dart', from: side('front', 'dart-left-a'), to: side('front', 'dart-left-b') },
    { id: 'right', name: 'Right side', from: side('back', 'right'), to: side('front', 'right'), reversed: false },
    { id: 'bottom', name: 'Bottom', from: side('back', 'bottom'), to: side('front', 'bottom'), reversed: false },
    { id: 'left', name: 'Left side', from: side('back', 'left'), to: side('front', 'left'), reversed: false },
  ],
})

/** Rounded panels on a gusset that swells towards the base, so its edges curve. */
const [bagW, bagH, corner] = [120, 100, 30]
const bagRun = (bagH - corner) * 2 + bagW - 2 * corner + Math.PI * corner
const bagPanel = (prefix: string, dx: number) => {
  const d = corner * (1 - Math.SQRT1_2)
  return outline(prefix, dx, 0, [
    ['top', [0, 0], [bagW, 0]],
    ['right', [bagW, 0], [bagW, bagH - corner]],
    ['corner-right', [bagW, bagH - corner], [bagW - d, bagH - d], [bagW - corner, bagH]],
    ['bottom', [bagW - corner, bagH], [corner, bagH]],
    ['corner-left', [corner, bagH], [d, bagH - d], [0, bagH - corner]],
    ['left', [0, bagH - corner], [0, 0]],
  ])
}
export const curvedGussetBag = pattern({
  id: 'curved-gusset-bag',
  label: 'Bag with a swelling gusset',
  shapes: [
    ...bagPanel('front', -140),
    ...bagPanel('back', 20),
    ...outline('gusset', -bagRun / 2, 170, [
      ['top', [0, 0], [bagRun / 2, -12], [bagRun, 0]],
      ['right', [bagRun, 0], [bagRun, 30]],
      ['bottom', [bagRun, 30], [bagRun / 2, 42], [0, 30]],
      ['left', [0, 30], [0, 0]],
    ]),
  ],
  pieces: [['front', 'Front', 'top'], ['back', 'Back', 'top'], ['gusset', 'Gusset', 'top']],
  seams: [
    { id: 'front', name: 'Front to gusset', from: side('front', 'right', 'corner-right', 'bottom', 'corner-left', 'left'), to: side('gusset', 'top') },
    { id: 'back', name: 'Back to gusset', from: side('back', 'right', 'corner-right', 'bottom', 'corner-left', 'left'), to: side('gusset', 'bottom') },
  ],
})

/** A round lid drawn too large for its band: shut, it has to gather by a tenth. */
const circle = (prefix: string, dx: number, dy: number, r: number) => {
  const d = r * Math.SQRT1_2
  return outline(prefix, dx, dy, [
    ['q1', [r, 0], [d, d], [0, r]], ['q2', [0, r], [-d, d], [-r, 0]],
    ['q3', [-r, 0], [-d, -d], [0, -r]], ['q4', [0, -r], [d, -d], [r, 0]],
  ])
}
export const oversizeLid = pattern({
  id: 'oversize-lid',
  label: 'Lid too large for its band',
  shapes: [...rectangle('band', -126, 0, 251, 25), ...circle('lid', 0, 90, 44)],
  pieces: [['band', 'Band', 'top'], ['lid', 'Lid', 'q1']],
  seams: [
    { id: 'band', name: 'Band closure', from: side('band', 'left'), to: side('band', 'right') },
    { id: 'lid', name: 'Band to lid', from: side('band', 'bottom'), to: side('lid', 'q1', 'q2', 'q3', 'q4') },
  ],
})

export const HARD_SEAM_PATTERNS = [
  boxNet, foldOverPouch, foldedSheath, splitGussetBag, goredBall, dartedPouch, curvedGussetBag, oversizeLid,
]
