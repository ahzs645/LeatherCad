import { useMemo } from 'react'
import { round } from '../../cad/cad-geometry'
import { useFaceJoinActions } from '../../hooks/useFaceJoinActions'
import { useTranslate } from '../../hooks/useTranslate'
import type { CanvasRenderModel } from '../../render/canvas-render-model'
import { canvasLabels, type CanvasLabelSource } from '../../ops/canvas-labels'
import { faceJoinBadges } from '../../ops/face-join-badges'

/** All the writing about pieces, seams and hardware. Zoomed far out there is none. */
export function CanvasLabelLayer({ entities, markers, selectedMarkerId, foldLines, grainlines, shapes, scale }: Omit<CanvasLabelSource, 'names' | 'seams' | 'dimensions' | 'badges' | 't'> & {
  entities: Pick<CanvasRenderModel['entities'], 'annotationLabels' | 'seamGuides' | 'dimensionLines'>
}) {
  const t = useTranslate()
  const { listed } = useFaceJoinActions()
  const labels = useMemo(() => {
    if (scale < 0.35) return []
    const badges = faceJoinBadges(listed, shapes, markers, scale).map(({ at, dx, dy }) => ({ x: at.x + dx / scale, y: at.y + dy / scale }))
    return canvasLabels({
      names: entities.annotationLabels.map(({ payload }) => payload),
      seams: entities.seamGuides.flatMap(({ id, paint, payload }) => (paint.labelVisible ? [{ id, text: paint.labelText, path: payload.d }] : [])),
      dimensions: entities.dimensionLines.map(({ payload }) => payload),
      markers, selectedMarkerId, foldLines, grainlines, shapes, badges, scale, t,
    })
  }, [entities, markers, selectedMarkerId, foldLines, grainlines, shapes, listed, scale, t])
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
}
