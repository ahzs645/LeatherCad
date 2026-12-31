import type { LineShape, Point, Tool } from '../cad/cad-types'
import { applyEditResult, applyStitchEdit, stitchEdit, cornerEdit, editableShapes, offsetEdit, type EditResult } from '../ops/edit-commands'
import { getInterfacePreferences, updateInterfacePreferences } from '../ops/interface-preferences'
import { COMMAND_HINTS, COMMAND_LABELS } from '../ops/tool-shortcuts'
import { extendLineToShape, trimShapeAtPoint } from '../ops/geometry/line-editing'
import { flipSelection, mirrorSelectionAcrossAxis } from '../ops/transform-ops'
import type { EditorToolSession } from './tool-session'
import type { ToolRuntime } from './tool-types'
import { parseNumber, parseVector } from './tool-command-utils'
import { pickToolPoint } from './tool-helpers'
import { toolRegistry } from './tool-registry'
import { isNativeCurve, nativeCurveEndpoints } from '../cad/native-curve-ops'
import { sayNow, translateNow } from '../ops/fill-text'

export function executeToolPointerDown(tool: Tool, point: Point, runtime: ToolRuntime) {
  if (tool === 'pan') {
    return
  }
  toolRegistry[tool].onPointerDown(point, runtime)
}

export function executeToolCommand(tool: Tool, command: string, runtime: ToolRuntime) {
  const trimmed = command.trim()
  if (!trimmed) {
    return 'Command is empty'
  }
  const normalized = trimmed.toLowerCase()
  const parts = normalized.split(/\s+/)
  const commandName = parts[0]

  if (normalized === 'help') {
    return 'Commands: l, pl, rect, c, ellipse, arc, bezier, cubic, offset [mm], corner [mm] [round|straight], stitch [mm], trim [start|end], extend [start|end], mirror [h|v|angle], finish, x,y, @x,y, r<deg.'
  }

  const toolAlias: Partial<Record<string, Tool>> = {
    a: 'arc',
    arc: 'arc',
    b: 'bezier',
    bezier: 'bezier',
    cubic: 'cubic',
    c: 'circle',
    circle: 'circle',
    e: 'ellipse',
    ellipse: 'ellipse',
    f: 'fold',
    fold: 'fold',
    l: 'line',
    line: 'line',
    mtext: 'text',
    p: 'pan',
    pan: 'pan',
    pl: 'polyline',
    polyline: 'polyline',
    r: 'rectangle',
    rect: 'rectangle',
    rectangle: 'rectangle',
    t: 'text',
    text: 'text',
  }
  const nextTool = toolAlias[commandName]
  if (nextTool) {
    runtime.setActiveTool(nextTool)
    return sayNow('Tool selected: {tool}', { tool: translateNow(nextTool) })
  }

  const globalResult = executeGlobalCadCommand(commandName, parts.slice(1), runtime)
  if (globalResult) {
    return globalResult
  }

  const definition = toolRegistry[tool]
  if (normalized === 'finish' && tool !== 'freehand' && tool !== 'seam-multi' && tool !== 'face-sew') {
    runtime.setCadCommandMode(null)
    runtime.clearDraft()
    return 'Draft finished'
  }

  if (tool === 'pan') {
    return 'Select a drawing tool first, or run a command like offset, corner, trim, extend, or mirror.'
  }

  if (definition.onCommand) {
    return definition.onCommand(trimmed, {
      tool,
      runtime,
      referencePoint: runtime.toolSession.getReferencePoint(),
    })
  }

  const parsed = parseVector(runtime.toolSession.getReferencePoint(), trimmed)
  if (!parsed.ok) {
    return parsed.message
  }

  definition.onPointerDown(parsed.point, runtime)
  pickToolPoint(runtime, parsed.point)
  return 'Point accepted'
}

function runEdit(runtime: ToolRuntime, edit: EditResult): string {
  if (!edit.ok) return edit.message
  runtime.setShapes((previous) => applyEditResult(previous, edit))
  runtime.setSelectedShapeIds(edit.created.map((shape) => shape.id))
  return edit.message
}

function executeGlobalCadCommand(commandName: string, args: string[], runtime: ToolRuntime): string | null {
  if (commandName === 'offset' || commandName === 'o') {
    if (args.length === 0) {
      runtime.setActiveTool('pan')
      runtime.setCadCommandMode('offset')
      return COMMAND_HINTS.offset
    }
    const distanceMm = parseNumber(args[0])
    if (!Number.isFinite(distanceMm) || distanceMm === 0) {
      return 'Offset needs a distance, e.g. offset 3 (outside) or offset -3 (inside)'
    }
    updateInterfacePreferences({ offsetDistanceMm: Math.abs(distanceMm) })
    return runEdit(runtime, offsetEdit({
      shapes: Object.values(runtime.shapesById),
      selectedShapeIds: runtime.selectedShapeIds,
      lineTypesById: runtime.lineTypesById,
      lineTypeId: runtime.activeLineTypeId,
      distanceMm: Math.abs(distanceMm),
      outward: distanceMm > 0,
    }))
  }

  if (commandName === 'stitch' || commandName === 'st') {
    const pitchMm = args.length > 0 ? parseNumber(args[0]) : Number.NaN
    if (!Number.isFinite(pitchMm)) {
      runtime.setActiveTool('pan')
      runtime.setCadCommandMode('stitch')
      return COMMAND_HINTS.stitch
    }
    if (!(pitchMm >= 0.2)) return 'Stitch distance must be at least 0.2 mm'
    const preferences = getInterfacePreferences()
    const edit = stitchEdit({
      shapes: editableShapes(Object.values(runtime.shapesById), runtime.layers),
      shapeIds: runtime.selectedShapeIds,
      settings: { pitchMm, spacing: preferences.stitchSpacing, count: preferences.stitchCount, corners: preferences.stitchCorners },
      defaults: runtime.stitchHoleDefaults,
      stitchHoles: runtime.stitchHoles,
    })
    if (!edit.ok) return 'Select the lines to stitch first'
    runtime.setStitchHoles((previous) => applyStitchEdit(previous, edit))
    return sayNow('Stitched: {result}', { result: edit.message })
  }

  if (commandName === 'corner' || commandName === 'fillet' || commandName === 'chamfer') {
    const style = commandName === 'chamfer' || args.includes('straight') ? 'straight' : commandName === 'fillet' || args.includes('round') ? 'round' : null
    if (style) updateInterfacePreferences({ cornerStyle: style })
    const amount = args.map(parseNumber).find(Number.isFinite)
    if (amount === undefined) {
      runtime.setActiveTool('pan')
      runtime.setCadCommandMode('corner')
      return COMMAND_HINTS.corner
    }
    if (!(amount > 0)) return 'Corner size must be above 0'
    updateInterfacePreferences({ cornerAmountMm: amount })
    return runEdit(runtime, cornerEdit({
      shapes: editableShapes(Object.values(runtime.shapesById), runtime.layers),
      selectedShapeIds: runtime.selectedShapeIds,
      amountMm: amount,
      style: style ?? getInterfacePreferences().cornerStyle,
    }))
  }

  if (commandName === 'spread' || commandName === 'slash' || commandName === 'dart' || commandName === 'darts') {
    const mode = commandName.startsWith('dart') ? 'dart' : 'spread'
    runtime.setActiveTool('pan')
    runtime.setCadCommandMode(mode)
    return `${translateNow(COMMAND_LABELS[mode])}: ${translateNow(COMMAND_HINTS[mode])}`
  }

  if (commandName === 'tangent' || commandName === 'tan' || ((commandName === 'mirror' || commandName === 'mi') && args[0] === 'line')) {
    const mode = commandName.startsWith('t') ? 'tangent' : 'mirror'
    runtime.setActiveTool('pan')
    runtime.setCadCommandMode(mode)
    return `${translateNow(COMMAND_LABELS[mode])}: ${translateNow(COMMAND_HINTS[mode])}`
  }

  if (commandName === 'mirror' || commandName === 'mi') {
    const selected = new Set(runtime.selectedShapeIds)
    if (selected.size === 0) {
      return 'Select one or more shapes to mirror'
    }
    const axis = args[0] ?? 'h'
    if (axis === 'h' || axis === 'horizontal' || axis === 'x') {
      runtime.setShapes((previous) => flipSelection(previous, selected, 'horizontal'))
      return 'Mirrored selection horizontally'
    }
    if (axis === 'v' || axis === 'vertical' || axis === 'y') {
      runtime.setShapes((previous) => flipSelection(previous, selected, 'vertical'))
      return 'Mirrored selection vertically'
    }
    const angleDeg = parseNumber(axis)
    if (!Number.isFinite(angleDeg)) {
      return 'Mirror axis must be h, v, line, or an angle in degrees'
    }
    const pivot = runtime.cursorPoint ?? runtime.toolSession.getReferencePoint()
    runtime.setShapes((previous) => mirrorSelectionAcrossAxis(previous, selected, pivot, angleDeg))
    return sayNow('Mirrored selection across {angle}° axis', { angle: angleDeg })
  }

  if (commandName === 'extend' || commandName === 'ex') {
    if (args.length === 0) {
      runtime.setActiveTool('pan')
      runtime.setCadCommandMode('extend')
      return 'Extend: hover to preview, click to commit'
    }
    const selectedShapes = runtime.selectedShapeIds.map((id) => runtime.shapesById[id]).filter(Boolean)
    const line = selectedShapes.find((shape): shape is LineShape => shape.type === 'line')
    const target = selectedShapes.find((shape) => shape && shape.id !== line?.id)
    if (!line || !target) {
      return 'Select a line and a target shape, then run extend'
    }
    const explicitEnd = args[0] === 'start' || args[0] === 'end' ? args[0] : null
    const reference = runtime.cursorPoint ?? runtime.toolSession.getReferencePoint()
    const extendEnd = explicitEnd ?? (distance(reference, line.start) < distance(reference, line.end) ? 'start' : 'end')
    const extended = extendLineToShape(line, target, extendEnd)
    if (!extended) {
      return 'No valid extension found'
    }
    runtime.setShapes((previous) => previous.map((shape) => (shape.id === line.id ? extended : shape)))
    runtime.setSelectedShapeIds([line.id])
    return extendEnd === 'start' ? 'Extended line start' : 'Extended line end'
  }

  if (commandName === 'trim' || commandName === 'tr') {
    if (args.length === 0) {
      runtime.setActiveTool('pan')
      runtime.setCadCommandMode('trim')
      return 'Trim: hover to preview, click to commit'
    }
    const selectedShapes = runtime.selectedShapeIds.map((id) => runtime.shapesById[id]).filter(Boolean)
    const target = selectedShapes[0]
    if (!target) {
      return 'Select a shape to trim'
    }
    const cutPoint = runtime.cursorPoint ?? runtime.toolSession.getReferencePoint()
    const explicitKeep = args[0] === 'start' || args[0] === 'end' ? args[0] : null
    const endpoints = isNativeCurve(target) ? nativeCurveEndpoints(target) : target
    const keepSide = explicitKeep ?? (distance(cutPoint, endpoints.start) < distance(cutPoint, endpoints.end) ? 'end' : 'start')
    const trimmed = trimShapeAtPoint(target, cutPoint, keepSide)
    runtime.setShapes((previous) => previous.map((shape) => (shape.id === target.id ? trimmed : shape)))
    runtime.setSelectedShapeIds([target.id])
    return keepSide === 'start' ? 'Trimmed shape, kept start side' : 'Trimmed shape, kept end side'
  }

  return null
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function getToolHint(tool: Tool, draftPoints: Point[]) {
  return toolRegistry[tool].getHint?.(draftPoints) ?? null
}

export function resetToolSession(session: EditorToolSession, nextTool?: Tool) {
  session.resetForTool(nextTool)
  if (!nextTool || nextTool === 'pan') {
    return
  }
  toolRegistry[nextTool].resetSession?.(session, nextTool)
}
