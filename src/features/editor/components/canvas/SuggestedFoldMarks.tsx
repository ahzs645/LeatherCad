import { useSuggestedFolds } from '../../ops/suggested-fold-store'

/** Creases the 3D model is folded along that the drawing does not have yet. */
export function SuggestedFoldMarks({ viewportScale }: { viewportScale: number }) {
  const folds = useSuggestedFolds()
  if (folds.length === 0) {
    return null
  }
  return (
    <g className="suggested-folds" pointerEvents="none">
      {folds.map(({ id, start, end }) => (
        <line
          key={id}
          x1={start.x}
          y1={start.y}
          x2={end.x}
          y2={end.y}
          strokeWidth={1.5 / viewportScale}
          strokeDasharray={`${2 / viewportScale} ${5 / viewportScale}`}
        />
      ))}
    </g>
  )
}
