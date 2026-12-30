import { describe, expect, it } from 'vitest'
import { sampleShapePoints } from '../cad/cad-geometry'
import { cleanValues, generatePattern, generatorParams, generatorProblems, GENERATORS, shownFields, standardValues, type Generator, type GeneratorValues } from './generator-fields'

const made = (generator: Generator, values: GeneratorValues) => generatePattern(generator.type, generatorParams(generator.type, values, 'l', 'c'))
const problems = (type: string, changes: GeneratorValues) => {
  const generator = GENERATORS.find((entry) => entry.type === type)!
  return generatorProblems(generator, { ...standardValues(generator), ...changes })
}

/** The same numbers every run. */
function dice(seed: number) {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

function anyValues(generator: Generator, next: () => number): GeneratorValues {
  const values = standardValues(generator)
  for (const field of generator.fields) {
    if (next() < 0.5) continue
    if (field.kind === 'toggle') values[field.key] = next() < 0.5
    else if (field.kind === 'choice') values[field.key] = field.options[Math.floor(next() * field.options.length)][0]
    else {
      const min = field.min ?? -5
      const value = min + next() * ((field.max ?? Math.max(20, field.value * 3)) - min)
      values[field.key] = field.whole ? Math.round(value) : Math.round(value * 2) / 2 || min
    }
  }
  return generator.settle?.(values, next() < 0.5 ? 'totalLength' : 'wristCircumference') ?? values
}

describe.each(GENERATORS)('$label settings', (generator) => {
  it('starts with values that work', () => {
    expect(generatorProblems(generator, standardValues(generator))).toEqual([])
  })

  it('names a number that works for every value it refuses', () => {
    const next = dice(7)
    for (let round = 0; round < 500; round += 1) {
      const values = anyValues(generator, next)
      const shown = new Set(shownFields(generator, values).map((field) => field.key))
      for (const problem of generatorProblems(generator, values)) {
        expect(shown).toContain(problem.key)
        const amount = problem.amount! - (problem.message.includes('less than') ? 0.01 : 0)
        const fixed = { ...values, [problem.key]: amount }
        expect(generatorProblems(generator, fixed).filter(({ key }) => key === problem.key), JSON.stringify({ problem, values })).toEqual([])
      }
    }
  })

  it('makes a sound pattern of every value it takes', () => {
    const next = dice(11)
    for (let round = 0; round < 150; round += 1) {
      const values = anyValues(generator, next)
      if (generatorProblems(generator, values).length > 0) continue
      const { shapes, measures } = made(generator, values)
      expect(shapes.length).toBeGreaterThan(3)
      for (const shape of shapes) for (const point of sampleShapePoints(shape, 2)) expect(Number.isFinite(point.x + point.y)).toBe(true)
      for (const { from, to } of Object.values(measures)) expect(Number.isFinite(from.x + from.y + to.x + to.y)).toBe(true)
    }
  })

  it('points out each length where it is on the pattern', () => {
    const values = standardValues(generator)
    const { measures } = made(generator, values)
    for (const field of shownFields(generator, values)) {
      if (field.kind !== 'number') continue
      const shown = measures[field.decides ?? field.key]
      // Whatever is not on the pattern says so in words.
      expect(Boolean(shown) || Boolean(field.note), field.key).toBe(true)
      if (!shown || shown.text !== undefined || field.decides || field.note) continue
      expect(Math.hypot(shown.to.x - shown.from.x, shown.to.y - shown.from.y), field.key).toBeCloseTo(Number(values[field.key]), 2)
    }
  })
})

describe('generator settings', () => {
  it('says what to change', () => {
    expect(problems('watch-strap', { holeCount: 20, holeSpacing: 10 })).toEqual([{ key: 'holeCount', message: 'The holes run off the buckle end. Use {amount} or less.', amount: 11 }])
    expect(problems('watch-strap', { holeCount: 2.5 })[0].message).toContain('whole number')
    expect(problems('pass-case', { cardWidth: Number.NaN })).toEqual([{ key: 'cardWidth', message: 'Type a number.' }])
    expect(problems('jigsaw', { tabDepth: 25 })[0]).toMatchObject({ key: 'tabDepth', amount: 19.5 })
    expect(problems('box-joint', { materialThickness: 1 })[0]).toMatchObject({ key: 'grooveDepthMm', amount: 1 })
  })

  it('lets the wrist decide the strap length until a length is typed', () => {
    const strap = GENERATORS[0]
    const standard = standardValues(strap)
    expect(standard.totalLength).toBe(168)
    const typed = strap.settle!({ ...standard, totalLength: 190 }, 'totalLength')
    expect(strap.settle!({ ...typed, holeCount: 3 }, 'holeCount').totalLength).toBe(190)
    expect(made(strap, typed).description).toContain('190mm total')
    expect(strap.settle!({ ...typed, wristCircumference: 200 }, 'wristCircumference').totalLength).toBe(198)
  })

  it('takes over only values it knows', () => {
    const kept = cleanValues(GENERATORS[0], { lugInnerWidth: 18, tipShape: 'star', holeCount: 'many', extra: 1, lengthTyped: true, totalLength: 120 })
    expect(kept).toMatchObject({ lugInnerWidth: 18, tipShape: 'pointed', holeCount: 7, totalLength: 120 })
    expect(kept).not.toHaveProperty('extra')
  })
})
