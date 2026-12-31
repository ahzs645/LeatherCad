import { DEFAULT_THREE_PREVIEW_SETTINGS } from '../editor-constants'
import type { DocFile } from '../cad/cad-types'
import { areaText, piecesPicture, sizeText, threadText, type Translate } from '../preview/cutting-list-sheet'
import { buildCuttingList } from './cutting-list'
import { LEATHER_SOURCES, leatherNeeded } from './leather-needed'
import type { DisplayUnit } from './unit-ops'

/** Its size stands behind the name, and is the same in every language. */
const named = (label: string, t: (text: string) => string) => label.replace(/^[^(]+?(?= \(|$)/, (name) => t(name))

/** What somebody wants to know about a pattern before opening it. */
export type PatternSummary = {
  /** Its pieces, as an address an <img> takes. Null without any. */
  picture: string | null
  facts: (t: Translate, unit: DisplayUnit) => Array<[string, string]>
}

const PANEL = LEATHER_SOURCES[0]

export function summarisePattern(doc: DocFile): PatternSummary {
  const { stitchHoles = [], patternPieces = [], hardwareMarkers = [], seamConnections = [], faceJoins = [] } = doc
  const list = buildCuttingList({ ...doc, stitchHoles, patternPieces, hardwareMarkers, seamConnections, faceJoins }, doc.threePreviewSettings?.thicknessMm ?? DEFAULT_THREE_PREVIEW_SETTINGS.thicknessMm)
  const drawn = piecesPicture(list.pieces, 120, 90)
  const count = list.pieces.reduce((sum, piece) => sum + piece.count, 0)
  if (!drawn || count === 0) return { picture: null, facts: () => [] }
  const largest = list.pieces.reduce((most, piece) => (piece.areaMm2 > most.areaMm2 ? piece : most))
  const leatherMm2 = list.leather.reduce((sum, { material, areaMm2 }) => sum + leatherNeeded(list, material, areaMm2, PANEL.wastePercent), 0)
  const stitches = list.sewing.reduce((sum, row) => sum + row.stitches * row.rows, 0)
  return {
    picture: `data:image/svg+xml,${encodeURIComponent(drawn.svg)}`,
    facts: (t, unit) => [
      [t('Pieces'), String(count)],
      [t('Largest piece'), sizeText(largest, unit)],
      [t('Leather with waste'), `${t('about')} ${areaText(leatherMm2 / 10_000, unit)}`],
      ...(stitches > 0 ? [[t('Stitches'), String(stitches)], [t('Thread'), `${t('about')} ${threadText(list.threadMm / 1000, unit)}`]] as Array<[string, string]> : []),
      ...(list.fittings.length > 0 ? [[t('Fittings'), list.fittings.map(({ label, count: times }) => `${times > 1 ? `${times} × ` : ''}${named(label, t)}`).join(', ')]] as Array<[string, string]> : []),
      [t('Making steps'), String(list.steps.length)],
    ],
  }
}
