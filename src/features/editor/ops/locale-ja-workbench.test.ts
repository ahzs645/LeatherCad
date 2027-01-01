import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { GAP_TEXTS } from '../workbench/seam-gap-text'
import { USES } from '../workbench/what-fits-text'
import { DESKTOP_RIBBON_TABS, DESKTOP_TOOL_ICON_ITEMS, HARDWARE_PRESETS, MOBILE_OPTIONS_TABS, TOOL_OPTIONS } from '../editor-constants'
import { CLOTHS, CLOTH_COLORS } from './piece-cloth'
import { EDGE_COLORS, EDGE_SEALERS } from './edge-finish'
import { TEMPERS } from './leather-bending'
import { STAGES } from './making-steps'
import { MONEY_GROUPS, POCKET_ITEMS } from '../fit/pocket-items'
import { LEATHER_COLORS, LEATHER_PRESETS } from '../three/material-presets'
import { FILM_LOOKS, FILM_MOVES, FILM_PACES, FILM_QUALITIES, FILM_SIZES, FILM_TURNS, FILM_VIEWS } from '../three/opening-film'
import { COMMAND_HINTS, COMMAND_LABELS, TOOL_IDLE_HINTS } from './tool-shortcuts'
import { JAPANESE_UI } from './locale-dictionaries'
import { fillText } from './fill-text'

const EDITOR = path.join(process.cwd(), 'src/features/editor')
const PANELS = ['ThreePreviewPanel', 'EditorStatusBar', 'EditorCanvasPane', 'EditorPreviewPane', 'EditorDesktopShell', 'EdgeFinishFields', 'ClothFields', 'SeamConnectionEditor', 'StitchHolePanel', 'PieceInspectorContent', 'PieceInspectorModal', 'ToolOptionsBar', 'DimensionToolOptions']
const within = (folder: string) => (fs.readdirSync(path.join(EDITOR, folder), { recursive: true }) as string[]).map((name) => `${folder}/${name}`)
const FILES = [
  ...['workbench', 'tools', 'components/topbar', 'components/canvas'].flatMap(within).filter((name) => /\.tsx?$/.test(name) && !/\.test\./.test(name)),
  ...PANELS.map((name) => `components/${name}.tsx`),
  // Messages that these panels show.
  'fit/resize.ts', 'fit/note-list.ts', 'three/seam-closure-text.ts', 'hooks/useNoteList.ts', 'hooks/useOpeningFilm.ts', 'hooks/useResize.ts', 'hooks/useSeamAssembly.ts', 'hooks/useEditorStatusBarProps.ts', 'hooks/useThreePreviewController.ts',
]
/** Units, file formats, codes and names, the same in every language. */
const SAME = /^(?:mm|in|[XYWH]|SVG|DXF|PDF|LeatherC[Aa][Dd]|https?:.*|x,y|X — {2}Y —|mannequin-a|.*\.css)$/
const SAID_IN = ['t', 'sayNow', 'translateNow']
/** Fields of a list or a table whose text ends up on a button or beside a field. */
const SHOWN = ['label', 'title', 'hint', 'name', 'value', 'message', 'disabledReason']
/** Drawn paths of the icons, keys of the keyboard and names of errors. */
const NOT_SAID = /^(?:M[\d.]+[ aAhHvVlLqcC-].*|Enter|Escape|Arrow\w+|Page(?:Up|Down)|\w+Error)$/
/** A sentence, not an id: a capital first and a space or a lower-case letter after it. */
const isSentence = (text: string) => /^[A-Z][^A-Z]*[ a-z]/.test(text) && !/^[A-Z]\w*-/.test(text) && !NOT_SAID.test(text)

/** Every text of a file that is shown, and every shown text that no translation is asked for. */
function textsOf(file: string) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(EDITOR, file), 'utf8'), ts.ScriptTarget.Latest, true)
  const asked: Array<{ key: string; english: string }> = []
  const unasked: string[] = []
  const literals = (node: ts.Node | undefined): string[] => {
    if (!node) return []
    if (ts.isStringLiteralLike(node)) return [node.text]
    if (ts.isConditionalExpression(node)) return [...literals(node.whenTrue), ...literals(node.whenFalse)]
    if (ts.isParenthesizedExpression(node)) return literals(node.expression)
    if (ts.isBinaryExpression(node) && /^(?:\?\?|\|\||&&)$/.test(node.operatorToken.getText())) return [...literals(node.left), ...literals(node.right)]
    return []
  }
  const ask = (texts: string[]) => asked.push(...texts.map((text) => ({ key: text, english: text })))
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && SAID_IN.includes(node.expression.text)) {
      const [key, english] = node.arguments.map(literals)
      asked.push(...(key ?? []).map((text) => ({ key: text, english: node.expression.getText() === 't' && english?.[0] !== undefined ? english[0] : text })))
    }
    if (ts.isJsxText(node) && /[A-Za-z]/.test(node.text) && !SAME.test(node.text.trim())) unasked.push(node.text.trim())
    // This field translates its own label.
    if (ts.isJsxAttribute(node) && node.parent.parent.tagName.getText() === 'ExpressionField' && ['label', 'placeholder'].includes(node.name.getText())) ask(literals(node.initializer))
    else if (ts.isJsxAttribute(node) && ['aria-label', 'title', 'placeholder', 'alt'].includes(node.name.getText()) && node.initializer) {
      const given = ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer
      unasked.push(...literals(given).filter((text) => /[A-Za-z]/.test(text) && !SAME.test(text)))
      if (given && ts.isTemplateExpression(given) && [given.head.text, ...given.templateSpans.map(({ literal }) => literal.text)].some((text) => /[A-Za-z]{3}/.test(text.replace('(Enter)', '')))) unasked.push(given.getText())
    }
    if (ts.isJsxExpression(node) && node.expression && !ts.isJsxAttribute(node.parent)) unasked.push(...literals(node.expression).filter((text) => /[A-Za-z]/.test(text) && !SAME.test(text)))
    if (ts.isPropertyAssignment(node) && SHOWN.includes(node.name.getText())) ask(literals(node.initializer).filter(isSentence))
    // Tables of texts, and what the status line is given: it translates that itself.
    if (ts.isStringLiteralLike(node) && !ts.isImportDeclaration(node.parent) && !isFallback(node) && isSentence(node.text)) ask([node.text])
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { asked, unasked }
}

/** The English beside a key, `t('shape.groupInvalid', 'Invalid group parent')`: looked up by the key. */
function isFallback({ parent }: ts.Node) { return ts.isCallExpression(parent) && SAID_IN.includes(parent.expression.getText()) }

const isSaid = (key: string, english = key) => key.trim() === '' || SAME.test(english) || JAPANESE_UI[key] !== undefined || JAPANESE_UI[english] !== undefined
const labelsOf = (table: object) => Object.values(table).map((entry: string | { label: string }) => (typeof entry === 'string' ? entry : entry.label))

it('asks for a translation of every text in the workbench, the tools and the 3D preview', () => {
  expect(FILES.flatMap((file) => textsOf(file).unasked.map((text) => `${file}: ${text}`))).toEqual([])
})

it('has the Japanese for each of them', () => {
  expect(FILES.flatMap((file) => textsOf(file).asked.filter(({ key, english }) => !isSaid(key, english)).map(({ english }) => `${file}: ${english}`))).toEqual([])
})

it('has the Japanese for the lists these panels choose from', () => {
  const lists = [
    DESKTOP_RIBBON_TABS, DESKTOP_TOOL_ICON_ITEMS, HARDWARE_PRESETS, MOBILE_OPTIONS_TABS, TOOL_OPTIONS, CLOTHS, CLOTH_COLORS, EDGE_COLORS, EDGE_SEALERS, TEMPERS, STAGES, MONEY_GROUPS, LEATHER_COLORS, LEATHER_PRESETS, USES, ...Object.values(GAP_TEXTS),
    FILM_LOOKS, FILM_MOVES, FILM_PACES, FILM_QUALITIES, FILM_SIZES, FILM_TURNS, FILM_VIEWS, COMMAND_HINTS, COMMAND_LABELS, TOOL_IDLE_HINTS,
    POCKET_ITEMS.filter(({ label }) => /[A-Za-z]/.test(label)),
  ]
  expect([...new Set(lists.flatMap(labelsOf))].filter((text) => !isSaid(text))).toEqual([])
})

it('has the Japanese for the words put into a sentence', () => {
  const words = [
    ...TOOL_OPTIONS.map(({ value }) => value), ...Object.keys(HARDWARE_PRESETS), 'custom', 'round', 'slit', 'diamond', 'french', 'flat',
    'cut', 'stitch', 'fold', 'guide', 'mark', 'sewn', 'aligned', 'hinge', 'fixing', 'single notch', 'double notch', 'v notch', 'cross', 'box',
    'endpoint', 'midpoint', 'crossing', 'quarter', 'center', 'control', 'tangent', 'tangent-circle', 'grid', 'hardware', 'mandala',
    'mode.fold', 'mode.assembled', 'mode.avatar', 'mode.final', 'preparing', 'sampling', 'denoising', 'complete', '{size} taller', '{size} shorter', '{size} wider', '{size} narrower',
  ]
  expect(words.filter((word) => !isSaid(word))).toEqual([])
})

it('keeps the places for values', () => {
  const places = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort().join()
  const wrong = FILES.flatMap((file) => textsOf(file).asked).filter(({ key, english }) => JAPANESE_UI[key] !== undefined && places(JAPANESE_UI[key]) !== places(english))
  expect(wrong).toEqual([])
  expect(fillText('{a} of {b}, {c}', { a: '$&', b: 2 })).toBe('$& of 2, {c}')
})
