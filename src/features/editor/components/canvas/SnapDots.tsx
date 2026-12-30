import { useAim } from '../../ops/aiming'

/** The points near the pointer that it would snap to, shown before it gets there. */
export function SnapDots({ viewportScale }: { viewportScale: number }) {
  const { dots } = useAim()
  if (dots.length === 0) return null
  const px = 1 / Math.max(viewportScale, 0.01)
  return (
    <g className="snap-dots canvas-markers" data-testid="snap-dots" pointerEvents="none">
      {dots.map(({ point, strong }) => (
        <circle key={`${point.x},${point.y}`} className={strong ? 'snap-dot' : 'snap-dot snap-dot-weak'} cx={point.x} cy={point.y} r={(strong ? 3.5 : 2.5) * px} strokeWidth={1.25 * px} />
      ))}
    </g>
  )
}
