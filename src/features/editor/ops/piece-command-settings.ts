import type { SpreadMoves } from './piece-spread'

export const bounded = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback

export type SpreadSettings = {
  /** A length at the edge, an angle, or wherever the pointer is. */
  by: 'length' | 'angle' | 'pointer'
  /** Below 0 closes. */
  lengthMm: number
  angleDeg: number
  cuts: number
  moves: SpreadMoves
  /** Change what the edge is sewn to by the same length. */
  partner: boolean
}

export const MOST_CUTS = 24

export function normalizeSpreadSettings(value: unknown): SpreadSettings {
  const input = value && typeof value === 'object' ? value as Partial<SpreadSettings> : {}
  return {
    by: input.by === 'angle' || input.by === 'pointer' ? input.by : 'length',
    lengthMm: bounded(input.lengthMm, 10, -1000, 1000),
    angleDeg: bounded(input.angleDeg, 5, -180, 180),
    cuts: Math.round(bounded(input.cuts, 1, 1, MOST_CUTS)),
    moves: input.moves === 'larger' || input.moves === 'both' ? input.moves : 'smaller',
    partner: input.partner !== false,
  }
}
