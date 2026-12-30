import { useMemo } from 'react'
import type { LeatherImageFill, LineType, Shape } from '../../cad/cad-types'
import { useLeatherDrag } from '../../ops/leather-drag'
import { detectOutlines } from '../../ops/outline-detection'
import type { CanvasRenderShapeEntity } from '../../render/canvas-render-model'

type CanvasLeatherImageFillLayerProps = {
  leatherImageFills: LeatherImageFill[]
  editableShapeEntities: CanvasRenderShapeEntity[]
  lineTypesById: Record<string, LineType | undefined>
  /** Drawn over the lines, and opaque, so that they do not show through. */
  hidesLines?: boolean
}

const NO_SHAPES: Shape[] = []

function svgId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '-')
}

/** The picture as a repeating tile, so that a piece it does not reach is still covered. */
function LeatherPattern({ id, fill, dx, dy }: { id: string; fill: LeatherImageFill; dx: number; dy: number }) {
  const { widthMm, heightMm, crop } = fill
  const transform = [
    `translate(${fill.x + widthMm / 2 + dx} ${fill.y + heightMm / 2 + dy})`,
    `rotate(${Math.round(fill.rotationDeg * 1000) / 1000})`,
    `scale(${fill.flipX ? -1 : 1} ${fill.flipY ? -1 : 1})`,
    `translate(${-widthMm / 2} ${-heightMm / 2})`,
  ].join(' ')
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={widthMm} height={heightMm} patternTransform={transform}>
      <svg width={widthMm} height={heightMm} viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`} preserveAspectRatio="none">
        <image href={fill.imageDataUrl} x={0} y={0} width={fill.bitmapWidth} height={fill.bitmapHeight} preserveAspectRatio="none" />
      </svg>
    </pattern>
  )
}

export function CanvasLeatherImageFillLayer({ leatherImageFills, editableShapeEntities, lineTypesById, hidesLines = false }: CanvasLeatherImageFillLayerProps) {
  const drag = useLeatherDrag()
  const visibleFills = leatherImageFills.filter((fill) => fill.visible && fill.assignedShapeIds.length > 0)
  const shapes = useMemo(
    () => (visibleFills.length === 0 ? NO_SHAPES : editableShapeEntities.map((entity) => entity.shape)),
    [editableShapeEntities, visibleFills.length],
  )
  const closedOutlines = useMemo(
    () =>
      detectOutlines(
        shapes,
        Object.values(lineTypesById).filter((lineType): lineType is LineType => lineType !== undefined),
      ).filter((outline) => outline.isClosed && outline.area > 0),
    [shapes, lineTypesById],
  )

  if (visibleFills.length === 0 || closedOutlines.length === 0) {
    return null
  }

  return (
    <g className="canvas-leather-image-fill-layer" style={{ pointerEvents: 'none' }}>
      {visibleFills.map((fill) => {
        const assignedShapeIds = new Set(fill.assignedShapeIds)
        const areas = closedOutlines.filter((outline) => outline.shapeIds.some((shapeId) => assignedShapeIds.has(shapeId)))
        const id = `leather-fill-${svgId(fill.id)}`
        const moved = drag?.fillId === fill.id ? drag : null
        return (
          <g key={fill.id} opacity={hidesLines ? 1 : fill.opacity}>
            {!fill.color && (
              <defs>
                <LeatherPattern id={id} fill={fill} dx={moved?.dx ?? 0} dy={moved?.dy ?? 0} />
              </defs>
            )}
            {areas.map((outline) => (
              <polygon
                key={outline.id}
                data-testid="leather-fill"
                points={outline.polygon.map((point) => `${point.x},${point.y}`).join(' ')}
                fill={fill.color ?? `url(#${id})`}
              />
            ))}
          </g>
        )
      })}
    </g>
  )
}
