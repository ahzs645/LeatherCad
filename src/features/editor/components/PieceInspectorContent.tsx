import type {
  PatternPiece,
  PieceGrainline,
  PieceLabel,
  PiecePlacementLabel,
  PieceNotch,
  PieceSeamAllowance,
  SeamConnection,
} from '../cad/cad-types'
import { RAW_EDGE } from '../ops/edge-finish'
import { ClothFields } from './ClothFields'
import { SkiveFields } from './SkiveFields'
import { EdgeFinishFields } from './EdgeFinishFields'
import { AVAILABLE_PIECE_LABEL_TOKENS } from '../ops/pattern-piece-ops'
import type { SeamSide, SeamSideMeasure } from '../assembly/seam-spans'
import { SeamConnectionEditor } from './SeamConnectionEditor'
import type { InternalPath } from '../ops/pattern-piece-ops'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

type PieceSeamConnectionEntry = {
  connection: SeamConnection
  counterpartPieceName: string
  sides?: Record<SeamSide, SeamSideMeasure>
}

export type PieceInspectorContentProps = {
  piece: PatternPiece | null
  grainline: PieceGrainline | null
  pieceLabel: PieceLabel | null
  patternLabel: PieceLabel | null
  seamAllowance: PieceSeamAllowance | null
  seamConnections: PieceSeamConnectionEntry[]
  notches: PieceNotch[]
  placementLabels: PiecePlacementLabel[]
  edgeCount: number
  internalPaths: InternalPath[]
  selectedInternalShapeIds: Set<string>
  autoFocusName?: boolean
  onUpdatePiece: (patch: Partial<PatternPiece>) => void
  onToggleInternalPath: (shapeIds: string[], included: boolean) => void
  onUpdateGrainline: (patch: Partial<PieceGrainline>) => void
  onUpdatePieceLabel: (patch: Partial<PieceLabel>) => void
  onUpdatePatternLabel: (patch: Partial<PieceLabel>) => void
  onUpdateSeamAllowance: (patch: Partial<PieceSeamAllowance>) => void
  onUpdateSeamConnection: (connectionId: string, patch: Partial<SeamConnection>) => void
  onDeleteSeamConnection: (connectionId: string) => void
  onUpdateNotch: (notchId: string, patch: Partial<PieceNotch>) => void
  onDeleteNotch: (notchId: string) => void
  onAddPlacementLabel: () => void
  onUpdatePlacementLabel: (labelId: string, patch: Partial<PiecePlacementLabel>) => void
  onDeletePlacementLabel: (labelId: string) => void
}

function parseNumber(value: string, fallback: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function PieceInspectorContent({
  piece,
  grainline,
  pieceLabel,
  patternLabel,
  seamAllowance,
  seamConnections,
  notches,
  placementLabels,
  edgeCount,
  internalPaths,
  selectedInternalShapeIds,
  autoFocusName = false,
  onUpdatePiece,
  onToggleInternalPath,
  onUpdateGrainline,
  onUpdatePieceLabel,
  onUpdatePatternLabel,
  onUpdateSeamAllowance,
  onUpdateSeamConnection,
  onDeleteSeamConnection,
  onUpdateNotch,
  onDeleteNotch,
  onAddPlacementLabel,
  onUpdatePlacementLabel,
  onDeletePlacementLabel,
}: PieceInspectorContentProps) {
  const t = useTranslate()
  if (!piece) {
    return (
      <div className="control-block">
        <h3>{t('Piece inspector')}</h3>
        <p className="hint">{t('Select or create a pattern piece to edit its metadata, seam allowances, labels, and 3D placement details.')}</p>
      </div>
    )
  }

  return (
    <>
      <div className="control-block">
        <h3>{t('Metadata')}</h3>
        <label className="layer-field">
          <span>{t('Name')}</span>
          <input
            autoFocus={autoFocusName}
            value={piece.name}
            onChange={(event) => onUpdatePiece({ name: event.target.value })}
          />
        </label>
        <label className="layer-field">
          <span>{t('Quantity')}</span>
          <input
            type="number"
            min={1}
            step={1}
            value={piece.quantity}
            onChange={(event) =>
              onUpdatePiece({
                quantity: Math.max(1, Math.round(parseNumber(event.target.value, piece.quantity)) || 1),
              })
            }
          />
        </label>
        <label className="layer-field">
          <span>{t('Code')}</span>
          <input value={piece.code ?? ''} onChange={(event) => onUpdatePiece({ code: event.target.value || undefined })} />
        </label>
        <label className="layer-field">
          <span>{t('Annotation')}</span>
          <input value={piece.annotation ?? ''} onChange={(event) => onUpdatePiece({ annotation: event.target.value })} />
        </label>
        <label className="layer-field">
          <span>{t('Material')}</span>
          <input value={piece.material ?? ''} onChange={(event) => onUpdatePiece({ material: event.target.value || undefined })} />
        </label>
        <label className="layer-field">
          <span>{t('Material side')}</span>
          <select
            value={piece.materialSide ?? 'either'}
            onChange={(event) => onUpdatePiece({ materialSide: event.target.value as PatternPiece['materialSide'] })}
          >
            <option value="either">{t('Either')}</option>
            <option value="grain">{t('Grain')}</option>
            <option value="flesh">{t('Flesh')}</option>
          </select>
        </label>
        <label className="layer-field">
          <span>{t('Orientation')}</span>
          <select value={piece.orientation} onChange={(event) => onUpdatePiece({ orientation: event.target.value as PatternPiece['orientation'] })}>
            <option value="any">{t('Any')}</option>
            <option value="horizontal">{t('Horizontal')}</option>
            <option value="vertical">{t('Vertical')}</option>
          </select>
        </label>
        <label className="layer-field">
          <span>{t('Notes')}</span>
          <input value={piece.notes ?? ''} onChange={(event) => onUpdatePiece({ notes: event.target.value || undefined })} />
        </label>
        <label className="layer-toggle-item">
          <input type="checkbox" checked={piece.onFold} onChange={(event) => onUpdatePiece({ onFold: event.target.checked })} />
          <span>{t('On fold')}</span>
        </label>
        <label className="layer-toggle-item">
          <input type="checkbox" checked={piece.mirrorPair === true} onChange={(event) => onUpdatePiece({ mirrorPair: event.target.checked })} />
          <span>{t('Mirror pair')}</span>
        </label>
        <label className="layer-toggle-item">
          <input type="checkbox" checked={piece.allowFlip} onChange={(event) => onUpdatePiece({ allowFlip: event.target.checked })} />
          <span>{t('Allow flip in layout')}</span>
        </label>
        <label className="layer-toggle-item">
          <input type="checkbox" checked={piece.includeInLayout} onChange={(event) => onUpdatePiece({ includeInLayout: event.target.checked })} />
          <span>{t('Include in layout')}</span>
        </label>
        <label className="layer-toggle-item">
          <input type="checkbox" checked={piece.locked} onChange={(event) => onUpdatePiece({ locked: event.target.checked })} />
          <span>{t('Lock piece metadata')}</span>
        </label>
      </div>

      <div className="control-block">
        <h3>{t('Edge finish')}</h3>
        <EdgeFinishFields finish={piece.edgeFinish ?? RAW_EDGE} onChange={(update) => onUpdatePiece({ edgeFinish: update(piece.edgeFinish) })} />
      </div>

      <div className="control-block">
        <h3>{t('Skiving')}</h3>
        <SkiveFields key={piece.id} skive={piece.skive} onChange={(skive) => onUpdatePiece({ skive })} />
      </div>

      <div className="control-block">
        <h3>{t('Fabric inside')}</h3>
        <ClothFields key={piece.id} cloth={piece.cloth} onChange={(cloth) => onUpdatePiece({ cloth })} />
      </div>

      <div className="control-block">
        <h3>{t('Internal paths')}</h3>
        {internalPaths.length === 0 ? (
          <p className="hint">{t('No additional shapes on this layer are available to link.')}</p>
        ) : (
          <div className="pattern-toggle-grid">
            {internalPaths.map(({ id, shapeIds, label }) => (
              <label key={id} className="layer-toggle-item">
                <input
                  type="checkbox"
                  checked={shapeIds.some((shapeId) => selectedInternalShapeIds.has(shapeId))}
                  onChange={(event) => onToggleInternalPath(shapeIds, event.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {grainline && (
        <div className="control-block">
          <h3>{t('Grainline')}</h3>
          <label className="layer-toggle-item">
            <input type="checkbox" checked={grainline.visible} onChange={(event) => onUpdateGrainline({ visible: event.target.checked })} />
            <span>{t('Show grainline')}</span>
          </label>
          <label className="layer-field">
            <span>{t('Mode')}</span>
            <select value={grainline.mode} onChange={(event) => onUpdateGrainline({ mode: event.target.value as PieceGrainline['mode'] })}>
              <option value="auto">{t('Auto')}</option>
              <option value="fixed">{t('Fixed.angle', 'Fixed')}</option>
            </select>
          </label>
          <label className="layer-field">
            <span>{t('Length (mm)')}</span>
            <input
              type="number"
              min={1}
              value={grainline.lengthMm ?? ''}
              onChange={(event) => onUpdateGrainline({ lengthMm: parseNumber(event.target.value, grainline.lengthMm ?? 0) || undefined })}
            />
          </label>
          <label className="layer-field">
            <span>{t('Rotation (deg)')}</span>
            <input
              type="number"
              value={grainline.rotationDeg}
              onChange={(event) => onUpdateGrainline({ rotationDeg: parseNumber(event.target.value, grainline.rotationDeg) })}
            />
          </label>
        </div>
      )}

      {pieceLabel && (
        <div className="control-block">
          <h3>{t('Piece label')}</h3>
          <label className="layer-toggle-item">
            <input type="checkbox" checked={pieceLabel.visible} onChange={(event) => onUpdatePieceLabel({ visible: event.target.checked })} />
            <span>{t('Show label')}</span>
          </label>
          <label className="layer-field">
            <span>{t('Template')}</span>
            <input value={pieceLabel.textTemplate} onChange={(event) => onUpdatePieceLabel({ textTemplate: event.target.value })} />
          </label>
          <label className="layer-field">
            <span>{t('Offset X')}</span>
            <input type="number" value={pieceLabel.offsetX} onChange={(event) => onUpdatePieceLabel({ offsetX: parseNumber(event.target.value, pieceLabel.offsetX) })} />
          </label>
          <label className="layer-field">
            <span>{t('Offset Y')}</span>
            <input type="number" value={pieceLabel.offsetY} onChange={(event) => onUpdatePieceLabel({ offsetY: parseNumber(event.target.value, pieceLabel.offsetY) })} />
          </label>
          <label className="layer-field">
            <span>{t('Rotation (deg)')}</span>
            <input type="number" value={pieceLabel.rotationDeg} onChange={(event) => onUpdatePieceLabel({ rotationDeg: parseNumber(event.target.value, pieceLabel.rotationDeg) })} />
          </label>
          <label className="layer-field">
            <span>{t('Font size (mm)')}</span>
            <input
              type="number"
              min={2}
              value={pieceLabel.fontSizeMm}
              onChange={(event) => onUpdatePieceLabel({ fontSizeMm: Math.max(2, parseNumber(event.target.value, pieceLabel.fontSizeMm)) })}
            />
          </label>
          <p className="hint">{fillText(t('Tokens: {tokens}'), { tokens: AVAILABLE_PIECE_LABEL_TOKENS.join(', ') })}</p>
        </div>
      )}

      {patternLabel && (
        <div className="control-block">
          <h3>{t('Pattern label')}</h3>
          <label className="layer-toggle-item">
            <input type="checkbox" checked={patternLabel.visible} onChange={(event) => onUpdatePatternLabel({ visible: event.target.checked })} />
            <span>{t('Show pattern label')}</span>
          </label>
          <label className="layer-field">
            <span>{t('Template')}</span>
            <input value={patternLabel.textTemplate} onChange={(event) => onUpdatePatternLabel({ textTemplate: event.target.value })} />
          </label>
          <label className="layer-field">
            <span>{t('Rotation (deg)')}</span>
            <input type="number" value={patternLabel.rotationDeg} onChange={(event) => onUpdatePatternLabel({ rotationDeg: parseNumber(event.target.value, patternLabel.rotationDeg) })} />
          </label>
          <label className="layer-field">
            <span>{t('Font size (mm)')}</span>
            <input
              type="number"
              min={2}
              value={patternLabel.fontSizeMm}
              onChange={(event) => onUpdatePatternLabel({ fontSizeMm: Math.max(2, parseNumber(event.target.value, patternLabel.fontSizeMm)) })}
            />
          </label>
        </div>
      )}

      {seamAllowance && (
        <div className="control-block">
          <h3>{t('Seam allowance')}</h3>
          <label className="layer-toggle-item">
            <input type="checkbox" checked={seamAllowance.enabled} onChange={(event) => onUpdateSeamAllowance({ enabled: event.target.checked })} />
            <span>{t('Enable seam allowance')}</span>
          </label>
          <label className="layer-field">
            <span>{t('Default offset (mm)')}</span>
            <input
              type="number"
              min={0}
              value={seamAllowance.defaultOffsetMm}
              onChange={(event) => onUpdateSeamAllowance({ defaultOffsetMm: Math.max(0, parseNumber(event.target.value, seamAllowance.defaultOffsetMm)) })}
            />
          </label>
          <div className="line-type-modal-actions">
            <button
              type="button"
              onClick={() =>
                onUpdateSeamAllowance({
                  edgeOverrides: [
                    ...seamAllowance.edgeOverrides,
                    {
                      edgeIndex: Math.min(edgeCount > 0 ? edgeCount - 1 : 0, seamAllowance.edgeOverrides.length),
                      offsetMm: seamAllowance.defaultOffsetMm,
                    },
                  ],
                })
              }
              disabled={edgeCount <= 0}
            >
              {t('Add edge override')}
            </button>
          </div>
          {seamAllowance.edgeOverrides.length === 0 ? (
            <p className="hint">{t('No edge overrides yet. Add one to vary seam width by boundary segment.')}</p>
          ) : (
            <div className="pattern-toggle-grid">
              {seamAllowance.edgeOverrides.map((override, index) => (
                <div key={`${override.edgeIndex}-${index}`} className="layer-toggle-item">
                  <label className="layer-field">
                    <span>{t('Edge')}</span>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, edgeCount)}
                      value={override.edgeIndex + 1}
                      onChange={(event) => {
                        const next = seamAllowance.edgeOverrides.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, edgeIndex: Math.max(0, Math.min(Math.max(1, edgeCount) - 1, Math.round(parseNumber(event.target.value, entry.edgeIndex + 1) - 1))) }
                            : entry,
                        )
                        onUpdateSeamAllowance({ edgeOverrides: next })
                      }}
                    />
                  </label>
                  <label className="layer-field">
                    <span>{t('Offset')}</span>
                    <input
                      type="number"
                      min={0.1}
                      step={0.1}
                      value={override.offsetMm}
                      onChange={(event) => {
                        const next = seamAllowance.edgeOverrides.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, offsetMm: Math.max(0.1, parseNumber(event.target.value, entry.offsetMm)) }
                            : entry,
                        )
                        onUpdateSeamAllowance({ edgeOverrides: next })
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSeamAllowance({
                        edgeOverrides: seamAllowance.edgeOverrides.filter((_, entryIndex) => entryIndex !== index),
                      })
                    }
                  >
                    {t('Remove')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="control-block">
        <h3>{t('Seam connections')}</h3>
        {seamConnections.length === 0 ? (
          <p className="hint">{t('Use the Seam tool to connect this piece edge to another piece edge.')}</p>
        ) : (
          <div className="pattern-toggle-grid">
            {seamConnections.map(({ connection, counterpartPieceName, sides }, index) => (
              <SeamConnectionEditor
                key={connection.id}
                piece={piece}
                connection={connection}
                counterpartPieceName={counterpartPieceName}
                index={index}
                sides={sides}
                onUpdateSeamConnection={onUpdateSeamConnection}
                onDeleteSeamConnection={onDeleteSeamConnection}
              />
            ))}
          </div>
        )}
      </div>

      <div className="control-block">
        <h3>{t('Notches')}</h3>
        {notches.length === 0 ? (
          <p className="hint">{t('Use the Piece Notch tool to place new notches on the boundary.')}</p>
        ) : (
          <div className="pattern-toggle-grid">
            {notches.map((notch, index) => (
              <div key={notch.id} className="layer-toggle-item">
                <span>{`${index + 1}. ${t(`${notch.style} notch`)}`}</span>
                <label className="layer-field">
                  <span>{t('Edge')}</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, edgeCount)}
                    value={notch.edgeIndex + 1}
                    onChange={(event) =>
                      onUpdateNotch(notch.id, {
                        edgeIndex: Math.max(0, Math.min(Math.max(1, edgeCount) - 1, Math.round(parseNumber(event.target.value, notch.edgeIndex + 1) - 1))),
                      })
                    }
                  />
                </label>
                <label className="layer-field">
                  <span>{t('Position (%)')}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(notch.t * 100)}
                    onChange={(event) =>
                      onUpdateNotch(notch.id, {
                        t: Math.max(0, Math.min(1, parseNumber(event.target.value, notch.t * 100) / 100)),
                      })
                    }
                  />
                </label>
                <label className="layer-field">
                  <span>{t('Style')}</span>
                  <select value={notch.style} onChange={(event) => onUpdateNotch(notch.id, { style: event.target.value as PieceNotch['style'] })}>
                    <option value="single">{t('Single')}</option>
                    <option value="double">{t('Double')}</option>
                    <option value="v">{t('V')}</option>
                  </select>
                </label>
                <label className="layer-field">
                  <span>{t('Length')}</span>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={notch.lengthMm}
                    onChange={(event) => onUpdateNotch(notch.id, { lengthMm: Math.max(0.5, parseNumber(event.target.value, notch.lengthMm)) })}
                  />
                </label>
                <label className="layer-field">
                  <span>{t('Width')}</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={notch.widthMm}
                    onChange={(event) => onUpdateNotch(notch.id, { widthMm: Math.max(0, parseNumber(event.target.value, notch.widthMm)) })}
                  />
                </label>
                <label className="layer-toggle-item">
                  <input type="checkbox" checked={notch.showOnSeam} onChange={(event) => onUpdateNotch(notch.id, { showOnSeam: event.target.checked })} />
                  <span>{t('Show on seam')}</span>
                </label>
                <button type="button" onClick={() => onDeleteNotch(notch.id)}>
                  {t('Delete')}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="control-block">
        <h3>{t('Placement labels')}</h3>
        <div className="line-type-modal-actions">
          <button type="button" onClick={onAddPlacementLabel}>
            {t('Add placement label')}
          </button>
        </div>
        {placementLabels.length === 0 ? (
          <p className="hint">{t('Add placement labels for snap centers, fold marks, or text callouts.')}</p>
        ) : (
          <div className="pattern-toggle-grid">
            {placementLabels.map((label, index) => (
              <div key={label.id} className="layer-toggle-item">
                <span>{`${index + 1}. ${label.name}`}</span>
                <label className="layer-field">
                  <span>{t('Name')}</span>
                  <input value={label.name} onChange={(event) => onUpdatePlacementLabel(label.id, { name: event.target.value })} />
                </label>
                <label className="layer-field">
                  <span>{t('Kind')}</span>
                  <select value={label.kind} onChange={(event) => onUpdatePlacementLabel(label.id, { kind: event.target.value as PiecePlacementLabel['kind'] })}>
                    <option value="cross">{t('Cross')}</option>
                    <option value="box">{t('Box')}</option>
                    <option value="circle">{t('Circle')}</option>
                    <option value="text">{t('Text')}</option>
                  </select>
                </label>
                <label className="layer-field">
                  <span>{t('Anchor')}</span>
                  <select
                    value={label.anchor}
                    onChange={(event) => onUpdatePlacementLabel(label.id, { anchor: event.target.value as PiecePlacementLabel['anchor'] })}
                  >
                    <option value="center">{t('Center')}</option>
                    <option value="edge">{t('Edge')}</option>
                  </select>
                </label>
                {label.anchor === 'edge' && (
                  <>
                    <label className="layer-field">
                      <span>{t('Edge')}</span>
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, edgeCount)}
                        value={label.edgeIndex + 1}
                        onChange={(event) =>
                          onUpdatePlacementLabel(label.id, {
                            edgeIndex: Math.max(0, Math.min(Math.max(1, edgeCount) - 1, Math.round(parseNumber(event.target.value, label.edgeIndex + 1) - 1))),
                          })
                        }
                      />
                    </label>
                    <label className="layer-field">
                      <span>{t('Position (%)')}</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={Math.round(label.t * 100)}
                        onChange={(event) =>
                          onUpdatePlacementLabel(label.id, {
                            t: Math.max(0, Math.min(1, parseNumber(event.target.value, label.t * 100) / 100)),
                          })
                        }
                      />
                    </label>
                  </>
                )}
                <label className="layer-field">
                  <span>{t('Offset X')}</span>
                  <input
                    type="number"
                    value={label.offsetX}
                    onChange={(event) => onUpdatePlacementLabel(label.id, { offsetX: parseNumber(event.target.value, label.offsetX) })}
                  />
                </label>
                <label className="layer-field">
                  <span>{t('Offset Y')}</span>
                  <input
                    type="number"
                    value={label.offsetY}
                    onChange={(event) => onUpdatePlacementLabel(label.id, { offsetY: parseNumber(event.target.value, label.offsetY) })}
                  />
                </label>
                <label className="layer-field">
                  <span>{t('Width')}</span>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={label.widthMm}
                    onChange={(event) => onUpdatePlacementLabel(label.id, { widthMm: Math.max(0.5, parseNumber(event.target.value, label.widthMm)) })}
                  />
                </label>
                <label className="layer-field">
                  <span>{t('Height')}</span>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={label.heightMm}
                    onChange={(event) => onUpdatePlacementLabel(label.id, { heightMm: Math.max(0.5, parseNumber(event.target.value, label.heightMm)) })}
                  />
                </label>
                <label className="layer-field">
                  <span>{t('Rotation (deg)')}</span>
                  <input
                    type="number"
                    value={label.rotationDeg}
                    onChange={(event) => onUpdatePlacementLabel(label.id, { rotationDeg: parseNumber(event.target.value, label.rotationDeg) })}
                  />
                </label>
                {label.kind === 'text' && (
                  <label className="layer-field">
                    <span>{t('Text')}</span>
                    <input value={label.text ?? ''} onChange={(event) => onUpdatePlacementLabel(label.id, { text: event.target.value || undefined })} />
                  </label>
                )}
                <label className="layer-toggle-item">
                  <input type="checkbox" checked={label.visible} onChange={(event) => onUpdatePlacementLabel(label.id, { visible: event.target.checked })} />
                  <span>{t('Visible')}</span>
                </label>
                <label className="layer-toggle-item">
                  <input
                    type="checkbox"
                    checked={label.showOnSeam}
                    onChange={(event) => onUpdatePlacementLabel(label.id, { showOnSeam: event.target.checked })}
                    disabled={label.anchor !== 'edge'}
                  />
                  <span>{t('Use seam line')}</span>
                </label>
                <button type="button" onClick={() => onDeletePlacementLabel(label.id)}>
                  {t('Delete')}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
