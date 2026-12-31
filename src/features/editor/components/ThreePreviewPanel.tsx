import { useState } from 'react'
import type { ThreePreviewControllerProps } from '../hooks/useThreePreviewController'
import { useThreePreviewController } from '../hooks/useThreePreviewController'
import { OpenCloseBar } from '../workbench/OpenCloseBar'
import { ThreePreviewEmptyState, WorkbenchThreePreviewInspector } from '../workbench/WorkbenchThreePreview'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

type ThreePreviewPanelProps = ThreePreviewControllerProps & {
  isMobileLayout: boolean
}

export function ThreePreviewPanel({
  isMobileLayout,
  ...controllerProps
}: ThreePreviewPanelProps) {
  const t = useTranslate()
  const controller = useThreePreviewController(controllerProps)
  const [showControls, setShowControls] = useState(!isMobileLayout)

  const {
    containerRef,
    canvasRef,
    captureStudioStill,
    foldLines,
    invalidPatternPieces,
    outlineWarnings,
    isStudioRendering,
    seamConnections,
    shapesIn3dView,
    stitchHoles,
    studioRenderStatus,
    threePreviewSettings,
    visiblePatternPieces,
  } = controller

  const studioRenderButton = (
    <button
      className="preview-controls-toggle"
      onClick={() => void captureStudioStill()}
      disabled={isStudioRendering}
      title={t('Path-traced beauty shot of the current model, rendered on a studio backdrop')}
    >
      {t(isStudioRendering ? 'Rendering…' : 'Studio render')}
    </button>
  )

  const counts = { shapes: shapesIn3dView.length, pieces: visiblePatternPieces.length, mode: t(`mode.${threePreviewSettings.mode}`, threePreviewSettings.mode), folds: foldLines.length, seams: seamConnections.length, holes: stitchHoles.length }
  const previewDetails = (
    <>
      <p>{fillText(t('2D shapes: {shapes} | pieces: {pieces}'), counts)}</p>
      <p>{fillText(t('Mode: {mode} | fold lines: {folds} | seams: {seams}'), counts)}</p>
      <p>{fillText(t('Stitch holes: {holes}'), counts)}</p>
      {outlineWarnings.map((warning) => <p key={warning.id} className="hint">{t(warning.message)}</p>)}
      <p className="hint three-preview-hint">
        <span className="hint-fine-pointer">{t('Drag to orbit, wheel to zoom, right-drag to pan.')}</span>
        <span className="hint-coarse-pointer">{t('Drag to orbit, pinch to zoom, two-finger drag to pan.')}</span>
      </p>
    </>
  )

  const countsSummary =
    invalidPatternPieces.length > 0
      ? fillText(t('{count} piece(s) need closed outlines'), { count: invalidPatternPieces.length })
      : fillText(t('{shapes} shapes · {pieces} pieces'), counts)
  const compactSummary = studioRenderStatus ? t(studioRenderStatus) : countsSummary

  return (
    <div className={`three-preview-shell ${showControls ? '' : 'preview-controls-collapsed'}`}>
      {isMobileLayout ? (
        <div className="three-preview-header three-preview-header-compact">
          <div className="three-preview-heading">
            <h2>{t('3D preview')}</h2>
            <p className="three-preview-summary" title={compactSummary}>{compactSummary}</p>
          </div>
          <div className="three-preview-header-actions">
            {studioRenderButton}
            <button
              className="preview-controls-toggle"
              aria-expanded={showControls}
              aria-label={t(showControls ? 'Hide Controls' : 'Show Controls')}
              onClick={() => setShowControls((previous) => !previous)}
            >
              {t(showControls ? 'Hide' : 'Controls')}
            </button>
          </div>
        </div>
      ) : (
        <div className="three-preview-header">
          <div>
            <h2>{t('3D preview')}</h2>
            {previewDetails}
            {studioRenderButton}
            {studioRenderStatus ? <p className="hint">{t(studioRenderStatus)}</p> : null}
          </div>
        </div>
      )}

      <div ref={containerRef} className="three-preview-canvas-wrap">
        <canvas ref={canvasRef} className="three-preview-canvas" />
        <OpenCloseBar openClose={controller.openClose} film={controller.film} why={controller.whyItStops} />
      </div>

      {/* Self-gates on controller.showPatternPieceEmptyState, so it costs no height
          until Assembled/Avatar are picked on a document with no pattern pieces. */}
      <ThreePreviewEmptyState controller={controller} />

      {showControls && (
        <div className="three-preview-controls">
          {isMobileLayout ? <div className="three-preview-details">{previewDetails}</div> : null}
          <WorkbenchThreePreviewInspector controller={controller} />
        </div>
      )}
    </div>
  )
}
