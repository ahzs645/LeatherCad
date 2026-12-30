import type { HardwareKind, SnapSettings, ThreePreviewSettings, Tool } from './cad/cad-types'
import type { DesktopRibbonTab, ExportRoleFilters, MobileOptionsTab } from './editor-types'

export const GRID_EXTENT = 4000
export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 40
/**
 * Below this, the editor falls back to the compact single-pane shell.
 *
 * This used to be 1100px, which put every tablet on the phone side of a hard
 * fork: a 1024x768 iPad lost the ribbon, the document tree, the tool rail and
 * all four inspectors, and with them the only route to creating a pattern piece
 * or editing a seam. 768 is the boundary where a docked inspector genuinely
 * stops fitting; between the two the workbench stays, with its inspector as an
 * edge sheet (see the medium-density rules in _responsive.scss).
 */
export const MOBILE_MEDIA_QUERY = '(max-width: 767px)'

/** Workbench, but with the inspector and rails folded away. */
export const MEDIUM_DENSITY_MEDIA_QUERY = '(min-width: 768px) and (max-width: 1100px)'
export const DEFAULT_FRONT_LAYER_COLOR = '#60a5fa'
export const DEFAULT_BACK_LAYER_COLOR = '#f97316'
export const STITCH_COLOR_DARK = '#f59e0b'
export const STITCH_COLOR_LIGHT = '#b45309'
export const FOLD_COLOR_DARK = '#ef4444'
export const FOLD_COLOR_LIGHT = '#dc2626'
export const DEFAULT_SEAM_ALLOWANCE_MM = 4
export const SUB_SKETCH_COPY_OFFSET_MM = 18

/** Grid snapping follows the lines drawn at the current zoom. */
export const AUTO_GRID_STEP = 0

export const DEFAULT_SNAP_SETTINGS: SnapSettings = {
  enabled: true,
  grid: true,
  gridStep: AUTO_GRID_STEP,
  endpoints: true,
  midpoints: true,
  quarterPoints: false,
  guides: true,
  hardware: true,
}

export const DEFAULT_THREE_PREVIEW_SETTINGS: ThreePreviewSettings = {
  mode: 'fold',
  explodedFactor: 0,
  finalFoldProgress: 1,
  finalFoldCamera: 'orbit',
  thicknessMm: 1.8,
  showSeams: true,
  showEdgeLabels: false,
  showPieceOutlines: false,
  showStressOverlay: true,
  showFoldStressOverlay: false,
  showFoldClashOverlay: false,
  usePhysicsRelaxation: true,
}

/** Edge paint colour a piece falls back to when paint is enabled without a choice. */
export const DEFAULT_EDGE_PAINT_COLOR = '#111827'

export const HARDWARE_PRESETS: Record<Exclude<HardwareKind, 'custom'>, { label: string; holeDiameterMm: number; spacingMm: number }> = {
  snap: { label: 'Snap', holeDiameterMm: 4, spacingMm: 0 },
  rivet: { label: 'Rivet', holeDiameterMm: 3, spacingMm: 0 },
  buckle: { label: 'Buckle', holeDiameterMm: 5, spacingMm: 18 },
  // These cut a shape of their own, or nothing. See ops/hardware-parts.
  clasp: { label: 'Turn-lock clasp', holeDiameterMm: 0, spacingMm: 0 },
  magnet: { label: 'Hidden magnets', holeDiameterMm: 0, spacingMm: 0 },
  trim: { label: 'Metal trim', holeDiameterMm: 0, spacingMm: 0 },
  plate: { label: 'Hidden plate', holeDiameterMm: 0, spacingMm: 0 },
}

export const DEFAULT_EXPORT_ROLE_FILTERS: ExportRoleFilters = {
  cut: true,
  stitch: true,
  fold: true,
  guide: true,
  mark: true,
}

export const HISTORY_LIMIT = 120
export const CLIPBOARD_PASTE_OFFSET = 12

export const TOOL_OPTIONS: Array<{ value: Tool; label: string }> = [
  { value: 'pan', label: 'Move' },
  { value: 'line', label: 'Line' },
  { value: 'polyline', label: 'Polyline' },
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'circle', label: 'Circle' },
  { value: 'ellipse', label: 'Ellipse' },
  { value: 'arc', label: 'Arc' },
  { value: 'bezier', label: 'Bezier' },
  { value: 'cubic', label: 'Cubic curve' },
  { value: 'fold', label: 'Fold' },
  { value: 'stitch-hole', label: 'Stitch Hole' },
  { value: 'hardware', label: 'Hardware' },
  { value: 'seam', label: 'Seam' },
  { value: 'seam-multi', label: 'Seam (Multi-Edge)' },
  { value: 'face-fixing', label: 'Rivet, snap or clasp' },
  { value: 'face-sew', label: 'Sew onto a face' },
  { value: 'piece-notch', label: 'Piece Notch' },
  { value: 'text', label: 'Text' },
  { value: 'freehand', label: 'Freehand' },
  { value: 'cut-line', label: 'Cut' },
  { value: 'dimension', label: 'Dimension' },
]

const base = import.meta.env.BASE_URL

export const DESKTOP_TOOL_ICON_ITEMS: Array<{ value: Tool; label: string; iconSrc: string }> = [
  { value: 'pan', label: 'Move', iconSrc: `${base}icons/leathercad/pan.svg` },
  { value: 'line', label: 'Line', iconSrc: `${base}icons/jsketcher/line.png` },
  { value: 'polyline', label: 'Polyline', iconSrc: `${base}icons/jsketcher/mline.png` },
  { value: 'rectangle', label: 'Rect', iconSrc: `${base}icons/leathercad/rectangle.svg` },
  { value: 'circle', label: 'Circle', iconSrc: `${base}icons/jsketcher/circle.png` },
  { value: 'ellipse', label: 'Ellipse', iconSrc: `${base}icons/leathercad/ellipse.svg` },
  { value: 'arc', label: 'Arc', iconSrc: `${base}icons/jsketcher/arc.png` },
  { value: 'bezier', label: 'Bezier', iconSrc: `${base}icons/leathercad/bezier.svg` },
  { value: 'cubic', label: 'Cubic curve', iconSrc: `${base}icons/leathercad/cubic.svg` },
  { value: 'fold', label: 'Fold', iconSrc: `${base}icons/leathercad/fold.svg` },
  { value: 'stitch-hole', label: 'Stitch', iconSrc: `${base}icons/leathercad/stitch.svg` },
  { value: 'hardware', label: 'Hardware', iconSrc: `${base}icons/leathercad/hardware.svg` },
  { value: 'seam', label: 'Seam', iconSrc: `${base}icons/leathercad/seam.svg` },
  { value: 'seam-multi', label: 'Seam+', iconSrc: `${base}icons/leathercad/seam-multi.svg` },
  { value: 'face-fixing', label: 'Rivet, snap or clasp', iconSrc: `${base}icons/leathercad/face-fixing.svg` },
  { value: 'face-sew', label: 'Sew onto a face', iconSrc: `${base}icons/leathercad/face-sew.svg` },
  { value: 'piece-notch', label: 'Notch', iconSrc: `${base}icons/leathercad/notch.svg` },
  { value: 'text', label: 'Text', iconSrc: `${base}icons/leathercad/text.svg` },
  { value: 'freehand', label: 'Freehand', iconSrc: `${base}icons/leathercad/freehand.svg` },
  { value: 'cut-line', label: 'Cut', iconSrc: `${base}icons/leathercad/cut.svg` },
]

export const MOBILE_OPTIONS_TABS: Array<{ value: MobileOptionsTab; label: string }> = [
  { value: 'view', label: 'View + Layers' },
  { value: 'pieces', label: 'Pieces + Seams' },
  { value: 'file', label: 'File' },
]

export const DESKTOP_RIBBON_TABS: Array<{ value: DesktopRibbonTab; label: string }> = [
  { value: 'build', label: 'Build' },
  { value: 'edit', label: 'Edit' },
  { value: 'stitch', label: 'Stitch' },
  { value: 'output', label: 'Output' },
  { value: 'view', label: 'View + Layers' },
]
