/**
 * The letters documents are set in. Both fonts are the app's own files, fetched when a
 * document first needs them: Source Sans 3, and Noto Sans JP (5 MB) only when something
 * is written in Japanese.
 */

import { text, type TextLook, type TextRun } from 'document-kit'
import japaneseUrl from '../../../assets/fonts/NotoSansJP-Regular.ttf?url'
import boldUrl from '../../../assets/fonts/SourceSans3-SemiBold.ttf?url'
import regularUrl from '../../../assets/fonts/SourceSans3-Regular.ttf?url'

export type FaceName = 'regular' | 'bold' | 'japanese'
export type LoadFace = (name: FaceName) => Promise<Uint8Array>
type NamedFont = { family: string; bytes: Uint8Array; weight?: number }
type Face = NamedFont & { letters: Set<number> }

export const FAMILY = 'Source Sans 3'
const JAPANESE_FAMILY = 'Noto Sans JP'
const URLS: Record<FaceName, string> = { regular: regularUrl, bold: boldUrl, japanese: japaneseUrl }
/** Kanji, kana and the marks and full-width letters set with them. */
const JAPANESE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\u30fb\u30fc\u3200-\u33ff\uff00-\uffef]/u

const loading = new Map<FaceName, Promise<Uint8Array>>()
const fetchFace: LoadFace = (name) => {
  const known = loading.get(name)
  if (known) return known
  const face = fetch(URLS[name]).then(async (response) => {
    if (!response.ok) throw new Error(`The font did not load (${response.status}).`)
    return new Uint8Array(await response.arrayBuffer())
  })
  face.catch(() => loading.delete(name))
  loading.set(name, face)
  return face
}

function tablesOf(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tables = Array.from({ length: view.getUint16(4) }, (_, index) => {
    const at = 12 + index * 16
    return { at, tag: String.fromCharCode(...bytes.subarray(at, at + 4)), offset: view.getUint32(at + 8) }
  })
  return { view, tables }
}

/** The letters a font can draw: its cmap table, formats 4 and 12. */
export function lettersOf(bytes: Uint8Array) {
  const { view, tables } = tablesOf(bytes)
  const letters = new Set<number>()
  const cmap = tables.find(({ tag }) => tag === 'cmap')?.offset
  if (cmap === undefined) return letters
  for (let index = 0; index < view.getUint16(cmap + 2); index += 1) {
    const at = cmap + view.getUint32(cmap + 8 + index * 8)
    if (view.getUint16(at) === 4) {
      const size = view.getUint16(at + 6)
      for (let segment = 0; segment < size; segment += 2) {
        const last = view.getUint16(at + 14 + segment)
        for (let code = view.getUint16(at + 16 + size + segment); code <= last && code < 0xffff; code += 1) letters.add(code)
      }
    } else if (view.getUint16(at) === 12) {
      for (let group = 0; group < view.getUint32(at + 12); group += 1) {
        const last = Math.min(view.getUint32(at + 20 + group * 12), 0x10ffff)
        for (let code = view.getUint32(at + 16 + group * 12); code <= last; code += 1) letters.add(code)
      }
    }
  }
  return letters
}

/** document-kit reads every kerning pair on each layout and uses none, most of its work. Under another name they are not looked for. */
function withoutKerning(bytes: Uint8Array) {
  const face = bytes.slice()
  for (const { at, tag } of tablesOf(face).tables) if (tag === 'GPOS') face[at] = 0x78
  return face
}

const faces = new WeakMap<Uint8Array, Face>()
function faceOf(bytes: Uint8Array, family: string, weight?: number) {
  const known = faces.get(bytes)
  if (known) return known
  const face: Face = { family, bytes: withoutKerning(bytes), letters: lettersOf(bytes), ...(weight ? { weight } : {}) }
  faces.set(bytes, face)
  return face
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
