import type {
  Backdrop,
  CommunityPatternProvenance,
  FaceJoin,
  DimensionLine,
  FoldLine,
  HardwareMarker,
  Layer,
  LeatherImageFill,
  LineType,
  LineTypeRole,
  PatternPiece,
  PieceInterface,
  AssemblyConnection,
  PiecePlacement3D,
  ParametricConstraint,
  PieceGrainline,
  PieceLabel,
  PiecePlacementLabel,
  PieceNotch,
  SeamConnection,
  PieceSeamAllowance,
  Point,
  Shape,
  SketchGroup,
  SnapSettings,
  StitchHole,
  ThreePreviewSettings,
  TextureSource,
  TracingOverlay,
  AvatarSpec,
} from './cad/cad-types'

export type MobileViewMode = 'editor' | 'preview' | 'split'
export type MobileOptionsTab = 'view' | 'pieces' | 'file'
export type ResolvedThemeMode = 'dark' | 'light'
export type ThemeMode = ResolvedThemeMode | 'system'
export type LegendMode = 'layer' | 'stack'
export type DxfVersion = 'r12' | 'r14' | 'r2004'
export type StitchHoleExportRenderMode = 'native' | 'dots' | 'single-lines'
export type AutoPitchMode = 'fixed' | 'variable' | 'set-num'
export type StitchAutoPitchSettings = {
  defaultMode: AutoPitchMode
  forceFitLastHole: boolean
  solverSteps: number
  precisionMm: number
  stopGapMm: number
  continueFromSelectedHole: boolean
}
export type DesktopRibbonTab = 'build' | 'edit' | 'stitch' | 'output' | 'view'
export type SidePanelTab = '3d' | 'layers'
export type SketchWorkspaceMode = 'assembly' | 'sketch'
export type ExportRoleFilters = Record<LineTypeRole, boolean>
export type { SecondaryPreviewMode, WorkbenchInspectorTab, WorkbenchRibbonTab, WorkspaceMode } from './workbench/workbench-types'

export type MobileLayerAction =
  | 'add'
  | 'rename'
  | 'toggle-visibility'
  | 'toggle-lock'
  | 'move-up'
  | 'move-down'
  | 'delete'
  | 'show-all'
  | 'hide-others'
  | 'merge-below'
  | 'flatten-all'
  | 'colors'

export type MobileFileAction =
  | 'file-tools'
  | 'save-json'
  | 'save-lcc'
  | 'load-json'
  | 'import-svg'
  | 'export-svg'
  | 'export-pdf'
  | 'export-dxf'
  | 'export-options'
  | 'local-projects'
  | 'template-repository'
  | 'pattern-tools'
  | 'pattern-generators'
  | 'import-tracing'
  | 'photo-trace'
  | 'import-pattern-pdf'
  | 'print-preview'
  | 'cutting-list'
  | 'instructions'
  | 'closure-library'
  | 'pattern-library'
  | 'wallet-studio'
  | 'undo'
  | 'redo'
  | 'copy'
  | 'paste'
  | 'delete'
  | 'toggle-3d'
  | 'clear'

export type SeamGuide = {
  id: string
  shapeId: string
  d: string
  bounds: { minX: number; minY: number; maxX: number; maxY: number }
  labelPoint: Point
  offsetMm: number
}

export type AnnotationLabel = {
  id: string
  text: string
  point: Point
  pieceId?: string
  rotationDeg?: number
  fontSizeMm?: number
  kind?: 'generic' | 'piece' | 'pattern'
  /** The outline of its piece; the text stays inside. */
  within?: Point[]
  /** Moved by hand: it stays where it was put. */
  isMoved?: boolean
}

export type PiecePlacementGuide = {
  id: string
  pieceId: string
  kind: PiecePlacementLabel['kind']
  point: Point
  rotationDeg: number
  widthMm: number
  heightMm: number
  text?: string
}

export type EditorSnapshot = {
  layers: Layer[]
  activeLayerId: string
  sketchGroups: SketchGroup[]
  activeSketchGroupId: string | null
  lineTypes: LineType[]
  activeLineTypeId: string
  shapes: Shape[]
  foldLines: FoldLine[]
  stitchHoles: StitchHole[]
  constraints: ParametricConstraint[]
  patternPieces: PatternPiece[]
  pieceInterfaces: PieceInterface[]
  assemblyConnections: AssemblyConnection[]
  pieceGrainlines: PieceGrainline[]
  pieceLabels: PieceLabel[]
  piecePlacementLabels: PiecePlacementLabel[]
  piecePlacements3d: PiecePlacement3D[]
  seamConnections: SeamConnection[]
  faceJoins: FaceJoin[]
  seamAllowances: PieceSeamAllowance[]
  pieceNotches: PieceNotch[]
  hardwareMarkers: HardwareMarker[]
  dimensionLines: DimensionLine[]
  snapSettings: SnapSettings
  showAnnotations: boolean
  tracingOverlays: TracingOverlay[]
  backdrops: Backdrop[]
  projectMemo: string
  communityProvenance?: CommunityPatternProvenance[]
  manufacturing?: import('./cad/cad-types').DocFile['manufacturing']
  making?: import('./cad/cad-types').DocFile['making']
  stitchAlwaysShapeIds: string[]
  stitchThreadColor: string
  threePreviewSettings: ThreePreviewSettings
  avatars: AvatarSpec[]
  threeTextureSource: TextureSource | null
  threeTextureShapeIds: string[]
  leatherImageFills: LeatherImageFill[]
  activeLeatherImageFillId: string | null
  showCanvasRuler: boolean
  showDimensions: boolean
  layerColorOverrides: Record<string, string>
  frontLayerColor: string
  backLayerColor: string
}
