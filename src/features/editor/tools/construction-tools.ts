import { sanitizeFoldLine } from '../editor-parsers'
import {
  DEFAULT_FOLD_CLEARANCE_MM,
  DEFAULT_FOLD_DIRECTION,
  DEFAULT_FOLD_NEUTRAL_AXIS_RATIO,
  DEFAULT_FOLD_STIFFNESS,
  newFoldBend,
} from '../ops/fold-line-ops'
import { measuredText } from '../ops/dimension-drawing'
import { dimensionHint, getDimensionTool, pendingDimension, setDimensionTool } from '../ops/dimension-tool'
import { parseVector } from './tool-command-utils'
import type { ToolDefinition } from './tool-types'
import { MIN_SHAPE_DISTANCE, distance, pickToolPoint, uid } from './tool-helpers'
import { sayNow, translateNow } from '../ops/fill-text'

export const constructionToolDefinitions = {
  fold: {
    onPointerDown(point, runtime) {
      if (runtime.draftPoints.length === 0) {
        runtime.setDraftPoints([point])
        pickToolPoint(runtime, point)
        runtime.setStatus('Fold line: pick end point')
        return
      }

      const start = runtime.draftPoints[0]
      if (distance(start, point) < MIN_SHAPE_DISTANCE) {
        runtime.setStatus('Fold line ignored: start and end overlap')
        runtime.clearDraft()
        return
      }

      runtime.setFoldLines((previous) => [
        ...previous,
        sanitizeFoldLine({
          id: uid(),
          name: `Fold ${previous.length + 1}`,
          start,
          end: point,
          angleDeg: 0,
          maxAngleDeg: 180,
          direction: DEFAULT_FOLD_DIRECTION,
          ...newFoldBend(runtime.leatherMm),
          neutralAxisRatio: DEFAULT_FOLD_NEUTRAL_AXIS_RATIO,
          stiffness: DEFAULT_FOLD_STIFFNESS,
          clearanceMm: DEFAULT_FOLD_CLEARANCE_MM,
        }),
      ])
      pickToolPoint(runtime, point)
      runtime.clearDraft()
      runtime.setStatus('Fold line assigned')
    },
  },
  dimension: {
    getHint: dimensionHint,
    onPointerDown(point, runtime) {
      const { draftPoints } = runtime
      const tool = getDimensionTool()
      if (draftPoints.length === 0) {
        const round = tool.hover
        setDimensionTool({ round, hover: null })
        runtime.setDraftPoints(round ? [round.center, round.rim] : [point])
        pickToolPoint(runtime, point)
        runtime.setStatus(round ? (round.kind === 'diameter' ? 'Dimension: click where the diameter goes' : 'Dimension: click where the radius goes') : 'Dimension: click the second point')
        return
      }
      if (draftPoints.length === 1) {
        if (distance(draftPoints[0], point) < 0.01) {
          runtime.setStatus('Dimension: that is the first point again. Click another point to measure to')
          return
        }
        runtime.setDraftPoints([draftPoints[0], point])
        pickToolPoint(runtime, point)
        runtime.setStatus('Dimension: click where the line goes')
        return
      }

      const pending = pendingDimension({
        draftPoints,
        pointer: point,
        tool,
        targets: runtime.dimensionTargets ?? Object.values(runtime.shapesById),
        defaults: runtime.dimensionDefaults,
        layerId: runtime.activeLayerId,
        lineTypeId: runtime.dimensionLineTypeId ?? runtime.activeLineTypeId,
      })
      if (!pending.ok) {
        runtime.setStatus(pending.message)
        return
      }
      const dimension = { id: uid(), ...pending.dimension }
      runtime.setDimensionLines((previous) => [...previous, dimension])
      runtime.showDimensions?.()
      setDimensionTool({ round: null })
      runtime.clearDraft()
      runtime.setStatus(sayNow(pending.note ? 'Dimension placed: {size}. {note}' : 'Dimension placed: {size}', { size: measuredText(dimension, runtime.displayUnit ?? 'mm'), note: translateNow(pending.note ?? '') }))
    },
    onCommand(command, { runtime, referencePoint }) {
      // With both points set, a bare number is the gap to the line.
      const gap = Number(command)
      if (runtime.draftPoints.length >= 2 && Number.isFinite(gap) && gap >= 0) {
        setDimensionTool({ gapMm: gap })
        return sayNow('Dimension: {gap} mm from what it measures. Click the side it goes on', { gap })
      }
      const parsed = parseVector(referencePoint, command)
      if (!parsed.ok) return parsed.message
      setDimensionTool({ hover: null })
      this.onPointerDown?.(parsed.point, runtime)
      return 'Point accepted'
    },
  },
} satisfies Partial<Record<string, ToolDefinition>>
