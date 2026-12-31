import type { PatternPiece, PieceEdgeSpan, SeamConnection } from '../cad/cad-types'
import { resolveSeamSpans, withMirroredSingleRefs, type SeamSide, type SeamSideMeasure } from '../assembly/seam-spans'
import { LengthInput } from './LengthInput'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

function parseNumber(value: string, fallback: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

/** Where a span starts and stops along the seam; the stored values follow the outline, which can run the other way. */
const spanEnd = (span: PieceEdgeSpan, end: 'start' | 'stop', against: boolean) => (against ? 1 - span[end === 'start' ? 't1' : 't0'] : span[end === 'start' ? 't0' : 't1'])
const withSpanEnd = (span: PieceEdgeSpan, end: 'start' | 'stop', value: number, against: boolean): PieceEdgeSpan =>
  against ? { ...span, [end === 'start' ? 't1' : 't0']: 1 - clamp01(value) } : { ...span, [end === 'start' ? 't0' : 't1']: clamp01(value) }

/** Where a side of a seam starts and stops, with the length of its edge known and not. */
const SPAN_END_TEXTS = {
  only: { start: ['starts at (mm of {length})', 'starts at (0 to 1)'], stop: ['ends at (mm of {length})', 'ends at (0 to 1)'] },
  edge: { start: ['Edge {edge} starts at (mm of {length})', 'Edge {edge} starts at (0 to 1)'], stop: ['Edge {edge} ends at (mm of {length})', 'Edge {edge} ends at (0 to 1)'] },
}

export function SeamConnectionEditor({
  piece,
  connection,
  counterpartPieceName,
  index,
  sides: measures,
  onUpdateSeamConnection,
  onDeleteSeamConnection,
}: {
  piece: PatternPiece
  connection: SeamConnection
  counterpartPieceName: string
  index: number
  sides?: Record<SeamSide, SeamSideMeasure>
  onUpdateSeamConnection: (connectionId: string, patch: Partial<SeamConnection>) => void
  onDeleteSeamConnection: (connectionId: string) => void
}) {
  const t = useTranslate()
  const localRef = connection.from.pieceId === piece.id ? connection.from : connection.to
  const remoteRef = connection.from.pieceId === piece.id ? connection.to : connection.from
  // A piece sewn to itself has no other piece to open, so both sides are listed.
  const sides = (['from', 'to'] as const).filter((side) => connection[side].pieceId === piece.id)

  const runsAgainst = (side: SeamSide) => measures?.[side].againstOutline ?? resolveSeamSpans(connection, side)[0].reversed === true

  /** Moves where the seam starts (on its first edge) or stops (on its last). */
  const setEnd = (side: SeamSide, end: 'start' | 'stop', value: number) => {
    const spans: Record<SeamSide, PieceEdgeSpan[]> = {
      from: resolveSeamSpans(connection, 'from'),
      to: resolveSeamSpans(connection, 'to'),
    }
    const at = end === 'start' ? 0 : spans[side].length - 1
    spans[side] = spans[side].map((span, index) => (index === at ? withSpanEnd(span, end, value, runsAgainst(side)) : span))
    const next = withMirroredSingleRefs(connection, spans.from, spans.to)
    onUpdateSeamConnection(connection.id, {
      from: next.from, to: next.to, fromSpan: next.fromSpan, toSpan: next.toSpan, fromSpans: next.fromSpans, toSpans: next.toSpans,
    })
  }

  return (
    <div className="layer-toggle-item">
      <span>{fillText(t('{number}. Edge {edge} to {piece} edge {other}'), { number: index + 1, edge: localRef.edgeIndex + 1, piece: counterpartPieceName, other: remoteRef.edgeIndex + 1 })}</span>
      <label className="layer-field">
        <span>{t('Kind')}</span>
        <select
          value={connection.kind}
          onChange={(event) =>
            onUpdateSeamConnection(connection.id, {
              kind: event.target.value as SeamConnection['kind'],
            })
          }
        >
          <option value="sewn">{t('Sewn')}</option>
          <option value="aligned">{t('Aligned')}</option>
          <option value="hinge">{t('Hinge')}</option>
        </select>
      </label>
      <label className="layer-field">
        <span>{t('Stitch spacing (mm)')}</span>
        <input
          type="number"
          min={0}
          step={0.1}
          value={connection.stitchSpacingMm ?? ''}
          onChange={(event) => {
            const nextValue = event.target.value.trim()
            onUpdateSeamConnection(connection.id, {
              stitchSpacingMm: nextValue.length > 0 ? Math.max(0, parseNumber(nextValue, connection.stitchSpacingMm ?? 0)) : undefined,
            })
          }}
        />
      </label>
      <label className="layer-field">
        <span>{t('Tolerance (mm)')}</span>
        <input
          type="number"
          min={0}
          step={0.1}
          value={connection.toleranceMm ?? ''}
          onChange={(event) => {
            const nextValue = event.target.value.trim()
            onUpdateSeamConnection(connection.id, {
              toleranceMm: nextValue.length > 0 ? Math.max(0, parseNumber(nextValue, connection.toleranceMm ?? 0)) : undefined,
            })
          }}
        />
      </label>
      {sides.map((side) => {
        const spans = resolveSeamSpans(connection, side)
        const texts = SPAN_END_TEXTS[sides.length > 1 ? 'edge' : 'only']
        return (
          <div className="pattern-toggle-grid" key={side}>
            {([['start', spans[0], 0], ['stop', spans[spans.length - 1], spans.length - 1]] as const).map(([end, span, index]) => {
              const length = measures?.[side].lengthsMm[index] ?? 0
              return (
                <label className="layer-field" key={end}>
                  <span>{fillText(t(texts[end][length > 0 ? 0 : 1]), { edge: spans[0].edgeIndex + 1, length: length.toFixed(1) })}</span>
                  <LengthInput
                    unit="mm"
                    minMm={0}
                    maxMm={length || 1}
                    valueMm={spanEnd(span, end, runsAgainst(side)) * (length || 1)}
                    onChangeMm={(value) => Number.isFinite(value) && setEnd(side, end, value / (length || 1))}
                  />
                </label>
              )
            })}
          </div>
        )
      })}
      <p className="hint">{t('Measured along the seam, from the end of the edge you clicked first.')}</p>
      <label className="layer-toggle-item">
        <input
          type="checkbox"
          checked={connection.reversed === true}
          onChange={(event) => onUpdateSeamConnection(connection.id, { reversed: event.target.checked })}
        />
        <span>{t('Reverse edge direction')}</span>
      </label>
      <button type="button" onClick={() => onDeleteSeamConnection(connection.id)}>
        {t('Delete')}
      </button>
    </div>
  )
}
