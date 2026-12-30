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
  return (
    <polyline
      className="canvas-hovered-shape"
      data-testid="canvas-hovered-shape"
      points={sampleShapePoints(shape, 64).map((point) => `${point.x},${point.y}`).join(' ')}
      fill="none"
      strokeWidth={5 / Math.max(viewportScale, 0.01)}
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    />
  )
}
