import type { EdgeSealer, PatternPiece, PieceEdgeFinish } from '../cad/cad-types'
import { DEFAULT_EDGE_PAINT_COLOR } from '../editor-constants'

export const RAW_EDGE: PieceEdgeFinish = { enabled: false, style: 'burnish' }

export const EDGE_SEALERS: Record<EdgeSealer, { label: string; roughness: number }> = {
  none: { label: 'Nothing', roughness: 0.55 },
  wax: { label: 'Wax, a soft shine', roughness: 0.38 },
  gum: { label: 'Burnishing gum, smooth', roughness: 0.26 },
  acrylic: { label: 'Clear acrylic, glossy', roughness: 0.1 },
}

export const EDGE_COLORS = [
  { label: 'Black', color: '#1b1917' }, { label: 'Dark brown', color: '#3f2415' }, { label: 'Chestnut', color: '#7a3f1d' }, { label: 'Tan', color: '#b87a3f' },
  { label: 'Red', color: '#a02424' }, { label: 'Navy', color: '#1f2f56' }, { label: 'Green', color: '#2f5a3c' }, { label: 'White', color: '#f2ede4' },
]

export type EdgeKind = 'raw' | 'burnish' | 'paint'
export const edgeKind = (finish: PieceEdgeFinish | undefined): EdgeKind => (finish?.enabled ? finish.style : 'raw')

/** How dull the edge looks. Paint shines a little by itself; what goes over it can only add to that. */
export const edgeRoughness = (finish: PieceEdgeFinish) =>
  Math.min(EDGE_SEALERS[finish.sealer ?? 'none'].roughness, finish.style === 'paint' ? 0.34 : 1)

/** Paint always has a colour. A burnished edge may keep the leather's own. */
export const edgeColor = (finish: PieceEdgeFinish) => finish.color ?? (finish.style === 'paint' ? DEFAULT_EDGE_PAINT_COLOR : null)

/** What was chosen before is kept while the edge is raw, so it is there on the way back. */
export function withEdge(finish: PieceEdgeFinish | undefined, change: Partial<Omit<PieceEdgeFinish, 'enabled' | 'style'>> & { kind?: EdgeKind }): PieceEdgeFinish {
  const { kind, ...rest } = change
  const next = { ...(finish ?? RAW_EDGE), ...rest }
  return kind === undefined ? next : { ...next, enabled: kind !== 'raw', style: kind === 'raw' ? next.style : kind }
}

/** The one finish these pieces share, or null when they differ. */
export function sharedEdge(pieces: readonly PatternPiece[]): PieceEdgeFinish | null {
  const [first, ...others] = pieces.map(({ edgeFinish }) => edgeFinish ?? RAW_EDGE)
  return first && others.every((finish) => edgeKey(finish) === edgeKey(first)) ? first : null
}

/** Edges with the same key are finished the same way. */
export const edgeKey = (finish: PieceEdgeFinish | undefined) =>
  (finish?.enabled ? [finish.style, edgeColor(finish) ?? '', finish.sealer ?? 'none'].join('|') : 'raw')

export const colorName = (color: string) => EDGE_COLORS.find((entry) => entry.color === color.toLowerCase())?.label ?? color.toLowerCase()
