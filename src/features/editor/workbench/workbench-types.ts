import type {
  FaceJoin,
  AvatarSpec,
  Layer,
  PatternPiece,
  PieceLabel,
  PieceNotch,
  PiecePlacementLabel,
  PieceSeamAllowance,
  SeamConnection,
  Shape,
  SketchGroup,
  StitchHole,
  HardwareMarker,
  TextureSource,
  TracingOverlay,
} from '../cad/cad-types'

export type WorkbenchRibbonTab = 'draft' | 'modify' | 'piece' | 'stitch' | 'output'
/**
 * Which surfaces the workspace shows. `both` puts the flat canvas and the model
 * side by side as co-equal lanes — the arrangement Seamer Studio defaults to,
 * and the one that makes a seam legible: you pick an edge on one side and watch
 * it close on the other.
 */
export type WorkspaceMode = '2d' | 'both' | '3d'
export type SecondaryPreviewMode = 'hidden' | '2d-peek' | '3d-peek'
export type WorkbenchInspectorTab = 'inspect' | 'piece' | 'preview3d' | 'document'
export type WorkbenchIconName =
  | 'ai'
  | 'bezier-cp'
  | 'cubic'
  | 'box-stitch'
  | 'clear'
  | 'convert'
  | 'copy'
  | 'delete'
  | 'dimensions'
  | 'dxf'
  | 'export'
  | 'export-options'
  | 'fit'
  | 'grid'
  | 'help'
  | 'import'
  | 'inspect'
  | 'mandala'
  | 'mirror'
  | 'move'
  | 'nest'
  | 'next'
  | 'notes'
  | 'open'
  | 'offset'
  | 'eye'
  | 'eye-off'
  | 'lock'
  | 'unlock'
  | 'corner'
  | 'tangent'
  | 'spread'
  | 'dart'
  | 'paste'
  | 'pdf'
  | 'peek'
  | 'peek-off'
  | 'piece'
  | 'preset'
  | 'print'
  | 'redo'
  | 'reset'
  | 'resequence'
  | 'resize'
  | 'rotate'
  | 'ruler'
  | 'save'
  | 'scale'
  | 'seam'
  | 'face-fixing'
  | 'hardware'
  | 'settings'
  | 'simulator'
  | 'snap'
  | 'spiral'
  | 'stamp'
  | 'stitch'
  | 'stitch-var'
  | 'svg'
  | 'templates'
  | 'text'
  | 'tracing'
  | 'trim'
  | 'undo'
  | 'wizard'

export type DockLayoutState = {
  browserWidth: number
  inspectorWidth: number
  /** Width of the second surface as a peek beside a full-width primary. */
  peekWidth: number
  /**
   * Width of the second surface in `both` mode, where it is a co-equal lane.
   * Held apart from `peekWidth` so the two arrangements remember their own
   * proportions; null means "not chosen yet", which seeds an even split.
   */
  splitWidth: number | null
  activeInspectorTab: WorkbenchInspectorTab
  inspectorOpen: boolean
}

export type DocumentBrowserNodeKind =
  | 'section'
  | 'layer-group'
  | 'piece'
  | 'piece-label'
  | 'pattern-label'
  | 'seam-allowance'
  | 'notch'
  | 'placement-label'
  | 'seam-connection'
  | 'layer'
  | 'sketch'
  | 'tracing-overlay'
  | 'avatar'
  | 'texture-source'
  | 'preview-settings'

export type DocumentBrowserNode = {
  id: string
  kind: DocumentBrowserNodeKind
  label: string
  meta?: string
  selected?: boolean
  dimmed?: boolean
  locked?: boolean
  children?: DocumentBrowserNode[]
}

export type InspectorContext =
  | {
      kind: 'empty'
      title: string
      description: string
    }
  | {
      kind: 'shape'
      title: string
      description: string
      shape: Shape
    }
  | {
      kind: 'shape-multi'
      title: string
      description: string
      shapes: Shape[]
    }
  | {
      kind: 'piece'
      title: string
      description: string
      piece: PatternPiece
    }
  | {
      kind: 'stitch-hole'
      title: string
      description: string
      stitchHole: StitchHole
    }
  | {
      kind: 'hardware'
      title: string
      description: string
      hardwareMarker: HardwareMarker
    }

export type RibbonCommandItem = {
  id: string
  label: string
  /** Menu entries with the same group stay together, divided from the rest. */
  group?: string
  icon?: WorkbenchIconName
  disabled?: boolean
}

export type RibbonCommandGroup = {
  id: string
  title: string
  items: RibbonCommandItem[]
  /** Less used commands, listed behind one button. */
  menu?: RibbonCommandItem[]
}

export type QuickAction = {
  id: string
  label: string
  icon?: WorkbenchIconName
  disabled?: boolean
}

export type DocumentBrowserModelParams = {
  patternPieces: PatternPiece[]
  pieceLabels: PieceLabel[]
  seamAllowances: PieceSeamAllowance[]
  pieceNotches: PieceNotch[]
  piecePlacementLabels: PiecePlacementLabel[]
  seamConnections: SeamConnection[]
  faceJoins?: FaceJoin[]
  selectedPieceIds: string[]
  selectedSeamId: string | null
  layers: Layer[]
  activeLayerId: string
  sketchGroups: SketchGroup[]
  activeSketchGroupId: string | null
  tracingOverlays: TracingOverlay[]
  activeTracingOverlayId: string | null
  avatars: AvatarSpec[]
  threeTextureSource: TextureSource | null
}
