import { expect, it } from 'vitest'
import { LIBRARY_PATTERNS, PATTERN_KINDS } from '../data/pattern-library'
import { readLibraryPattern } from '../data/pattern-library-docs'
import { JAPANESE_UI } from './locale-dictionaries'
import { summarisePattern } from './pattern-summary'

it('says everything about the patterns in Japanese', async () => {
  const missing = new Set<string>()
  const t = (text: string) => { if (!JAPANESE_UI[text]) missing.add(text); return text }
  for (const { name, about, credit } of LIBRARY_PATTERNS) { t(name); t(about); if (credit?.terms.includes('free')) t(credit.terms) }
  for (const { name } of PATTERN_KINDS) t(name)
  for (const id of ['trifold-magnets', 'trifold-hidden-snap', 'billfold']) summarisePattern((await readLibraryPattern(id))!).facts(t, 'mm')
  for (const said of ['Pattern library', 'Patterns', 'All patterns', 'My patterns', 'Search', 'Remove', 'Start', 'Choose a pattern to start from']) t(said)
  expect([...missing]).toEqual([])
})
