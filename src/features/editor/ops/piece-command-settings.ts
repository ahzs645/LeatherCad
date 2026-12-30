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

export type DartSettings = {
  /** 0 to 9. Several are spread evenly between the corners of the edge. */
  count: number
  widthMm: number
  depthMm: number
  tip: 'point' | 'round' | 'drilled'
  tipRadiusMm: number
  holes: boolean
  /** Of the holes: how far apart, and how far in from the cut. */
  pitchMm: number
  marginMm: number
  /** Spread the edge by what the darts take out. */
  keepLength: boolean
  /** Otherwise shorten what the edge is sewn to by it. */
  partner: boolean
}

export const MOST_DARTS = 9

export function normalizeDartSettings(value: unknown): DartSettings {
  const input = value && typeof value === 'object' ? value as Partial<DartSettings> : {}
  return {
    count: Math.round(bounded(input.count, 1, 0, MOST_DARTS)),
    widthMm: bounded(input.widthMm, 12, 0.1, 1000),
    depthMm: bounded(input.depthMm, 30, 0.1, 1000),
    tip: input.tip === 'point' || input.tip === 'drilled' ? input.tip : 'round',
    tipRadiusMm: bounded(input.tipRadiusMm, 1.5, 0.1, 100),
    holes: input.holes !== false,
    pitchMm: bounded(input.pitchMm, 4, 0.5, 100),
    marginMm: bounded(input.marginMm, 3, 0.5, 100),
    keepLength: input.keepLength === true,
    partner: input.partner !== false,
  }
}
