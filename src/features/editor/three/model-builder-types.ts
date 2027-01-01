import type { PlacedHardware } from '../assembly/hardware-checks'
import type { Group, Material, MeshStandardMaterial } from 'three'
import type {
  FoldLine,
  Layer,
  LineType,
  PatternPiece,
  PiecePlacement3D,
  SeamConnection,
  Shape,
  StitchHole,
  ThreePreviewSettings,
} from '../cad/cad-types'
import type { PieceMeshData } from './piece-mesh'
import type { LeatherSkins } from './leather-skins'
import type { LeatherStamps } from './leather-stamps'
import type { SharedMaterials } from './shared-materials'
import { ThreeFoldManager } from './fold-manager'
import type { StitchPair } from './final-product-types'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { LaidLeather } from './joined-models'
import type { FoldDrapeStore } from './fold-drape-store'
import type { FilledPockets } from './contents-model'
import type { PieceLook } from './presentation'
import type { StepView } from './step-view'
import type { OutlinePolygon } from './three-bridge-types'
import type { Bounds2 } from './bridge/geometry-utils'

export type ModelTransform = {
  scale: number
  centerX: number
  centerY: number
}

export type BuildModelLayoutParams = {
  patternPieces: PatternPiece[]
  outlinePolygons: OutlinePolygon[]
  shapes: Shape[]
  foldLines: FoldLine[]
}

export type BuildModelLayoutResult = {
  pieceMeshes: PieceMeshData[]
  transform: ModelTransform
  documentBounds: Bounds2
}

export type ModelBuilderMaterials = {
  /**
   * Materials whose configuration repeats every rebuild. Taking them from here
   * rather than building them per rebuild is what keeps their compiled shader
   * programs alive across one — see `shared-materials.ts`.
   */
  shared: SharedMaterials
  leftMaterial: MeshStandardMaterial
  rightMaterial: MeshStandardMaterial
  leftTextureMaterial: MeshStandardMaterial
  rightTextureMaterial: MeshStandardMaterial
  assembledFrontMaterial: MeshStandardMaterial
  assembledBackMaterial: MeshStandardMaterial
  assembledSideMaterial: MeshStandardMaterial
  /** Leather laid on the pattern; it goes before every other material of the piece it is on. */
  leather?: LeatherSkins
  /** Letters pressed into the pieces. */
  stamps?: LeatherStamps
}

export type CommonRebuildParams = {
  layers: Layer[]
  lineTypes: LineType[]
  shapes: Shape[]
  foldLines: FoldLine[]
  stitchHoles: StitchHole[]
  outlinePolygons: OutlinePolygon[]
  patternPieces: PatternPiece[]
  piecePlacements3d: PiecePlacement3D[]
  seamConnections: SeamConnection[]
  /** Compiled seam stitches, used to draw a seam closing one stitch at a time. */
  stitchPairs?: StitchPair[]
  previewSettings: ThreePreviewSettings
  pieceMeshes: PieceMeshData[]
  transform: ModelTransform
  documentBounds: Bounds2
  threadColor: string
  /** As thick as goes with each row when nothing is said. */
  threadMm?: number
  texturedShapeIdSet: Set<string>
  hasActiveTexture: boolean
  materials: ModelBuilderMaterials
  preservedMaterials: Set<Material>
  fitControlsToModel: () => void
}

export type RebuildAssembledModelParams = CommonRebuildParams & {
  /**
   * Where fold drapes are cached and solved. A rebuild without one solves
   * every fold on the spot, which is the right answer for a test and the
   * wrong one for a slider.
   */
  foldDrape?: FoldDrapeStore
  /** Pieces joined to the faces of others, and the leather bent for that last time. */
  faceJoins?: ResolvedFaceJoin[]
  /** Snaps and buckles that are undone: shown, but holding nothing. */
  releasedJoinIds?: readonly string[]
  /** Those of them to be drawn shut all the same. */
  latchedJoinIds?: readonly string[]
  /** Part of the way through being made. */
  step?: StepView | null
  /** Colours to tell the pieces apart by, instead of the leather they are made of. */
  looks?: ReadonlyMap<string, PieceLook> | null
  /** Bills, cards and coins in the pockets. */
  filled?: FilledPockets | null
  /** Clasps, magnets and trim, with the piece each is on. */
  hardware?: readonly PlacedHardware[]
  laidLeather?: LaidLeather
  assembledGroup: Group
  finalProductGroup: Group
  staticSideGroup: Group
  foldingSideGroup: Group
  foldGuideGroup: Group
  avatarGroup: Group
  rebuildAvatarModel: () => Promise<void>
}

export type RebuildFoldModelParams = CommonRebuildParams & {
  staticSideGroup: Group
  foldingSideGroup: Group
  foldGuideGroup: Group
  assembledGroup: Group
  finalProductGroup: Group
  avatarGroup: Group
  foldingPivot: Group
  modelRoot: Group
  foldManager: ThreeFoldManager
}
