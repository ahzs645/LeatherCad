import { fillText, type Translate } from './fill-text'

/** What may stand in a `{place}` of a template. Any other place holds a name or a number and is kept as it is. */
const SAID_IF_KNOWN = new Set(['reason', 'result', 'note', 'notes', 'facts', 'tool'])
const HAS_TO_BE_KNOWN = new Set(['what', 'line'])
/** How two parts of a list are joined. It fits every text with a comma, so it is not a template to look for. */
export const LIST_JOIN = '{first}, {rest}'
const MOST_JOINED = 4
const MOST_REMEMBERED = 200

type Pattern = { template: string; head: string; tail: string; places: string[]; match: RegExp }

const compiled = new WeakMap<readonly string[], Pattern[]>()
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const slot = (name: string) => (name === 'count' ? '(\\d[\\d.,]*)' : '(.+?)')

function compile(template: string): Pattern {
  // Every second part is the name of a place.
  const parts = template.split(/\{(\w+)\}/)
  return {
    template, head: parts[0], tail: parts[parts.length - 1], places: parts.filter((_, index) => index % 2 === 1),
    match: new RegExp(`^${parts.map((part, index) => (index % 2 === 0 ? escaped(part) : slot(part))).join('')}$`, 's'),
  }
}

const literalLength = ({ template }: Pattern) => template.replace(/\{\w+\}/g, '').length
const isStrict = ({ places }: Pattern) => Number(places.some((place) => HAS_TO_BE_KNOWN.has(place)))

/** The templates as patterns, the one with the most words of its own first. Compiled once for each list. */
function patternsOf(templates: readonly string[]) {
  const known = compiled.get(templates) ?? templates.map(compile).sort((a, b) => literalLength(b) - literalLength(a) || isStrict(b) - isStrict(a))
  compiled.set(templates, known)
  return known
}

/**
 * Says a finished English message in the language of `t`: the exact text first, then the template it was made from,
 * then sentence by sentence. Names and numbers in it stay, and so does a text that nobody knows.
 */
export function statusSayer(templates: readonly string[], t: Translate): Translate {
  let patterns: Pattern[] | null = null
  const remembered = new Map<string, string>()

  const known = (text: string, isSentence = false): string | null => {
    const exact = t(text)
    if (exact !== text) return exact
    for (const { template, head, tail, places, match } of patterns ?? []) {
      if (!text.startsWith(head) || !text.endsWith(tail)) continue
      // The full stop is not part of the name before it.
      if (isSentence && tail === '' && !SAID_IF_KNOWN.has(places[places.length - 1])) continue
      const found = match.exec(text)
      if (!found) continue
      const values: Record<string, string> = {}
      const fits = places.every((place, index) => {
        const value = found[index + 1]
        const word = `${place}.${value}`
        const said = t(word)
        const phrase = said !== word ? said : HAS_TO_BE_KNOWN.has(place) ? known(value) : SAID_IF_KNOWN.has(place) ? sayPhrase(value, place === 'facts') : value
        values[place] = phrase ?? value
        return phrase !== null
      })
      if (fits) return fillText(t(template), values)
    }
    return null
  }

  /** The parts of a joined text, each said for itself. A part can hold the mark they are joined with. */
  const sayParts = (text: string, mark: string): { said: string[]; isWhole: boolean } | null => {
    const parts = text.split(mark)
    if (parts.length === 1) return null
    const said: string[] = []
    let unknown = 0
    for (let from = 0; from < parts.length;) {
      let next: string | null = null
      let to = from
      while (next === null && to < Math.min(parts.length, from + MOST_JOINED)) {
        to += 1
        const part = parts.slice(from, to).join(mark)
        // "St. Mark" is a name: one word is no sentence that follows another.
        if (mark === '. ' && from > 0 && !part.includes(' ')) continue
        next = (mark === '. ' && to < parts.length ? known(`${part}.`, true) : null) ?? known(part)
      }
      if (next === null) { unknown += 1; to = from + 1 }
      said.push(next ?? parts[from])
      from = to
    }
    return unknown < said.length ? { said, isWhole: unknown === 0 } : null
  }
  const asSentences = (said: string[]) => said.reduce((before, next) => {
    const sentence = /[.。]$/.test(before) ? before : fillText(t('{text}.'), { text: before })
    return sentence + (sentence.endsWith('。') ? '' : ' ') + next
  })
  const sayPhrase = (text: string, isList = false): string => {
    const facts = isList ? sayParts(text, ', ') : null
    if (facts) return facts.said.reduce((first, rest) => fillText(t(LIST_JOIN), { first, rest }))
    const exact = t(text)
    if (exact !== text) return exact
    // Sentences that are all known come first: the last name in a template would take the sentences after it.
    const sentences = sayParts(text, '. ')
    if (sentences?.isWhole) return asSentences(sentences.said)
    const whole = known(text) ?? known(text[0].toUpperCase() + text.slice(1))
    if (whole !== null) return whole
    const notes = sayParts(text, ' · ')
    if (notes) return notes.said.join(' · ')
    const warnings = sayParts(text, '; ') ?? sentences
    return warnings ? asSentences(warnings.said) : text
  }

  return (text) => {
    if (!text) return text
    patterns ??= patternsOf(templates).filter(({ template }) => t(template) !== template)
    if (patterns.length === 0) return t(text)
    const said = remembered.get(text) ?? sayPhrase(text)
    if (remembered.size >= MOST_REMEMBERED) remembered.clear()
    remembered.set(text, said)
    return said
  }
}
