import type { TranslationMap } from './translation-ops'
import { JAPANESE_OPTIONS } from './locale-ja-options'
import { JAPANESE_INTERFACE } from './locale-ja-interface'
import { SHELL_DICTIONARIES } from './locale-shell-dictionaries'
import { RECOVERY_DICTIONARIES } from './locale-recovery'
import { SPECIALIST_CONTROL_DICTIONARIES } from './locale-specialist-controls'
import { JAPANESE_SPECIALIST } from './locale-ja-specialist'
import { JAPANESE_PHOTO_TRACE } from './locale-photo-trace'
import { NATIVE_EDITOR_DICTIONARIES } from './locale-native-editor'

export const EDITOR_LANGUAGES = [
  { locale: 'en', label: 'English' },
  { locale: 'ja', label: '日本語' },
  { locale: 'hy', label: 'Հայերեն' },
  { locale: 'da', label: 'Dansk' },
  { locale: 'de', label: 'Deutsch' },
  { locale: 'es', label: 'Español' },
  { locale: 'fi', label: 'Suomi' },
  { locale: 'fr', label: 'Français' },
  { locale: 'it', label: 'Italiano' },
  { locale: 'ko', label: '한국어' },
  { locale: 'no', label: 'Norsk' },
  { locale: 'pl', label: 'Polski' },
  { locale: 'pt-BR', label: 'Português (Brasil)' },
  { locale: 'pt', label: 'Português' },
  { locale: 'ro', label: 'Română' },
  { locale: 'ru', label: 'Русский' },
  { locale: 'tr', label: 'Türkçe' },
  { locale: 'uk', label: 'Українська' },
  { locale: 'zh-TW', label: '繁體中文' },
  { locale: 'zh-CN', label: '简体中文' },
] as const

export type EditorLocale = (typeof EDITOR_LANGUAGES)[number]['locale']

export function isEditorLocale(value: unknown): value is EditorLocale {
  return EDITOR_LANGUAGES.some((language) => language.locale === value)
}

// UI copy only. Document names, user labels, geometry and file contents must
// never pass through this dictionary.
export const JAPANESE_UI: TranslationMap = {
  ...JAPANESE_OPTIONS,
  ...JAPANESE_INTERFACE,
  ...RECOVERY_DICTIONARIES.ja,
  ...SPECIALIST_CONTROL_DICTIONARIES.ja,
  ...JAPANESE_PHOTO_TRACE,
  ...JAPANESE_SPECIALIST,
  ...NATIVE_EDITOR_DICTIONARIES.ja,
  Language: '言語',
  'Interface language': '表示言語',
  'Compact Workbench': 'コンパクト作業台',
  Document: 'ドキュメント',
  Draft: '作図', Modify: '編集', Piece: 'パーツ', Stitch: '縫い穴', Output: '入出力',
  'Workbench ribbon tabs': '作業タブ', 'Workspace mode': '表示モード',
  '2D Draft': '2D 作図', Both: '両方', '3D Assembly': '3D 組み立て',
  'The flat pattern on its own': '平面の型紙を表示',
  'Flat pattern and model side by side': '型紙とモデルを並べて表示',
  'The assembled model on its own': '組み立てたモデルを表示',
  'Dark mode': 'ダークモード', 'Light mode': 'ライトモード', 'System mode': 'システム設定',
  'Theme mode': '配色モード', 'Geometry tools': '作図ツール',
  Inspect: '詳細', 'Preview 3D': '3D プレビュー', 'Inspector dock': '詳細パネル',
  'Inspector tabs': '詳細タブ', 'Hide inspector dock': '詳細パネルを隠す',
  Tool: 'ツール', Layer: 'レイヤー', Type: '線種', Precision: '数値入力',
  'No selection': '選択なし', Ready: '準備完了',
  Select: '選択', Pan: '移動', Line: '直線', Polyline: '連続線', Arc: '円弧',
  Bezier: 'ベジェ曲線', Bézier: 'ベジェ曲線', Circle: '円', Ellipse: '楕円',
  Rectangle: '長方形', Freehand: 'フリーハンド', Text: '文字',
  'Fold Line': '折り線', 'Fold line': '折り線', 'Cut Line': '裁断線',
  'Seam Connection': '縫い合わせ', Seam: '縫い代', Dimension: '寸法',
  'CAD Aids': '作図補助', 'Grid On': 'グリッド有効', 'Grid Off': 'グリッド無効',
  'Snap On': 'スナップ有効', 'Snap Off': 'スナップ無効',
  'Guides On': 'ガイド有効', 'Guides Off': 'ガイド無効',
  View: '表示', Fit: '全体表示', Reset: 'リセット', Ruler: '定規', Dims: '寸法',
  Preset: 'プリセット', Compact: 'コンパクト', Notes: '注記',
  History: '履歴', Undo: '元に戻す', Redo: 'やり直す',
  Clipboard: 'クリップボード', Copy: 'コピー', Paste: '貼り付け', Delete: '削除',
  Transform: '変形', Move: '移動', 'Rot -5': '回転 -5°', 'Rot -1': '回転 -1°',
  'Rot +1': '回転 +1°', 'Rot +5': '回転 +5°', 'Rotate...': '回転…',
  'Scale -5%': '縮小 5%', 'Scale -1%': '縮小 1%', 'Scale +1%': '拡大 1%',
  'Scale +5%': '拡大 5%', 'Scale...': '拡大・縮小…', 'Scale X...': '横倍率…',
  'Scale Y...': '縦倍率…', 'Set Pivot': '回転中心を設定', 'Clear Pivot': '回転中心を解除',
  'Set Snap': 'スナップ点を設定', 'Clear Snap': 'スナップ点を解除', Resize: 'サイズ変更',
  Geometry: '図形', 'Arc→Bez': '円弧→ベジェ', Offset: 'オフセット', Trim: 'トリム',
  Extend: '延長', Mirror: '反転', 'Line Trim': '直線トリム', 'Line Sym': '線対称',
  'Symm CP': '制御点を対称化', 'Bezier Guides': 'ベジェガイド',
  Create: '作成', Layout: '配置', Nest: '自動配置', 'Piece Tab': 'パーツ詳細',
  Fixed: '固定ピッチ', Var: '可変ピッチ', Count: '穴数を数える',
  Order: '順序', Reseq: '順番を振り直す', Next: '次へ', Clear: '消去',
  Tools: 'ツール', Simulate: '縫い目表示', 'Box Stitch': '箱縫い',
  File: 'ファイル', Save: '保存', Open: '開く', New: '新規', Export: '書き出し', Import: '読み込み',
  'Save JSON': 'JSON を保存', 'Open JSON': 'JSON を開く', 'Import JSON': 'JSON を読み込む',
  'Save LCAD': 'LCAD を保存', 'Open LCAD': 'LCAD を開く', 'Import LCAD': 'LCAD を読み込む',
  'Export LCAD': 'LCAD を書き出す', 'Import DXF': 'DXF を読み込む',
  'Export STL': 'STL を書き出す', 'STL Export': 'STL 書き出し', 'STL / Jig': 'STL / 治具',
  'Positioning Jig': '位置合わせ治具', '3D Pattern': '3D 型紙',
  'Save LCC': 'LCC を保存', 'Import LCC': 'LCC を読み込む',
  'Pattern PDF': '型紙 PDF', Options: '設定', Help: 'ヘルプ',
  Projects: 'プロジェクト', 'Local Projects': 'ローカルプロジェクト',
  'Project Memo': 'プロジェクトメモ', Catalog: 'カタログ', Print: '印刷',
  'Export Options': '書き出し設定', 'Print Preview': '印刷プレビュー',
  'AI Builder': 'AI 作成', Templates: 'テンプレート', 'Leather Catalog': '革カタログ',
  'Create Piece': 'パーツを作成', 'Edit Piece': 'パーツを編集',
  'Create a pattern piece from the selected closed outline': '選択した閉じた輪郭からパーツを作成',
  'Select a closed outline first': '先に閉じた輪郭を選択してください',
  'No pattern pieces yet. Select a closed outline on the canvas, then Create Piece.':
    'パーツはまだありません。キャンバスで閉じた輪郭を選択し、「パーツを作成」を押してください。',
  'No seams yet. Pick the Seam tool, then tap one piece edge and the edge it joins.':
    '縫い合わせはまだありません。縫い合わせツールで、接続する二つのパーツの辺を順番に選んでください。',
  Pieces: 'パーツ', Seams: '縫い合わせ', Layers: 'レイヤー',
  '2D': '2D', '3D': '3D', Split: '分割表示',
  Done: '完了', Cancel: 'キャンセル', Apply: '適用', Close: '閉じる',
  'Reset Defaults': '初期設定に戻す', 'Reset to Defaults': '初期設定に戻す',
  'Open, save, or remove projects stored in this browser.': 'このブラウザーに保存したプロジェクトを開く・保存する・削除します。',
  'Save Current Project': '現在のプロジェクトを保存', Refresh: '更新',
  'Loading local projects...': 'ローカルプロジェクトを読み込み中…',
  'No local projects saved yet.': '保存されたローカルプロジェクトはありません。',
  'Open Project': 'プロジェクトを開く', 'Delete Project': 'プロジェクトを削除',
  'SVG Import Options': 'SVG 読み込み設定', 'SVG import mode': 'SVG 読み込み方式',
  'Import width (mm)': '読み込み幅 (mm)', Grouped: 'グループ化', Exploded: '図形に分解',
  Height: '高さ', Scale: '倍率', Width: '幅', Rotation: '回転',
  'Stitch Simulator': '縫い目シミュレーター', 'Stitch Type': '縫い方',
  'Saddle Stitch': 'サドルステッチ', 'Running Stitch': '並縫い',
  'Cross Stitch': 'クロスステッチ', Backstitch: '返し縫い',
  'Thread Color': '糸の色', 'Thread Thickness (mm)': '糸の太さ (mm)',
  'Show direction arrows': '縫う方向の矢印を表示',
  'Show simulator pattern': '縫い目パターンを表示',
  'Show even segments': '偶数の縫い目を表示', 'Show odd segments': '奇数の縫い目を表示',
  'Use the stitch-hole inspector to set or clear the terminal stitch hole.':
    '縫い穴の詳細パネルで、縫い終わりの穴を設定・解除できます。',
  None: 'なし', 'Path end': 'パス終点',
  'Export selected only': '選択した図形のみ',
  'Selected shapes only': '選択した図形のみ',
  'Export only selected shapes': '選択した図形のみ書き出す',
  'Only visible line types': '表示中の線種のみ',
  'Force solid strokes': '実線で書き出す',
  'Include text shapes': '文字を含める',
  'Include template / painted parts': 'テンプレート・塗り部分を含める',
  'Stitch Hole Rendering': '縫い穴の描画', 'Native geometry': '元の形状',
  Dots: '点', 'Single lines': '単線', 'Dot Radius (mm)': '点の半径 (mm)',
  'Line Type Roles': '線種の役割', 'DXF Version': 'DXF バージョン', 'Flip Y axis': 'Y 軸を反転',
  cut: '裁断', stitch: '縫い穴', fold: '折り線', guide: 'ガイド', mark: '印',
  General: '一般', Autosave: '自動保存', 'Auto-save': '自動保存',
  'Auto-save changes': '変更を自動保存', 'Enable autosave': '自動保存を有効にする',
  'Auto-save locally': 'ブラウザーに自動保存', 'Load demo on startup': '起動時にサンプルを開く',
  'Sidebar behavior': 'サイドバーの動作', 'Auto-hide sidebar': 'サイドバーを自動で隠す',
  'Pin sidebar open': 'サイドバーを固定', 'Highlight active layer': '編集中のレイヤーを強調',
  'Grid background': 'グリッドの背景', 'Follow app theme': 'アプリの配色に合わせる',
  Light: '明るい', Dark: '暗い', 'Zoom & Scroll': 'ズームとスクロール',
  'Reverse wheel-zoom direction': 'マウスホイールのズーム方向を反転',
  'Reverse arrow-key pan direction': '矢印キーの移動方向を反転',
  'Import Translation File…': '翻訳ファイルを読み込む…',
  'Load Translation…': '翻訳を読み込む…', 'Clear custom translations': 'カスタム翻訳を解除',
  'Custom translations override the selected language.': 'カスタム翻訳は選択した言語より優先されます。',
  'Built-in languages are available immediately. Import TSV or JSON for custom translations.':
    '組み込みの言語はすぐに使えます。カスタム翻訳は TSV または JSON で読み込めます。',
  'Display & behavior': '表示と操作', 'Drawing behavior': '作図の動作',
  'Incremental selection': '追加選択', 'Selection': '選択',
  'Print calibration': '印刷サイズの補正', 'Dimension defaults': '寸法の初期設定',
  'Line tool constraint': '直線ツールの制約', 'Free': '自由', Horizontal: '水平', Vertical: '垂直',
  'Relative angle': '相対角度', 'Line type': '線種', 'Line Style': '線種',
  'Add Layer': 'レイヤーを追加', 'Delete Layer': 'レイヤーを削除',
  'Rename Layer': 'レイヤー名を変更', 'Show All': 'すべて表示',
  'Hide Others': '他を隠す', 'Flatten All': 'レイヤーを統合',
  'Merge Below': '下のレイヤーと結合', 'Add': '追加', Remove: '削除',
  'Move Up': '上へ', 'Move Down': '下へ', Rename: '名前を変更',
  'Export SVG': 'SVG を書き出す', 'Import SVG': 'SVG を読み込む',
  'Export DXF': 'DXF を書き出す', 'Export PDF': 'PDF を書き出す',
  'Import Tracing': '下絵を読み込む', 'New Document': '新しいドキュメント',
  'Show Grid': 'グリッドを表示', 'Show Ruler': '定規を表示',
  'Show Dimensions': '寸法を表示', 'Show Annotations': '注記を表示',
  'Zoom In': '拡大', 'Zoom Out': '縮小', 'Fit View': '全体表示', 'Reset View': '表示をリセット',
  'Mobile options': 'モバイル設定', 'Mobile tool': 'モバイルツール',
  'Editor view': '作図画面', 'Options tabs': '設定タブ',
}

export function getBuiltinTranslation(locale: EditorLocale, key: string): string | undefined {
  const dictionary = locale === 'ja' ? JAPANESE_UI : SHELL_DICTIONARIES[locale]
  return dictionary && Object.hasOwn(dictionary, key) ? dictionary[key] : undefined
}

export function getLocaleCoverage(locale: EditorLocale) {
  return {
    locale,
    translatedEntryCount: locale === 'en' ? 0 : Object.keys(locale === 'ja' ? JAPANESE_UI : SHELL_DICTIONARIES[locale]).length,
    scope: locale === 'en' ? 'source-language' : locale === 'ja' ? 'shell-and-main-dialogs' : 'shell-recovery-and-specialist-controls',
    fallback: 'en',
  } as const
}
