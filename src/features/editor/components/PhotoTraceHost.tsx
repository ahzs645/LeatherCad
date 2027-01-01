import { lazy, Suspense } from 'react'
import { useEditorDocumentState } from '../hooks/useEditorDocumentState'
import { useEditorLayers } from '../hooks/useEditorLayers'
import { useEditorSelectionState } from '../hooks/useEditorSelectionState'
import { useEditorUIState } from '../hooks/useEditorUIState'
import { KEPT_PICTURE_PIXELS } from '../hooks/usePhotoTrace'
import { useTranslate } from '../hooks/useTranslate'
import { requestCanvasPoint } from '../ops/editor-events'
import { computeBoundsFromShapes } from '../ops/pattern-ops'
import { newLayer, photoTraceChange, placeBeside } from '../ops/photo-trace/photo-trace-commit'
import { pictureCanvas } from '../ops/photo-trace/photo-trace-files'
import { closePhotoTrace, usePhotoTraceState } from '../ops/photo-trace/photo-trace-store'
import type { PhotoTraceDialogProps } from './PhotoTraceDialog'

const PhotoTraceDialog = lazy(() => import('./PhotoTraceDialog').then((mod) => ({ default: mod.PhotoTraceDialog })))

/** The photo dialog, when it is open, and what becomes of its lines. */
export function PhotoTraceHost() {
  const state = usePhotoTraceState()
  return state.open ? <OpenPhotoTrace {...state} /> : null
}

function OpenPhotoTrace({ overlayId, frame, onCreated }: ReturnType<typeof usePhotoTraceState>) {
  const t = useTranslate()
  const { shapes, setShapes, lineTypes, activeLineTypeId, tracingOverlays, setTracingOverlays, setActiveTracingOverlayId } = useEditorDocumentState()
  const { layers, setLayers, activeLayerId, setActiveLayerId } = useEditorLayers()
  const { setSelectedShapeIds } = useEditorSelectionState()
  const { displayUnit, setStatus } = useEditorUIState()

  const create: PhotoTraceDialogProps['onCreate'] = async (model, target) => {
    const { client, source, size, area, result, loaded } = model
    if (!source || !size || !area || !result || !loaded) return
    const keepsOverlay = source.overlay !== null && size.kind !== 'corners'
    let picture: Parameters<typeof photoTraceChange>[0]['picture'] = null
    if (!keepsOverlay && target.keepPhoto) {
      const kept = await client.ask({ ask: 'picture', size, area, mostPixels: KEPT_PICTURE_PIXELS })
      const { width, height } = kept.picture
      picture = { name: source.name, sourceUrl: pictureCanvas(kept.picture).toDataURL('image/jpeg', 0.82), width, height, mmPerPixel: kept.mmPerPixel }
    }
    const pixelMm = size.kind === 'scale' ? size.mmPerPixel : size.kind === 'distance' ? size.mm / Math.hypot(size.to.x - size.from.x, size.to.y - size.from.y) : 0
    const layer = target.layerId === null ? newLayer(layers, source.name.replace(/\.[a-z0-9]+$/i, '') || t('Photo')) : null
    const change = photoTraceChange({
      paths: result.paths, area, layerId: layer?.id ?? target.layerId!, lineTypeId: target.lineTypeId,
      overlays: tracingOverlays, source: source.overlay, keepsOverlay,
      mmPerPixel: source.overlay ? (pixelMm * loaded.width) / source.overlay.width : pixelMm,
      picture, placement: placeBeside(area, computeBoundsFromShapes(shapes)),
    })
    // All in one go, which makes it one step to undo.
    if (layer) {
      setLayers((previous) => [...previous, layer])
      setActiveLayerId(layer.id)
    }
    setShapes((previous) => [...previous, ...change.shapes])
    setTracingOverlays(change.overlays)
    setActiveTracingOverlayId(change.activeOverlayId)
    setSelectedShapeIds(change.shapes.map((shape) => shape.id))
    setStatus(t('{count} shapes made from the photo').replace('{count}', String(change.shapes.length)))
    closePhotoTrace()
    onCreated?.()
    requestCanvasPoint(change.center, change.spanMm)
  }

  return (
    <Suspense fallback={null}>
      <PhotoTraceDialog
        frame={frame}
        overlay={tracingOverlays.find((overlay) => overlay.id === overlayId) ?? null}
        overlays={tracingOverlays}
        layers={layers}
        activeLayerId={activeLayerId}
        lineTypes={lineTypes}
        activeLineTypeId={activeLineTypeId}
        unit={displayUnit}
        onCreate={create}
        onClose={closePhotoTrace}
      />
    </Suspense>
  )
}
