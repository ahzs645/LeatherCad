import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { JAPANESE_UI } from './locale-dictionaries'
import { STATUS_TEMPLATES } from './locale-ja-status'
import { statusSayer } from './say-status'

const EDITOR = path.join(process.cwd(), 'src/features/editor')
const filesIn = (folder: string) => (fs.readdirSync(path.join(EDITOR, folder), { recursive: true }) as string[])
  .map((name) => path.join(folder, name)).filter((name) => /\.tsx?$/.test(name) && !/\.test\./.test(name) && !/ops\/locale/.test(name))

/** Commands whose result is a message for the status line. */
const ANSWERS = ['advanced-box-stitch-ops', 'clipper-ops', 'dart-command', 'edit-commands', 'mirror-command', 'piece-darts', 'piece-spread', 'piece-stretch', 'piece-swing', 'spread-command', 'tangent-command', 'wizard-ops']
  .map((name) => `ops/${name}.ts`)
/** What is said about a file when it is read or written. The inside of a sealed file is for whoever made it. */
const FILE_TALK = [...filesIn('io'), ...filesIn('ops/pattern-pdf'), 'templates/catalog-repository.ts', 'templates/template-repository.ts']
  .filter((name) => !/sealed|io-garment/.test(name))

/** Values that are built elsewhere, as they come. */
const BUILT: Record<string, string[]> = {
  amount: ['7 shape', '7 shapes'], 'built.counts': ['7 shapes, 7 stitch holes, 7 folds'], pivotNote: ['', ' (custom pivot)'], skippedSummary: ['', ' (7 unsupported entry skipped)', ' (7 unsupported entries skipped)'],
  verb: ['flip', 'mirror', 'reverse', 'rotate', 'scale', 'make horizontal', 'make vertical'], edge: ['left', 'right', 'top', 'bottom', 'middleH', 'middleV'], axisLabel: ['X', 'X/Y centers'],
  renderShape: ['round', 'slit', 'diamond', 'french', 'flat'], op: ['union', 'difference', 'intersection', 'xor'], tipShape: ['pointed', 'round', 'square'], boxMode: ['closed', 'open'], lidMode: ['none', 'drop-in', 'sliding'],
  "[...sides].join(' and ')": ['inside', 'outside', 'beside', 'inside and outside', 'outside and inside'], reduced: ['', ', reduced to 7 mm where a side is short'], pitch: ['7 mm apart', '7 to 7 mm apart'],
  'ops/tangent-command.ts size': ['', ', 7 mm long', ', radius 7 mm'], 'ops/tangent-command.ts count': ['7 answer', '7 answers'], 'ops/edit-commands.ts verb': ['Rounded', 'Cut'], 'nameOf(id)': ['line type 7', 'line type 7 (Zq)'], conversion: ['Converted 7 shape(s) to path', 'Converted a copy of 7 shape(s) to path'],
  'result.overlaps': ['Zq and Zq'], 'result.message': ['Box stitch generated from selection bounds'], 'result.summary': ['7 pieces · 7 stitch holes at 7 mm (7 SPI) · 7 seams · 7 folded piece · 7 warnings'], 'io/io-stl.ts label': ['Stitch hole diameter', 'Stitch hole length', 'Stitch hole width'],
  'io/lcad/lcad-export.ts label': ['constraints', 'pattern pieces', 'seam connections', 'assembly connections', 'seam allowances', 'hardware markers', 'face joins', 'tracing overlays', 'leather image fills'],
  "imported.warnings.join('; ')": ['Source editing recordings are not imported; Zq'], "warnings.join('; ')": ['Text is exported as DXF TEXT in whatever font the reader has, so its width can differ.'],
}
const NAMES = [['7'], ['Zq']]

const builtFor = (node: ts.Node) => BUILT[`${node.getSourceFile().fileName} ${node.getText()}`] ?? BUILT[node.getText()]

/** Every form a text of the source can take. A value nobody knows here is a number, or a name. */
function formsOf(node: ts.Node | undefined, unknown: string[]): string[] {
  if (!node) return []
  if (ts.isStringLiteralLike(node)) return [node.text]
  if (ts.isConditionalExpression(node)) return [...formsOf(node.whenTrue, unknown), ...formsOf(node.whenFalse, unknown)]
  if (ts.isParenthesizedExpression(node)) return formsOf(node.expression, unknown)
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const [left, right] = [node.left, node.right].map((side) => { const known = formsOf(side, unknown); return known.length ? known : builtFor(side) ?? [] })
    return left.flatMap((first) => right.map((rest) => first + rest))
  }
  if (ts.isBinaryExpression(node) && ['??', '||'].includes(node.operatorToken.getText())) return [...formsOf(node.left, unknown), ...formsOf(node.right, unknown)]
  if (!ts.isTemplateExpression(node)) return []
  return node.templateSpans.reduce((texts, { expression, literal }) => {
    const isPlural = ts.isCallExpression(expression) && expression.expression.getText() === 'plural' && ts.isStringLiteralLike(expression.arguments[1])
    const values = isPlural ? ['', 's'].map((end) => `7 ${(expression.arguments[1] as ts.StringLiteral).text}${end}`)
      : builtFor(expression) ?? (ts.isBinaryExpression(expression) || !formsOf(expression, unknown).length ? unknown : formsOf(expression, unknown))
    return texts.flatMap((text) => values.map((value) => text + value + literal.text))
  }, [node.head.text])
}

function textsOf(file: string) {
  const text = fs.readFileSync(path.join(EDITOR, file), 'utf8')
  if (!ANSWERS.includes(file) && !FILE_TALK.includes(file) && !/Status\(|applyLoadedDocument|resetDocument|loadedMessage|statusMessage/i.test(text)) return []
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const found: Array<{ where: string; forms: string[][] }> = []
  const add = (node: ts.Node | undefined) => {
    const forms = NAMES.map((unknown) => formsOf(node, unknown).filter((text) => /[A-Za-z]{2}/.test(text.replace(/Zq/g, ''))))
    if (node && forms[0].length) found.push({ where: `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`, forms })
  }
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node)) {
      const name = node.expression.getText()
      if (/(?:^|\.)(?:set|onSet|on)?Status$/i.test(name) || /(?:^|\.)(?:publish|applyLoadedDocument|resetDocument)$/.test(name) || (name === 'say' && file === 'hooks/useLinePalette.ts')) node.arguments.forEach(add)
      if (ANSWERS.includes(file) && /^(?:failed|parts\.push)$/.test(name)) node.arguments.forEach(add)
      if (FILE_TALK.includes(file) && /arnings\.(?:push|add)$|^warn$/.test(name)) node.arguments.forEach(add)
    }
    if (FILE_TALK.includes(file) && ts.isNewExpression(node) && node.expression.getText() === 'Error') add(node.arguments?.[0])
    if (ANSWERS.includes(file) && ts.isPropertyAssignment(node) && ['message', 'reason', 'done', 'description'].includes(node.name.getText())) add(node.initializer)
    if (ts.isVariableDeclaration(node) && node.name.getText() === 'loadedMessage') add(node.initializer)
    if (ts.isParameter(node) && node.name.getText() === 'statusMessage') add(node.initializer)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

const inJapanese = (key: string) => JAPANESE_UI[key] ?? key
const say = statusSayer(STATUS_TEMPLATES, inJapanese)
/** Two English words in a row are English that was left. */
const isSaid = (text: string) => { const said = say(text); return said !== text && !/[a-z]{2,} [a-z]{2,}/.test(said.replace('npm run agent', '')) }

it('has the Japanese for every message of the status line, and for what is said about files', () => {
  const files = [...new Set([...filesIn('.'), ...FILE_TALK])]
  const missing = files.flatMap(textsOf).flatMap(({ where, forms: [numbered, named] }) => numbered.flatMap((text, index) => (isSaid(text) || isSaid(named[index]) ? [] : `${where}: ${text}`)))
  expect([...new Set(missing)]).toEqual([])
})

it('keeps the places for values', () => {
  const places = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort().join()
  expect(STATUS_TEMPLATES.filter((text) => !JAPANESE_UI[text] || places(JAPANESE_UI[text]) !== places(text))).toEqual([])
})
