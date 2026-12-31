import { describe, expect, it, vi } from 'vitest'
import { inEnglish, type Translate } from './fill-text'
import { JAPANESE_UI } from './locale-dictionaries'
import { STATUS_TEMPLATES } from './locale-ja-status'
import { LIST_JOIN } from './locale-list-join'
import { statusSayer } from './say-status'

const from = (words: Record<string, string>): Translate => (key, fallback = key) => words[key] ?? fallback
const sayerOf = (words: Record<string, string>) => statusSayer(Object.keys(words).filter((key) => key.includes('{') && key !== LIST_JOIN), from(words))
const japanese = statusSayer(STATUS_TEMPLATES, from(JAPANESE_UI))

describe('statusSayer', () => {
  it('takes the exact text before any template', () => {
    expect(sayerOf({ 'Moved {name}': 'M {name}', 'Moved all': 'ALL' })('Moved all')).toBe('ALL')
  })

  it('takes the template with the most words of its own', () => {
    const say = sayerOf({ 'Opened {name}': 'O {name}', 'Opened {name} ({count} shapes)': 'O {name}, {count} S' })
    expect(say('Opened Wallet (12 shapes)')).toBe('O Wallet, 12 S')
    expect(say('Opened Wallet (old)')).toBe('O Wallet (old)')
  })

  it('keeps a name, also one that is a word of the interface or looks like a place', () => {
    const say = sayerOf({ Layer: 'LAYER', 'Moved to "{name}"': 'TO "{name}"', 'Failed: {reason}': 'F: {reason}' })
    expect(say('Moved to "Layer"')).toBe('TO "Layer"')
    expect(say('Moved to "{name} $& (a+b)"')).toBe('TO "{name} $& (a+b)"')
    expect(say('Failed: Layer')).toBe('F: LAYER')
    expect(say('Failed: ENOENT')).toBe('F: ENOENT')
  })

  it('leaves a text that nobody knows, and every text in English', () => {
    expect(japanese('Zq did something else')).toBe('Zq did something else')
    expect(japanese('')).toBe('')
    expect(japanese('図形を移動しました')).toBe('図形を移動しました')
    const english = statusSayer(STATUS_TEMPLATES, inEnglish)
    expect(english('Moved 3 shapes to "Lining"')).toBe('Moved 3 shapes to "Lining"')
  })

  it('needs a count to be a number, and a phrase to be known', () => {
    const say = sayerOf({ '{count} shapes': '{count} S', 'Cut {what}': 'C {what}' })
    expect(say('Cut 3 shapes')).toBe('C 3 S')
    expect(say('Cut some shapes')).toBe('Cut some shapes')
  })

  it('keeps a space between sentences of a language that has one', () => {
    const say = sayerOf({ Trimmed: 'Coupé', 'Moved {name}': 'Déplacé {name}' })
    expect(say('Trimmed. Moved A')).toBe('Coupé. Déplacé A')
  })

  it('looks each text up once', () => {
    const t = vi.fn(from({ Trimmed: 'T', 'Moved {name}': 'M {name}' }))
    const say = statusSayer(['Moved {name}'], t)
    say('Trimmed')
    const asked = t.mock.calls.length
    expect(say('Trimmed')).toBe('T')
    expect(t.mock.calls.length).toBe(asked)
  })
})

describe('the status line in Japanese', () => {
  it.each([
    ['Moved 1 shape to "Moved 2 shapes"', '図形 1 個を「Moved 2 shapes」に移動しました'],
    ['Opened Card holder (12 shapes, 2 folds)', 'Card holderを開きました（図形 12、折り線 2）'],
    ['That pattern is not there. Opened Card holder (12 shapes, 2 folds)', '指定の型紙がないため、Card holderを開きました（図形 12、折り線 2）'],
    ['Exported SVG (4 shapes, 20 stitch holes, 1 folds)', 'SVG を書き出しました（図形 4 個、縫い穴 20、折り線 1 本）'],
    ['Hole 3', '穴 3'],
    ['Start LeatherCad with npm run agent to enable the native agent.', 'ローカルエージェントを使うには、npm run agent で LeatherCad を起動してください。'],
    ['Pinning: browser preference; auto-hide and startup demo: editor session', '固定表示はブラウザーごと、自動非表示と起動時のデモは現在の作業中のみ'],
    ['Undo: Zq', '元に戻しました：Zq'],
  ])('%s', (english, expected) => expect(japanese(english)).toBe(expected))

  it('says each sentence for itself, with the names in it as they are', () => {
    expect(japanese('Cut 2 darts: edge 80 mm becomes 60 mm once sewn. 5 holes on each side. Lid is shortened to match'))
      .toBe('ダーツを 2 本入れます：縫うと辺が 80 mm から 60 mm になります。片側に穴 5 個。Lidも合わせて短くなります')
  })

  it('does not let the last name of a sentence take the next one', () => {
    expect(japanese('Open 12 mm (8°): edge 80 mm becomes 92 mm. Lid changes with it. Front and Back now overlap on the drawing'))
      .toBe('12 mm 開きます（8°）：辺が 80 mm から 92 mm になります。Lidも合わせて変わります。FrontとBackが図面上で重なっています')
    expect(japanese('Loaded template: St. Mark')).toBe('テンプレートを開きました：St. Mark')
  })

  it('says warnings that are joined to a message', () => {
    expect(japanese('Imported 3 DXF shapes on 2 layers Unsupported HATCH entities were skipped. Paper-space entities were skipped; only model space is imported.'))
      .toBe('DXF の図形 3 個を 2 枚のレイヤーに読み込みました。対応していない HATCH を除外しました。ペーパー空間の図形は除外しました。読み込むのはモデル空間だけです。')
  })

  it('lets an imported translation win for an exact text', () => {
    expect(statusSayer(STATUS_TEMPLATES, from({ ...JAPANESE_UI, Trimmed: '切った' }))('Trimmed')).toBe('切った')
  })
})
