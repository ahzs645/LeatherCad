import { useState } from 'react'
import type { ThreePreviewControllerProps } from '../hooks/useThreePreviewController'
import { useThreePreviewController } from '../hooks/useThreePreviewController'
import { OpenCloseBar } from '../workbench/OpenCloseBar'
import { ThreePreviewEmptyState, WorkbenchThreePreviewInspector } from '../workbench/WorkbenchThreePreview'

type ThreePreviewPanelProps = ThreePreviewControllerProps & {
  isMobileLayout: boolean
}

export function ThreePreviewPanel({
  isMobileLayout,
  ...controllerProps
}: ThreePreviewPanelProps) {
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
      title="Path-traced beauty shot of the current model, rendered on a studio backdrop"
    >
      {isStudioRendering ? 'Rendering…' : 'Studio render'}
    </button>
  )

  const previewDetails = (
    <>
      <p>2D shapes: {shapesIn3dView.length} | pieces: {visiblePatternPieces.length}</p>
      <p>Mode: {threePreviewSettings.mode} | fold lines: {foldLines.length} | seams: {seamConnections.length}</p>
      <p>Stitch holes: {stitchHoles.length}</p>
      {outlineWarnings.map((warning) => <p key={warning.id} className="hint">{warning.message}</p>)}
      <p className="hint three-preview-hint">
        <span className="hint-fine-pointer">Drag to orbit, wheel to zoom, right-drag to pan.</span>
        <span className="hint-coarse-pointer">Drag to orbit, pinch to zoom, two-finger drag to pan.</span>
      </p>
    </>
  )

  const countsSummary =
    invalidPatternPieces.length > 0
      ? `${invalidPatternPieces.length} piece(s) need closed outlines`
      : `${shapesIn3dView.length} shapes · ${visiblePatternPieces.length} pieces`
  const compactSummary = studioRenderStatus ?? countsSummary

  return (
    <div className={`three-preview-shell ${showControls ? '' : 'preview-controls-collapsed'}`}>
      {isMobileLayout ? (
        <div className="three-preview-header three-preview-header-compact">
          <div className="three-preview-heading">
            <h2>3D preview</h2>
            <p className="three-preview-summary" title={compactSummary}>{compactSummary}</p>
          </div>
          <div className="three-preview-header-actions">
            {studioRenderButton}
            <button
              className="preview-controls-toggle"
              aria-expanded={showControls}
              aria-label={showControls ? 'Hide Controls' : 'Show Controls'}
              onClick={() => setShowControls((previous) => !previous)}
            >
              {showControls ? 'Hide' : 'Controls'}
            </button>
          </div>
        </div>
      ) : (
        <div className="three-preview-header">
          <div>
            <h2>3D preview</h2>
            {previewDetails}
            {studioRenderButton}
            {studioRenderStatus ? <p className="hint">{studioRenderStatus}</p> : null}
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
