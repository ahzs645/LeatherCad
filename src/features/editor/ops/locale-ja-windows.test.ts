import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { DESKTOP_TOOL_ICON_ITEMS, HARDWARE_PRESETS } from '../editor-constants'
import { GENERATORS } from './generator-fields'
import { getBuiltinTranslation } from './locale-dictionaries'
import { HOLE_SHAPES } from './stitch-run'
import { COMMAND_HINTS, COMMAND_LABELS } from './tool-shortcuts'

const COMPONENTS = join(import.meta.dirname, '../components')
/** What reads the same in Japanese: units, file formats, names of products, keys, and what is typed as it stands. */
const SAME = /^(?:[XYZ]( \(mm\))?|XOR|DPI|URL|GUID|mm|px|cm|in|SVG|DXF|PDF|STL|JSON|LCAD|LCC|LeatherCad|YouTube|Twitter \/ X|\w+ \([A-Z]{3}\)|help|finish|x,y|@x,y|Georgia|Times New Roman|Courier New|Arial|Buy Me a Coffee|Helvetica, sans-serif|#[0-9a-f]+|r&lt;deg|&gt;|[KM]iB ·|x,y {2}\|.*|l, rect, offset 3.*|\{"schema_version".*|Enter|Escape|Home|End|Arrow\w+)$/i
/** Read by nobody who uses the app, or part of a drawing, or asked for under another key (the export formats). */
const UNSEEN = /^MIT License|^(?:LeatherCad — quick start|Mandala Section|Component|ErrorBoundary caught|Untitled project|JSON document|Garment JSON|SVG for a cutter|Configure STL|Export garment JSON|Image reader returned|Failed to read image)/
/** The drawing area, its bars and the inspector: not windows, and not looked at here. */
const WORKSPACE = /^(?:topbar|canvas)\/|^(?:ThreePreviewPanel|EditorStatusBar|EditorCanvasPane|EditorPreviewPane|EditorDesktopShell|EdgeFinishFields|ClothFields|SeamConnectionEditor|StitchHolePanel|PieceInspectorContent|PieceInspectorModal|ToolOptionsBar|DimensionToolOptions|SkiveFields|OptionsModal|DraftRecoveryDialog)\.tsx$/
const COPY_ATTRIBUTES = ['title', 'subtitle', 'placeholder', 'aria-label', 'alt', 'label']

const files = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? files(join(directory, entry.name)) : /\.tsx$/.test(entry.name) && !/\.test\./.test(entry.name) ? [join(directory, entry.name)] : [])

/** Every text an expression can come to, as far as the source says so. */
function textsOf(node: ts.Node | undefined): string[] {
  if (!node) return []
  if (ts.isStringLiteralLike(node)) return [node.text]
  if (ts.isParenthesizedExpression(node)) return textsOf(node.expression)
  if (ts.isConditionalExpression(node)) return [...textsOf(node.whenTrue), ...textsOf(node.whenFalse)]
  if (ts.isBinaryExpression(node) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.PlusToken].includes(node.operatorToken.kind)) return [...textsOf(node.left), ...textsOf(node.right)]
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return textsOf(node.right)
  return []
}

function readSource(file: string) {
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const asked: Array<[key: string, fallback: string]> = []
  const bare: string[] = []
  const written: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === 't') {
      for (const key of textsOf(node.arguments[0])) asked.push([key, textsOf(node.arguments[1])[0] ?? key])
      if (node.arguments[1]) return
    } else if (ts.isJsxText(node)) bare.push(node.text.trim())
    else if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent)) bare.push(...textsOf(node.expression))
    else if (ts.isJsxAttribute(node) && COPY_ATTRIBUTES.includes(node.name.getText(tree)) && node.initializer) {
      bare.push(...textsOf(ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer))
    }
    if (ts.isStringLiteralLike(node) && /^[A-Z].*[a-z]/.test(node.text) && !ts.isJsxAttribute(node.parent)) written.push(node.text)
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return { asked, written, bare: bare.filter((text) => /[A-Za-z]{2}/.test(text) && !SAME.test(text)) }
}

const sources = files(COMPONENTS).map((file) => ({ name: relative(COMPONENTS, file).replaceAll('\\', '/'), file })).filter(({ name }) => !WORKSPACE.test(name)).map(({ name, file }) => ({ name, ...readSource(file) }))
const isMissing = (text: string) => /[A-Za-z]{2}/.test(text) && !SAME.test(text) && getBuiltinTranslation('ja', text) === undefined

it('has the Japanese for every text the windows ask for', () => {
  expect(sources.length).toBeGreaterThan(80)
  expect(sources.flatMap(({ name, asked }) => asked.filter(([key, fallback]) => isMissing(key) && isMissing(fallback)).map(([key]) => `${name}: ${key}`))).toEqual([])
})

it('leaves no English standing in a window without asking for its translation', () => {
  expect(sources.flatMap(({ name, bare }) => bare.map((text) => `${name}: ${text}`))).toEqual([])
})

it('has the Japanese for the labels the windows keep in lists', () => {
  expect(sources.flatMap(({ name, written }) => written.filter((text) => !UNSEEN.test(text) && isMissing(text)).map((text) => `${name}: ${text}`))).toEqual([])
})

it('has the Japanese for the names of tools, commands, holes and fittings', () => {
  const said = [...Object.values(COMMAND_LABELS), ...Object.values(COMMAND_HINTS), ...HOLE_SHAPES.map(({ label }) => label), ...Object.values(HARDWARE_PRESETS).map(({ label }) => label), ...DESKTOP_TOOL_ICON_ITEMS.map(({ label }) => label)]
  expect(said.filter(isMissing)).toEqual([])
})

it('has the Japanese for the pattern generators and what they object to', () => {
  const said = GENERATORS.flatMap(({ label, fields }) => [label, ...fields.flatMap((field) => [field.label, field.note ?? '', ...(field.kind === 'choice' ? field.options.map(([, name]) => name) : [])])])
  const source = readFileSync(join(import.meta.dirname, 'generator-fields.ts'), 'utf8')
  const objections = [...source.matchAll(/\b(atMost|atLeast)\([^\n]*?, '([A-Z][^']*\.)'/g)].map(([, check, why]) => `${why} Use {amount} or ${check === 'atMost' ? 'less' : 'more'}.`)
  const plain = [...source.matchAll(/message: '([^']+)'/g)].map(([, text]) => text)
  expect(objections.length).toBeGreaterThan(15)
  expect([...said, ...objections, ...plain].filter(isMissing)).toEqual([])
})
