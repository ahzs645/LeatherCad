import {
  walletDefaults, walletDimensions, walletLabels, walletRanges,
  type WalletDesign, type WalletDimension, type WalletMeasurement, type WalletSpec,
} from './spec'

export const MAX_RECIPE_BYTES = 48 * 1024
export type WalletRecipe = {
  format: 'leathercad.wallet'
  version: 1
  spec: WalletSpec
  /** Current measurements only. A manual edit removes the previous attribution. */
  measurements: WalletMeasurement[]
}

export function walletRecipe(design: WalletDesign): WalletRecipe {
  return { format: 'leathercad.wallet', version: 1, spec: walletDefaults(design), measurements: [] }
}

function record(input: unknown, keys: readonly string[], context: string): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Expected ' + context + ' to be an object.')
  const extra = Object.keys(input).find((key) => !keys.includes(key))
  if (extra !== undefined) throw new Error('Unknown ' + context + ' field “' + extra.slice(0, 40) + '”.')
  return input as Record<string, unknown>
}

function numberIn(value: unknown, min: number, max: number, label: string) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(label + ' must be a number between ' + min + ' and ' + max + '.')
  }
  return value
}

export function checkDimension(field: WalletDimension, value: unknown): number {
  const { min, max } = walletRanges[field]
  return numberIn(value, min, max, walletLabels[field] + ' (mm)')
}

function color(input: unknown): string {
  if (typeof input !== 'string' || !/^#[0-9a-f]{6}$/i.test(input)) throw new Error('Use six-digit hex colours, such as #693830.')
  return input.toLowerCase()
}

export function validateWalletSpec(input: unknown): WalletSpec {
  const spec = record(input, ['design', 'hand', 'leatherColor', 'liningColor', 'threadColor', 'metal', ...walletDimensions], 'design')
  if (spec.design !== 'trifold' && spec.design !== 'book') throw new Error('Choose trifold or book.')
  if (spec.hand !== 'left' && spec.hand !== 'right') throw new Error('Choose left or right for the opening.')
  const clean = walletDefaults(spec.design)
  clean.hand = spec.hand
  clean.leatherColor = color(spec.leatherColor)
  // Recipes saved before there was a second leather used one colour and nickel snaps.
  clean.liningColor = spec.liningColor === undefined ? clean.leatherColor : color(spec.liningColor)
  clean.threadColor = color(spec.threadColor)
  const metal = spec.metal ?? 'nickel'
  if (metal !== 'nickel' && metal !== 'brass') throw new Error('Choose nickel or brass snaps.')
  clean.metal = metal
  for (const field of walletDimensions) clean[field] = checkDimension(field, spec[field])
  return clean
}

function measurement(input: unknown): WalletMeasurement {
  const raw = record(input, [
    'field', 'valueMm', 'source', 'timeSec', 'method', 'knownMm', 'knownHeightMm', 'marks', 'sensitivityMm', 'intervals',
  ], 'measurement')
  const field = walletDimensions.find((key) => key === raw.field)
  if (!field) throw new Error('The measurement needs a valid dimension.')
  if (typeof raw.source !== 'string' || !raw.source.trim() || raw.source.length > 128 || /[/\\\p{Cc}]/u.test(raw.source)) {
    throw new Error('Use only a short filename or label for the source.')
  }
  if (raw.method !== 'scale' && raw.method !== 'plane') throw new Error('Choose a scale or a plane to measure.')
  const result: WalletMeasurement = {
    field, source: raw.source.trim(), method: raw.method,
    knownMm: numberIn(raw.knownMm, 0.001, 100000, 'Scale length'),
    valueMm: checkDimension(field, raw.valueMm),
  }
  if (raw.method === 'plane' || raw.knownHeightMm !== undefined) {
    result.knownHeightMm = numberIn(raw.knownHeightMm, 0.001, 100000, 'Scale height')
  }
  if (raw.timeSec !== undefined) result.timeSec = numberIn(raw.timeSec, 0, Number.MAX_SAFE_INTEGER, 'Frame time')
  if (raw.sensitivityMm !== undefined) result.sensitivityMm = numberIn(raw.sensitivityMm, 0, Number.MAX_SAFE_INTEGER, 'Sensitivity')
  if (raw.intervals !== undefined) {
    result.intervals = numberIn(raw.intervals, 1, 100, 'Number of intervals')
    if (!Number.isInteger(result.intervals)) throw new Error('Count a whole number of intervals.')
  }
  if (raw.marks !== undefined) {
    if (!Array.isArray(raw.marks) || raw.marks.length !== (raw.method === 'plane' ? 6 : 4)) {
      throw new Error('Include calibration points and one measured segment.')
    }
    result.marks = raw.marks.map((mark) => {
      const { x, y } = record(mark, ['x', 'y'], 'point')
      return { x: numberIn(x, 0, 1, 'Horizontal fraction'), y: numberIn(y, 0, 1, 'Vertical fraction') }
    })
  }
  return result
}

export function parseWalletRecipe(text: string): WalletRecipe {
  if (text.length > MAX_RECIPE_BYTES || new TextEncoder().encode(text).byteLength > MAX_RECIPE_BYTES) {
    throw new Error('Choose a wallet recipe under 48 KB.')
  }
  let input: unknown
  try { input = JSON.parse(text) } catch { throw new Error('The recipe is not valid JSON.') }
  const raw = record(input, ['format', 'version', 'spec', 'measurements'], 'recipe')
  if (raw.format !== 'leathercad.wallet' || raw.version !== 1) throw new Error('Choose a version 1 Leather CAD wallet recipe.')
  const spec = validateWalletSpec(raw.spec)
  if (!Array.isArray(raw.measurements) || raw.measurements.length > walletDimensions.length) {
    throw new Error('Include a list with at most one measurement per dimension.')
  }
  const seen = new Set<WalletDimension>()
  const measurements = raw.measurements.map((item) => {
    const entry = measurement(item)
    if (seen.has(entry.field)) throw new Error('Duplicate measurement for ' + walletLabels[entry.field] + '.')
    if (entry.valueMm !== spec[entry.field]) throw new Error('The recorded measurement disagrees with ' + walletLabels[entry.field] + '.')
    seen.add(entry.field)
    return entry
  })
  return { format: 'leathercad.wallet', version: 1, spec, measurements }
}

export function updateRecipe(recipe: WalletRecipe, patch: Partial<Omit<WalletSpec, 'design'>>): WalletRecipe {
  const spec = validateWalletSpec({ ...recipe.spec, ...patch })
  if (spec.design !== recipe.spec.design) throw new Error('Start a separate recipe to switch designs.')
  const measurements = recipe.measurements.filter(({ field }) => spec[field] === recipe.spec[field])
  return { ...recipe, spec, measurements }
}

export function applyMeasurement(recipe: WalletRecipe, sample: WalletMeasurement): WalletRecipe {
  const entry = measurement(sample)
  return {
    ...recipe,
    spec: { ...recipe.spec, [entry.field]: entry.valueMm },
    measurements: [...recipe.measurements.filter(({ field }) => field !== entry.field), entry],
  }
}

export function dimensionSource(recipe: WalletRecipe, field: WalletDimension) {
  const { spec, measurements } = recipe
  if (measurements.some((m) => m.field === field)) return 'Measured'
  if (spec[field] !== walletDefaults(spec.design)[field]) return 'Edited'
  if (field === 'widthMm' || field === 'heightMm' || (field === 'thicknessMm' && spec.design === 'trifold')) return 'Maker'
  return 'Estimated'
}
