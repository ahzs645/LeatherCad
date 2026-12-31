import { memo, useMemo } from 'react'
import { bounds } from '@atelier/geometry'
import type { StitchHole } from '../../cad/cad-types'
import type { OutlineChain } from '../../ops/outline-detection'
import { boundsIntersect, pointInBounds, type Bounds } from './canvas-geometry'

type View = { viewBounds: Bounds; detailPadding: number; viewportScale: number }

export const CanvasCutEdges = memo(function CanvasCutEdges({
  chains, viewBounds, detailPadding, viewportScale,
}: View & { chains: OutlineChain[] }) {
  // A long edge can cross the whole view with both ends outside it.
  // Rebuild its SVG points only when the underlying outlines change.
  const paths = useMemo(() => chains.map(({ id, polygon }) => ({
    id, box: bounds(polygon), points: polygon.map((p) => `${p.x},${p.y}`).join(' '),
  })), [chains])
  const visible = paths.filter(({ box }) => boundsIntersect(box, viewBounds, detailPadding))
  if (!visible.length) return null
  const scale = Math.max(viewportScale, 0.1)
  return (
    <g className="canvas-draw-edges-layer" pointerEvents="none">
      {visible.map(({ id, points }) => (
        <polygon key={id} points={points} fill="none" stroke="#ef4444" opacity={0.85}
          strokeWidth={1.4 / scale} strokeDasharray={`${4 / scale} ${2 / scale}`} />
      ))}
    </g>
  )
})

export const CanvasFirstStitches = memo(function CanvasFirstStitches({
  holes, viewBounds, detailPadding, viewportScale,
}: View & { holes: StitchHole[] }) {
  // Pick the start before viewport culling. Panning past it must not
  // promote a later stitch to the start of the chain.
  const starts = useMemo(() => {
    const first = new Map<string, StitchHole>()
    for (const hole of holes) {
      const key = hole.chainId ? `chain:${hole.chainId}` : `shape:${hole.shapeId}`
      const current = first.get(key)
      if (!current || hole.sequence < current.sequence) first.set(key, hole)
    }
    return Array.from(first.values())
  }, [holes])
  const visible = starts.filter((hole) => pointInBounds(hole.point, viewBounds, detailPadding))
  if (!visible.length) return null
  const scale = Math.max(viewportScale, 0.1)
  return (
    <g className="canvas-first-pos-markers" pointerEvents="none">
      {visible.map(({ id, point }) => (
        <circle key={id} cx={point.x} cy={point.y} r={2.4 / scale}
          fill="none" stroke="#22c55e" strokeWidth={0.6 / scale} />
      ))}
    </g>
  )
})
