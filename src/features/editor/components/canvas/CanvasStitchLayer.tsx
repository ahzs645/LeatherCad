import { memo } from 'react'
import { createStitchHolePrimitive } from '../../ops/stitch-hole-render'
import type { StitchHole } from '../../cad/cad-types'
import type { StitchSimulatorSettings, ThreadSegment } from '../../ops/stitch-simulator-ops'
import { buildDirectionArrowPoints } from './canvas-geometry'

type CanvasStitchLayerProps = {
  renderableStitchHoles: StitchHole[]
  selectedStitchHoleId: string | null
  showStitchSequenceLabels: boolean
  onStitchHolePointerDown: (event: React.PointerEvent<SVGElement>, stitchHoleId: string) => void
  renderableSimulatedSegments: ThreadSegment[]
  stitchSimulatorSettings: StitchSimulatorSettings | null
  renderableTerminalHole: StitchHole | null
  renderablePersistedTerminalHoles: StitchHole[]
  hideRawStitchHoles?: boolean
  /** Stroke colour per hole id; holes without an entry use the stitch-hole colour. */
  holeColorById?: Record<string, string>
  viewportScale: number
}

/**
 * Sewing-order path: joins consecutive holes of the same chain (or the same
 * anchor shape for unchained holes). Holes of different chains are never joined.
 */
function buildStitchOrderPath(holes: StitchHole[]) {
  const groups = new Map<string, StitchHole[]>()
  for (const hole of holes) {
    const key = hole.chainId ? `chain:${hole.chainId}` : `shape:${hole.shapeId}`
    const group = groups.get(key)
    if (group) group.push(hole)
    else groups.set(key, [hole])
  }
  const parts: string[] = []
  for (const group of groups.values()) {
    const sorted = group.sort((a, b) => a.sequence - b.sequence)
    for (let index = 1; index < sorted.length; index += 1) {
      const previous = sorted[index - 1], current = sorted[index]
      if (current.sequence === previous.sequence + 1) parts.push(`M${previous.point.x},${previous.point.y}L${current.point.x},${current.point.y}`)
    }
  }
  return parts.join('')
}

type VisibleHoles = Pick<CanvasStitchLayerProps, 'renderableStitchHoles' | 'holeColorById'>

// Zooming or crossing a tile boundary produces new lists. Reuse the SVG
// while the immutable holes, their order and their visible colours match.
function sameVisibleHoles(a: VisibleHoles, b: VisibleHoles) {
  const left = a.renderableStitchHoles, right = b.renderableStitchHoles
  const sameColours = a.holeColorById === b.holeColorById
  if (left === right && sameColours) return true
  return left.length === right.length && left.every((hole, index) =>
    hole === right[index] && (sameColours || a.holeColorById?.[hole.id] === b.holeColorById?.[hole.id]))
}

const StitchOrderPath = memo(function StitchOrderPath({ renderableStitchHoles }: VisibleHoles) {
  const pathData = buildStitchOrderPath(renderableStitchHoles)
  return pathData ? <path d={pathData} className="stitch-thread-line" /> : null
}, sameVisibleHoles)

export function CanvasStitchLayer({
  renderableStitchHoles,
  selectedStitchHoleId,
  showStitchSequenceLabels,
  onStitchHolePointerDown,
  renderableSimulatedSegments,
  stitchSimulatorSettings,
  renderableTerminalHole,
  renderablePersistedTerminalHoles,
  hideRawStitchHoles = false,
  holeColorById,
  viewportScale,
}: CanvasStitchLayerProps) {
  return (
    <>
      {showStitchSequenceLabels && !stitchSimulatorSettings?.showSimulatorPattern && (
        <StitchOrderPath renderableStitchHoles={renderableStitchHoles} />
      )}

      {stitchSimulatorSettings?.showSimulatorPattern && renderableSimulatedSegments.length > 0 && (
        <g className="stitch-simulator-layer" pointerEvents="none">
          {renderableSimulatedSegments.map((segment) => {
            const color =
              segment.threadIndex === 0
                ? stitchSimulatorSettings.threadColor
                : stitchSimulatorSettings.secondThreadColor
            const strokeWidth = Math.max(0.35, stitchSimulatorSettings.threadWidthMm)
            const arrowPoints = stitchSimulatorSettings.showDirectionArrows
              ? buildDirectionArrowPoints(segment, Math.max(1.8, strokeWidth * 3.4))
              : null

            return (
              <g key={`${segment.threadIndex}-${segment.stepIndex}-${segment.side}-${segment.from.x}-${segment.to.x}`}>
                <line
                  x1={segment.from.x}
                  y1={segment.from.y}
                  x2={segment.to.x}
                  y2={segment.to.y}
                  stroke={color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={segment.side === 'back' ? `${strokeWidth * 2.5} ${strokeWidth * 1.75}` : undefined}
                  opacity={segment.side === 'back' ? 0.58 : 0.94}
                />
                {arrowPoints && (
                  <polygon
                    points={arrowPoints}
                    fill={color}
                    opacity={segment.side === 'back' ? 0.7 : 0.95}
                  />
                )}
              </g>
            )
          })}
        </g>
      )}

      {renderablePersistedTerminalHoles.map((terminalHole) => {
        const primitive = createStitchHolePrimitive(terminalHole)
        const radius = Math.max(
          1.8,
          primitive.kind === 'circle'
            ? primitive.radiusMm * 3.2
            : 2.8,
        )
        return (
          <g key={`${terminalHole.id}-terminal`} className="stitch-hole-terminal-marker" pointerEvents="none">
            <circle
              cx={terminalHole.point.x}
              cy={terminalHole.point.y}
              r={radius}
              className="stitch-hole-terminal-ring"
            />
            <line
              x1={terminalHole.point.x - radius * 0.55}
              y1={terminalHole.point.y}
              x2={terminalHole.point.x + radius * 0.55}
              y2={terminalHole.point.y}
              className="stitch-hole-terminal-cross"
            />
            <line
              x1={terminalHole.point.x}
              y1={terminalHole.point.y - radius * 0.55}
              x2={terminalHole.point.x}
              y2={terminalHole.point.y + radius * 0.55}
              className="stitch-hole-terminal-cross"
            />
          </g>
        )
      })}

      {stitchSimulatorSettings?.showSimulatorPattern &&
        renderableTerminalHole &&
        renderableTerminalHole.endHole !== true && (
          <circle
            cx={renderableTerminalHole.point.x}
            cy={renderableTerminalHole.point.y}
            r={Math.max(
              1.6,
              createStitchHolePrimitive(renderableTerminalHole).kind === 'circle'
                ? (createStitchHolePrimitive(renderableTerminalHole) as Extract<ReturnType<typeof createStitchHolePrimitive>, { kind: 'circle' }>).radiusMm * 3
                : 2.8,
            )}
            fill="none"
            stroke={stitchSimulatorSettings.threadColor}
            strokeWidth={0.6}
            strokeDasharray="2 1.2"
            pointerEvents="none"
          />
        )}

      {!hideRawStitchHoles && renderableStitchHoles.length > 0 && (
        <g
          className="canvas-stitch-holes"
          onPointerDown={(event) => {
            const hole = (event.target as Element).closest('[data-stitch-hole-id]')
            const id = hole?.getAttribute('data-stitch-hole-id')
            if (id) onStitchHolePointerDown(event, id)
          }}
        >
          <StitchHoleMarks
            renderableStitchHoles={renderableStitchHoles}
            selectedStitchHoleId={selectedStitchHoleId}
            showStitchSequenceLabels={showStitchSequenceLabels && viewportScale >= 0.55}
            holeColorById={holeColorById}
          />
        </g>
      )}
    </>
  )
}

type StitchHoleMarksProps = Pick<CanvasStitchLayerProps,
  'renderableStitchHoles' | 'selectedStitchHoleId' | 'showStitchSequenceLabels' | 'holeColorById'
>

// An ordinary pan changes the editor's event handlers on every move. One
// listener on the group keeps those handlers current without rebuilding each
// circle and crosshair. View culling still supplies a new set at tile edges.
const StitchHoleMarks = memo(function StitchHoleMarks({
  renderableStitchHoles, selectedStitchHoleId, showStitchSequenceLabels, holeColorById,
}: StitchHoleMarksProps) {
  return renderableStitchHoles.map((stitchHole) => (
    <StitchHoleMark
      key={stitchHole.id}
      stitchHole={stitchHole}
      isSelected={stitchHole.id === selectedStitchHoleId}
      showStitchSequenceLabels={showStitchSequenceLabels}
      holeColor={holeColorById?.[stitchHole.id]}
    />
  ))
}, (a, b) =>
  a.selectedStitchHoleId === b.selectedStitchHoleId &&
  a.showStitchSequenceLabels === b.showStitchSequenceLabels &&
  sameVisibleHoles(a, b))

// A selection change updates the previous and current holes only.
const StitchHoleMark = memo(function StitchHoleMark({
  stitchHole, isSelected, showStitchSequenceLabels, holeColor,
}: {
  stitchHole: StitchHole
  isSelected: boolean
  showStitchSequenceLabels: boolean
  holeColor?: string
}) {
  const primitive = createStitchHolePrimitive(stitchHole)
  const holeStyle = !isSelected && holeColor ? { stroke: holeColor } : undefined

  if (primitive.kind === 'segment') {
    return (
      <line
        x1={primitive.start.x}
        y1={primitive.start.y}
        x2={primitive.end.x}
        y2={primitive.end.y}
        className={isSelected ? 'stitch-hole-slit stitch-hole-slit-selected' : 'stitch-hole-slit'}
        style={holeStyle}
        strokeWidth={Math.max(0.6, primitive.strokeWidthMm)}
        data-stitch-hole-id={stitchHole.id}
      />
    )
  }

  if (primitive.kind === 'polygon') {
    return (
      <polygon
        points={primitive.points.map((point) => `${point.x},${point.y}`).join(' ')}
        className={isSelected ? 'stitch-hole-slit stitch-hole-slit-selected' : 'stitch-hole-slit'}
        style={holeStyle}
        fill="none"
        strokeWidth={Math.max(0.6, stitchHole.widthMm ?? 0.9)}
        data-stitch-hole-id={stitchHole.id}
      />
    )
  }

  const r = primitive.radiusMm
  const outerR = r * 2.5
  const crossR = outerR * 1.3
  const cx = stitchHole.point.x
  const cy = stitchHole.point.y

  return (
    <g data-stitch-hole-id={stitchHole.id} style={{ cursor: 'pointer' }}>
      <circle cx={cx} cy={cy} r={outerR} className="stitch-hole-outline" />
      <line x1={cx - crossR} y1={cy} x2={cx + crossR} y2={cy} className="stitch-hole-crosshair" />
      <line x1={cx} y1={cy - crossR} x2={cx} y2={cy + crossR} className="stitch-hole-crosshair" />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        className={isSelected ? 'stitch-hole-dot stitch-hole-dot-selected' : 'stitch-hole-dot'}
      />
      {showStitchSequenceLabels && (
        <text x={cx + 3.2} y={cy - 3.2} className="stitch-hole-sequence-label">
          {stitchHole.sequence + 1}
        </text>
      )}
    </g>
  )
})
