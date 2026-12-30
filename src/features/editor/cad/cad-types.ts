export type Tool =
  | 'pan'
  | 'line'
  | 'polyline'
  | 'rectangle'
  | 'circle'
  | 'ellipse'
  | 'arc'
  | 'bezier'
  | 'cubic'
  | 'fold'
  | 'stitch-hole'
  | 'hardware'
  | 'seam'
  | 'seam-multi'
  | 'face-fixing'
  | 'face-sew'
  | 'piece-notch'
  | 'text'
  | 'freehand'
  | 'cut-line'
  | 'dimension'

export type Point = {
  x: number
  y: number
}

export type LineTypeRole = 'cut' | 'stitch' | 'fold' | 'guide' | 'mark'

export type LineTypeStyle = 'solid' | 'dashed' | 'dotted' | 'dash-dot' | 'dash-dot-dot' | 'center'

export type LineType = {
  id: string
  name: string
  role: LineTypeRole
  style: LineTypeStyle
  /** Stroke colour on a dark drawing surface. */
  color: string
  /** Stroke colour on a light drawing surface; derived from `color` when absent. */
  colorLight?: string
  visible: boolean
  strokeWidthMm?: number
  ignoreInPrint?: boolean
}

export type BoxStitchSource = {
  extracted: true
}

export type ShapeAppearance = {
  /** Individual editing lock; layer/group locks apply in addition. */
  locked?: boolean
  /** Opacity in [0, 1], independent of the line style. */
  opacity?: number
}

type BaseShape = ShapeAppearance & {
  id: string
  layerId: string
  lineTypeId: string
  groupId?: string
  arrowStart?: boolean
  arrowEnd?: boolean
  boxStitchSource?: BoxStitchSource
  /** Fill color (hex) — renders closed paths as painted regions. Source-app "Painted Part". */
  fillColor?: string
  /** Override stroke width (SVG units). When unset, use the line type default. */
  strokeWidthOverride?: number
}

export type LineShape = ShapeAppearance & {
  id: BaseShape['id']
  type: 'line'
  layerId: BaseShape['layerId']
  lineTypeId: BaseShape['lineTypeId']
  groupId?: BaseShape['groupId']
  arrowStart?: BaseShape['arrowStart']
  arrowEnd?: BaseShape['arrowEnd']
  boxStitchSource?: BaseShape['boxStitchSource']
  strokeWidthOverride?: BaseShape['strokeWidthOverride']
  /** True when this line was auto-generated as a visual marker for an imported S_HOLE; skipped during .lcc export. */
  stitchHoleMarker?: boolean
  start: Point
  end: Point
}

export type ArcShape = ShapeAppearance & {
  id: BaseShape['id']
  type: 'arc'
  layerId: BaseShape['layerId']
  lineTypeId: BaseShape['lineTypeId']
  groupId?: BaseShape['groupId']
  arrowStart?: BaseShape['arrowStart']
  arrowEnd?: BaseShape['arrowEnd']
  boxStitchSource?: BaseShape['boxStitchSource']
  strokeWidthOverride?: BaseShape['strokeWidthOverride']
  start: Point
  mid: Point
  end: Point
}

export type BezierShape = ShapeAppearance & {
  id: BaseShape['id']
  type: 'bezier'
  layerId: BaseShape['layerId']
  lineTypeId: BaseShape['lineTypeId']
  groupId?: BaseShape['groupId']
  arrowStart?: BaseShape['arrowStart']
  arrowEnd?: BaseShape['arrowEnd']
  boxStitchSource?: BaseShape['boxStitchSource']
  strokeWidthOverride?: BaseShape['strokeWidthOverride']
  start: Point
  control: Point
  end: Point
}

export type TextTransformMode = 'none' | 'arch' | 'ring'

export type TextShape = ShapeAppearance & {
  id: BaseShape['id']
  type: 'text'
  layerId: BaseShape['layerId']
  lineTypeId: BaseShape['lineTypeId']
  groupId?: BaseShape['groupId']
  strokeWidthOverride?: BaseShape['strokeWidthOverride']
  start: Point
  end: Point
  text: string
  fontFamily: string
  fontSizeMm: number
  transform: TextTransformMode
  radiusMm: number
  sweepDeg: number
  /** Extra space inserted between glyphs (mm). Source-app v2.1.7 "Tracking". */
  trackingMm?: number
  /** Multiplier on the 1.25 em line pitch of multi-line text. Defaults to 1. */
  lineSpacing?: number
}

export type CubicShape = BaseShape & {
  type: 'cubic'
  start: Point
  control1: Point
  control2: Point
  end: Point
}

/** Angles are degrees in the canonical Y-down document coordinate system. */
export type EllipseShape = BaseShape & {
  type: 'ellipse'
  center: Point
  radiusX: number
  radiusY: number
  rotationDeg: number
  startAngleDeg: number
  sweepDeg: number
}

export type Shape = LineShape | ArcShape | BezierShape | CubicShape | EllipseShape | TextShape

export type Layer = {
  id: string
  name: string
  visible: boolean
  locked: boolean
  stackLevel?: number
  annotation?: string
  ignored?: boolean
  independent?: boolean
}

export type SketchGroup = {
  id: string
  name: string
  layerId: string
  visible: boolean
  locked: boolean
  annotation?: string
  /** Parent visibility and locks are inherited; coordinates remain in document space. */
  parentId?: string
  baseGroupId?: string
  linkMode?: 'copy' | 'mirror-x' | 'mirror-y'
  linkOffsetX?: number
  linkOffsetY?: number
  /** Made by a pattern generator from these settings, and can be made again with others. */
  generator?: { type: string; values: Record<string, number | string | boolean> }
}

export type FoldDirection = 'mountain' | 'valley'

export type FoldLine = {
  id: string
  name: string
  start: Point
  end: Point
  pieceId?: string
  interfaceId?: string
  angleDeg: number
  maxAngleDeg: number
  direction?: FoldDirection
  radiusMm?: number
  foldAllowanceMm?: number
  bendRadiusMm?: number
  lockedHinge?: boolean
  /** Folded right over for good, as an edge that is turned under. It is drawn and cut flat. */
  turnsUnder?: true
  thicknessMm?: number
  neutralAxisRatio?: number
  stiffness?: number
  clearanceMm?: number
}

export type StitchHoleType = 'round' | 'slit'

export type StitchHoleRenderShape = 'round' | 'slit' | 'diamond' | 'french' | 'flat'

export type StitchHoleDefaults = {
  holeType: StitchHoleType
  renderShape?: StitchHoleRenderShape
  pitchMm?: number
  numBlades?: number
  /** Source-app `chkReduceOneBlade` — when true, drop one blade per stamp. */
  reduceOneBlade?: boolean
  diameterMm?: number
  widthMm?: number
  heightMm?: number
  tiltDeg?: number
  inverted?: boolean
  presetId?: string
  presetName?: string
}

export type StitchHole = {
  id: string
  shapeId: string
  chainId?: string
  interfaceId?: string
  connectionId?: string
  pairedHoleId?: string
  point: Point
  angleDeg: number
  holeType: StitchHoleType
  sequence: number
  diameterMm?: number
  widthMm?: number
  heightMm?: number
  tiltDeg?: number
  inverted?: boolean
  presetId?: string
  presetName?: string
  renderShape?: StitchHoleRenderShape
  endHole?: boolean
  sourceStitchIn?: Point
  sourceStitchOut?: Point
}

export type ConstraintAnchor = 'start' | 'end' | 'mid' | 'center'

export type ConstraintEdge = 'left' | 'right' | 'top' | 'bottom'

export type ConstraintAxis = 'x' | 'y' | 'both'

export type EdgeOffsetConstraint = {
  id: string
  name: string
  type: 'edge-offset'
  enabled: boolean
  shapeId: string
  referenceLayerId: string
  edge: ConstraintEdge
  anchor: ConstraintAnchor
  offsetMm: number
}

export type AlignConstraint = {
  id: string
  name: string
  type: 'align'
  enabled: boolean
  shapeId: string
  referenceShapeId: string
  axis: ConstraintAxis
  anchor: ConstraintAnchor
  referenceAnchor: ConstraintAnchor
}

export type ParametricConstraint = EdgeOffsetConstraint | AlignConstraint

export type PatternPieceOrientation = 'any' | 'horizontal' | 'vertical'

export type PieceEdgeRef = {
  pieceId: string
  /**
   * Index into the piece's sampled boundary polygon. Positional, and therefore
   * only valid against the geometry it was authored from — inserting a vertex or
   * reversing a path shifts every index after the edit. Treat it as a cache of
   * `boundaryShapeId`, which is the durable half of this reference.
   */
  edgeIndex: number
  /**
   * The authored shape on the piece boundary that owns this edge. Stable across
   * edits, and the only way to name a curved side: curves sample to 48 segments,
   * so an arc side is ~48 consecutive `edgeIndex` values rather than one.
   */
  boundaryShapeId?: string
}

export type PieceEdgeSpan = PieceEdgeRef & {
  /** Start position along the referenced edge, 0..1. */
  t0: number
  /** End position along the referenced edge, 0..1. */
  t1: number
  /**
   * Which end of the side this span was picked from — authoring bookkeeping,
   * not a direction the geometry obeys. Whoever builds a seam out of spans folds
   * it into `SeamConnection.reversed`, and that flag is the only thing resolved
   * seam geometry reads. Setting both used to compose into a no-op.
   */
  reversed?: boolean
}

export type PieceInterfaceRole = 'seam' | 'fold' | 'hardware' | 'slot' | 'glue' | 'edge-finish'

export type PieceInterface = {
  id: string
  pieceId: string
  name: string
  role: PieceInterfaceRole
  spans: PieceEdgeSpan[]
  side?: 'grain' | 'flesh' | 'either'
  allowanceMm?: number
  easeRatio?: number
}

/**
 * How a placed piece is curved: rolled into a tube, wrapped round a corner or
 * arched like a handle. Stiff leather bends in one direction only, so a line
 * across the piece and the turns met along it say everything.
 */
export type PieceBend = {
  /** The point of the flat piece that the placement holds, with the leather around it. */
  origin: Point
  /** Direction the bend runs in, in degrees from +x towards +y. */
  directionDeg: number
  /** Where the first span begins, measured from `origin`. */
  startMm: number
  /** Turns met in order. Positive turns towards the front; length 0 is a crease. */
  spans: Array<{ lengthMm: number; turnDeg: number }>
}

/** A crease the assembly needs and the drawing does not have. */
export type SuggestedFold = {
  /** Ends on the outline, measured from the middle of the piece's corners. */
  start: Point
  end: Point
  /** Signed as a fold line is: below 0 a mountain, above 0 a valley. */
  angleDeg: number
}

/**
 * How a piece was shaped to shut its seams, beyond one straight bend. It holds
 * only for the outline and folds it was worked out for: change those and the
 * piece lies as it otherwise would.
 */
export type PieceFit = {
  outlineKey: string
  /** Angle of every fold drawn on the piece at the time, by fold line id. */
  drawnFolds: Record<string, number>
  suggestedFolds: SuggestedFold[]
  /** Leather that curves both ways: the flat piece as triangles, and where each corner went. */
  shape?: {
    /** xy from the middle of the piece's corners. */
    restMm: number[]
    /** x, height, y in the same frame, before the placement turns and moves it. */
    positionsMm: number[]
    triangles: number[]
  }
}

export type PiecePlacement3D = {
  pieceId: string
  translationMm: {
    x: number
    y: number
    z: number
  }
  rotationDeg: {
    x: number
    y: number
    z: number
  }
  flipped: boolean
  /** Applied in the piece's own flat frame, before it is turned and moved. */
  bend?: PieceBend
  /** Takes the place of `bend` where one straight bend is not enough. */
  fit?: PieceFit
}

export type SeamConnectionKind = 'sewn' | 'aligned' | 'hinge'

/**
 * One seam: a set of boundary spans on one side stitched to a set on the other.
 *
 * `from`/`to` (and the single `fromSpan`/`toSpan`) are the original one-edge-to-
 * one-edge form and remain the first entry of each side, so documents and code
 * written against them keep working. `fromSpans`/`toSpans` carry the full list
 * when a seam runs across several boundary shapes — a gusset meeting three sides
 * of a panel is one seam, not three. Read both through `resolveSeamSpans`
 * rather than reaching for either field directly.
 */
export type SeamConnection = {
  id: string
  /** Display name. Falls back to a generated description of the joined edges. */
  name?: string
  from: PieceEdgeRef
  to: PieceEdgeRef
  fromSpan?: PieceEdgeSpan
  toSpan?: PieceEdgeSpan
  /** Full span list for this side; when absent, `fromSpan`/`from` is the only span. */
  fromSpans?: PieceEdgeSpan[]
  toSpans?: PieceEdgeSpan[]
  sourceConnectionId?: string
  edgeLengthDeltaMm?: number
  toleranceMm?: number
  stitchSpacingMm?: number
  reversed?: boolean
  /** Position in the sewing order. Lower sews first; ties fall back to array order. */
  sequence?: number
  kind: SeamConnectionKind
}

/** Face of a piece, as drawn: the front is the grain side. */
export type PieceFace = 'front' | 'back'

type FaceJoinBase = {
  id: string
  /** Display name. Falls back to a description of the two pieces. */
  name?: string
  /** The piece that is laid on, and the one it is laid on. They may be one piece, as when a flap snaps to its own body. */
  pieceId: string
  ontoPieceId: string
  /** The face of `ontoPieceId` it lies against. */
  side: PieceFace
  /** Its own front is turned to that face, rather than away from it. */
  faceDown?: boolean
}

/** A rivet or snap through both pieces, one marker on each. */
export type FaceFixing = FaceJoinBase & {
  kind: 'fixing'
  markerId: string
  ontoMarkerId: string
  /** Turn about the fixing in degrees, 0 as drawn. Left out, the piece turns as little as it can. */
  turnDeg?: number
}

/** An edge or a drawn line, or the part of one between two shares of its length. */
export type FaceLine = {
  shapeId: string
  from?: number
  to?: number
}

/** Edges or lines of one piece sewn along edges or lines on the face of the other. */
export type FaceSewing = FaceJoinBase & {
  kind: 'sewn'
  lines: FaceLine[]
  ontoLines: FaceLine[]
  /** Where the lines fit two ways round, take the one that turns the piece further from how it is drawn. */
  turned?: boolean
}

/**
 * Two pieces held face to face. Unlike a seam it can lie anywhere on either
 * piece, so it is resolved from markers and drawn lines and not from edges.
 */
export type FaceJoin = FaceFixing | FaceSewing

export type AssemblyConnectionKind =
  | 'sewn'
  | 'fold-hinge'
  | 'glued'
  | 'riveted'
  | 'snap'
  | 'buckle'
  | 'aligned'

export type AssemblyConnection = {
  id: string
  fromInterfaceId: string
  toInterfaceId: string
  kind: AssemblyConnectionKind
  stitchSpacingMm?: number
  hardwareMarkerIds?: string[]
  layerOffsetMm?: number
  toleranceMm?: number
}

export type ThreePreviewMode = 'fold' | 'assembled' | 'avatar' | 'final'

export type AvatarSpec = {
  id: string
  name: string
  sourceUrl: string
  scaleMm: number
}

export type FoldStepCommand = {
  foldLineId: string
  targetAngleDeg?: number
  duration?: number
  previewOnly?: boolean
  flex?: boolean
  locked?: boolean
}

export type FoldInstructionNode = {
  id: string
  label?: string
  commands?: FoldStepCommand[]
  children?: FoldInstructionNode[]
  default?: boolean
}

/** A number of one thing, a bill or a card, in one pocket. */
export type PocketContent = { pocketId: string; itemId: string; count: number }

export type ThreePreviewSettings = {
  mode: ThreePreviewMode
  explodedFactor: number
  finalFoldProgress: number
  finalFoldCamera: 'orbit' | 'pattern' | 'top' | 'front' | 'side'
  foldTimeline?: FoldInstructionNode[]
  thicknessMm: number
  showSeams: boolean
  showEdgeLabels: boolean
  /**
   * Draw every piece's boundary in that piece's own colour, so two pieces of
   * leather stacked flesh-to-grain can be told apart in a render where they are
   * the same tan and a millimetre and a half apart.
   */
  showPieceOutlines: boolean
  showStressOverlay: boolean
  /**
   * Tint the draped leather by how hard each fold is on it — over-bent
   * creases and leather being pulled out of its cut shape.
   *
   * Distinct from `showStressOverlay`, which colours seams by how badly the
   * two sides they join disagree in length. That one is about whether two
   * pieces will sew together; this one is about whether one piece will fold.
   * Off by default: it repaints the leather itself, which is not something to
   * do to a document nobody asked.
   */
  showFoldStressOverlay: boolean
  /**
   * Tint the draped leather where it ended up inside another piece.
   *
   * Distinct from `showFoldStressOverlay` above, and deliberately a separate
   * switch rather than another term in it: that one says the leather is being
   * asked for too much, which is a fact about the pattern, and this one says
   * the solve did not keep two pieces apart, which is a fact about the solve.
   * Reading them on one ramp would make the model's colour ambiguous.
   * Off by default, for the same reason.
   */
  showFoldClashOverlay: boolean
  /**
   * Stitches sewn so far, along the axis `buildSeamSewPlan` lays the seams on.
   * Undefined means the whole project is sewn, which is the resting state.
   */
  sewnStitchCount?: number
  usePhysicsRelaxation: boolean
  /** Whether finished leather is drawn bending as leather does, or in exact folds. Bending when not said. */
  leatherFolds?: 'bending' | 'exact'
  /** From 0 for soft to 1 for firm. */
  leatherTemper?: number
  avatarId?: string
  /** What has been put into the pockets to see whether it fits. */
  contents?: PocketContent[]
  /** Whose money the pockets have the size for. US when nothing is said. */
  drawnFor?: 'us' | 'canada' | 'euro' | 'uk' | 'japan' | `note:${string}`
}

/**
 * How a piece's cut edges are finished.
 *
 * Burnishing compresses and darkens the edge; edge paint lays a different
 * colour over it. Both change what the exposed side faces of the leather look
 * like and nothing else, so this is rendering intent attached to the piece
 * rather than geometry.
 */
export type PieceEdgeFinishStyle = 'burnish' | 'paint'

/** What goes over the finished edge to keep it closed. */
export type EdgeSealer = 'none' | 'wax' | 'gum' | 'acrylic'

export type PieceEdgeFinish = {
  enabled: boolean
  style: PieceEdgeFinishStyle
  /** Paint, or dye under the burnishing. A burnished edge without one darkens the piece's own colour. */
  color?: string
  sealer?: EdgeSealer
}

export type PatternPiece = {
  id: string
  name: string
  boundaryShapeId: string
  internalShapeIds: string[]
  layerId: string
  quantity: number
  code?: string
  annotation?: string
  material?: string
  materialSide?: 'grain' | 'flesh' | 'either'
  notes?: string
  onFold: boolean
  mirrorPair?: boolean
  orientation: PatternPieceOrientation
  allowFlip: boolean
  includeInLayout: boolean
  locked: boolean
  color?: string
  fill?: string
  edgeFinish?: PieceEdgeFinish
  cloth?: PieceCloth
  /** Pared thinner along its edges, on the back. */
  skive?: PieceSkive
  /** It only goes round metal that is hidden between two other pieces, or on both sides of a magnet. */
  goesWith?: HiddenHelper
}

export type ClothKind = 'twill' | 'canvas' | 'satin' | 'nylon' | 'suede'

/** Fabric or thin suede glued to one face of the leather. */
export type PieceCloth = { kind: ClothKind; color: string; thicknessMm: number; side: PieceFace }

export type PieceSkive = { toMm: number; widthMm: number }

/** A filler lies round the metal and is as thick; a wrapper is folded over it; a cover is glued to both sides of a magnet that shows in an opening. */
export type HiddenHelper = { markerIds: string[]; as: 'filler' | 'wrapper' | 'cover' }

export type PieceGrainline = {
  pieceId: string
  visible: boolean
  mode: 'auto' | 'fixed'
  lengthMm?: number
  rotationDeg: number
  anchor: 'center'
}

export type PieceLabelKind = 'piece' | 'pattern'

export type PieceLabel = {
  id: string
  pieceId: string
  visible: boolean
  kind: PieceLabelKind
  textTemplate: string
  rotationDeg: number
  anchor: 'center'
  offsetX: number
  offsetY: number
  fontSizeMm: number
}

export type PiecePlacementLabelKind = 'cross' | 'box' | 'circle' | 'text'

export type PiecePlacementLabelAnchor = 'center' | 'edge'

export type PiecePlacementLabel = {
  id: string
  pieceId: string
  name: string
  visible: boolean
  kind: PiecePlacementLabelKind
  anchor: PiecePlacementLabelAnchor
  edgeIndex: number
  t: number
  offsetX: number
  offsetY: number
  widthMm: number
  heightMm: number
  rotationDeg: number
  text?: string
  showOnSeam: boolean
}

export type PieceSeamAllowanceEdgeOverride = {
  edgeIndex: number
  offsetMm: number
}

export type PieceSeamAllowance = {
  id: string
  pieceId: string
  enabled: boolean
  defaultOffsetMm: number
  edgeOverrides: PieceSeamAllowanceEdgeOverride[]
}

export type PieceNotchStyle = 'single' | 'double' | 'v'

export type PieceNotch = {
  id: string
  pieceId: string
  edgeIndex: number
  t: number
  style: PieceNotchStyle
  lengthMm: number
  widthMm: number
  angleMode: 'normal' | 'fixed'
  angleDeg?: number
  showOnSeam: boolean
}

export type LegacySeamAllowance = {
  id: string
  shapeId: string
  offsetMm: number
}

export type HardwareKind = 'snap' | 'rivet' | 'buckle' | 'custom' | 'clasp' | 'magnet' | 'trim' | 'plate'

/**
 * Which half of a clasp or a pair of magnets this is: the one on the flap or the one
 * it closes on. A lining only gets the cuts of the flap's half, and no metal.
 */
export type HardwareHalf = 'flap' | 'body' | 'lining'

/** What a bar or a hidden plate is made of. */
export type HardwareMetal = 'stainless' | 'steel' | 'aluminium' | 'brass' | 'plastic'

export type HardwareMarker = {
  id: string
  layerId: string
  groupId?: string
  point: Point
  kind: HardwareKind
  label: string
  anchorInterfaceId?: string
  throughLayerIds?: string[]
  installationSide?: 'grain' | 'flesh' | 'either'
  holeDiameterMm: number
  spacingMm: number
  notes?: string
  visible: boolean
  /** The rest is only on clasps, magnets and trim. */
  half?: HardwareHalf
  /** Of the plate or bar; the diameter of a magnet. */
  lengthMm?: number
  widthMm?: number
  /** Of the metal, or of the magnet. */
  thicknessMm?: number
  metal?: HardwareMetal
  /** How much leather the post of a clasp goes through. */
  reachMm?: number
  /** Clockwise on the page, from lying along the page. */
  rotationDeg?: number
  /** The face of its piece a magnet is let into, or a trim or a hidden plate lies on. */
  face?: PieceFace
  /** The rest is only on magnets. A bar has square corners; anything else is round. */
  outline?: 'bar'
  /** Across the hole of a ring. */
  boreMm?: number
  /** The cover a magnet is sewn in by. */
  sleeve?: { acrossMm: number; round: boolean }
  /** Two prongs that go through the leather: how far apart they stand and how long they are. */
  prongs?: { apartMm: number; longMm: number }
  /** Plain steel, for a magnet to close on. */
  steel?: boolean
  /** What to buy, when it was picked from the library. Gone once its size is changed by hand. */
  product?: MagnetProduct
  /** The lines of the area it was put in, which it stays in when they are moved. */
  inArea?: string[]
}

export type MagnetProduct = {
  id: string
  supplier: string
  model: string
  family: string
  grade?: string
  finish?: string
  /** What the maker says it pulls on bare steel. Left out where they measure something else. */
  pullKgf?: number
}

export type SnapSettings = {
  enabled: boolean
  grid: boolean
  gridStep: number
  endpoints: boolean
  midpoints: boolean
  quarterPoints: boolean
  guides: boolean
  hardware: boolean
}

/**
 * Backdrop — a persistent image embedded in the document, independent of TracingOverlay.
 * Mirrors the Delphi TBackdrop entity: bitmap bytes embedded as a data URL, custom
 * rotation pivot, DPI for physical sizing, and per-instance undo history.
 */
export type Backdrop = {
  id: string
  name: string
  /** Base64 data URL of the embedded bitmap (image/png, image/jpeg, etc). */
  bitmapDataUrl: string
  /** Native pixel dimensions of the bitmap. */
  bitmapWidth: number
  bitmapHeight: number
  /** Placement top-left in document mm. */
  leftTop: Point
  /** Rendered size in document mm. */
  width: number
  height: number
  /** Rotation angle in degrees. */
  angleDeg: number
  /**
   * Rotation pivot in document mm. When undefined, rotates around the center.
   * Matches TBackdrop.RotationCenter.
   */
  rotationCenter?: Point
  /** Source DPI — optional, mirrors TBackdrop.DPI for physical-size calibration. */
  dpi?: number
  /** Original file path, if provided by the user. */
  fullPath?: string
  visible: boolean
  locked: boolean
  opacity: number
}

export type BackdropUndoEntry = {
  leftTop: Point
  width: number
  height: number
  angleDeg: number
  rotationCenter?: Point
}

export type TracingOverlayKind = 'image' | 'pdf'

export type TracingOverlay = {
  id: string
  name: string
  kind: TracingOverlayKind
  sourceUrl: string
  pdfSourceUrl?: string
  pdfPageNumber?: number
  pdfPageCount?: number
  visible: boolean
  locked: boolean
  opacity: number
  scale: number
  rotationDeg: number
  offsetX: number
  offsetY: number
  width: number
  height: number
  isObjectUrl?: boolean
  /** Source DPI — when set, used for physical-size calibration (mm per pixel = 25.4 / dpi). */
  dpi?: number
}

export type TextureSource = {
  sourceUrl: string
  license: string
  albedoUrl: string
  normalUrl?: string
  roughnessUrl?: string
}

export type LeatherImageCrop = {
  x: number
  y: number
  width: number
  height: number
}

/** An area no outline describes: the shapes around it, and a point inside to tell it from others they bound. */
export type LeatherArea = { shapeIds: string[]; at: Point }

export type LeatherImageFill = {
  id: string
  name: string
  imageDataUrl: string
  bitmapWidth: number
  bitmapHeight: number
  x: number
  y: number
  widthMm: number
  heightMm: number
  rotationDeg: number
  crop: LeatherImageCrop
  assignedShapeIds: string[]
  visible: boolean
  opacity: number
  dpi?: number
  flipX?: boolean
  flipY?: boolean
  /** A plain colour (hex) instead of the image. */
  color?: string
  /** Covered areas between lines, beside the whole outlines in `assignedShapeIds`. */
  areas?: LeatherArea[]
}

/** The place on a shape that one end of a dimension stays with. */
export type DimensionAnchor =
  /** `t` runs from 0 at the start to 1 at the end; the middle is 0.5. */
  | { shapeId: string; at: 'along'; t: number }
  | { shapeId: string; at: 'center' }
  /** Where two shapes cross. `t` tells several crossings of the same two apart. */
  | { shapeId: string; at: 'crossing'; otherShapeId: string; t: number }

export type DimensionKind = 'aligned' | 'horizontal' | 'vertical' | 'diameter' | 'radius'

export type DimensionLine = {
  id: string
  /** Absent on dimensions from older files, which keep the look they had. */
  kind?: DimensionKind
  /** What each end is on. An end without one is a fixed point. */
  startAnchor?: DimensionAnchor
  endAnchor?: DimensionAnchor
  /** A shape it measured is gone: the points below are where it last was. */
  loose?: boolean
  start: Point
  end: Point
  /** Across the measured line. On a circle or arc, how far the number stands beyond the rim. */
  offsetMm: number
  /** Shown instead of the measured number. */
  text?: string
  /** `text` was typed by a person, so it is marked as not measured. */
  textByHand?: boolean
  fontSizeMm?: number
  labelPoint?: Point
  labelRotationDeg?: number
  labelPlacement?: 'baseline' | 'center'
  arrowOnly?: boolean
  singleLine?: boolean
  textInside?: boolean
  textReverse?: boolean
  precision?: number
  layerId: string
  lineTypeId: string
}

export type PrintArea = {
  id: string
  offsetX: number
  offsetY: number
  widthMm: number
  heightMm: number
  scalePercent: number
}

export type CommunityPatternProvenance = {
  kind: 'community-pattern'
  patternId: string
  version: number
  title: string
  author: string
  license: 'CC0-1.0' | 'CC-BY-4.0' | 'CC-BY-NC-4.0'
  attribution: string
}

/** What was changed by hand about one step. */
export type StepChange = { note?: string; isHidden?: boolean; isDone?: boolean }

/** How it is made. The steps themselves are read off the drawing; this is what the drawing cannot say. */
export type MakingPlan = {
  /** Stitch holes are punched in the flat pieces, or pierced through all the layers once they are glued. Flat when nothing is said. */
  holes?: 'flat' | 'glued'
  /** Round corners are cut on every piece, or trimmed through all the layers once they are glued. Flat when nothing is said. */
  corners?: 'flat' | 'glued'
  threadEnds?: 'melted' | 'glued' | 'inside'
  /** How thick the thread is. As goes with the distance between the stitches when nothing is said. */
  threadMm?: number
  /** By the id of the step. */
  changes?: Record<string, StepChange>
  own?: Array<{ id: string; text: string }>
  /** Ids of steps in the order they were put in. */
  order?: string[]
}

export type DocFile = {
  version: 1
  units: 'mm'
  manufacturing?: import('../io/manufacturing/manufacturing-settings').ManufacturingSettings
  documentName?: string
  layers: Layer[]
  activeLayerId: string
  sketchGroups?: SketchGroup[]
  activeSketchGroupId?: string | null
  lineTypes: LineType[]
  activeLineTypeId: string
  objects: Shape[]
  foldLines: FoldLine[]
  stitchHoles?: StitchHole[]
  constraints?: ParametricConstraint[]
  patternPieces?: PatternPiece[]
  pieceInterfaces?: PieceInterface[]
  assemblyConnections?: AssemblyConnection[]
  pieceGrainlines?: PieceGrainline[]
  pieceLabels?: PieceLabel[]
  piecePlacementLabels?: PiecePlacementLabel[]
  seamAllowances?: Array<PieceSeamAllowance | LegacySeamAllowance>
  pieceNotches?: PieceNotch[]
  hardwareMarkers?: HardwareMarker[]
  snapSettings?: SnapSettings
  showAnnotations?: boolean
  tracingOverlays?: TracingOverlay[]
  backdrops?: Backdrop[]
  projectMemo?: string
  communityProvenance?: CommunityPatternProvenance[]
  making?: MakingPlan
  stitchAlwaysShapeIds?: string[]
  stitchThreadColor?: string
  piecePlacements3d?: PiecePlacement3D[]
  seamConnections?: SeamConnection[]
  faceJoins?: FaceJoin[]
  threePreviewSettings?: ThreePreviewSettings
  avatars?: AvatarSpec[]
  threeTextureSource?: TextureSource | null
  threeTextureShapeIds?: string[]
  leatherImageFills?: LeatherImageFill[]
  activeLeatherImageFillId?: string | null
  showCanvasRuler?: boolean
  /** Grid visibility saved with the drawing (reference `gridVisible`). */
  showGrid?: boolean
  showDimensions?: boolean
  dimensionLines?: DimensionLine[]
  printAreas?: PrintArea[]
}

export type Viewport = {
  x: number
  y: number
  scale: number
}
