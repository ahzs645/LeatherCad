import { useMemo } from 'react'
import type { LeatherImageFill, LineType } from '../../cad/cad-types'
import { useLeatherDrag } from '../../ops/leather-drag'
import { leatherCovers, type LeatherCover } from '../../ops/leather-cover'
import type { CanvasRenderShapeEntity } from '../../render/canvas-render-model'

type CanvasLeatherImageFillLayerProps = {
  leatherImageFills: LeatherImageFill[]
  editableShapeEntities: CanvasRenderShapeEntity[]
  lineTypesById: Record<string, LineType | undefined>
  /** Drawn over the lines, and opaque, so that they do not show through. */
  hidesLines?: boolean
}

const NO_COVERS: LeatherCover[] = []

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
  const covers = useMemo(() => {
    if (!leatherImageFills.some((fill) => fill.visible && (fill.assignedShapeIds.length > 0 || fill.areas))) return NO_COVERS
    const lineTypes = Object.values(lineTypesById).filter((lineType): lineType is LineType => lineType !== undefined)
    return leatherCovers(leatherImageFills, editableShapeEntities.map((entity) => entity.shape), lineTypes)
  }, [editableShapeEntities, leatherImageFills, lineTypesById])
  const used = [...new Set(covers.map((cover) => cover.fill))]
  const patternId = (fill: LeatherImageFill) => `leather-fill-${svgId(fill.id)}`

  if (covers.length === 0) return null

  return (
    <g className="canvas-leather-image-fill-layer" style={{ pointerEvents: 'none' }}>
      <defs>
        {used.filter((fill) => !fill.color).map((fill) => {
          const moved = drag?.fillId === fill.id ? drag : null
          return <LeatherPattern key={fill.id} id={patternId(fill)} fill={fill} dx={moved?.dx ?? 0} dy={moved?.dy ?? 0} />
        })}
      </defs>
      {covers.map(({ fill, area }) => (
        <polygon
          key={`${fill.id}:${area.id}`}
          data-testid="leather-fill"
          points={area.polygon.map((point) => `${point.x},${point.y}`).join(' ')}
          fill={fill.color ?? `url(#${patternId(fill)})`}
          opacity={hidesLines ? 1 : fill.opacity}
        />
      ))}
    </g>
  )
}
