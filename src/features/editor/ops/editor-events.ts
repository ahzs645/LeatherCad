/** Window event asking the 2D canvas to change its view (detail: 'reset' | 'fit'). */
export const CANVAS_VIEW_EVENT = 'leathercad:view'

export function requestCanvasView(action: 'reset' | 'fit') {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CANVAS_VIEW_EVENT, { detail: action }))
}

export const CANVAS_POINT_EVENT = 'leathercad:view-point'
export type CanvasPointRequest = { point: { x: number; y: number }; spanMm: number }

/** Bring a point to the middle of the 2D canvas, showing at least spanMm around it. */
export function requestCanvasPoint(point: CanvasPointRequest['point'], spanMm: number) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<CanvasPointRequest>(CANVAS_POINT_EVENT, { detail: { point, spanMm } }))
}
