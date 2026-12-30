import { sampleShapePoints } from '../../cad/cad-geometry'
import type { Shape } from '../../cad/cad-types'
import { useHoveredShapeId } from '../../ops/shape-picking'

type HoveredShapeOutlineProps = {
  shapes: Shape[]
  selectedShapeIdSet: Set<string>
  viewportScale: number
}

/** Shows which shape a click would pick, since it need not be exactly under the pointer. */
export function HoveredShapeOutline({ shapes, selectedShapeIdSet, viewportScale }: HoveredShapeOutlineProps) {
  const id = useHoveredShapeId()
  const shape = id && !selectedShapeIdSet.has(id) ? shapes.find((entry) => entry.id === id) : null
  if (!shape || shape.type === 'text') return null
  return <ShapeOutline shape={shape} className="canvas-hovered-shape" widthPx={5} viewportScale={viewportScale} />
}

export function ShapeOutline({ shape, className, widthPx, viewportScale }: { shape: Shape; className: string; widthPx: number; viewportScale: number }) {
  return (
    <polyline
      className={className}
      data-testid={className}
      points={sampleShapePoints(shape, 64).map((point) => `${point.x},${point.y}`).join(' ')}
      fill="none"
      strokeWidth={widthPx / Math.max(viewportScale, 0.01)}
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    />
  )
}
