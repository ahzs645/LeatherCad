import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { summarisePattern } from '../ops/pattern-summary'
import { isFound, LIBRARY_PATTERNS, PATTERN_KINDS } from './pattern-library'
import { readLibraryPattern } from './pattern-library-docs'
import { PRESET_DOCS } from './sample-doc'

const same = (text: string) => text

describe('the pattern library', () => {
  it('has every sample that is made of pieces', () => {
    const listed = new Set(LIBRARY_PATTERNS.map(({ id }) => id))
    expect(listed.size).toBe(LIBRARY_PATTERNS.length)
    expect(PRESET_DOCS.filter(({ id, doc }) => (doc.patternPieces ?? []).length > 0 && !listed.has(id)).map(({ id }) => id)).toEqual([])
    for (const { id } of PATTERN_KINDS) expect(LIBRARY_PATTERNS.some(({ kind }) => kind === id)).toBe(true)
  })

  it.each(LIBRARY_PATTERNS.map(({ id }) => id))('%s can be read, counted and has a picture', async (id) => {
    const doc = await readLibraryPattern(id)
    expect(doc?.objects.length).toBeGreaterThan(0)
    expect(existsSync(`public/patterns/${id}.webp`)).toBe(true)
    expect(readFileSync(`public/patterns/${id}.webp`).length).toBeLessThan(40_000)
    const { picture, facts } = summarisePattern(doc!)
    expect(picture).toMatch(/^data:image\/svg/)
    expect(facts(same, 'mm').map(([what]) => what)).toContain('Pieces')
  })

  it('says nothing about a pattern it does not have', async () => {
    expect(await readLibraryPattern('nothing-of-the-kind')).toBeNull()
    expect(await readLibraryPattern('toString')).toBeNull()
  })

  it('finds by any of the words, in any order and whatever the case', () => {
    expect(isFound(['Trifold wallet with a middle pocket', 'Lined, for bills'], 'POCKET trifold')).toBe(true)
    expect(isFound(['Étui'], 'etui')).toBe(true)
    expect(isFound(['Tote bag'], 'wallet')).toBe(false)
    expect(isFound(['Tote bag'], '  ')).toBe(true)
  })
})
