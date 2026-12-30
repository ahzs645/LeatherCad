import { useSyncExternalStore } from 'react'
import { DESKTOP_TOOL_ICON_ITEMS } from '../editor-constants'
import { bounded, normalizeDartSettings, normalizeSpreadSettings, type DartSettings, type SpreadSettings } from './piece-command-settings'
import type { DisplayUnit } from './unit-ops'
import { safeLocalStorageGet, safeLocalStorageSet } from './safe-storage'

export const INTERFACE_PREFERENCES_KEY = 'leathercad.interface-preferences.v1'
export type WheelMode = 'auto' | 'zoom' | 'pan'
export type InterfacePreferences = {
  wheelMode: WheelMode
  trackpadSensitivity: number
  toolOrder: string[]
  toolLabels: boolean
  displayUnit: DisplayUnit
  edgePickRadiusPx: number
  touchPickRadiusPx: number
  /** Top/left edge rulers around the drafting surface. */
  edgeRulers: boolean
  /** Display-only: rulers and coordinate fields count Y upward. Shape data is unchanged. */
  invertYAxis: boolean
  /** Hint bubble with the active tool and its next step. */
  toolHints: boolean
  /** Dots on nearby points a drawing tool can snap to. */
  snapDots: boolean
  /** Resting the pointer near a snap point while drawing enlarges the spot. */
  magnifier: boolean
  /** Leather hides the lines under it. */
  leatherHidesLines: boolean
  /** The first-run screen tour has been finished or dismissed. */
  tourCompleted: boolean
  /** Side of the canvas that holds the touch modifier pad, or hidden. */
  modifierPad: 'left' | 'right' | 'off'
  /**
   * Drafting surface: follows the app theme by default (dark theme gives the
   * reference editor's dark surface); light or dark force it. Stored under a new
   * name because the earlier field was written automatically, not chosen.
   */
  canvasSurface: 'theme' | 'light' | 'dark'
  /**
   * What colours strokes in the Assembly view: the line type (as the reference
   * editor draws) or the layer (to tell stacked pieces apart).
   */
  strokeColors: 'line-type' | 'layer'
  /** Last amounts used by the Offset and Corner commands and the Rectangle tool. */
  offsetDistanceMm: number
  cornerAmountMm: number
  cornerStyle: 'round' | 'straight'
  /** What Offset and Leather take as an area: a joined outline, or whatever the lines around the pointer enclose. */
  areaMode: 'outline' | 'between'
  rectangleCornerMm: number
  stitchSpacing: 'fit' | 'exact' | 'count'
  stitchCount: number
  stitchCorners: boolean
  /** Mirror adds a copy; off, it turns the lines themselves over. */
  mirrorKeep: boolean
  /** A straight line, a circle of a set radius, or a circle touching three things. */
  tangentMode: 'line' | 'radius' | 'three'
  tangentRadiusMm: number
  /** Keep only the part of the circle between the touch points. */
  tangentArcOnly: boolean
  spread: SpreadSettings
  dart: DartSettings
}
const defaultOrder = DESKTOP_TOOL_ICON_ITEMS.map(item => item.value)
export const DEFAULT_INTERFACE_PREFERENCES: InterfacePreferences = {
  wheelMode: 'auto', trackpadSensitivity: 1, toolOrder: defaultOrder,
  toolLabels: false, displayUnit: 'mm', edgePickRadiusPx: 12, touchPickRadiusPx: 24,
  edgeRulers: true, invertYAxis: false, toolHints: true, snapDots: true, magnifier: true, leatherHidesLines: false, tourCompleted: false, modifierPad: 'left',
  canvasSurface: 'theme', strokeColors: 'line-type',
  offsetDistanceMm: 3, cornerAmountMm: 5, cornerStyle: 'round', areaMode: 'outline', rectangleCornerMm: 0,
  stitchSpacing: 'fit', stitchCount: 20, stitchCorners: true,
  mirrorKeep: true, tangentMode: 'line', tangentRadiusMm: 5, tangentArcOnly: false,
  spread: normalizeSpreadSettings(null), dart: normalizeDartSettings(null),
}
const listeners = new Set<() => void>()
let snapshot: InterfacePreferences | undefined
export function normalizeInterfacePreferences(value: unknown): InterfacePreferences {
  const input = value && typeof value === 'object' ? value as Partial<InterfacePreferences> : {}
  const order = Array.isArray(input.toolOrder) ? input.toolOrder.filter((id): id is string => typeof id === 'string' && defaultOrder.includes(id as typeof defaultOrder[number])) : []
  return {
    wheelMode: input.wheelMode === 'zoom' || input.wheelMode === 'pan' ? input.wheelMode : 'auto',
    trackpadSensitivity: bounded(input.trackpadSensitivity, 1, 0.25, 2),
    toolOrder: [...new Set([...order, ...defaultOrder])],
    toolLabels: input.toolLabels === true,
    displayUnit: input.displayUnit === 'in' ? 'in' : 'mm',
    edgePickRadiusPx: bounded(input.edgePickRadiusPx, 12, 1, 40),
    touchPickRadiusPx: bounded(input.touchPickRadiusPx, 24, 1, 40),
    edgeRulers: input.edgeRulers !== false,
    invertYAxis: input.invertYAxis === true,
    toolHints: input.toolHints !== false,
    snapDots: input.snapDots !== false,
    magnifier: input.magnifier !== false,
    leatherHidesLines: input.leatherHidesLines === true,
    tourCompleted: input.tourCompleted === true,
    modifierPad: input.modifierPad === 'right' || input.modifierPad === 'off' ? input.modifierPad : 'left',
    canvasSurface: input.canvasSurface === 'light' || input.canvasSurface === 'dark' ? input.canvasSurface : 'theme',
    strokeColors: input.strokeColors === 'layer' ? 'layer' : 'line-type',
    areaMode: input.areaMode === 'between' ? 'between' : 'outline',
    offsetDistanceMm: bounded(input.offsetDistanceMm, 3, 0.01, 1000),
    cornerAmountMm: bounded(input.cornerAmountMm, 5, 0.01, 1000),
    cornerStyle: input.cornerStyle === 'straight' ? 'straight' : 'round',
    rectangleCornerMm: bounded(input.rectangleCornerMm, 0, 0, 1000),
    stitchSpacing: input.stitchSpacing === 'exact' || input.stitchSpacing === 'count' ? input.stitchSpacing : 'fit',
    stitchCount: Math.round(bounded(input.stitchCount, 20, 2, 999)),
    stitchCorners: input.stitchCorners !== false,
    mirrorKeep: input.mirrorKeep !== false,
    tangentMode: input.tangentMode === 'radius' || input.tangentMode === 'three' ? input.tangentMode : 'line',
    tangentRadiusMm: bounded(input.tangentRadiusMm, 5, 0.01, 10000),
    tangentArcOnly: input.tangentArcOnly === true,
    spread: normalizeSpreadSettings(input.spread),
    dart: normalizeDartSettings(input.dart),
  }
}
export function getInterfacePreferences() {
  if (!snapshot) {
    try { snapshot = normalizeInterfacePreferences(JSON.parse(safeLocalStorageGet(INTERFACE_PREFERENCES_KEY) ?? 'null')) }
    catch { snapshot = normalizeInterfacePreferences(null) }
  }
  return snapshot
}
function handleStorage(event: StorageEvent) {
  if (event.key !== INTERFACE_PREFERENCES_KEY && event.key !== null) return
  snapshot = undefined
  for (const listener of listeners) listener()
}
export function subscribeInterfacePreferences(listener: () => void) {
  if (!listeners.size && typeof window !== 'undefined') window.addEventListener('storage', handleStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (!listeners.size && typeof window !== 'undefined') window.removeEventListener('storage', handleStorage)
  }
}
export function updateInterfacePreferences(patch: Partial<InterfacePreferences>) {
  const next = normalizeInterfacePreferences({ ...getInterfacePreferences(), ...patch })
  if (JSON.stringify(next) === JSON.stringify(getInterfacePreferences())) return
  snapshot = next
  safeLocalStorageSet(INTERFACE_PREFERENCES_KEY, JSON.stringify(next))
  for (const listener of listeners) listener()
}
export function useInterfacePreferences() {
  return useSyncExternalStore(subscribeInterfacePreferences, getInterfacePreferences, getInterfacePreferences)
}
