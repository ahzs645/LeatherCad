import type { TranslationMap } from './translation-ops'

/** The windows a drawing leaves and enters through: export, print, STL, local projects. */
export const JAPANESE_OUTPUT_WINDOWS: TranslationMap = {
  'export.center': '書き出し', 'export.format': '形式', 'Pick an output format, then run the export.': '形式を選んで書き出します。',
  'Before you export': '書き出す前に', 'Export options': '書き出し設定', 'Print preview': '印刷プレビュー', 'Copy SVG': 'SVG をコピー',
  'Show print areas on the drawing': '図面に印刷範囲を表示', 'Local projects': 'ローカルプロジェクト',
  'export.format.json': 'JSON ドキュメント', 'export.format.garment-json': '衣服用 JSON', 'export.format.stl': 'STL／治具', 'export.format.laser-svg': 'カッター用 SVG',
  'export.run.json': 'JSON を保存', 'export.run.lcad': 'LCAD を書き出す', 'export.run.garment-json': '衣服用 JSON を書き出す', 'export.run.stl': 'STL／治具の設定を開く', 'export.run.lcc': 'LCC を保存', 'export.run.svg': 'SVG を書き出す', 'export.run.pdf': 'PDF を書き出す', 'export.run.dxf': 'DXF を書き出す', 'export.run.laser-svg': 'カッター用 SVG を書き出す',
  'Saves the editable project state as a JSON file.': '編集できる状態のまま JSON ファイルに保存します。',
  'Exports supported geometry in the Leathercraft CAD Web format, with conversion warnings.': '対応する図形を Leathercraft CAD Web 形式で書き出し、変換時の注意を表示します。',
  'Opens thickness, stitch-hole and positioning-jig settings for 3D printing.': '3D プリント用の厚み、縫い穴、位置決め治具の設定を開きます。',
  'Exports ordered piece geometry, seams, and 3D placements for interchange.': 'パーツの形状、縫い合わせ、3D 配置をほかのソフト用に書き出します。',
  'Saves in LeathercraftCAD v2.8 format for cross-app compatibility.': 'LeathercraftCAD v2.8 形式で保存します。',
  'Vector export for editing, plotting, and browser preview.': '編集、プロッター出力、ブラウザー表示に使えるベクター形式です。',
  'Print-friendly export for sharing and archive workflows.': '印刷、共有、保管に向いた形式です。',
  'CAD export for CAM/CNC workflows with DXF options.': 'CAM/CNC に使える CAD 形式です。DXF の設定が使われます。',
  'Hairlines at true size with a layer and colour for each job: labels, marks, folds, holes, then cuts from the inside out.': '実寸の極細線です。文字、印、折り、穴、内側からの裁断の順に、作業ごとにレイヤーと色を分けます。',
  'What to export': '書き出すもの', Cut: '裁断', Fold: '折り', Guide: '補助線', Mark: '印',
  Page: 'ページ', 'Size on paper': '紙の上での大きさ', 'What to print': '印刷するもの', Result: '結果',
  'Bring the shapes in': '図形の読み込み方', 'What to make': '作るもの', Fonts: 'フォント',
  'Review pattern PDF': '型紙 PDF の確認', 'Pattern page': '型紙のページ', 'All pages with pieces': 'パーツのあるすべてのページ', 'review warnings': '注意あり',
  'Detected pattern pieces and stitch marks': '見つかったパーツと縫い印', 'inferred folds': '推定した折り線', 'inferred seams': '推定した縫い合わせ',
  'Dimensions use PDF millimetres; verify the printed scale before cutting.': '寸法は PDF のミリメートルです。裁断の前に印刷の縮尺を確かめてください。',
  'Use inferred stitching and seam matches': '推定した縫い穴と縫い合わせを使う', 'Lay pieces on each other where their holes meet': '穴が合うところでパーツを重ねる', 'Use inferred fold lines': '推定した折り線を使う',
  'Import warnings': '読み込み時の注意', 'Detection is a suggestion. Check outlines, stitch pitch, folds and seams before replacing the drawing.': '読み取り結果は目安です。図面を置き換える前に、輪郭、縫い目の間隔、折り線、縫い合わせを確かめてください。',
  'I reviewed these pages and their inferred geometry': 'これらのページと推定した形を確認しました', 'I reviewed this page and its inferred geometry': 'このページと推定した形を確認しました',
  'Import reviewed pages': '確認したページを読み込む', 'Import reviewed page': '確認したページを読み込む',
}
