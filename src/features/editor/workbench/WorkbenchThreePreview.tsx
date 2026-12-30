import { useEffect, useMemo, useRef, useState } from 'react'
import type { PiecePlacement3D, ThreePreviewSettings } from '../cad/cad-types'
import { useIsOpened } from '../hooks/useOpening'
import { FoldPlaceFields } from './FoldPlaceFields'
import { EdgePanel } from './EdgePanel'
import { FilmPanel } from './FilmPanel'
import { LeatherBendingFields } from './LeatherBendingFields'
import { LeatherThicknessField } from './LeatherThicknessField'
import { MakingStepBar, MakingStepsPanel } from './MakingStepsPanel'
import { OpenCloseBar } from './OpenCloseBar'
import { SeamGapReport } from './SeamGapReport'
import { describeSeamGaps } from './seam-gap-text'
import {
  DEFAULT_FOLD_CLEARANCE_MM,
  DEFAULT_FOLD_DIRECTION,
  DEFAULT_FOLD_NEUTRAL_AXIS_RATIO,
  DEFAULT_FOLD_RADIUS_MM,
  DEFAULT_FOLD_STIFFNESS,
  DEFAULT_FOLD_THICKNESS_MM,
  foldsForLeather,
} from '../ops/fold-line-ops'
import { formatRulerLabel } from '../ops/reference-grid'
import { DEFAULT_THREE_PREVIEW_SETTINGS } from '../editor-constants'
import { LEATHER_COLORS, LEATHER_PRESETS, PRESET_IDS } from '../three/material-presets'
import { WhatFitsPanel } from './WhatFitsPanel'
import { AssemblyFixButtons } from '../components/AssemblyFixButtons'
import type { WorkbenchThreePreviewController } from './useWorkbenchThreePreviewController'
import { ASSEMBLY_ANGLE_STEP_DEG } from '../three/close-seams'
import { AvatarFormFields } from './WorkbenchThreeAvatarForm'
import { WorkbenchFinalFoldDrawer, WorkbenchFinalFoldModeTab } from './WorkbenchFinalFoldDrawer'
import { WorkbenchFoldTimelinePanel } from './WorkbenchFoldTimelinePanel'
import { downloadFinalReviewCollage } from './final-review-collage'

function defaultPiecePlacement(pieceId: string): PiecePlacement3D {
  return { pieceId, translationMm: { x: 0, y: 0, z: 0 }, rotationDeg: { x: 0, y: 0, z: 0 }, flipped: false }
}

/**
 * Explains why Assembled/Avatar look bare when the document has no pattern pieces.
 * Self-gating on `controller.showPatternPieceEmptyState` so every 3D surface (desktop
 * viewport and mobile panel) can render it with a single line and no duplicated logic.
 */
export function ThreePreviewEmptyState({ controller }: { controller: WorkbenchThreePreviewController }) {
  const { showPatternPieceEmptyState, threePreviewSettings } = controller
  if (!showPatternPieceEmptyState) {
    return null
  }
  return (
    <p className="hint workbench-three-warning">
      {threePreviewSettings.mode === 'avatar'
        ? 'Avatar mode is showing the mannequin only: this document has no pattern pieces yet. Select a closed outline in the 2D canvas and use Create piece to drape geometry on the avatar.'
        : 'Assembled mode needs pattern pieces. Select a closed outline in the 2D canvas and use Create piece, then return here to place it in 3D.'}
    </p>
  )
}

/** What the ground grid measures. The one number that gives the model a size. */
function GroundGridScale({ controller }: { controller: WorkbenchThreePreviewController }) {
  const { gridLadder, displayUnit } = controller
  if (!gridLadder || gridLadder.tickMm <= 0) {
    return null
  }
  const label = (lengthMm: number) =>
    displayUnit === 'in' ? formatRulerLabel(lengthMm, 'in') : `${formatRulerLabel(lengthMm, 'mm')} mm`
  return (
    <p className="workbench-three-grid-scale" aria-label="Ground grid scale">
      {`Grid ${label(gridLadder.tickMm)} · heavy ${label(gridLadder.tickMm * gridLadder.largeEvery)}`}
    </p>
  )
}

const drawFoldsLabel = (count: number) => `Add ${count} fold line${count === 1 ? '' : 's'}`

/** Whether the seams really meet, measured on the model, and the way to shut them. */
function SeamClosure({ controller, interactive }: { controller: WorkbenchThreePreviewController; interactive: boolean }) {
  const { seamGaps, isMeasuringSeams, displayUnit, seamClosureNote, handleCloseSeams, isClosingSeams, undrawnFoldCount, handleDrawSuggestedFolds, openClose, making } = controller
  const { faceJoins, threePreviewSettings, onSetThreePreviewSettings } = controller
  const isOpened = useIsOpened(openClose)
  // Part of the way through there is nothing to close yet.
  if (making.shown) return null
  if (interactive && threePreviewSettings.mode === 'fold' && faceJoins.length > 0) {
    // Fold mode bends each piece where it was drawn, so nothing is seen of the joins there.
    return (
      <div className="workbench-three-seams">
        <button type="button" onClick={() => onSetThreePreviewSettings((previous) => ({ ...previous, mode: 'assembled' }))}>Show the pieces joined</button>
      </div>
    )
  }
  if (isMeasuringSeams) {
    return (
      <>
        <div className="workbench-three-seams"><span className="seam-gap-measuring">Measuring the seams…</span></div>
        {interactive && seamClosureNote && <p className="workbench-three-seam-note" role="status">{seamClosureNote}</p>}
      </>
    )
  }
  if (!seamGaps?.length) {
    return null
  }
  const closed = seamGaps.every((gap) => gap.closed)
  return (
    <>
      <div className="workbench-three-seams">
        <span className={closed ? 'seam-gap-closed' : 'seam-gap-open'}>{describeSeamGaps(seamGaps, displayUnit)}</span>
        {interactive && !closed && !isOpened && <button type="button" disabled={isClosingSeams} onClick={handleCloseSeams}>{isClosingSeams ? 'Closing…' : 'Close seams'}</button>}
        {interactive && undrawnFoldCount > 0 && <button type="button" onClick={handleDrawSuggestedFolds}>{drawFoldsLabel(undrawnFoldCount)}</button>}
      </div>
      {interactive && seamClosureNote && <p className="workbench-three-seam-note" role="status">{seamClosureNote}</p>}
    </>
  )
}

/** Further than this between press and release and the view was being turned. */
const CLICK_SLOP_PX = 4

/** Which modes a display setting changes anything in. Elsewhere its control is left out. */
const SETTING_MODES = {
  explodedFactor: ['assembled', 'avatar'],
  thicknessMm: ['final', 'assembled', 'avatar'],
  showSeams: ['final', 'assembled', 'avatar'],
  showStressOverlay: ['final', 'assembled', 'avatar'],
  showFoldStressOverlay: ['assembled', 'avatar'],
  showFoldClashOverlay: ['assembled', 'avatar'],
  usePhysicsRelaxation: ['final'],
  showPieceOutlines: ['assembled', 'avatar'],
  showEdgeLabels: ['assembled', 'avatar'],

  foldMaterial: ['fold', 'assembled', 'avatar'],
  placement: ['assembled', 'avatar'],
} as const satisfies Record<string, ReadonlyArray<ThreePreviewSettings['mode']>>

type WorkbenchThreePreviewViewportProps = { controller: WorkbenchThreePreviewController; compact?: boolean; interactive?: boolean }

export function WorkbenchThreePreviewViewport({ controller, compact = false, interactive = true }: WorkbenchThreePreviewViewportProps) {
  const {
    canvasRef,
    containerRef,
    foldLines,
    outlineWarnings,
    seamConnections,
    shapesIn3dView,
    threePreviewSettings,
    visiblePatternPieces,
    seamToolActive,
    seamToolStatus,
    onViewportSeamPick,
    onViewportSelect,
  } = controller
  const pressRef = useRef<{ x: number; y: number } | null>(null)
  const showFinalFoldDrawer = !compact && interactive && threePreviewSettings.mode === 'final'
  const showFinalFoldModeTab = !compact && interactive && threePreviewSettings.mode === 'fold' && foldLines.length > 0
  return (
    <div className={`workbench-three-viewport ${compact ? 'compact' : ''} ${interactive ? '' : 'read-only'} ${showFinalFoldDrawer ? 'with-final-fold-drawer' : ''}`}>
      <div className="workbench-three-viewport-header">
        <div>
          <strong>3D preview</strong>
          <span>{` ${shapesIn3dView.length} shapes | ${visiblePatternPieces.length} pieces`}</span>
        </div>
        {!compact && (
          <span className="hint">
            {`Mode ${threePreviewSettings.mode} | ${foldLines.length} folds | ${seamConnections.length} seams`}
          </span>
        )}
      </div>
      <div
        ref={containerRef}
        className="three-preview-canvas-wrap workbench-three-canvas-wrap"
        style={{ pointerEvents: interactive ? 'auto' : 'none' }}
      >
        <canvas
          ref={canvasRef}
          className="three-preview-canvas"
          onPointerDown={(event) => {
            pressRef.current = null
            if (!interactive || event.button !== 0) {
              return
            }
            // Only claim the gesture while a seam tool is active; otherwise the
            // pointer belongs to the orbit controls, and selects if it stays put.
            if (!seamToolActive) {
              pressRef.current = { x: event.clientX, y: event.clientY }
            } else if (onViewportSeamPick(event.clientX, event.clientY)) {
              event.stopPropagation()
            }
          }}
          onPointerUp={(event) => {
            const press = pressRef.current
            pressRef.current = null
            if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) <= CLICK_SLOP_PX) {
              onViewportSelect(event.clientX, event.clientY, event.shiftKey)
            }
          }}
        />
        <div className="workbench-three-readouts">
          <GroundGridScale controller={controller} />
          <SeamClosure controller={controller} interactive={interactive} />
        </div>
        {interactive && (controller.making.shown ? <MakingStepBar making={controller.making} /> : <OpenCloseBar openClose={controller.openClose} film={controller.film} why={controller.whyItStops} />)}
      </div>
      {interactive && seamToolActive && seamToolStatus ? (
        <p className="hint workbench-three-seam-hint">{seamToolStatus}</p>
      ) : null}
      {outlineWarnings.length > 0 && !compact && (
        <p className="hint workbench-three-warning" role="status">
          {outlineWarnings[0].message}
          {outlineWarnings.length > 1 && ` (and ${outlineWarnings.length - 1} more)`}
        </p>
      )}
      {!compact && <ThreePreviewEmptyState controller={controller} />}
      {showFinalFoldDrawer && <WorkbenchFinalFoldDrawer controller={controller} />}
      {showFinalFoldModeTab && <WorkbenchFinalFoldModeTab controller={controller} />}
    </div>
  )
}

type WorkbenchThreePreviewInspectorProps = {
  controller: WorkbenchThreePreviewController
}

export function WorkbenchThreePreviewInspector({
  controller,
}: WorkbenchThreePreviewInspectorProps) {
  const {
    documentState,
    threePreviewSettings,
    bridgeRef,
    captureStudioStill,
    isStudioRendering,
    studioRenderStatus,
    finalProductSolveResult,
    assemblyDiagnostics = [],
    onSetThreePreviewSettings,
    avatars,
    activeAvatarId,
    avatarFormResetKey,
    onSetAvatars,
    visibleLayerCountIn3d,
    layers,
    effectiveHidden3dLayerIds,
    setHidden3dLayerIds,
    foldLines,
    onUpdateFoldLine,
    turnedFoldIds,
    visiblePatternPieces,
    piecePlacementById,
    updatePlacement,
    assemblyAngleDeg,
    seamSewPlan,
    sewProgress,
    seamPlacementStatus,
    seamClosureNote,
    isClosingSeams,
    undrawnFoldCount,
    handleDrawSuggestedFolds,
    handleSolvePlacementFromSeams: onSolvePlacementFromSeams,
    handleSetAssemblyAngle: onSetAssemblyAngle,
    handleCloseSeams: onCloseSeams,
    handleSelectSeam,
    beginSliderGesture,
    seamGaps,
    displayUnit,
    threeTextureSource,
    handleSpreadPieces,
    handleStackByLayer,
    handleMirrorPairLayout,
    handleResetAssembly,
    stitchThreadColor,
    onSetStitchThreadColor,
    textureForm,
    setTextureForm,
    textureStatus,
    applyPreset,
    setLeatherColor,
    enableShadows,
    rotateLeatherTexture,
    selectedClosedShapeIds,
    applyTextureToSelection,
    applyTextureGlobally,
    clearSelectionTexture,
    resetMaterial,
    threeTextureShapeIds,
  } = controller
  /** Folds that have the leather's thickness go along. All of it in one event, so one undo takes it back. */
  const setLeatherThickness = (thicknessMm: number) => {
    onSetThreePreviewSettings((previous) => ({ ...previous, thicknessMm }))
    for (const { id, patch } of foldsForLeather(foldLines, threePreviewSettings.thicknessMm, thicknessMm)) onUpdateFoldLine(id, patch)
  }
  const resetSettings = () => {
    setLeatherThickness(DEFAULT_THREE_PREVIEW_SETTINGS.thicknessMm)
    onSetThreePreviewSettings(DEFAULT_THREE_PREVIEW_SETTINGS)
  }
  const coupledScene = useMemo(() => ({ documentState, threePreviewSettings }), [documentState, threePreviewSettings])
  const [surfaceFailure, setSurfaceFailure] = useState<{ scene: typeof coupledScene; message: string } | null>(null)
  const [coupledTrial, setCoupledTrial] = useState<{
    scene: typeof coupledScene
    report: { frame: number; seamGapM: number; residualN: number } | null
  } | null>(null)
  const [coupledSteps, setCoupledSteps] = useState(2)
  const coupledRequest = useRef(0)
  const activeTrial = coupledTrial?.scene === coupledScene ? coupledTrial : null
  const coupledReport = activeTrial?.report
  const coupledBusy = activeTrial?.report === null
  const surfaceExportError = surfaceFailure?.scene === coupledScene ? surfaceFailure.message : ''

  useEffect(() => () => { coupledRequest.current++ }, [coupledScene])

  const exportCoupledSurface = () => {
    try {
      const surface = bridgeRef.current?.captureCoupledSurface()
      if (!surface) throw new Error('Open the assembled 3D preview before exporting.')
      const url = URL.createObjectURL(new Blob([JSON.stringify(surface)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'leather-assembly.surface.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setSurfaceFailure(null)
    } catch (error) {
      setSurfaceFailure({ scene: coupledScene, message: error instanceof Error ? error.message : String(error) })
    }
  }
  const runCoupledTrial = async () => {
    const bridge = bridgeRef.current
    if (!bridge) return
    const request = ++coupledRequest.current
    setCoupledTrial({ scene: coupledScene, report: null })
    setSurfaceFailure(null)
    try {
      const report = await bridge.runCoupledTrial(coupledSteps)
      if (request === coupledRequest.current) setCoupledTrial({ scene: coupledScene, report })
    } catch (error) {
      if (request !== coupledRequest.current) return
      setCoupledTrial(null)
      if (!(error instanceof Error) || error.name !== 'AbortError') {
        setSurfaceFailure({ scene: coupledScene, message: error instanceof Error ? error.message : String(error) })
      }
    }
  }
  const shows = (setting: keyof typeof SETTING_MODES) =>
    (SETTING_MODES[setting] as readonly string[]).includes(threePreviewSettings.mode)
  // Both act on stitched seams. Final product finds none on a pattern without any.
  const nothingSewn = threePreviewSettings.mode === 'final' && controller.finalProductSolveResult?.stitchPairs.length === 0
  const closeCoupledTrial = () => {
    coupledRequest.current++
    bridgeRef.current?.closeCoupledTrial()
    setCoupledTrial(null)
  }
  return (
    <>
      <div className="control-block">
        <h3>Preview mode</h3>
        <label className="field-row">
          <span>Mode</span>
          <select
            value={threePreviewSettings.mode}
            onChange={(event) =>
              onSetThreePreviewSettings((previous) => ({
                ...previous,
                mode:
                  event.target.value === 'assembled' ||
                  event.target.value === 'avatar' ||
                  event.target.value === 'final'
                    ? event.target.value
                    : 'fold',
              }))
            }
          >
            <option value="fold">Fold</option>
            <option value="final">Final product</option>
            <option value="assembled">Assembled</option>
            <option value="avatar">Avatar</option>
          </select>
        </label>
        {shows('explodedFactor') && (
          <label className="field-row">
            <span>Exploded view</span>
            <input
              type="range"
              min={0}
              max={3}
              step={0.05}
              value={threePreviewSettings.explodedFactor}
              onChange={(event) =>
                onSetThreePreviewSettings((previous) => ({
                  ...previous,
                  explodedFactor: Number(event.target.value),
                }))
              }
            />
          </label>
        )}
        {threePreviewSettings.mode === 'assembled' && (
          <>
            <button type="button" onClick={exportCoupledSurface}>Export coupled surface</button>
            <label className="field-row">
              <span>Physical steps</span>
              <input type="number" min={1} step={1} value={coupledSteps} disabled={coupledBusy}
                onChange={event => setCoupledSteps(Number(event.target.value))} />
            </label>
            <button type="button" onClick={() => void runCoupledTrial()} disabled={coupledBusy}>Run coupled WebGPU trial</button>
            {coupledBusy && <p role="status">Solving all visible panels together…</p>}
            {coupledReport && (
              <p role="status">
                Nominal leather trial · {coupledReport.frame} steps · seam error {(coupledReport.seamGapM * 1000).toFixed(2)} mm
                {' · '}residual {coupledReport.residualN.toPrecision(3)} N RMS
              </p>
            )}
            {(coupledBusy || coupledReport) && (
              <button type="button" onClick={closeCoupledTrial}>{coupledBusy ? 'Cancel trial' : 'Close trial'}</button>
            )}
            {surfaceExportError && <p role="alert">{surfaceExportError}</p>}
          </>
        )}
        {threePreviewSettings.mode === 'final' && (
          <div className="field-row">
            <span>{`Fold progress ${Math.round((threePreviewSettings.finalFoldProgress ?? 1) * 100)}%`}</span>
            <div className="stacked-actions">
              <input
                aria-label="Final fold progress"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={threePreviewSettings.finalFoldProgress ?? 1}
                onChange={(event) =>
                  onSetThreePreviewSettings((previous) => ({
                    ...previous,
                    finalFoldProgress: Number(event.target.value),
                  }))
                }
              />
              <div className="button-row">
                <button
                  type="button"
                  onClick={() =>
                    onSetThreePreviewSettings((previous) => ({
                      ...previous,
                      finalFoldProgress: 0,
                      finalFoldCamera: 'pattern',
                    }))
                  }
                >
                  Pattern view
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSetThreePreviewSettings((previous) => ({
                      ...previous,
                      finalFoldProgress: 0.5,
                      finalFoldCamera: 'orbit',
                    }))
                  }
                >
                  Half-folded
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSetThreePreviewSettings((previous) => ({
                      ...previous,
                      finalFoldProgress: 1,
                      finalFoldCamera: 'orbit',
                    }))
                  }
                >
                  Folded
                </button>
              </div>
              <div className="button-row">
                {(['top', 'front', 'side'] as const).map((cameraPreset) => (
                  <button
                    key={cameraPreset}
                    type="button"
                    onClick={() =>
                      onSetThreePreviewSettings((previous) => ({
                        ...previous,
                        finalFoldCamera: cameraPreset,
                      }))
                    }
                  >
                    {cameraPreset[0].toUpperCase() + cameraPreset.slice(1)}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => downloadFinalReviewCollage(bridgeRef.current)}>
                Capture review collage
              </button>
              <button
                type="button"
                onClick={() => void captureStudioStill()}
                disabled={isStudioRendering}
                title="Path-traced beauty shot of the current model on a studio backdrop"
              >
                {isStudioRendering ? 'Rendering studio still…' : 'Studio render'}
              </button>
              {studioRenderStatus ? <p className="hint">{studioRenderStatus}</p> : null}
            </div>
          </div>
        )}
        {shows('thicknessMm') && (
          <LeatherThicknessField value={threePreviewSettings.thicknessMm} onCommit={setLeatherThickness} />
        )}
        {threePreviewSettings.mode === 'assembled' && controller.openClose.opening && (
          <LeatherBendingFields settings={threePreviewSettings} canBend={controller.openClose.opening.roll !== null} onChange={(patch) => onSetThreePreviewSettings((previous) => ({ ...previous, ...patch }))} />
        )}
        {shows('showSeams') && (
          <label className="layer-toggle-item">
            <input
              type="checkbox"
              checked={threePreviewSettings.showSeams}
              onChange={(event) =>
                onSetThreePreviewSettings((previous) => ({
                  ...previous,
                  showSeams: event.target.checked,
                }))
              }
            />
            <span>Show seam guides</span>
          </label>
        )}
        {shows('showStressOverlay') && (
          <label className="layer-toggle-item">
            <input
              type="checkbox"
              checked={threePreviewSettings.showStressOverlay}
              disabled={nothingSewn}
              onChange={(event) =>
                onSetThreePreviewSettings((previous) => ({
                  ...previous,
                  showStressOverlay: event.target.checked,
                }))
              }
            />
            <span>Show seam stress tint</span>
          </label>
        )}
        {shows('showFoldStressOverlay') && (
          <label className="layer-toggle-item">
            <input
              type="checkbox"
              checked={threePreviewSettings.showFoldStressOverlay}
              onChange={(event) =>
                onSetThreePreviewSettings((previous) => ({
                  ...previous,
                  showFoldStressOverlay: event.target.checked,
                }))
              }
            />
            <span>Show fold stress tint</span>
          </label>
        )}
        {shows('showFoldClashOverlay') && (
          <label className="layer-toggle-item">
            <input
              type="checkbox"
              checked={threePreviewSettings.showFoldClashOverlay}
              onChange={(event) =>
                onSetThreePreviewSettings((previous) => ({
                  ...previous,
                  showFoldClashOverlay: event.target.checked,
                }))
              }
            />
            <span>Show fold clashes</span>
          </label>
        )}
        {shows('usePhysicsRelaxation') && (
          <label className="layer-toggle-item">
            <input
              type="checkbox"
              checked={threePreviewSettings.usePhysicsRelaxation}
              disabled={nothingSewn}
              onChange={(event) =>
                onSetThreePreviewSettings((previous) => ({
                  ...previous,
                  usePhysicsRelaxation: event.target.checked,
                }))
              }
            />
            <span>Relax seam welds</span>
          </label>
        )}
        {(threePreviewSettings.mode === 'assembled' || threePreviewSettings.mode === 'final') && (
          <div className="field-row">
            <span>View</span>
            <div className="button-row">
              {(['orbit', 'side', 'front', 'top'] as const).map((cameraPreset) => (
                <button
                  key={cameraPreset}
                  type="button"
                  className={threePreviewSettings.finalFoldCamera === cameraPreset ? 'active' : ''}
                  onClick={() =>
                    onSetThreePreviewSettings((previous) => ({ ...previous, finalFoldCamera: cameraPreset }))
                  }
                >
                  {cameraPreset[0].toUpperCase() + cameraPreset.slice(1)}
                </button>
              ))}
            </div>
          </div>
        )}
        {shows('showPieceOutlines') && (
          <label className="layer-toggle-item">
            <input
              type="checkbox"
              checked={threePreviewSettings.showPieceOutlines}
              onChange={(event) =>
                onSetThreePreviewSettings((previous) => ({
                  ...previous,
                  showPieceOutlines: event.target.checked,
                }))
              }
            />
            <span>Highlight piece outlines</span>
          </label>
        )}
        {shows('showEdgeLabels') && (
          <label className="layer-toggle-item">
            <input
              type="checkbox"
              checked={threePreviewSettings.showEdgeLabels}
              onChange={(event) =>
                onSetThreePreviewSettings((previous) => ({
                  ...previous,
                  showEdgeLabels: event.target.checked,
                }))
              }
            />
            <span>Show edge labels</span>
          </label>
        )}
        <div className="button-row">
          <button onClick={resetSettings}>Reset 3D settings</button>
        </div>
      </div>

      {threePreviewSettings.mode === 'final' && (
        <WorkbenchFoldTimelinePanel
          foldLines={foldLines}
          threePreviewSettings={threePreviewSettings}
          onSetThreePreviewSettings={onSetThreePreviewSettings}
        />
      )}

      {threePreviewSettings.mode === 'final' && (
        <div className="control-block">
          <h3>Final solve</h3>
          {finalProductSolveResult ? (
            <>
              <p className="hint">
                {`${finalProductSolveResult.converged ? 'Converged' : 'Partial'} | pairs ${finalProductSolveResult.stitchPairs.length} | unpaired ${finalProductSolveResult.unpairedChainCount}`}
              </p>
              <p className="hint">
                {`RMS stitch ${finalProductSolveResult.rmsStitchErrorMm.toFixed(2)}mm | max hinge ${finalProductSolveResult.maxHingeErrorDeg.toFixed(1)}deg | current collisions ${finalProductSolveResult.collisionWarningCount}`}
              </p>
              <p className="hint">
                {`Fold sweep ${finalProductSolveResult.foldSweepCollisionCount} warnings across ${finalProductSolveResult.foldSweepSampleCount} samples${finalProductSolveResult.foldSweepWorstProgress === undefined ? '' : ` | worst ${Math.round(finalProductSolveResult.foldSweepWorstProgress * 100)}%`}`}
              </p>
              <p className="hint">{`Iterations ${finalProductSolveResult.iterations}`}</p>
              {finalProductSolveResult.diagnostics.slice(0, 5).map((diagnostic) => (
                <p key={diagnostic.id} className="hint">
                  {`${diagnostic.severity[0].toUpperCase() + diagnostic.severity.slice(1)}: ${diagnostic.message}`}
                </p>
              ))}
            </>
          ) : (
            <p className="hint">Final product mode will solve after geometry loads.</p>
          )}
        </div>
      )}

      <MakingStepsPanel making={controller.making} />
      <EdgePanel />
      <FilmPanel film={controller.film} />
      <WhatFitsPanel whatFits={controller.whatFits} resize={controller.resize} unit={displayUnit} selectedPieceIds={controller.selectedPieceIds} onSelectPiece={controller.handleSelectPiece} />

      <details className="control-block inspector-disclosure">
        <summary>
          <h3>Assembly diagnostics</h3>
          <span>{assemblyDiagnostics.length === 0 ? 'OK' : `${assemblyDiagnostics.length}`}</span>
        </summary>
        {assemblyDiagnostics.length === 0 ? (
          <p className="hint">No assembly issues detected.</p>
        ) : (
          <>
            <p className="hint">
              {`${assemblyDiagnostics.filter((entry) => entry.blocking).length} blocking | ${assemblyDiagnostics.length} total`}
            </p>
            {assemblyDiagnostics.slice(0, 8).map((diagnostic) => (
              <div key={diagnostic.id} className="assembly-diagnostic">
                <span>{`${diagnostic.severity[0].toUpperCase() + diagnostic.severity.slice(1)}: ${diagnostic.message}`}</span>
                <AssemblyFixButtons issue={diagnostic} />
              </div>
            ))}
          </>
        )}
      </details>

      <details className="control-block inspector-disclosure">
        <summary>
          <h3>3D layer visibility</h3>
          <span>{`${visibleLayerCountIn3d}/${layers.length}`}</span>
        </summary>
        <p className="hint">{`Showing ${visibleLayerCountIn3d} of ${layers.length} layers in 3D.`}</p>
        {layers.length === 0 ? (
          <p className="hint">No layers available.</p>
        ) : (
          <>
            <div className="layer-toggle-list">
              {layers.map((layer) => {
                const checked = layer.visible && !effectiveHidden3dLayerIds.includes(layer.id)
                const disabled = !layer.visible
                return (
                  <label key={layer.id} className="layer-toggle-item">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() =>
                        setHidden3dLayerIds((previous) =>
                          previous.includes(layer.id) ? previous.filter((entry) => entry !== layer.id) : [...previous, layer.id],
                        )
                      }
                    />
                    <span>
                      {layer.name}
                      {layer.visible ? '' : ' (hidden in 2D)'}
                    </span>
                  </label>
                )
              })}
            </div>
            <div className="button-row">
              <button onClick={() => setHidden3dLayerIds(layers.filter((layer) => layer.visible).map((layer) => layer.id))}>
                Hide all
              </button>
              <button onClick={() => setHidden3dLayerIds([])}>Show all</button>
            </div>
          </>
        )}
      </details>

      <details
        className="control-block inspector-disclosure"
        open={(threePreviewSettings.mode === 'fold' || threePreviewSettings.mode === 'assembled') && foldLines.length > 0}
      >
        <summary>
          <h3>Bend controls</h3>
          <span>{foldLines.length === 0 ? 'None' : `${foldLines.length}`}</span>
        </summary>
        {threePreviewSettings.mode === 'final' ? (
          <>
            <p className="hint">Use the Final folds drawer at the bottom of the full 3D viewport for crease angles and directions.</p>
            <p className="hint">{`${foldLines.length} crease${foldLines.length === 1 ? '' : 's'} available.`}</p>
          </>
        ) : threePreviewSettings.mode !== 'fold' && threePreviewSettings.mode !== 'assembled' ? (
          <p className="hint">Fold controls are active in Assembled, Fold and Final product modes.</p>
        ) : foldLines.length === 0 ? (
          <p className="hint">Use the Fold tool in 2D canvas to assign bend lines.</p>
        ) : (
          foldLines.map((foldLine) => (
            <div key={foldLine.id} className="fold-control-card">
              {foldLine.turnsUnder ? <strong>{foldLine.name}</strong> : (
                <label className="field-row">
                  <span>
                    {foldLine.name}: {Math.round(foldLine.angleDeg)} deg
                  </span>
                  <input
                    type="range"
                    min={-foldLine.maxAngleDeg}
                    max={foldLine.maxAngleDeg}
                    step={1}
                    value={foldLine.angleDeg}
                    onPointerDown={beginSliderGesture}
                    onChange={(event) => onUpdateFoldLine(foldLine.id, { angleDeg: Number(event.target.value) })}
                  />
                </label>
              )}
              <label className="layer-toggle-item">
                <input
                  type="checkbox"
                  data-testid="fold-turns-under"
                  checked={foldLine.turnsUnder === true}
                  onChange={(event) => onUpdateFoldLine(foldLine.id, { turnsUnder: event.target.checked ? true : undefined })}
                />
                <span>Edge folds under and stays there</span>
              </label>
              {foldLine.turnsUnder && (
                <p className="hint" data-testid="fold-turned-note">
                  {turnedFoldIds.has(foldLine.id)
                    ? 'The smaller side of this fold lies under the piece, and shuts a pocket there like a row of stitches. The pattern stays flat, as it is cut.'
                    : 'This fold has to cross its piece once, from edge to edge, before the edge can fold under.'}
                </p>
              )}
              <label className="field-row">
                <span>Direction</span>
                <select
                  value={foldLine.direction ?? DEFAULT_FOLD_DIRECTION}
                  onChange={(event) =>
                    onUpdateFoldLine(foldLine.id, {
                      direction: event.target.value === 'valley' ? 'valley' : 'mountain',
                    })
                  }
                >
                  <option value="mountain">{foldLine.turnsUnder ? 'Mountain (to the back)' : 'Mountain'}</option>
                  <option value="valley">{foldLine.turnsUnder ? 'Valley (to the front)' : 'Valley'}</option>
                </select>
              </label>
              <label className="field-row">
                <span>Fold radius (mm)</span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={0.1}
                  value={foldLine.radiusMm ?? DEFAULT_FOLD_RADIUS_MM}
                  onChange={(event) => onUpdateFoldLine(foldLine.id, { radiusMm: Number(event.target.value) })}
                />
              </label>
              {!foldLine.turnsUnder && <>
                {shows('foldMaterial') && (
                  <label className="field-row">
                    <span>Material thickness (mm)</span>
                    <input
                      type="number"
                      min={0.2}
                      max={20}
                      step={0.1}
                      value={foldLine.thicknessMm ?? DEFAULT_FOLD_THICKNESS_MM}
                      onChange={(event) => onUpdateFoldLine(foldLine.id, { thicknessMm: Number(event.target.value) })}
                    />
                  </label>
                )}
                <label className="field-row">
                  <span>Clearance (mm)</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.05}
                    value={foldLine.clearanceMm ?? DEFAULT_FOLD_CLEARANCE_MM}
                    onChange={(event) => onUpdateFoldLine(foldLine.id, { clearanceMm: Number(event.target.value) })}
                  />
                </label>
                {shows('foldMaterial') && (
                  <label className="field-row">
                    <span>Neutral axis ratio</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={foldLine.neutralAxisRatio ?? DEFAULT_FOLD_NEUTRAL_AXIS_RATIO}
                      onChange={(event) => onUpdateFoldLine(foldLine.id, { neutralAxisRatio: Number(event.target.value) })}
                    />
                  </label>
                )}
                {shows('foldMaterial') && (
                  <label className="field-row">
                    <span>Stiffness</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={foldLine.stiffness ?? DEFAULT_FOLD_STIFFNESS}
                      onChange={(event) => onUpdateFoldLine(foldLine.id, { stiffness: Number(event.target.value) })}
                    />
                  </label>
                )}
              </>}
              <FoldPlaceFields fold={foldLine} piece={controller.foldOutline(foldLine)} />
            </div>
          ))
        )}
      </details>

      <details className="control-block inspector-disclosure" open={visiblePatternPieces.length > 0 && threePreviewSettings.mode === 'assembled'}>
        <summary>
          <h3>Piece placement</h3>
          <span>{visiblePatternPieces.length === 0 ? 'Locked' : `${visiblePatternPieces.length}`}</span>
        </summary>
        {visiblePatternPieces.length === 0 ? (
          <p className="hint">Create pattern pieces in 2D to unlock assembled 3D placement.</p>
        ) : !shows('placement') ? (
          <>
            <p className="hint">{`${visiblePatternPieces.length} piece${visiblePatternPieces.length === 1 ? '' : 's'} in the current 3D view.`}</p>
            <p className="hint">Pieces are placed and sewn together in Assembled mode.</p>
            <button
              type="button"
              onClick={() => onSetThreePreviewSettings((previous) => ({ ...previous, mode: 'assembled' }))}
            >
              Open assembled
            </button>
          </>
        ) : (
          <>
            <p className="hint">{`${visiblePatternPieces.length} piece${visiblePatternPieces.length === 1 ? '' : 's'} in the current 3D view.`}</p>

            <div className="fold-control-card">
              <strong>Assemble from seams</strong>
              <p className="hint">
                Places every piece so its seam edges meet the edges they are sewn to. The angle
                opens each seam: 0 lays the pieces out flat and connected, 90 stands them up,
                180 folds them closed. A piece that has to wrap round another, or roll up, bends to
                fit and stays standing past 90.
              </p>
              <label className="field-row">
                <span>{`Assembly angle ${assemblyAngleDeg}°`}</span>
                <input
                  type="range"
                  min={0}
                  max={180}
                  step={ASSEMBLY_ANGLE_STEP_DEG}
                  value={assemblyAngleDeg}
                  onPointerDown={beginSliderGesture}
                  onChange={(event) => onSetAssemblyAngle(Number(event.target.value))}
                />
              </label>
              <div className="button-row">
                <button onClick={() => onSolvePlacementFromSeams()}>Solve from seams</button>
                <button onClick={onCloseSeams} disabled={isClosingSeams}>{isClosingSeams ? 'Closing…' : 'Close seams'}</button>
              </div>
              {seamClosureNote ?? seamPlacementStatus ? <p className="hint">{seamClosureNote ?? seamPlacementStatus}</p> : null}
              {undrawnFoldCount > 0 && (
                <div className="button-row">
                  <button onClick={handleDrawSuggestedFolds}>{drawFoldsLabel(undrawnFoldCount)}</button>
                </div>
              )}
              {seamGaps && <SeamGapReport gaps={seamGaps} unit={displayUnit} onSelectSeam={handleSelectSeam} />}
            </div>

            <div className="fold-control-card">
              <strong>Sew order</strong>
              {seamSewPlan.stitchCount === 0 ? (
                <p className="hint">
                  No sewn seams to walk yet. Seams marked aligned carry no stitches; use the seam
                  tool to sew two edges together.
                </p>
              ) : (
                <>
                  <p className="hint">
                    Walks the stitches in the order they are sewn. It counts thread, not whether the
                    edges meet; that is measured above.
                  </p>
                  <label className="field-row">
                    <span>Sewn up to</span>
                    <input
                      aria-label="Sewn up to stitch"
                      type="range"
                      min={0}
                      max={seamSewPlan.stitchCount}
                      step={1}
                      value={sewProgress.sewnStitchCount}
                      onChange={(event) =>
                        onSetThreePreviewSettings((previous) => ({
                          ...previous,
                          sewnStitchCount: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                  <p className="hint">
                    {sewProgress.activeSeam
                      ? `Stitch ${sewProgress.sewnStitchCount} of ${seamSewPlan.stitchCount} · sewing ${sewProgress.activeSeam.name}`
                      : `Stitch ${sewProgress.sewnStitchCount} of ${seamSewPlan.stitchCount} · ${
                          sewProgress.completedSeamIds.length === seamSewPlan.ranges.length
                            ? 'all seams stitched'
                            : 'not started'
                        }`}
                  </p>
                  <div className="button-row">
                    <button
                      type="button"
                      onClick={() =>
                        onSetThreePreviewSettings((previous) => ({ ...previous, sewnStitchCount: 0 }))
                      }
                    >
                      Unsewn
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSetThreePreviewSettings((previous) => ({
                          ...previous,
                          sewnStitchCount: Math.round(seamSewPlan.stitchCount / 2),
                        }))
                      }
                    >
                      Half sewn
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSetThreePreviewSettings((previous) => ({
                          ...previous,
                          sewnStitchCount: seamSewPlan.stitchCount,
                        }))
                      }
                    >
                      Fully sewn
                    </button>
                  </div>
                </>
              )}
            </div>

            <details className="control-block inspector-disclosure">
              <summary>
                <h3>Place pieces by hand</h3>
                <span>{visiblePatternPieces.length}</span>
              </summary>
            {visiblePatternPieces.map((piece) => {
              const placement = piecePlacementById[piece.id] ?? defaultPiecePlacement(piece.id)
              return (
                <div key={piece.id} className="fold-control-card">
                  <strong>{piece.name}</strong>
                  {(['x', 'y', 'z'] as const).map((axis) => (
                    <label key={`${piece.id}-translate-${axis}`} className="field-row">
                      <span>{`Translate ${axis.toUpperCase()}`}</span>
                      <input
                        type="number"
                        step={1}
                        value={placement.translationMm[axis]}
                        onChange={(event) =>
                          updatePlacement(piece.id, (current) => ({
                            ...current,
                            translationMm: {
                              ...current.translationMm,
                              [axis]: Number(event.target.value),
                            },
                          }))
                        }
                      />
                    </label>
                  ))}
                  {(['x', 'y', 'z'] as const).map((axis) => (
                    <label key={`${piece.id}-rotate-${axis}`} className="field-row">
                      <span>{`Rotate ${axis.toUpperCase()}`}</span>
                      <input
                        type="number"
                        step={1}
                        value={placement.rotationDeg[axis]}
                        onChange={(event) =>
                          updatePlacement(piece.id, (current) => ({
                            ...current,
                            rotationDeg: {
                              ...current.rotationDeg,
                              [axis]: Number(event.target.value),
                            },
                          }))
                        }
                      />
                    </label>
                  ))}
                  <label className="layer-toggle-item">
                    <input
                      type="checkbox"
                      checked={placement.flipped}
                      onChange={(event) =>
                        updatePlacement(piece.id, (current) => ({
                          ...current,
                          flipped: event.target.checked,
                        }))
                      }
                    />
                    <span>Flip piece</span>
                  </label>
                  <div className="button-row">
                    <button
                      onClick={() =>
                        updatePlacement(piece.id, () => ({
                          pieceId: piece.id,
                          translationMm: { x: 0, y: 0, z: 0 },
                          rotationDeg: { x: 0, y: 0, z: 0 },
                          flipped: false,
                        }))
                      }
                    >
                      Reset piece
                    </button>
                  </div>
                </div>
              )
            })}
            <div className="button-row">
                <button onClick={handleSpreadPieces}>Spread pieces</button>
                <button onClick={handleStackByLayer}>Stack by layer</button>
                <button onClick={handleMirrorPairLayout}>Mirror pair layout</button>
                <button onClick={handleResetAssembly}>Reset assembly</button>
              </div>
            </details>
          </>
        )}
      </details>

      <details className="control-block inspector-disclosure" open={threePreviewSettings.mode === 'avatar'}>
        <summary>
          <h3>Avatar assets</h3>
          <span>{activeAvatarId ? 'Custom' : 'Built-in'}</span>
        </summary>
        {threePreviewSettings.mode !== 'avatar' && <p className="hint">Shown in Avatar mode.</p>}
        <label className="field-row">
          <span>Active avatar</span>
          <select
            value={activeAvatarId}
            onChange={(event) =>
              onSetThreePreviewSettings((previous) => ({
                ...previous,
                avatarId: event.target.value || undefined,
              }))
            }
          >
            <option value="">Built-in mannequin</option>
            {avatars.map((avatar) => (
              <option key={avatar.id} value={avatar.id}>
                {avatar.name}
              </option>
            ))}
          </select>
        </label>
        <AvatarFormFields
          key={avatarFormResetKey}
          activeAvatarId={activeAvatarId}
          avatars={avatars}
          onSetAvatars={onSetAvatars}
          onSetThreePreviewSettings={onSetThreePreviewSettings}
        />
      </details>

      <details className="control-block inspector-disclosure">
        <summary>
          <h3>Stitch simulator</h3>
          <span>{stitchThreadColor}</span>
        </summary>
        <label className="field-row">
          <span>Thread color</span>
          <input type="color" value={stitchThreadColor} onChange={(event) => onSetStitchThreadColor(event.target.value)} />
        </label>
      </details>

      <details className="control-block inspector-disclosure" open>
        <summary>
          <h3>Leather material</h3>
          <span>Preset</span>
        </summary>
        <div className="line-type-edit-grid">
          <label className="field-row">
            <span>Preset</span>
            <select onChange={(event) => applyPreset(event.target.value)} defaultValue="">
              <option value="" disabled>Select preset...</option>
              {PRESET_IDS.map((id) => (
                <option key={id} value={id}>
                  {LEATHER_PRESETS[id].label}
                </option>
              ))}
            </select>
          </label>
          <label className="field-row">
            <span>Color</span>
            <select onChange={(event) => setLeatherColor(event.target.value)} defaultValue="">
              <option value="" disabled>Select color...</option>
              {LEATHER_COLORS.map((color) => (
                <option key={color.id} value={color.color}>
                  {color.label}
                </option>
              ))}
            </select>
          </label>
          <label className="layer-toggle-item">
            <input type="checkbox" onChange={(event) => enableShadows(event.target.checked)} />
            <span>Shadows</span>
          </label>
          <label className="field-row">
            <span>Texture rotation</span>
            <span className="control-row">
              <button type="button" disabled={!threeTextureSource?.albedoUrl} onClick={() => rotateLeatherTexture(-90)}>-90°</button>
              <button type="button" disabled={!threeTextureSource?.albedoUrl} onClick={() => rotateLeatherTexture(-15)}>-15°</button>
              <button type="button" disabled={!threeTextureSource?.albedoUrl} onClick={() => rotateLeatherTexture(15)}>+15°</button>
              <button type="button" disabled={!threeTextureSource?.albedoUrl} onClick={() => rotateLeatherTexture(90)}>+90°</button>
              <button type="button" disabled={!threeTextureSource?.albedoUrl} onClick={() => rotateLeatherTexture(0)}>Reset</button>
            </span>
          </label>
        </div>
      </details>

      <details className="control-block inspector-disclosure">
        <summary>
          <h3>Texture source</h3>
          <span>{threeTextureShapeIds.length > 0 ? 'In use' : 'None'}</span>
        </summary>
        <label className="field-row">
          <span>Texture source URL</span>
          <input
            value={textureForm.sourceUrl}
            placeholder="https://..."
            onChange={(event) => setTextureForm((previous) => ({ ...previous, sourceUrl: event.target.value }))}
          />
        </label>
        <label className="field-row">
          <span>License note</span>
          <input
            value={textureForm.license}
            placeholder="CC0 / paid / attribution required"
            onChange={(event) => setTextureForm((previous) => ({ ...previous, license: event.target.value }))}
          />
        </label>
        <label className="field-row">
          <span>Albedo/base color URL</span>
          <input
            value={textureForm.albedoUrl}
            placeholder="https://..."
            onChange={(event) => setTextureForm((previous) => ({ ...previous, albedoUrl: event.target.value }))}
          />
        </label>
        <label className="field-row">
          <span>Normal map URL</span>
          <input
            value={textureForm.normalUrl ?? ''}
            placeholder="https://..."
            onChange={(event) => setTextureForm((previous) => ({ ...previous, normalUrl: event.target.value }))}
          />
        </label>
        <label className="field-row">
          <span>Roughness map URL</span>
          <input
            value={textureForm.roughnessUrl ?? ''}
            placeholder="https://..."
            onChange={(event) => setTextureForm((previous) => ({ ...previous, roughnessUrl: event.target.value }))}
          />
        </label>
        <div className="button-row">
          <button onClick={() => void applyTextureToSelection()}>Apply to selection</button>
          <button onClick={() => void applyTextureGlobally()}>Apply globally</button>
          <button onClick={clearSelectionTexture}>Clear selection texture</button>
          <button onClick={resetMaterial}>Reset material</button>
        </div>
        <p className="hint">{`Texture assignments: ${threeTextureShapeIds.length} shapes`}</p>
        <p className="hint">{`Closed selected shapes: ${selectedClosedShapeIds.length}`}</p>
        <p className="hint">{textureStatus}</p>
      </details>
    </>
  )
}
