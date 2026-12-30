import type { PlacedHardware } from '../assembly/hardware-checks'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type {
  AvatarSpec,
  FoldLine,
  Layer,
  LineType,
  PatternPiece,
  PiecePlacement3D,
  SeamConnection,
  Shape,
  StitchHole,
  TextureSource,
  ThreePreviewSettings,
} from '../cad/cad-types'
import type { OutlineChainSegment } from '../ops/outline-detection'
import type { LeatherCover } from '../ops/leather-cover'
import type { DisplayUnit } from '../ops/unit-ops'
import type { StitchPair } from './final-product-types'
import type { RollPlan } from './opening'

export type OutlinePolygon = {
  polygon: { x: number; y: number }[]
  shapeIds: string[]
  layerId: string
  /**
   * Which run of polygon vertices each authored shape contributed. Carried from
   * the outline chain so the 3D path can name a whole side — a curved side is
   * dozens of sampled edges, and a seam that runs across several shapes needs
   * all of them. Dropping it here silently reduced every seam to its first edge.
   */
  segments?: OutlineChainSegment[]
}

export type ThreeBridgeDocument = {
  layers: Layer[]
  lineTypes: LineType[]
  shapes: Shape[]
  foldLines: FoldLine[]
  stitchHoles: StitchHole[]
  outlinePolygons: OutlinePolygon[]
  patternPieces: PatternPiece[]
  piecePlacements3d: PiecePlacement3D[]
  seamConnections: SeamConnection[]
  /**
   * Compiled seam stitches. Carried on the document rather than recompiled in
   * the bridge so the sew scrubber and the stitch chains agree on the count.
   */
  stitchPairs?: StitchPair[]
  /** Pieces joined to the faces of others, spot by spot. */
  faceJoins?: ResolvedFaceJoin[]
  /** Clasps, magnets and trim, with the piece each is on. */
  hardware?: PlacedHardware[]
  avatars: AvatarSpec[]
}

/** How a finished piece stands while it is being opened. */
export type OpenedLeather = {
  foldLines: FoldLine[]
  placements: PiecePlacement3D[]
  /** Snaps and buckles that are undone. */
  releasedJoinIds: readonly string[]
  /**
   * Leather that bends: the rest of this then has it lying open, with the flaps on it `flapsAt` of
   * their way, and `closed` says how far to roll it shut.
   */
  roll?: { plan: RollPlan; closed: number; temper: number; flapsAt: number }
}

export type ThreeMaterialState = {
  presetId: string | null
  leatherColor: string | null
  shadowsEnabled: boolean
}

export type ThreeBridgePresentationState = {
  themeMode: 'dark' | 'light'
  /** Unit the ground grid is ruled in. */
  displayUnit: DisplayUnit
  previewSettings: ThreePreviewSettings
  textureSource: TextureSource | null
  textureShapeIds: string[]
  /** Leather laid on the pattern, from the bottom up. */
  leatherCovers: readonly LeatherCover[]
  threadColor: string
  threadMm?: number
  material: ThreeMaterialState
}
