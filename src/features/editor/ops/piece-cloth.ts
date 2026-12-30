import type { ClothKind, PatternPiece, PieceCloth, PieceFace } from '../cad/cad-types'
import { colorName } from './edge-finish'

/** What leather is lined with, and how thick that usually is once glued on. */
export const CLOTHS: Record<ClothKind, { label: string; thicknessMm: number; weave: 'twill' | 'plain' | 'none'; roughness: number }> = {
  twill: { label: 'Cotton twill', thicknessMm: 0.35, weave: 'twill', roughness: 0.95 },
  canvas: { label: 'Canvas', thicknessMm: 0.6, weave: 'plain', roughness: 1 },
  satin: { label: 'Satin', thicknessMm: 0.15, weave: 'none', roughness: 0.4 },
  nylon: { label: 'Nylon', thicknessMm: 0.1, weave: 'plain', roughness: 0.6 },
  suede: { label: 'Suede', thicknessMm: 0.6, weave: 'none', roughness: 1 },
}
export const CLOTH_KINDS = Object.keys(CLOTHS) as ClothKind[]
export const CLOTH_COLORS = [
  { label: 'Black', color: '#1b1917' }, { label: 'Dark brown', color: '#3f2415' }, { label: 'Tan', color: '#b87a3f' }, { label: 'Red', color: '#a02424' },
  { label: 'Navy', color: '#1f2f56' }, { label: 'Green', color: '#2f5a3c' }, { label: 'White', color: '#f2ede4' },
]
export const [THINNEST_CLOTH_MM, THICKEST_CLOTH_MM] = [0.05, 3]

export const clothOf = (kind: ClothKind): PieceCloth => ({ kind, color: CLOTH_COLORS[0].color, thicknessMm: CLOTHS[kind].thicknessMm, side: 'back' })

/** Another cloth is as thick as that one usually is, unless a thickness was given by hand. */
export function withClothKind(cloth: PieceCloth | undefined, kind: ClothKind | ''): PieceCloth | undefined {
  if (kind === '') return undefined
  if (!cloth) return clothOf(kind)
  return { ...cloth, kind, thicknessMm: cloth.thicknessMm === CLOTHS[cloth.kind].thicknessMm ? CLOTHS[kind].thicknessMm : cloth.thicknessMm }
}

export function parsePieceCloth(value: unknown): Pick<PatternPiece, 'cloth'> {
  const { kind, color, thicknessMm, side } = (value ?? {}) as Partial<Record<keyof PieceCloth, unknown>>
  const known = CLOTH_KINDS.find((entry) => entry === kind)
  if (!known) return {}
  return { cloth: {
    kind: known, color: typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : CLOTH_COLORS[0].color, side: side === 'front' ? 'front' : 'back',
    thicknessMm: typeof thicknessMm === 'number' && Number.isFinite(thicknessMm) ? Math.min(THICKEST_CLOTH_MM, Math.max(THINNEST_CLOTH_MM, thicknessMm)) : CLOTHS[known].thicknessMm,
  } }
}

type Lined = { cloth?: PieceCloth }
/** How much cloth there is on this face of a piece, or on either. */
export const clothMm = (piece: Lined | undefined, face?: PieceFace) => (piece?.cloth && (!face || piece.cloth.side === face) ? piece.cloth.thicknessMm : 0)

export const clothColorName = colorName
