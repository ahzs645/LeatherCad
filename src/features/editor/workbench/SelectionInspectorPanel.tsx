import { showPatternLibrary } from '../ops/pattern-library-store'
import { useTranslate } from '../hooks/useTranslate'
import type { HardwareMarker, Shape, StitchHole, StitchHoleRenderShape, StitchHoleType } from '../cad/cad-types'
import type { InspectorContext } from './workbench-types'
import { hasExtractedBoxStitchSource, isBoxStitchSourceEligibleShape } from '../ops/box-stitch-source'
import { ShapeAppearanceControls } from './ShapeAppearanceControls'
import { NativeCurveInspectorControls } from './NativeCurveInspectorControls'
import { isNativeCurve } from '../cad/native-curve-ops'
import { SelectionGeometryControls } from './SelectionGeometryControls'
import { HardwarePartFields, HardwarePositionFields } from '../components/HardwareFields'
import { HiddenMetalFields } from '../components/HiddenMetalFields'
import { isPart } from '../ops/hardware-parts'

export type SelectionInspectorPanelProps = {
  context: InspectorContext
  selectedShapeCount: number
  selectedEditableShape: Shape | null
  selectedStitchHole: StitchHole | null
  selectedHardwareMarker: HardwareMarker | null
  shapeCount: number
  layerCount: number
  onAlignX: () => void
  onAlignY: () => void
  onAlignBoth: () => void
  onAlignToGrid: () => void
  onCreateOffset: () => void
  onConvertSelectionToPaintedPart?: () => void
  onCreateBoxStitch: () => void
  onBevelCorner: () => void
  onRoundCorner: () => void
  onAddEdgeConstraint: () => void
  onAddAlignConstraints: () => void
  onApplyConstraints: () => void
  onCreatePatternPiece: () => void
  onOpenPieceTab: () => void
  canOpenPieceTab: boolean
  onApplySeamAllowance: () => void
  onClearSeamAllowance: () => void
  onApplyTextDefaults: () => void
  onExtractBoxStitchSource: () => void
  onClearBoxStitchSource: () => void
  onUpdateSelectedShapePoint: (
    pointKey: 'start' | 'mid' | 'control' | 'end',
    axis: 'x' | 'y',
    value: number,
  ) => void
  onUpdateSelectedStitchHole: (patch: Partial<StitchHole>) => void
  onMarkSelectedStitchHoleAsEnd: () => void
  onClearSelectedStitchHoleEnd: () => void
  onUpdateSelectedHardwareMarker: (patch: Partial<HardwareMarker>) => void
  onDeleteSelectedHardwareMarker: () => void
}

function parseNumber(value: string, fallback: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function SelectionInspectorPanel({
  context,
  selectedShapeCount,
  selectedEditableShape,
  selectedStitchHole,
  selectedHardwareMarker,
  shapeCount,
  layerCount,
  onAlignX,
  onAlignY,
  onAlignBoth,
  onAlignToGrid,
  onCreateOffset,
  onConvertSelectionToPaintedPart,
  onCreateBoxStitch,
  onBevelCorner,
  onRoundCorner,
  onAddEdgeConstraint,
  onAddAlignConstraints,
  onApplyConstraints,
  onCreatePatternPiece,
  onOpenPieceTab,
  canOpenPieceTab,
  onApplySeamAllowance,
  onClearSeamAllowance,
  onApplyTextDefaults,
  onExtractBoxStitchSource,
  onClearBoxStitchSource,
  onUpdateSelectedShapePoint,
  onUpdateSelectedStitchHole,
  onMarkSelectedStitchHoleAsEnd,
  onClearSelectedStitchHoleEnd,
  onUpdateSelectedHardwareMarker,
  onDeleteSelectedHardwareMarker,
}: SelectionInspectorPanelProps) {
  const t = useTranslate()
  const lineCount = context.kind === 'shape-multi'
    ? context.shapes.filter((shape) => shape.type === 'line').length
    : selectedEditableShape?.type === 'line'
      ? 1
      : 0
  const selectedShapeEntries =
    context.kind === 'shape-multi'
      ? context.shapes
      : selectedEditableShape
        ? [selectedEditableShape]
        : []
  const textCount = selectedShapeEntries.filter((shape) => shape.type === 'text').length
  const boxStitchSourceEligibleCount = selectedShapeEntries.filter((shape) => isBoxStitchSourceEligibleShape(shape)).length
  const extractedBoxStitchSourceCount = selectedShapeEntries.filter((shape) => hasExtractedBoxStitchSource(shape)).length

  return (
    <>
      <div className="control-block">
        <h3>{context.title}</h3>
        <p className="hint">{context.description}</p>
        {context.kind === 'empty' && (
          <p className="hint">{`${shapeCount} shapes across ${layerCount} layers. Select geometry or use the document tree to start editing.`}</p>
        )}
        {context.kind === 'empty' && shapeCount === 0 && <button type="button" onClick={() => showPatternLibrary(true)}>{t('Choose a pattern to start from')}</button>}
      </div>

      {selectedShapeCount > 0 && <SelectionGeometryControls />}

      {selectedShapeCount > 0 || canOpenPieceTab ? <div className="control-block context-actions">
        <h3>Context actions</h3>
        {selectedShapeCount > 0 && <>
          <h4>Arrange</h4>
          <div className="workbench-action-grid">
            {selectedShapeCount >= 2 && <>
              <button onClick={onAlignX}>Align X</button>
              <button onClick={onAlignY}>Align Y</button>
              <button onClick={onAlignBoth}>Align XY</button>
            </>}
            <button onClick={onAlignToGrid}>Grid</button>
          </div>
          <h4>Edit</h4>
          <div className="workbench-action-grid">
            <button onClick={onCreateOffset}>Offset</button>
            {onConvertSelectionToPaintedPart && (
              <button onClick={onConvertSelectionToPaintedPart} title="Mark closed shapes as painted/filled template parts">Paint closed parts</button>
            )}
            {lineCount >= 2 && <>
              <button onClick={onBevelCorner}>Bevel</button>
              <button onClick={onRoundCorner}>Round</button>
            </>}
            {textCount > 0 && <button onClick={onApplyTextDefaults}>Text defaults</button>}
          </div>
          <h4>Constraints</h4>
          <div className="workbench-action-grid">
            <button onClick={onAddEdgeConstraint}>Edge constraint</button>
            {selectedShapeCount >= 2 && <button onClick={onAddAlignConstraints}>Align constraint</button>}
            <button onClick={onApplyConstraints}>Apply constraints</button>
          </div>
          <h4>Stitching</h4>
          <div className="workbench-action-grid">
            <button onClick={onCreateBoxStitch}>Box stitch helper</button>
            {boxStitchSourceEligibleCount > 0 && <button onClick={onExtractBoxStitchSource}>Extract box source</button>}
            {extractedBoxStitchSourceCount > 0 && <button onClick={onClearBoxStitchSource}>Clear box source</button>}
          </div>
        </>}
        <h4>Pattern piece</h4>
        <div className="workbench-action-grid">
          {selectedShapeCount > 0 && <button onClick={onCreatePatternPiece}>Create piece</button>}
          {canOpenPieceTab && <button onClick={onOpenPieceTab}>Piece tab</button>}
          {selectedShapeCount > 0 && <>
            <button onClick={onApplySeamAllowance}>Apply seam</button>
            <button onClick={onClearSeamAllowance}>Clear seam</button>
          </>}
        </div>
      </div> : null}

      {selectedEditableShape && (
        <ShapeAppearanceControls key={selectedEditableShape.id} shape={selectedEditableShape} />
      )}
      {selectedEditableShape && isNativeCurve(selectedEditableShape) ? <NativeCurveInspectorControls key={JSON.stringify(selectedEditableShape)} shape={selectedEditableShape} /> : null}
      {selectedEditableShape && !isNativeCurve(selectedEditableShape) && (
        <div className="control-block">
          <h3>Geometry</h3>
          <p className="hint">{`${selectedEditableShape.type} on layer ${selectedEditableShape.layerId}`}</p>
          {isBoxStitchSourceEligibleShape(selectedEditableShape) && (
            <p className="hint">
              Box stitch source: <strong>{hasExtractedBoxStitchSource(selectedEditableShape) ? 'Extracted' : 'Not extracted'}</strong>
            </p>
          )}
          <div className="workbench-field-grid">
            <label className="field-row">
              <span>Start X</span>
              <input
                type="number"
                value={selectedEditableShape.start.x}
                onChange={(event) => onUpdateSelectedShapePoint('start', 'x', parseNumber(event.target.value, selectedEditableShape.start.x))}
              />
            </label>
            <label className="field-row">
              <span>Start Y</span>
              <input
                type="number"
                value={selectedEditableShape.start.y}
                onChange={(event) => onUpdateSelectedShapePoint('start', 'y', parseNumber(event.target.value, selectedEditableShape.start.y))}
              />
            </label>
            {'end' in selectedEditableShape && (
              <>
                <label className="field-row">
                  <span>End X</span>
                  <input
                    type="number"
                    value={selectedEditableShape.end.x}
                    onChange={(event) => onUpdateSelectedShapePoint('end', 'x', parseNumber(event.target.value, selectedEditableShape.end.x))}
                  />
                </label>
                <label className="field-row">
                  <span>End Y</span>
                  <input
                    type="number"
                    value={selectedEditableShape.end.y}
                    onChange={(event) => onUpdateSelectedShapePoint('end', 'y', parseNumber(event.target.value, selectedEditableShape.end.y))}
                  />
                </label>
              </>
            )}
            {selectedEditableShape.type === 'arc' && (
              <>
                <label className="field-row">
                  <span>Mid X</span>
                  <input
                    type="number"
                    value={selectedEditableShape.mid.x}
                    onChange={(event) => onUpdateSelectedShapePoint('mid', 'x', parseNumber(event.target.value, selectedEditableShape.mid.x))}
                  />
                </label>
                <label className="field-row">
                  <span>Mid Y</span>
                  <input
                    type="number"
                    value={selectedEditableShape.mid.y}
                    onChange={(event) => onUpdateSelectedShapePoint('mid', 'y', parseNumber(event.target.value, selectedEditableShape.mid.y))}
                  />
                </label>
              </>
            )}
            {selectedEditableShape.type === 'bezier' && (
              <>
                <label className="field-row">
                  <span>Ctrl X</span>
                  <input
                    type="number"
                    value={selectedEditableShape.control.x}
                    onChange={(event) => onUpdateSelectedShapePoint('control', 'x', parseNumber(event.target.value, selectedEditableShape.control.x))}
                  />
                </label>
                <label className="field-row">
                  <span>Ctrl Y</span>
                  <input
                    type="number"
                    value={selectedEditableShape.control.y}
                    onChange={(event) => onUpdateSelectedShapePoint('control', 'y', parseNumber(event.target.value, selectedEditableShape.control.y))}
                  />
                </label>
              </>
            )}
          </div>
          {isBoxStitchSourceEligibleShape(selectedEditableShape) && (
            <div className="button-row">
              <button onClick={onExtractBoxStitchSource} disabled={hasExtractedBoxStitchSource(selectedEditableShape)}>
                Extract as box stitch line
              </button>
              <button onClick={onClearBoxStitchSource} disabled={!hasExtractedBoxStitchSource(selectedEditableShape)}>
                Clear box stitch source
              </button>
            </div>
          )}
        </div>
      )}

      {selectedStitchHole && (
        <div className="control-block">
          <h3>Stitch hole</h3>
          <p className="hint">
            Stitch end: <strong>{selectedStitchHole.endHole ? 'Terminal hole' : 'Not set'}</strong>
          </p>
          <div className="workbench-field-grid">
            <label className="field-row">
              <span>Type</span>
              <select
                value={selectedStitchHole.holeType}
                onChange={(event) => onUpdateSelectedStitchHole({ holeType: event.target.value as StitchHoleType })}
              >
                <option value="round">Round</option>
                <option value="slit">Slit</option>
              </select>
            </label>
            <label className="field-row">
              <span>Shape</span>
              <select
                value={selectedStitchHole.renderShape ?? (selectedStitchHole.holeType === 'round' ? 'round' : 'slit')}
                onChange={(event) =>
                  onUpdateSelectedStitchHole({
                    renderShape: event.target.value as StitchHoleRenderShape,
                    holeType: event.target.value === 'round' ? 'round' : 'slit',
                  })
                }
              >
                <option value="round">Round</option>
                <option value="slit">Slit</option>
                <option value="diamond">Diamond</option>
                <option value="french">French</option>
                <option value="flat">Flat</option>
              </select>
            </label>
            <label className="field-row">
              <span>Sequence</span>
              <input
                type="number"
                min={1}
                value={selectedStitchHole.sequence}
                onChange={(event) =>
                  onUpdateSelectedStitchHole({
                    sequence: Math.max(1, Math.round(parseNumber(event.target.value, selectedStitchHole.sequence))),
                  })
                }
              />
            </label>
            <label className="field-row">
              <span>Angle</span>
              <input
                type="number"
                value={selectedStitchHole.angleDeg}
                onChange={(event) => onUpdateSelectedStitchHole({ angleDeg: parseNumber(event.target.value, selectedStitchHole.angleDeg) })}
              />
            </label>
            <label className="field-row">
              <span>Diameter</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={selectedStitchHole.diameterMm ?? ''}
                onChange={(event) => onUpdateSelectedStitchHole({ diameterMm: parseNumber(event.target.value, selectedStitchHole.diameterMm ?? 0) })}
              />
            </label>
            <label className="field-row">
              <span>Width</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={selectedStitchHole.widthMm ?? ''}
                onChange={(event) => onUpdateSelectedStitchHole({ widthMm: parseNumber(event.target.value, selectedStitchHole.widthMm ?? 0) })}
              />
            </label>
            <label className="field-row">
              <span>Height</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={selectedStitchHole.heightMm ?? ''}
                onChange={(event) => onUpdateSelectedStitchHole({ heightMm: parseNumber(event.target.value, selectedStitchHole.heightMm ?? 0) })}
              />
            </label>
            <label className="field-row">
              <span>Tilt</span>
              <input
                type="number"
                step={1}
                value={selectedStitchHole.tiltDeg ?? 0}
                onChange={(event) => onUpdateSelectedStitchHole({ tiltDeg: parseNumber(event.target.value, selectedStitchHole.tiltDeg ?? 0) })}
              />
            </label>
            <label className="layer-toggle-item">
              <input
                type="checkbox"
                checked={selectedStitchHole.inverted === true}
                onChange={(event) => onUpdateSelectedStitchHole({ inverted: event.target.checked })}
              />
              <span>Inverted</span>
            </label>
          </div>
          <div className="button-row">
            <button onClick={onMarkSelectedStitchHoleAsEnd} disabled={selectedStitchHole.endHole === true}>
              End stitch here
            </button>
            <button onClick={onClearSelectedStitchHoleEnd} disabled={selectedStitchHole.endHole !== true}>
              Clear end stitch
            </button>
          </div>
        </div>
      )}

      {selectedHardwareMarker && (
        <div className="control-block">
          <h3>Hardware marker</h3>
          <div className="workbench-field-grid">
            <label className="field-row">
              <span>Kind</span>
              <select
                value={selectedHardwareMarker.kind}
                onChange={(event) => onUpdateSelectedHardwareMarker({ kind: event.target.value as HardwareMarker['kind'] })}
              >
                <option value="snap">Snap</option>
                <option value="rivet">Rivet</option>
                <option value="buckle">Buckle</option>
                <option value="custom">Custom</option>
                <option value="clasp">Turn-lock clasp</option>
                <option value="magnet">Hidden magnets</option>
                <option value="trim">Metal trim</option>
                <option value="plate">Hidden plate</option>
              </select>
            </label>
            <label className="field-row">
              <span>Label</span>
              <input
                value={selectedHardwareMarker.label}
                onChange={(event) => onUpdateSelectedHardwareMarker({ label: event.target.value })}
              />
            </label>
            {!isPart(selectedHardwareMarker.kind) && <>
            <label className="field-row">
              <span>Hole dia</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={selectedHardwareMarker.holeDiameterMm}
                onChange={(event) =>
                  onUpdateSelectedHardwareMarker({
                    holeDiameterMm: Math.max(0, parseNumber(event.target.value, selectedHardwareMarker.holeDiameterMm)),
                  })
                }
              />
            </label>
            <label className="field-row">
              <span>Spacing</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={selectedHardwareMarker.spacingMm}
                onChange={(event) =>
                  onUpdateSelectedHardwareMarker({
                    spacingMm: Math.max(0, parseNumber(event.target.value, selectedHardwareMarker.spacingMm)),
                  })
                }
              />
            </label>
            </>}
            <label className="layer-toggle-item">
              <input
                type="checkbox"
                checked={selectedHardwareMarker.visible}
                onChange={(event) => onUpdateSelectedHardwareMarker({ visible: event.target.checked })}
              />
              <span>Visible</span>
            </label>
          </div>
          <HardwarePartFields key={selectedHardwareMarker.id} value={selectedHardwareMarker} onChange={onUpdateSelectedHardwareMarker} />
          <HardwarePositionFields key={`${selectedHardwareMarker.id}-at`} marker={selectedHardwareMarker} onChange={onUpdateSelectedHardwareMarker} />
          <HiddenMetalFields key={`${selectedHardwareMarker.id}-hidden`} marker={selectedHardwareMarker} onChange={onUpdateSelectedHardwareMarker} />
          <div className="button-row">
            <button onClick={onDeleteSelectedHardwareMarker}>Delete marker</button>
          </div>
        </div>
      )}
    </>
  )
}
