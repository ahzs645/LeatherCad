import { useState } from 'react'
import type { DimensionLine } from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'
import { dimensionText, measuredText } from '../ops/dimension-drawing'
import { linkEnds, type DimensionTarget } from '../ops/dimension-links'
import { setDimensionTool, useDimensionTool } from '../ops/dimension-tool'
import type { DisplayUnit } from '../ops/unit-ops'

type DimensionInspectorModalProps = {
  open: boolean
  dimensions: DimensionLine[]
  displayUnit?: DisplayUnit
  /** What an end can be put back on. */
  targets?: DimensionTarget[]
  onClose: () => void
  onUpdateDimension: (id: string, patch: Partial<DimensionLine>) => void
  onDeleteDimension?: (id: string) => void
}

/** Commits when left or on Enter, so typing a word is one change to undo. */
function CommitField({ label, value, type = 'text', placeholder, onCommit }: { label: string; value: string; type?: 'text' | 'number'; placeholder?: string; onCommit: (value: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft !== null && draft !== value) onCommit(draft)
    setDraft(null)
  }
  return (
    <label className="field-row">
      <span>{label}</span>
      <input
        type={type}
        step={type === 'number' ? 0.5 : undefined}
        value={draft ?? value}
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
        }}
      />
    </label>
  )
}

/** Text saved by an older version holds a measurement; anything else was somebody's words. */
const isMeasurement = (text: string) => /^[\d.,]+\s*(mm|in)?$/i.test(text.trim())

/** The dimension on whatever lies exactly under its ends, or null when nothing does. */
function relinked(dim: DimensionLine, targets: DimensionTarget[]): Partial<DimensionLine> | null {
  const { startAnchor, endAnchor } = linkEnds(dim.start, dim.end, targets)
  if (!startAnchor && !endAnchor) return null
  const typed = dim.text !== undefined && !isMeasurement(dim.text)
  return { startAnchor, endAnchor, loose: undefined, text: typed ? dim.text : undefined, textByHand: typed || undefined }
}

export function DimensionInspectorModal({
  open,
  dimensions,
  displayUnit = 'mm',
  targets = [],
  onClose: close,
  onUpdateDimension,
  onDeleteDimension,
}: DimensionInspectorModalProps) {
  const t = useTranslate()
  const { editing } = useDimensionTool()
  const [note, setNote] = useState<string | null>(null)
  if (!open) return null

  const selected = dimensions.find((dim) => dim.id === editing) ?? dimensions[0] ?? null
  const setSelectedId = (id: string | null) => {
    setNote(null)
    setDimensionTool({ editing: id })
  }
  const onClose = () => {
    setSelectedId(null)
    close()
  }
  const linked = Boolean(selected?.startAnchor || selected?.endAnchor)
  const round = selected?.kind === 'diameter' || selected?.kind === 'radius'
  const canLink = selected && !round && (!linked || selected.loose || !selected.startAnchor || !selected.endAnchor)
  const status = !selected
    ? ''
    : selected.loose
      ? 'What it measured is gone. It stays where it was and no longer changes.'
      : !linked
        ? 'Fixed: it does not follow the drawing.'
        : round || (selected.startAnchor && selected.endAnchor)
          ? 'Follows the drawing.'
          : 'One end follows the drawing, the other is a fixed point.'
  // Older files stored the measurement as text.
  const byHand = selected?.textByHand === true || (selected?.text !== undefined && !isMeasurement(selected.text))

  return (
    <div className="modal-overlay" onClick={onClose} aria-label={t('Dimensions')}>
      <div className="modal-content" onClick={(event) => event.stopPropagation()}>
        <h3>{t('Dimensions')}</h3>

        {dimensions.length === 0 ? (
          <p>{t('No dimension lines in this document. Use the Dimension tool on the Draft tab to add one.')}</p>
        ) : (
          <>
            <label className="field-row">
              <span>{t('Dimension')}</span>
              <select
                value={selected?.id ?? ''}
                onChange={(event) => setSelectedId(event.target.value || null)}
              >
                {dimensions.map((dim, index) => (
                  <option key={dim.id} value={dim.id}>
                    {`#${index + 1} · ${dimensionText(dim, displayUnit)}${dim.loose ? ` · ${t('loose')}` : ''}`}
                  </option>
                ))}
              </select>
            </label>

            {selected && (
              <div className="dimension-status" data-testid="dimension-status">
                <p>{t(status)}</p>
                {selected.text !== undefined && selected.text !== measuredText(selected, displayUnit) && (
                  <p>
                    {t(byHand ? 'The number was typed, not measured. It measures {size}.' : 'The number was saved with an older version. It measures {size}.').replace('{size}', measuredText(selected, displayUnit))}{' '}
                    <button type="button" onClick={() => onUpdateDimension(selected.id, { text: undefined, textByHand: undefined })}>{t('Show the measured number')}</button>
                  </p>
                )}
                {canLink && (
                  <button
                    type="button"
                    onClick={() => {
                      const patch = relinked(selected, targets)
                      if (patch) onUpdateDimension(selected.id, patch)
                      setNote(patch ? null : 'Nothing lies exactly under its ends. Delete it and place a new one with the Dimension tool.')
                    }}
                  >
                    {t('Link to what is under its ends')}
                  </button>
                )}
                {note && <p role="status">{t(note)}</p>}
              </div>
            )}

            {selected && (
              <div className="line-type-edit-grid">
                <label className="layer-toggle-item">
                  <input
                    type="checkbox"
                    checked={selected.arrowOnly === true}
                    onChange={(event) =>
                      onUpdateDimension(selected.id, { arrowOnly: event.target.checked })
                    }
                  />
                  <span>{t('Arrow only (no value text)')}</span>
                </label>
                <label className="layer-toggle-item">
                  <input
                    type="checkbox"
                    checked={selected.singleLine === true}
                    onChange={(event) =>
                      onUpdateDimension(selected.id, { singleLine: event.target.checked })
                    }
                  />
                  <span>{t('Single measure line (do not split around label)')}</span>
                </label>
                <label className="layer-toggle-item">
                  <input
                    type="checkbox"
                    checked={selected.textInside !== false}
                    onChange={(event) =>
                      onUpdateDimension(selected.id, { textInside: event.target.checked })
                    }
                  />
                  <span>{t('Place text inside the dimension line')}</span>
                </label>
                <label className="layer-toggle-item">
                  <input
                    type="checkbox"
                    checked={selected.textReverse === true}
                    onChange={(event) =>
                      onUpdateDimension(selected.id, { textReverse: event.target.checked })
                    }
                  />
                  <span>{t('Reverse text orientation (180°)')}</span>
                </label>
                <label className="field-row">
                  <span>{t('Precision (decimals)')}</span>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    step={1}
                    value={selected.precision ?? ''}
                    onChange={(event) => {
                      const raw = event.target.value
                      if (raw === '') {
                        onUpdateDimension(selected.id, { precision: undefined })
                        return
                      }
                      const next = Number.parseInt(raw, 10)
                      if (Number.isFinite(next) && next >= 0) {
                        onUpdateDimension(selected.id, { precision: Math.min(6, Math.max(0, next)) })
                      }
                    }}
                  />
                </label>
                <label className="field-row">
                  <span>{t('Font size (mm)')}</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    step={0.5}
                    value={selected.fontSizeMm ?? ''}
                    onChange={(event) => {
                      const raw = event.target.value
                      if (raw === '') {
                        onUpdateDimension(selected.id, { fontSizeMm: undefined })
                        return
                      }
                      const next = Number.parseFloat(raw)
                      if (Number.isFinite(next) && next > 0) {
                        onUpdateDimension(selected.id, { fontSizeMm: next })
                      }
                    }}
                  />
                </label>
                <CommitField
                  key={`offset-${selected.id}`}
                  label={t(round ? 'Number beyond the edge (mm)' : 'Offset (mm)')}
                  type="number"
                  value={String(Number(selected.offsetMm.toFixed(3)))}
                  onCommit={(value) => {
                    const next = Number.parseFloat(value)
                    if (Number.isFinite(next)) onUpdateDimension(selected.id, { offsetMm: round ? Math.max(0, next) : next })
                  }}
                />
                <CommitField
                  key={`text-${selected.id}`}
                  label={t('Text instead of the number')}
                  value={selected.text ?? ''}
                  placeholder={measuredText(selected, displayUnit)}
                  onCommit={(value) => onUpdateDimension(selected.id, value.trim() === '' ? { text: undefined, textByHand: undefined } : { text: value, textByHand: true })}
                />
              </div>
            )}
          </>
        )}

        <div className="modal-actions">
          {selected && onDeleteDimension && (
            <button
              onClick={() => {
                onDeleteDimension(selected.id)
                setSelectedId(null)
              }}
            >
              {t('Delete')}
            </button>
          )}
          <button onClick={onClose}>{t('Close')}</button>
        </div>
      </div>
    </div>
  )
}
