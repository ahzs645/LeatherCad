import { clamp, distance, uid } from '../cad/cad-geometry'
import type { Point, Shape } from '../cad/cad-types'
import {
  type EdgePickOptions,
} from '../ops/pattern-piece-ops'
import type { ToolRuntime } from './tool-types'
import { getInterfacePreferences } from '../ops/interface-preferences'

export const MIN_SHAPE_DISTANCE = 0.001

function hasCoarsePointer() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(pointer: coarse)').matches
}

/**
 * Pick options for the tools that select a pattern piece edge. The radius is a
 * screen-space constant, widened for touch: a fingertip covers roughly 9mm of
 * glass, so a mouse-sized target is not reachable with a thumb.
 */
export function edgePickOptions(runtime: Pick<ToolRuntime, 'viewportScale'>): EdgePickOptions & { pickRadiusPx: number } {
  const preferences = getInterfacePreferences()
  return {
    viewportScale: runtime.viewportScale,
    pickRadiusPx: hasCoarsePointer() ? preferences.touchPickRadiusPx : preferences.edgePickRadiusPx,
  }
}

export function withWritableShapeTarget(runtime: ToolRuntime) {
  if (!runtime.ensureActiveLayerWritable() || !runtime.ensureActiveLineTypeWritable()) {
    return false
  }
  return true
}

export function pickToolPoint(runtime: ToolRuntime, point: Point) {
  runtime.toolSession.setReferencePoint(point)
}

export function addLineShape(
  runtime: ToolRuntime,
  start: Point,
  end: Point,
  overrides?: Partial<Pick<Shape, 'layerId' | 'lineTypeId' | 'groupId'>>,
) {
  runtime.setShapes((previous) => [
    ...previous,
    {
      id: uid(),
      type: 'line',
      layerId: overrides?.layerId ?? runtime.activeLayerId,
      lineTypeId: overrides?.lineTypeId ?? runtime.activeLineTypeId,
      groupId: overrides?.groupId ?? runtime.activeSketchGroup?.id,
      start,
      end,
    },
  ])
}

export function createTextShapeLength(text: string, fontSizeMm: number) {
  const safeFontSize = clamp(fontSizeMm || 12, 2, 120)
  const safeText = text.trim().length > 0 ? text.trim() : 'Text'
  return {
    safeText,
    safeFontSize,
    baseLength: Math.max(safeFontSize * 0.8, safeText.length * safeFontSize * 0.62),
  }
}

export { clamp, distance, uid }
