import { memo, useMemo } from 'react'
import { DerivationGraph } from '@atelier/core'
import { round } from '../../cad/cad-geometry'
import { useFaceJoinActions } from '../../hooks/useFaceJoinActions'
import { useTranslate } from '../../hooks/useTranslate'
import type { CanvasRenderModel } from '../../render/canvas-render-model'
import { canvasLabels, sameItems, sameLabelInputs, type CanvasLabelSource } from '../../ops/canvas-labels'
import { faceJoinBadges } from '../../ops/face-join-badges'
import { FaceJoinLayer } from './FaceJoinLayer'

function createBadgeLayout() {
  const graph = new DerivationGraph()
  graph.set('joins', [])
  graph.set('shapes', [])
  graph.set('markers', [])
  graph.set('scale', 1)
  graph.define<Parameters<typeof faceJoinBadges>>('badges', ['joins', 'shapes', 'markers', 'scale'], faceJoinBadges)
  return (...[joins, shapes, markers, scale]: Parameters<typeof faceJoinBadges>) => {
    graph.set('joins', joins, (a, b) => sameItems(a, b, (x, y) => x.join === y.join && x.letter === y.letter))
    graph.set('shapes', shapes, sameItems)
    graph.set('markers', markers, sameItems)
    graph.set('scale', scale)
    return graph.get<ReturnType<typeof faceJoinBadges>>('badges')
  }
}

/** Both layers use the same positions for the join letters. */
export function CanvasLabelLayer({ entities, markers, selectedMarkerId, foldLines, grainlines, shapes, scale, pickable }: Omit<CanvasLabelSource, 'names' | 'seams' | 'dimensions' | 'badges' | 't'> & {
  entities: Pick<CanvasRenderModel['entities'], 'annotationLabels' | 'seamGuides' | 'dimensionLines'>
  pickable: boolean
}) {
  const t = useTranslate()
  const actions = useFaceJoinActions()
  const layout = useMemo(() => createBadgeLayout(), [])
  const taken = layout(actions.listed, shapes, markers, scale)
  return (
    <>
      {scale >= 0.35 && <PlacedLabels
        names={entities.annotationLabels.map(({ payload }) => payload)}
        seams={entities.seamGuides.flatMap(({ id, paint, payload }) => paint.labelVisible ? [{ id, text: paint.labelText, box: payload.bounds }] : [])}
        dimensions={entities.dimensionLines.map(({ payload }) => payload)}
        badges={taken.map(({ at, dx, dy }) => ({ x: at.x + dx / scale, y: at.y + dy / scale }))}
        {...{ markers, selectedMarkerId, foldLines, grainlines, shapes, scale, t }}
      />}
      <FaceJoinLayer shapes={shapes} taken={taken} viewportScale={scale} pickable={pickable} actions={actions} />
    </>
  )
}

const PlacedLabels = memo(function PlacedLabels(source: CanvasLabelSource) {
  const labels = canvasLabels(source)
  return (
    <g className="canvas-label-layer" pointerEvents="none">
      {labels.map(({ id, kind, text, at, size, rotationDeg, isSelected }) => (
        <text
          key={id} data-label={id} className={`canvas-label is-${kind}${isSelected ? ' is-selected' : ''}`}
          x={round(at.x)} y={round(at.y)} textAnchor="middle" fontSize={size} strokeWidth={size * 0.22}
          transform={rotationDeg ? `rotate(${round(rotationDeg)} ${round(at.x)} ${round(at.y)})` : undefined}
        >
          {text}
        </text>
      ))}
    </g>
  )
}, sameLabelInputs)
