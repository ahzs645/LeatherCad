import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'leathercad.generator-sizes.v1'
const load = () => import('./generator-sizes')

describe('generator sizes', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetModules()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('keeps the last sizes and named sets of each generator', async () => {
    const sizes = await load()
    sizes.rememberSizes('jigsaw', { rows: 5 })
    sizes.saveSizes('jigsaw', 'Small', { rows: 2 })
    sizes.saveSizes('jigsaw', 'Large', { rows: 9 })
    sizes.saveSizes('jigsaw', 'Small', { rows: 3 })
    sizes.deleteSizes('jigsaw', 'Large')
    vi.resetModules()
    expect((await load()).getGeneratorSizes()).toEqual({ type: 'jigsaw', last: { jigsaw: { rows: 5 } }, sets: { jigsaw: [{ name: 'Small', values: { rows: 3 } }] }, lasting: true })
  })

  it('starts afresh from anything it cannot read', async () => {
    for (const raw of ['{', '[]', 'null', '{"last":3,"sets":{"jigsaw":[null,{"name":""},{"name":"A"}]}}']) {
      localStorage.setItem(KEY, raw)
      vi.resetModules()
      const { last, sets } = (await load()).getGeneratorSizes()
      expect(last).toEqual({})
      expect(sets.jigsaw ?? []).toEqual(raw.includes('"A"') ? [{ name: 'A', values: {} }] : [])
    }
  })

  it('works until the page closes when the browser keeps nothing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const refuse = () => {
      throw new Error('refused')
    }
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse })
    const sizes = await load()
    expect(sizes.getGeneratorSizes().lasting).toBe(true)
    sizes.saveSizes('jigsaw', 'Small', { rows: 2 })
    expect(sizes.getGeneratorSizes()).toMatchObject({ lasting: false, sets: { jigsaw: [{ name: 'Small' }] } })
  })
})
