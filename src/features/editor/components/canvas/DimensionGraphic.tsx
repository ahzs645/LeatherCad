import type { Point } from '../../cad/cad-types'
import { round } from '../../cad/cad-geometry'
import type { DimensionDrawing } from '../../ops/dimension-drawing'
import { resolveAdaptiveTextFontSize } from './canvas-geometry'

const ARROW_PX = 8

/** The same size on screen at any zoom, and never more than a third of the line. */
function arrow(tip: Point, from: Point, viewportScale: number) {
  const length = Math.hypot(from.x - tip.x, from.y - tip.y) || 1
  const size = Math.min(ARROW_PX / viewportScale, length / 3)
  const x = ((from.x - tip.x) / length) * size
  const y = ((from.y - tip.y) / length) * size
  return [[tip.x, tip.y], [tip.x + x - y * 0.3, tip.y + y + x * 0.3], [tip.x + x + y * 0.3, tip.y + y - x * 0.3]].map(([px, py]) => `${round(px)},${round(py)}`).join(' ')
}

/** One dimension on the canvas, placed or being placed. */
export function DimensionGraphic({ drawing, viewportScale, className }: { drawing: DimensionDrawing; viewportScale: number; className?: string }) {
  const { label } = drawing
  const { firstMeasureEnd, secondMeasureStart, measureStart, measureEnd } = drawing
  return (
    <g className={className}>
      <line x1={drawing.extensionStart.x} y1={drawing.extensionStart.y} x2={measureStart.x} y2={measureStart.y} className="dimension-extension-line" />
      <line x1={drawing.extensionEnd.x} y1={drawing.extensionEnd.y} x2={measureEnd.x} y2={measureEnd.y} className="dimension-extension-line" />
      {firstMeasureEnd && secondMeasureStart ? (
        <>
          <line x1={measureStart.x} y1={measureStart.y} x2={firstMeasureEnd.x} y2={firstMeasureEnd.y} className="dimension-measure-line" />
          <line x1={secondMeasureStart.x} y1={secondMeasureStart.y} x2={measureEnd.x} y2={measureEnd.y} className="dimension-measure-line" />
        </>
      ) : (
        <line x1={measureStart.x} y1={measureStart.y} x2={measureEnd.x} y2={measureEnd.y} className="dimension-measure-line" />
      )}
      {drawing.arrowStart !== false && <polygon points={arrow(measureStart, measureEnd, viewportScale)} className="dimension-arrow" />}
      <polygon points={arrow(measureEnd, measureStart, viewportScale)} className="dimension-arrow" />
      {label && (
        <text
          x={label.point.x}
          y={label.point.y}
          textAnchor={label.center ? 'middle' : undefined}
          dominantBaseline={label.center ? 'middle' : undefined}
          className="dimension-label"
          style={{ fontSize: `${resolveAdaptiveTextFontSize(label.fontSizeMm, viewportScale)}px` }}
          transform={label.rotationDeg ? `rotate(${round(label.rotationDeg)} ${round(label.point.x)} ${round(label.point.y)})` : undefined}
        >
          {label.text}
        </text>
      )}
      {label?.underline && <line x1={label.underline[0].x} y1={label.underline[0].y} x2={label.underline[1].x} y2={label.underline[1].y} className="dimension-measure-line" />}
    </g>
  )
}
