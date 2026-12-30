import { computeFrustumUnroll } from './frustum-ops'
import { fitWatchStrapLength } from './watch-strap-fit'
import {
  generateBoxJoint,
  generateCapPattern,
  generateDiceCup,
  generateJigsaw,
  generatePassCase,
  generateWatchStrap,
} from './wizard-ops'
import type {
  BoxJointParams,
  CapPatternParams,
  DiceCupParams,
  GeneratorParams,
  JigsawParams,
  PassCaseParams,
  WatchStrapParams,
  WizardResult,
  WizardType,
} from './wizard-types'

/** The settings of a generator under the names its parameters have. */
export type GeneratorValues = Record<string, number | string | boolean>

type FieldBase = {
  key: string
  label: string
  /** Left out while another setting makes it do nothing. */
  shown?: (values: GeneratorValues) => boolean
  /** What to type in, for a setting with nothing of its own on the pattern. */
  note?: string
}

export type NumberField = FieldBase & {
  kind: 'number'
  value: number
  unit?: 'mm'
  min?: number
  max?: number
  step?: number
  whole?: boolean
  /** Its length is not on the pattern; it decides the one that is. */
  decides?: string
}

export type GeneratorField =
  | NumberField
  | (FieldBase & { kind: 'choice'; value: string; options: [value: string, label: string][] })
  | (FieldBase & { kind: 'toggle'; value: boolean })

export type GeneratorProblem = { key: string; message: string; amount?: number }

export type Generator = {
  type: WizardType
  label: string
  fields: GeneratorField[]
  /** Values that are fine one by one but do not go together. */
  conflicts: (values: GeneratorValues) => GeneratorProblem[]
  /** Settings that follow from others, worked out from what was entered. */
  settle?: (values: GeneratorValues, changed: string) => GeneratorValues
}

const mm = (key: string, label: string, value: number, limits: Partial<NumberField> = {}): NumberField =>
  ({ kind: 'number', key, label, value, unit: 'mm', step: 1, ...limits })
const count = (key: string, label: string, value: number, limits: Partial<NumberField> = {}): NumberField =>
  ({ kind: 'number', key, label, value, step: 1, whole: true, ...limits })
const toggle = (key: string, label: string, value: boolean, shown?: FieldBase['shown']): GeneratorField =>
  ({ kind: 'toggle', key, label, value, shown })
const choice = (key: string, label: string, value: string, options: [string, string][]): GeneratorField =>
  ({ kind: 'choice', key, label, value, options })

/** Settings as plain numbers for the checks below. */
const numbers = (values: GeneratorValues) => new Proxy(values, { get: (from, key: string) => Number(from[key]) }) as unknown as Record<string, number>

const floor = (value: number, step = 0.01) => Math.floor(value / step + 1e-6) * step
const ceil = (value: number, step = 0.01) => Math.ceil(value / step - 1e-6) * step

const atMost = (key: string, value: number, limit: number, why: string, step = 0.01): GeneratorProblem[] =>
  value > limit + 1e-9 ? [{ key, message: `${why} Use {amount} or less.`, amount: floor(limit, step) }] : []
const atLeast = (key: string, value: number, limit: number, why: string, step = 0.01): GeneratorProblem[] =>
  value < limit - 1e-9 ? [{ key, message: `${why} Use {amount} or more.`, amount: ceil(limit, step) }] : []

const strapLength = (values: GeneratorValues) => {
  const { watchLength, wristCircumference, buckleLength, holeStartOffset } = numbers(values)
  return fitWatchStrapLength({ watchLength, wristCircumference, buckleLength, holeStartOffset })
}

const watchStrap: Generator = {
  type: 'watch-strap',
  label: 'Watch Strap',
  fields: [
    mm('totalLength', 'Total Length', 168, { min: 50 }),
    mm('watchLength', 'Watch Length', 44, { min: 0, decides: 'totalLength' }),
    mm('wristCircumference', 'Wrist Circumference', 170, { min: 80, decides: 'totalLength' }),
    mm('lugInnerWidth', 'Lug Inner Width', 22, { min: 5 }),
    mm('buckleInnerWidth', 'Buckle Inner Width', 20, { min: 5, note: 'The strap stays straight when the buckle is as wide as the lugs or wider.' }),
    mm('buckleLength', 'Buckle Length', 18, { min: 0, decides: 'totalLength' }),
    mm('taperLength', 'Taper Length', 40, { min: 0 }),
    count('holeCount', 'Hole Count', 7, { min: 1, max: 20 }),
    mm('holeSpacing', 'Hole Spacing', 5, { min: 1, step: 0.5 }),
    mm('holeStartOffset', 'Hole Start Offset', 60, { min: 0 }),
    mm('holeDiameter', 'Hole Diameter', 2, { min: 0.5, max: 10, step: 0.5 }),
    choice('tipShape', 'Tip Shape', 'pointed', [['pointed', 'Pointed'], ['round', 'Rounded'], ['square', 'Square']]),
    mm('keeperWidth', 'Keeper Width', 8, { min: 3, max: 30 }),
  ],
  conflicts: (values) => {
    const v = numbers(values)
    const room = v.totalLength - v.holeStartOffset - v.holeDiameter / 2
    if (room - v.holeDiameter / 2 < 0) return atMost('holeStartOffset', v.holeStartOffset, v.totalLength - v.holeDiameter, 'The first hole falls off the strap.')
    return [
      ...atMost('holeDiameter', v.holeDiameter, Math.min(v.lugInnerWidth, v.buckleInnerWidth) - 1, 'The hole is as wide as the strap.'),
      ...(v.holeCount > 1 ? atLeast('holeSpacing', v.holeSpacing, v.holeDiameter + 0.5, 'The holes run into each other.') : []),
      ...atMost('holeCount', v.holeCount, 1 + Math.floor((room - v.holeDiameter / 2) / v.holeSpacing + 1e-9), 'The holes run off the buckle end.', 1),
      ...atMost('taperLength', v.taperLength, v.totalLength, 'The taper is longer than the strap.'),
    ]
  },
  settle: (values, changed) => {
    const next = { ...values }
    if (changed === 'totalLength') next.lengthTyped = true
    if (changed === 'watchLength' || changed === 'wristCircumference' || changed === 'buckleLength') next.lengthTyped = false
    if (!next.lengthTyped) {
      const length = strapLength(next)
      if (Number.isFinite(length)) next.totalLength = length
    }
    return next
  },
}

const compact = (values: GeneratorValues) => values.compactSourceMode === true

const passCase: Generator = {
  type: 'pass-case',
  label: 'Pass Case',
  fields: [
    toggle('compactSourceMode', 'Compact source width/height mode', false),
    mm('sourceWidth', 'Source Width', 100, { min: 10, shown: compact }),
    mm('sourceHeight', 'Source Height', 70, { min: 10, shown: compact }),
    mm('cardWidth', 'Card Width', 86, { min: 10, shown: (values) => !compact(values) }),
    mm('cardHeight', 'Card Height', 54, { min: 10 }),
    mm('margin', 'Margin', 5, { min: 0, max: 20, step: 0.5 }),
    mm('cornerRadius', 'Corner Radius', 3, { min: 0, max: 20, step: 0.5 }),
    mm('flapHeight', 'Flap Height', 30, { min: 0, shown: (values) => !compact(values) }),
    count('pocketCount', 'Pocket Count', 2, { min: 1, max: 6 }),
    mm('stitchSpaceMm', 'Stitch Space', 5, { min: 0, step: 0.5 }),
    mm('stitchPitchMm', 'Stitch Pitch', 4, { min: 0.2, max: 100, step: 0.1, shown: (values) => Number(values.stitchSpaceMm) > 0 }),
  ],
  conflicts: (values) => {
    const v = numbers(values)
    const width = compact(values) ? v.sourceWidth : v.cardWidth + 2 * v.margin
    const height = compact(values) ? v.sourceHeight : v.cardHeight * 2 + 2 * v.margin + v.flapHeight
    const small = Math.min(width, height)
    return [
      ...(compact(values)
        ? [
            ...atLeast('sourceWidth', v.sourceWidth, 2 * v.margin + 11, 'Too narrow for the pocket slots.'),
            ...atLeast('sourceHeight', v.sourceHeight, v.cardHeight + 2 * v.margin + 1, 'The card and its margins do not fit in this height.'),
          ]
        : []),
      ...atMost('cornerRadius', v.cornerRadius, small / 2, 'The corners run into each other.'),
      ...atMost('stitchSpaceMm', v.stitchSpaceMm, small / 4, 'The stitching lines run into each other.'),
      ...(v.stitchSpaceMm > 0 && v.stitchSpaceMm <= small / 4 ? atMost('stitchPitchMm', v.stitchPitchMm, small - 2 * v.stitchSpaceMm, 'Not one stitch fits along the side.') : []),
    ]
  },
}

const ownThickness = (values: GeneratorValues) => values.sameThickness !== true
const thickness = (key: string, label: string, shown = ownThickness) => mm(key, label, 3, { min: 0.1, step: 0.1, shown })

const boxJoint: Generator = {
  type: 'box-joint',
  label: 'Box Joint',
  fields: [
    mm('length', 'Length', 200, { min: 10 }),
    mm('width', 'Width', 100, { min: 10 }),
    mm('height', 'Height', 80, { min: 10 }),
    toggle('sameThickness', 'Use same thickness', true),
    mm('materialThickness', 'Material Thickness', 3, { min: 0.5, max: 10, step: 0.5, shown: (values) => !ownThickness(values) }),
    thickness('frontThicknessMm', 'Front Thickness'),
    thickness('backThicknessMm', 'Back Thickness'),
    thickness('leftThicknessMm', 'Left Thickness'),
    thickness('rightThicknessMm', 'Right Thickness'),
    thickness('bottomThicknessMm', 'Bottom Thickness'),
    thickness('lidThicknessMm', 'Lid Thickness', (values) => ownThickness(values) && values.lidMode !== 'none'),
    mm('pinWidthMm', 'Pin Width', 12, { min: 0, step: 0.5, note: 'Sets how many fingers there are; they are then spread evenly. Use 0 to give the number of fingers instead.' }),
    count('fingerCount', 'Finger Count', 5, { min: 2, max: 20, shown: (values) => !(Number(values.pinWidthMm) > 0) }),
    choice('boxMode', 'Box Mode', 'closed', [['closed', 'Closed'], ['open', 'Open']]),
    mm('pinOverhangMm', 'Pin Overhang', 0, { min: 0, step: 0.5, shown: (values) => values.boxMode === 'closed' }),
    choice('lidMode', 'Lid Mode', 'none', [['none', 'None'], ['drop-in', 'Drop-in'], ['sliding', 'Sliding']]),
    mm('grooveDepthMm', 'Groove Depth', 1, { min: 0, step: 0.1, note: 'How deep to cut the groove. The pattern shows where it goes, not how deep.' }),
    mm('grooveOffsetMm', 'Groove Offset', 4, { min: 0, step: 0.5, shown: (values) => Number(values.grooveDepthMm) > 0 }),
    mm('kerfCompensationMm', 'Kerf Compensation', 0, { step: 0.05, note: 'Added all round to make up for the width of the cut.' }),
    mm('bottomOffsetMm', 'Bottom Offset', 0, { step: 0.5, note: 'Moves the whole pattern on the drawing. The sizes stay the same.' }),
  ],
  conflicts: (values) => {
    const v = numbers(values)
    const wall = (key: string) => Math.max(0.1, ownThickness(values) ? v[key] : v.materialThickness)
    const [front, back, left, right, bottom] = ['frontThicknessMm', 'backThicknessMm', 'leftThicknessMm', 'rightThicknessMm', 'bottomThicknessMm'].map(wall)
    const short = Math.min(v.length, v.width)
    const smallest = Math.min(short, v.height)
    const wallKey = (key: string) => (ownThickness(values) ? key : 'materialThickness')
    const grooved = v.grooveDepthMm > 0
    return [
      ...atLeast('kerfCompensationMm', v.kerfCompensationMm, (1 - short) / 2, 'Nothing is left of the panels.'),
      ...atMost('pinWidthMm', v.pinWidthMm, smallest, 'The pin is wider than the shortest edge.'),
      ...(left + right >= v.length ? [{ key: wallKey('leftThicknessMm'), message: 'The walls fill the whole length. Use less than {amount}.', amount: ownThickness(values) ? floor(v.length - right) : floor(v.length / 2) }] : []),
      ...(front + back >= v.width ? [{ key: wallKey('frontThicknessMm'), message: 'The walls fill the whole width. Use less than {amount}.', amount: ownThickness(values) ? floor(v.width - back) : floor(v.width / 2) }] : []),
      ...(grooved && v.grooveDepthMm >= Math.min(front, back, left, right)
        ? [{ key: 'grooveDepthMm', message: 'The groove cuts right through the wall. Use less than {amount}.', amount: Math.min(front, back, left, right) }]
        : []),
      ...(!grooved ? []
        : bottom > smallest ? atMost(wallKey('bottomThicknessMm'), bottom, smallest, 'The groove for the bottom is wider than the panel.')
          : atMost('grooveOffsetMm', v.grooveOffsetMm, smallest - bottom, 'The groove falls off the panel.')),
    ]
  },
}

const jigsaw: Generator = {
  type: 'jigsaw',
  label: 'Jigsaw',
  fields: [
    count('columns', 'Columns', 4, { min: 2, max: 20 }),
    count('rows', 'Rows', 3, { min: 2, max: 20 }),
    mm('pieceSize', 'Piece Size', 40, { min: 10 }),
    mm('tabDepth', 'Tab Depth', 10, { min: 1, max: 30 }),
    mm('tabWidth', 'Tab Width', 15, { min: 1, max: 30 }),
    toggle('randomizeTabs', 'Randomize tabs', false),
    count('randomSeed', 'Random Seed', 1, { min: 1, note: 'Each number gives another arrangement of the tabs.', shown: (values) => values.randomizeTabs === true }),
    toggle('flatEdges', 'Flat outer edges', true),
    toggle('flattenPath', 'Flatten generated path', false),
  ],
  conflicts: (values) => {
    const v = numbers(values)
    // A tab is widest at its top: 1.3 times its neck.
    if (values.randomizeTabs !== true) {
      return [
        ...atMost('tabWidth', v.tabWidth, v.pieceSize / 1.3, 'The tab is wider than the piece.'),
        ...atMost('tabDepth', v.tabDepth, v.pieceSize / 2 - 0.5, 'The tabs from opposite sides run into each other.'),
      ]
    }
    // Shuffled tabs can also come in from both sides of a corner.
    const widest = (v.pieceSize / 2 - 1) / 0.65
    return v.tabWidth > widest
      ? atMost('tabWidth', v.tabWidth, widest, 'The tabs of neighbouring sides cross.')
      : atMost('tabDepth', v.tabDepth, v.pieceSize / 2 - v.tabWidth * 0.65, 'The tabs of neighbouring sides cross.')
  },
}

const diceCup: Generator = {
  type: 'dice-cup',
  label: 'Dice Cup',
  fields: [
    mm('topDiameter', 'Top Diameter', 70, { min: 10 }),
    mm('bottomDiameter', 'Bottom Diameter', 50, { min: 10 }),
    mm('height', 'Height', 100, { min: 10, note: 'On a cup that widens, the pattern is a little longer: it runs along the slope.' }),
    count('segments', 'Segments', 8, { min: 3, max: 24 }),
    toggle('includeBottom', 'Include bottom piece', true),
    mm('leatherThickness', 'Leather Thickness', 0, { min: 0, step: 0.5, note: 'Makes the pattern smaller, so that the finished cup has the size asked for.' }),
    { kind: 'number', key: 'compensationFactor', label: 'Compensation Factor', value: 0.5, min: 0, max: 1, step: 0.05, note: 'How much of the leather thickness is taken off the radius.', shown: (values) => Number(values.leatherThickness) > 0 },
    mm('stitchOffsetBottomRim', 'Stitch Offset — Bottom Rim', 0, { min: 0, step: 0.5 }),
    mm('stitchOffsetSide', 'Stitch Offset — Side Edges', 0, { min: 0, step: 0.5 }),
    mm('stitchOffsetBottomDisc', 'Stitch Offset — Bottom Disc', 0, { min: 0, step: 0.5, shown: (values) => values.includeBottom === true }),
    toggle('stitchTopRim', 'Stitch top rim', false),
    mm('stitchOffsetTopRim', 'Stitch Offset — Top Rim', 0, { min: 0, step: 0.5, shown: (values) => values.stitchTopRim === true }),
  ],
  conflicts: (values) => {
    const v = numbers(values)
    const takenOff = v.leatherThickness * v.compensationFactor
    const small = Math.min(v.topDiameter, v.bottomDiameter) / 2
    if (takenOff >= small - 1) return atMost('leatherThickness', v.leatherThickness, (small - 1) / v.compensationFactor, 'Leather this thick leaves no room inside the cup.')
    const slope = computeFrustumUnroll({ topRadius: v.topDiameter / 2 - takenOff, bottomRadius: v.bottomDiameter / 2 - takenOff, height: v.height })
    const long = slope ? slope.outerRadius - slope.innerRadius : v.height
    const narrow = (2 * Math.PI * (small - takenOff)) / v.segments
    const top = values.stitchTopRim === true ? v.stitchOffsetTopRim : 0
    return [
      ...atMost('stitchOffsetBottomRim', v.stitchOffsetBottomRim, Math.max(0, long - top - 1), 'The stitching line falls off the panel.'),
      ...(values.stitchTopRim === true ? atMost('stitchOffsetTopRim', v.stitchOffsetTopRim, long - 1, 'The stitching line falls off the panel.') : []),
      ...atMost('stitchOffsetSide', v.stitchOffsetSide, Math.max(0, narrow / 2 - 0.5), 'The stitching lines of both sides meet.'),
      ...(values.includeBottom === true ? atMost('stitchOffsetBottomDisc', v.stitchOffsetBottomDisc, v.bottomDiameter / 2 - takenOff - 1, 'Nothing is left inside the stitching line.') : []),
    ]
  },
}

const capPattern: Generator = {
  type: 'cap-pattern',
  label: 'Cap Pattern',
  fields: [
    count('panelCount', 'Crown Panels', 6, { min: 1, max: 12 }),
    mm('crownHeightMM', 'Crown Height', 99, { min: 20, step: 5 }),
    mm('panelGapMM', 'Panel Gap', 10, { min: 0, shown: (values) => Number(values.panelCount) > 1 }),
    mm('brimWidthMM', 'Brim Width', 180, { min: 60, step: 5 }),
    mm('brimDepthMM', 'Brim Depth', 70, { min: 20, step: 5 }),
    mm('brimBackRiseMM', 'Brim Back Rise', 8, { min: 0 }),
    mm('crownBulge', 'Crown Bulge', 6, { min: 0, note: 'How far the sides of a panel are pulled outward.' }),
    mm('baseSmile', 'Base Smile', 4, { min: 0 }),
    mm('seamMM', 'Seam Allowance', 5, { min: 0 }),
  ],
  conflicts: (values) => {
    const v = numbers(values)
    return [
      ...(v.panelCount > 1 ? atLeast('panelGapMM', v.panelGapMM, 2 * v.seamMM, 'The seam allowances of two panels overlap.') : []),
      ...atMost('brimBackRiseMM', v.brimBackRiseMM, 29, 'The brim runs into the crown panels.'),
    ]
  },
}

export const GENERATORS: Generator[] = [watchStrap, passCase, boxJoint, jigsaw, diceCup, capPattern]

export const generatorOf = (type: string) => GENERATORS.find((generator) => generator.type === type) ?? null

export function standardValues(generator: Generator): GeneratorValues {
  return cleanValues(generator, {})
}

/** Takes over what a file or the browser kept, and the standard for anything missing or not of its kind. */
export function cleanValues(generator: Generator, kept: unknown): GeneratorValues {
  const from = kept !== null && typeof kept === 'object' ? (kept as Record<string, unknown>) : {}
  const values: GeneratorValues = {}
  for (const field of generator.fields) {
    const value = from[field.key]
    const usable = field.kind === 'number' ? typeof value === 'number' && Number.isFinite(value)
      : field.kind === 'choice' ? field.options.some(([option]) => option === value)
        : typeof value === 'boolean'
    values[field.key] = usable ? (value as number | string | boolean) : field.value
  }
  if (generator.settle) {
    values.lengthTyped = from.lengthTyped === true
    return generator.settle(values, '')
  }
  return values
}

export const shownFields = (generator: Generator, values: GeneratorValues) =>
  generator.fields.filter((field) => field.shown?.(values) !== false)

/** What is wrong with the values, at most one thing per field. `amount` is the number that would do. */
export function generatorProblems(generator: Generator, values: GeneratorValues): GeneratorProblem[] {
  const problems: GeneratorProblem[] = []
  for (const field of shownFields(generator, values)) {
    if (field.kind !== 'number') continue
    const value = values[field.key]
    if (typeof value !== 'number' || !Number.isFinite(value)) problems.push({ key: field.key, message: 'Type a number.' })
    else if (field.min !== undefined && value < field.min) problems.push({ key: field.key, message: 'Use {amount} or more.', amount: field.min })
    else if (field.max !== undefined && value > field.max) problems.push({ key: field.key, message: 'Use {amount} or less.', amount: field.max })
    else if (field.whole && !Number.isInteger(value)) problems.push({ key: field.key, message: 'Use a whole number, such as {amount}.', amount: Math.round(value) })
  }
  // The checks between fields need every number to make sense first.
  if (problems.length > 0) return problems
  const seen = new Set<string>()
  return generator.conflicts(values).filter(({ key }) => !seen.has(key) && seen.add(key))
}

export function generatorParams(type: WizardType, values: GeneratorValues, layerId: string, lineTypeId: string): GeneratorParams {
  // A strap is as wide as its lugs, and as its buckle at the other end.
  const widths = type === 'watch-strap' ? { width: values.lugInnerWidth, buckleEndWidth: values.buckleInnerWidth } : {}
  return { ...values, ...widths, layerId, lineTypeId } as unknown as GeneratorParams
}

export function generatePattern(type: WizardType, params: GeneratorParams): WizardResult {
  switch (type) {
    case 'watch-strap': return generateWatchStrap(params as WatchStrapParams)
    case 'pass-case': return generatePassCase(params as PassCaseParams)
    case 'box-joint': return generateBoxJoint(params as BoxJointParams)
    case 'jigsaw': return generateJigsaw(params as JigsawParams)
    case 'dice-cup': return generateDiceCup(params as DiceCupParams)
    case 'cap-pattern': return generateCapPattern(params as CapPatternParams)
  }
}
