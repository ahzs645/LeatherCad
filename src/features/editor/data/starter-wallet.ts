import type { FoldLine, Layer, Shape, StitchHole, ThreePreviewSettings } from '../cad/cad-types'
import { GUIDE_LINE_TYPE_ID, STITCH_LINE_TYPE_ID } from '../cad/line-types'
import { DEFAULT_THREE_PREVIEW_SETTINGS } from '../editor-constants'
import { arc, bezier, buildDoc, line, makeLayer, rectangle, roundedRectangle, withPresetStrokeWidth, type PresetDefinition } from './sample-builders'

const triFoldShellLayer = makeLayer('trifold-shell', 'One-Piece Trifold Shell', 0)
const triFoldBillLayer = makeLayer('trifold-bill-pocket', 'Rear Bill Compartment Liner', 1)
const triFoldInnerCardLayer = makeLayer('trifold-inner-card-pocket', 'Inner Face Card Holder', 2)
const triFoldFrontCardLayer = makeLayer('trifold-front-card-pocket', 'Front Face Card Holder', 3)
const triFoldGuideLayer = makeLayer('trifold-clearance-guides', 'Bill and Card Clearance Guides', 0)

const triFoldLayers: Layer[] = [
  triFoldShellLayer,
  triFoldGuideLayer,
  triFoldBillLayer,
  triFoldInnerCardLayer,
  triFoldFrontCardLayer,
]

const triFoldShapes: Shape[] = [
  ...roundedRectangle('shell-outline', triFoldShellLayer.id, -126, -50, 126, 50, 8),
  line('shell-left-fold-guide', triFoldShellLayer.id, -42, -50, -42, 50, GUIDE_LINE_TYPE_ID),
  line('shell-right-fold-guide', triFoldShellLayer.id, 42, -50, 42, 50, GUIDE_LINE_TYPE_ID),
  line('shell-top-stitch', triFoldShellLayer.id, -116, -40, 116, -40, STITCH_LINE_TYPE_ID),
  line('shell-bottom-stitch', triFoldShellLayer.id, 116, 40, -116, 40, STITCH_LINE_TYPE_ID),
  line('shell-left-edge-stitch', triFoldShellLayer.id, -116, -40, -116, 40, STITCH_LINE_TYPE_ID),
  line('shell-right-edge-stitch', triFoldShellLayer.id, 116, 40, 116, -40, STITCH_LINE_TYPE_ID),

  ...rectangle('unfolded-bill-clearance', triFoldGuideLayer.id, -78, -35, 78, 35, GUIDE_LINE_TYPE_ID),
  ...rectangle('folded-bill-clearance', triFoldGuideLayer.id, -37, -35, 37, 35, GUIDE_LINE_TYPE_ID),
  ...rectangle('inner-card-clearance', triFoldGuideLayer.id, -120.8, -27, -48.2, 27, GUIDE_LINE_TYPE_ID),
  ...rectangle('front-card-clearance', triFoldGuideLayer.id, 48.2, -27, 120.8, 27, GUIDE_LINE_TYPE_ID),

  ...roundedRectangle('bill-liner-outline', triFoldBillLayer.id, -120, -42, 120, 44, 6),
  line('bill-liner-mouth', triFoldBillLayer.id, -112, -30, 112, -30, GUIDE_LINE_TYPE_ID),
  line('bill-liner-left-fold-guide', triFoldBillLayer.id, -42, -42, -42, 44, GUIDE_LINE_TYPE_ID),
  line('bill-liner-right-fold-guide', triFoldBillLayer.id, 42, -42, 42, 44, GUIDE_LINE_TYPE_ID),
  line('bill-liner-left-stitch', triFoldBillLayer.id, -112, -32, -112, 36, STITCH_LINE_TYPE_ID),
  line('bill-liner-bottom-stitch', triFoldBillLayer.id, -112, 36, 112, 36, STITCH_LINE_TYPE_ID),
  line('bill-liner-right-stitch', triFoldBillLayer.id, 112, 36, 112, -32, STITCH_LINE_TYPE_ID),

  line('inner-card-left', triFoldInnerCardLayer.id, -122, -32, -122, 42),
  line('inner-card-bottom', triFoldInnerCardLayer.id, -122, 42, -48, 42),
  line('inner-card-right', triFoldInnerCardLayer.id, -48, 42, -48, -32),
  arc('inner-card-thumb-cutout', triFoldInnerCardLayer.id, -48, -32, -85, -47, -122, -32),
  bezier('inner-card-slot-mouth', triFoldInnerCardLayer.id, -114, -6, -85, -18, -56, -6, GUIDE_LINE_TYPE_ID),
  line('inner-card-left-stitch', triFoldInnerCardLayer.id, -114, -22, -114, 34, STITCH_LINE_TYPE_ID),
  line('inner-card-bottom-stitch', triFoldInnerCardLayer.id, -114, 34, -56, 34, STITCH_LINE_TYPE_ID),
  line('inner-card-right-stitch', triFoldInnerCardLayer.id, -56, 34, -56, -22, STITCH_LINE_TYPE_ID),

  line('front-card-left', triFoldFrontCardLayer.id, 48, -32, 48, 42),
  line('front-card-bottom', triFoldFrontCardLayer.id, 48, 42, 122, 42),
  line('front-card-right', triFoldFrontCardLayer.id, 122, 42, 122, -32),
  arc('front-card-thumb-cutout', triFoldFrontCardLayer.id, 122, -32, 85, -47, 48, -32),
  bezier('front-card-slot-mouth', triFoldFrontCardLayer.id, 56, -6, 85, -18, 114, -6, GUIDE_LINE_TYPE_ID),
  line('front-card-left-stitch', triFoldFrontCardLayer.id, 56, -22, 56, 34, STITCH_LINE_TYPE_ID),
  line('front-card-bottom-stitch', triFoldFrontCardLayer.id, 56, 34, 114, 34, STITCH_LINE_TYPE_ID),
  line('front-card-right-stitch', triFoldFrontCardLayer.id, 114, 34, 114, -22, STITCH_LINE_TYPE_ID),
].map(withPresetStrokeWidth)

function stitchRun(
  chainId: string,
  shapeId: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  pitchMm: number,
): StitchHole[] {
  const length = Math.hypot(x2 - x1, y2 - y1)
  const count = Math.max(2, Math.round(length / pitchMm) + 1)
  const angleDeg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
  const holes: StitchHole[] = []
  for (let index = 0; index < count; index += 1) {
    const t = index / (count - 1)
    holes.push({
      id: `${chainId}-hole-${index + 1}`,
      shapeId,
      chainId,
      point: { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t },
      angleDeg,
      holeType: 'slit',
      sequence: index,
    })
  }
  return holes
}

// Saddle-stitch runs along the authored stitch guide lines. They ride the
// shell across both fold lines, so the 3D preview shows thread on every
// panel — live while drafting, and following the wings through the fold
// timeline.
// Distinct pitches keep the two decorative border runs from being mistaken
// for a stitch pair (pairing requires equal hole counts).
const triFoldStitchHoles: StitchHole[] = [
  ...stitchRun('shell-top-run', 'shell-top-stitch', -116, -40, 116, -40, 8),
  ...stitchRun('shell-bottom-run', 'shell-bottom-stitch', 116, 40, -116, 40, 9.5),
]

const triFoldFolds: FoldLine[] = [
  {
    id: 'tri-fold-left',
    name: 'Left Wing Over Center',
    start: { x: -42, y: -50 },
    end: { x: -42, y: 50 },
    angleDeg: 180,
    maxAngleDeg: 180,
    // Both wings must carry the same direction label to fold the same physical
    // way: they sit on opposite sides of their fold lines, so the hinge sign
    // math flips once per wing. 'mountain' here sent the left wing UNDER the
    // stack while its timeline step says "Wrap left wing over stack" — the bug
    // was invisible in the flat end state because +180° and -180° coincide.
    direction: 'valley',
    radiusMm: 4,
    thicknessMm: 1.4,
    neutralAxisRatio: 0.5,
    stiffness: 0.46,
    clearanceMm: 3,
  },
  {
    id: 'tri-fold-right',
    name: 'Right Wing Over Stack',
    start: { x: 42, y: -50 },
    end: { x: 42, y: 50 },
    angleDeg: 180,
    maxAngleDeg: 180,
    direction: 'valley',
    radiusMm: 4.5,
    thicknessMm: 1.4,
    neutralAxisRatio: 0.5,
    stiffness: 0.5,
    clearanceMm: 4,
  },
]

const triFoldPreviewSettings: ThreePreviewSettings = {
  ...DEFAULT_THREE_PREVIEW_SETTINGS,
  mode: 'final',
  explodedFactor: 0,
  finalFoldProgress: 1,
  thicknessMm: 1.4,
  foldTimeline: [
    {
      id: 'trifold-step-right-wing',
      label: 'Fold right wing over center',
      commands: [{ foldLineId: 'trifold-tri-fold-right', targetAngleDeg: 180, duration: 1.15 }],
    },
    {
      id: 'trifold-step-left-wing',
      label: 'Wrap left wing over stack',
      commands: [{ foldLineId: 'trifold-tri-fold-left', targetAngleDeg: 180, duration: 1 }],
    },
  ],
}

export const STARTER_PRESET: PresetDefinition = {
  id: 'trifold',
  label: 'Trifold Wallet Prototype',
  doc: buildDoc('trifold', triFoldLayers, triFoldShapes, triFoldFolds, triFoldShellLayer.id, [], triFoldPreviewSettings, triFoldStitchHoles),
}
