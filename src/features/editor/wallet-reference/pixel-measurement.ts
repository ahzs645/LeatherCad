import { measureReference } from './capture-geometry'
import { applyMeasurement, type WalletRecipe } from './recipe'
import { walletDimensions } from './spec'

/**
 * Replay the same calibration as the browser from image-space pixel coordinates.
 * The first two marks define a length (four define a plane), the last two the target.
 */
export function applyPixelMeasurement(recipe: WalletRecipe, text: string): WalletRecipe {
  if (text.length > 8192) throw new Error('Use an individual measurement, at most 8 KB.')
  const data: unknown = JSON.parse(text)
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Expected a measurement object.')
  const input = data as Record<string, unknown>
  const keys = ['field', 'source', 'timeSec', 'widthPx', 'heightPx', 'knownMm', 'knownHeightMm', 'marksPx', 'intervals']
  if (Object.keys(input).some((key) => !keys.includes(key))) throw new Error('Unexpected measurement field.')
  const { widthPx, heightPx, knownMm, knownHeightMm, marksPx, source, timeSec, intervals = 1 } = input
  const field = walletDimensions.find((name) => name === input.field)
  if (!field || typeof source !== 'string' || (timeSec !== undefined && typeof timeSec !== 'number')) {
    throw new Error('Specify a dimension, a label and an optional time in seconds.')
  }
  if (typeof widthPx !== 'number' || typeof heightPx !== 'number' ||
    !Number.isSafeInteger(widthPx) || !Number.isSafeInteger(heightPx) || widthPx < 1 || heightPx < 1) {
    throw new Error('Use positive image dimensions in pixels.')
  }
  if (typeof knownMm !== 'number' || (knownHeightMm !== undefined && typeof knownHeightMm !== 'number') ||
    typeof intervals !== 'number' || !Array.isArray(marksPx) || marksPx.length !== (knownHeightMm === undefined ? 4 : 6)) {
    throw new Error('Include two marks for a known edge or four corners for a known plane, then two target points.')
  }
  const points = (marksPx as unknown[]).map((mark) => {
    if (!Array.isArray(mark) || mark.length !== 2 || typeof mark[0] !== 'number' || typeof mark[1] !== 'number' ||
        mark[0] < 0 || mark[1] < 0 || mark[0] > widthPx || mark[1] > heightPx) {
      throw new Error('Each mark must be an [x, y] point inside this frame.')
    }
    return { x: mark[0], y: mark[1] }
  })
  const method = knownHeightMm === undefined ? 'scale' : 'plane'
  const result = measureReference({
    method, points: points.slice(0, -2), knownMm, knownHeightMm: knownHeightMm ?? 0,
  }, points.slice(-2), intervals)
  if (!result) throw new Error('Calibration failed. Check the point order, spacing and interval count.')
  return applyMeasurement(recipe, {
    method, knownMm, knownHeightMm, source, field, timeSec, intervals,
    valueMm: Math.round(result.valueMm * 100) / 100,
    sensitivityMm: Math.round(result.sensitivityMm * 1000) / 1000,
    marks: points.map(({ x, y }) => ({ x: x / widthPx, y: y / heightPx })),
  })
}
