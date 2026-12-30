import { useEffect } from 'react'
import type { Layer, Shape } from '../../cad/cad-types'
import { useTranslate } from '../../hooks/useTranslate'
import { checkDrawing, fixAllFaults, fixFault, type DrawingFault, type DrawingFaultKind } from '../../ops/drawing-check'
import { updateDrawingCheck, useDrawingCheck } from '../../ops/drawing-check-store'
import { requestCanvasPoint } from '../../ops/editor-events'
import { useEditorUIActions } from '../../state/providers/EditorUIStateProvider'
import { useOptionalEditorDocumentApi } from '../../state/providers/EditorDocumentStateProvider'

const FAULT_LABELS: Record<DrawingFaultKind, string> = {
  gap: 'Ends do not meet',
  overshoot: 'Ends cross past each other',
  't-gap': 'End stops short of a line',
  'off-axis': 'Almost straight',
  'zero-size': 'Shape without size',
}

const RECHECK_MS = 400

/** Checks what is on screen shortly after each edit. */
export function useDrawingCheckRunner(shapes: Shape[]) {
  useEffect(() => {
    const timer = window.setTimeout(() => updateDrawingCheck({ faults: checkDrawing(shapes) }), RECHECK_MS)
    return () => window.clearTimeout(timer)
  }, [shapes])
}

const describe = (fault: DrawingFault, t: (text: string) => string) =>
  fault.sizeMm > 0 ? `${t(FAULT_LABELS[fault.kind])}: ${Number(fault.sizeMm.toFixed(3))} mm` : t(FAULT_LABELS[fault.kind])

export function DrawingCheckMarkers({ viewportScale }: { viewportScale: number }) {
  const t = useTranslate()
  const { open, faults, activeId } = useDrawingCheck()
  if (!open) return null
  const px = 1 / Math.max(viewportScale, 0.01)
  return (
    <g className="drawing-check-markers" data-testid="drawing-check-markers">
      {faults.map((fault) => (
        <circle
          key={fault.id}
          className={fault.id === activeId ? 'is-active' : undefined}
          cx={fault.point.x}
          cy={fault.point.y}
          r={(fault.id === activeId ? 14 : 10) * px}
          strokeWidth={2.5 * px}
          onPointerDown={(event) => {
            event.stopPropagation()
            updateDrawingCheck({ activeId: fault.id })
          }}
        >
          <title>{describe(fault, t)}</title>
        </circle>
      ))}
    </g>
  )
}

export function DrawingCheckBar({ shapes, layers }: { shapes: Shape[]; layers: Layer[] }) {
  const t = useTranslate()
  const documentApi = useOptionalEditorDocumentApi()
  const { setStatus } = useEditorUIActions()
  const { open, faults, activeId } = useDrawingCheck()
  if (!open || !documentApi) return null

  const index = faults.findIndex((fault) => fault.id === activeId)
  const active = faults[index] ?? null
  const lockedLayers = new Set(layers.filter((layer) => layer.locked).map((layer) => layer.id))
  const locked = new Set(shapes.filter((shape) => shape.locked || lockedLayers.has(shape.layerId)).map((shape) => shape.id))

  const step = (direction: 1 | -1) => {
    const next = faults[index < 0 ? (direction === 1 ? 0 : faults.length - 1) : (index + direction + faults.length) % faults.length]
    if (!next) return
    updateDrawingCheck({ activeId: next.id })
    requestCanvasPoint(next.point, 10)
  }

  /** Only what was checked may change; hidden shapes stay as they are. */
  const commit = (fixed: Shape[]) => {
    const byId = new Map(fixed.map((shape) => [shape.id, shape]))
    const checked = new Set(shapes.map((shape) => shape.id))
    documentApi.actions.setShapes((previous) => previous.flatMap((shape) => (checked.has(shape.id) ? byId.get(shape.id) ?? [] : [shape])))
    updateDrawingCheck({ faults: checkDrawing(fixed) })
  }

  const fixOne = () => {
    if (!active) return
    const fixed = fixFault(shapes, active, locked)
    if (fixed) commit(fixed)
    setStatus(fixed
      ? 'Fixed'
      : active.shapeIds.some((id) => locked.has(id)) ? 'Not changed: the shape is locked' : 'Not changed: no small move puts this right')
  }

  const fixAll = () => {
    const result = fixAllFaults(shapes, locked)
    if (result.after < result.before) commit(result.shapes)
    setStatus(result.after === 0 ? `Fixed ${result.before}` : `Fixed ${result.before - result.after}, ${result.after} left to do by hand`)
  }

  return (
    <div className="drawing-check-bar" role="region" aria-label={t('Drawing check')} data-testid="drawing-check-bar">
      <strong>{t('Check')}</strong>
      <span aria-live="polite">
        {active ? `${index + 1} / ${faults.length} · ${describe(active, t)}` : faults.length === 0 ? t('Nothing found') : `${faults.length} ${t('found')}`}
      </span>
      <button type="button" data-testid="drawing-check-previous" aria-label={t('Previous')} title={t('Previous')} disabled={faults.length === 0} onClick={() => step(-1)}>‹</button>
      <button type="button" data-testid="drawing-check-next" aria-label={t('Next')} title={t('Next')} disabled={faults.length === 0} onClick={() => step(1)}>›</button>
      <button type="button" data-testid="drawing-check-fix" disabled={!active} onClick={fixOne}>{t('Fix')}</button>
      <button type="button" data-testid="drawing-check-fix-all" disabled={faults.length === 0} onClick={fixAll}>{t('Fix all')}</button>
      <button type="button" aria-label={t('Close drawing check')} title={t('Close drawing check')} onClick={() => updateDrawingCheck({ open: false, activeId: null })}>×</button>
    </div>
  )
}
