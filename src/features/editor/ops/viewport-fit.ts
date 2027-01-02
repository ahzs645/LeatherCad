import { clamp, getBounds } from '../cad/cad-geometry'
import type { Shape, Viewport } from '../cad/cad-types'
import { MAX_ZOOM, MIN_ZOOM } from '../editor-constants'

export type ViewportFitSize = {
  width: number
  height: number
}

export type ViewportFitBounds = {
  minX: number
  minY: number
  width: number
  height: number
}

export function fitViewportToBounds(bounds: ViewportFitBounds, size: ViewportFitSize, margin = 40): Viewport {
  const safeBoundsWidth = Math.max(1, bounds.width)
  const safeBoundsHeight = Math.max(1, bounds.height)
  const safeViewportWidth = Math.max(1, size.width)
  const safeViewportHeight = Math.max(1, size.height)
  const usableWidth = Math.max(1, safeViewportWidth - margin * 2)
  const usableHeight = Math.max(1, safeViewportHeight - margin * 2)
  const fitScale = clamp(Math.min(usableWidth / safeBoundsWidth, usableHeight / safeBoundsHeight), MIN_ZOOM, MAX_ZOOM)

  return {
    scale: fitScale,
    x: safeViewportWidth / 2 - (bounds.minX + safeBoundsWidth / 2) * fitScale,
    y: safeViewportHeight / 2 - (bounds.minY + safeBoundsHeight / 2) * fitScale,
  }
}

/** Height of the zoom buttons over the drawing's lower left corner, beyond the margin. */
const VIEW_CONTROLS_PX = 32

/** Fits the drawing's own extent inside the margin (screen px), clear of the zoom buttons and of anything over its top edge. */
export function fitViewportToShapes(shapes: Shape[], size: ViewportFitSize, margin = 40, coveredTopPx = 0): Viewport {
  const height = size.height - VIEW_CONTROLS_PX - coveredTopPx
  const viewport = fitViewportToBounds(getBounds(shapes, 0), { width: size.width, height }, margin)
  return { ...viewport, y: viewport.y + coveredTopPx }
}

/** Whether the whole drawing shows in a view of this size. */
export function isAllInView(bounds: { minX: number; minY: number; width: number; height: number }, { x, y, scale }: Viewport, size: ViewportFitSize) {
  const left = bounds.minX * scale + x, top = bounds.minY * scale + y
  return left >= -1 && top >= -1 && left + bounds.width * scale <= size.width + 1 && top + bounds.height * scale <= size.height + 1
}
