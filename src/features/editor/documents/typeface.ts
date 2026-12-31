/**
 * The letters documents are set in. Both fonts are the app's own files, fetched when a
 * document first needs them: Source Sans 3, and Noto Sans JP (5 MB) only when something
 * is written in Japanese.
 */

import { fontCharacters, lazyResource, text, type FontCharacters, type TextLook, type TextRun } from 'document-kit'
import japaneseUrl from '../../../assets/fonts/NotoSansJP-Regular.ttf?url'
import boldUrl from '../../../assets/fonts/SourceSans3-SemiBold.ttf?url'
import regularUrl from '../../../assets/fonts/SourceSans3-Regular.ttf?url'

export type FaceName = 'regular' | 'bold' | 'japanese'
export type LoadFace = (name: FaceName) => Promise<Uint8Array>
type NamedFont = { family: string; bytes: Uint8Array; weight?: number }
type Face = NamedFont & { letters: FontCharacters }

export const FAMILY = 'Source Sans 3'
const JAPANESE_FAMILY = 'Noto Sans JP'
const URLS: Record<FaceName, string> = { regular: regularUrl, bold: boldUrl, japanese: japaneseUrl }
/** Kanji, kana and the marks and full-width letters set with them. */
const JAPANESE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\u30fb\u30fc\u3200-\u33ff\uff00-\uffef]/u

const faceLoader = (name: FaceName) => lazyResource(async () => {
  const response = await fetch(URLS[name])
  if (!response.ok) throw new Error(`The font did not load (${response.status}).`)
  return new Uint8Array(await response.arrayBuffer())
})
const loaders = { regular: faceLoader('regular'), bold: faceLoader('bold'), japanese: faceLoader('japanese') }
const fetchFace: LoadFace = (name) => loaders[name]()

export const lettersOf = fontCharacters

// The same file may supply both weights. Only glyph coverage belongs to the file.
function faceOf(bytes: Uint8Array, family: string, weight?: number): Face {
  return { family, bytes, letters: lettersOf(bytes), ...(weight ? { weight } : {}) }
}

export type Typeface = {
  /** The text as runs, each in the font that has its letters. */
  say: (value: string, look?: TextLook) => TextRun[]
  fonts: NamedFont[]
  /** The fonts small enough to go into a Word file. */
  latin: NamedFont[]
  /** Letters that were asked for and are in none of the fonts. */
  missing: Set<string>
}

function typeface(regular: Face, bold: Face, japanese: Face | null): Typeface {
  const missing = new Set<string>()
  // A page with any Japanese is all in the Japanese font where it can be: the two do not stand on the same line.
  const family = japanese ? [japanese, regular] : [regular]
  const familyOf = (letter: string) => {
    const face = family.find(({ letters }) => letters.has(letter.codePointAt(0)!))
    if (!face) missing.add(letter)
    return (face ?? family[0]).family
  }
  return {
    say(value, look = {}) {
      const runs: TextRun[] = []
      // No font here has the sign for a diameter; the letter Ø is the usual stand-in, as in the pattern PDF.
      for (const letter of value.normalize('NFC').replaceAll('⌀', 'Ø').replace(/\p{Cc}+/gu, ' ').replace(/[\p{Cf}\ufe00-\ufe0f]/gu, '')) {
        const font = familyOf(letter)
        const last = runs.at(-1)
        if (last?.font === font) last.text += letter
        else runs.push(text(letter, { ...look, font }))
      }
      return runs
    },
    fonts: [regular, bold, ...(japanese ? [japanese] : [])].map(({ family, bytes, weight }) => ({ family, bytes, ...(weight ? { weight } : {}) })),
    latin: [regular, bold].map(({ family, bytes, weight }) => ({ family, bytes, ...(weight ? { weight } : {}) })),
    missing,
  }
}

/** The fonts for a document, found by writing it once. */
export async function typefaceFor(write: (type: Typeface) => unknown, load: LoadFace = fetchFace): Promise<Typeface> {
  const [regular, bold] = await Promise.all([load('regular'), load('bold')])
  const [plain, heavy] = [faceOf(regular, FAMILY), faceOf(bold, FAMILY, 700)]
  const latin = typeface(plain, heavy, null)
  write(latin)
  if (![...latin.missing].some((letter) => JAPANESE.test(letter))) return latin
  const both = typeface(plain, heavy, faceOf(await load('japanese'), JAPANESE_FAMILY))
  write(both)
  return both
}
