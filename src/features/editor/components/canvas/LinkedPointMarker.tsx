import { LINKED_POINT_COLOR, useLinkedPointFrom } from '../../ops/linked-pointer'

/** Marks the spot on the flat pattern that the pointer is over in the 3D view. */
export function LinkedPointMarker({ viewportScale }: { viewportScale: number }) {
  const point = useLinkedPointFrom('3d')
  if (!point) {
    return null
  }
  const px = 1 / Math.max(viewportScale, 0.01)
  return (
    <g className="linked-point-marker" pointerEvents="none">
      <circle cx={point.x} cy={point.y} r={9 * px} fill="none" stroke={LINKED_POINT_COLOR} strokeWidth={2 * px} />
      <circle cx={point.x} cy={point.y} r={2.5 * px} fill={LINKED_POINT_COLOR} />
    </g>
  )
}
