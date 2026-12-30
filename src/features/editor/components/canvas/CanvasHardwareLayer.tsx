import { sampleShapePoints } from '../../cad/cad-geometry'
import type { HardwareMarker, Shape } from '../../cad/cad-types'
import { useTranslate } from '../../hooks/useTranslate'
import { hardwareLabel, hardwareShapes, isPart } from '../../ops/hardware-parts'

type CanvasHardwareLayerProps = {
  renderableHardwareMarkers: HardwareMarker[]
  selectedHardwareMarkerId: string | null
  viewportScale: number
  onHardwarePointerDown: (event: React.PointerEvent<SVGGElement>, markerId: string) => void
}

const pathOf = (shapes: Shape[]) => shapes
  .map((shape) => sampleShapePoints(shape, 24).map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)}`).join(''))
  .join('')

/** What a clasp cuts, and the outline of its metal, a magnet or a trim, at true size. */
function PartOutline({ marker }: { marker: HardwareMarker }) {
  const { cuts, marks } = hardwareShapes(marker, { cut: '', mark: '' })
  return (
    <>
      {marks.length > 0 && <path className="hardware-part-mark" d={pathOf(marks)} />}
      {cuts.length > 0 && <path className="hardware-part-cut" d={pathOf(cuts)} />}
    </>
  )
}

export function CanvasHardwareLayer({
  renderableHardwareMarkers,
  selectedHardwareMarkerId,
  viewportScale,
  onHardwarePointerDown,
}: CanvasHardwareLayerProps) {
  const t = useTranslate()
  return (
    <>
      {renderableHardwareMarkers.map((marker) => {
        const isSelected = marker.id === selectedHardwareMarkerId
        return (
          <g
            key={marker.id}
            className={isSelected ? 'hardware-marker hardware-marker-selected' : 'hardware-marker'}
            onPointerDown={(event) => onHardwarePointerDown(event, marker.id)}
          >
            {isPart(marker.kind) && <PartOutline marker={marker} />}
            <circle cx={marker.point.x} cy={marker.point.y} r={3.2} />
            <line x1={marker.point.x - 4.2} y1={marker.point.y} x2={marker.point.x + 4.2} y2={marker.point.y} />
            <line x1={marker.point.x} y1={marker.point.y - 4.2} x2={marker.point.x} y2={marker.point.y + 4.2} />
            {viewportScale >= 0.35 && (
              <text x={marker.point.x + 4.8} y={marker.point.y - 4.8} className="hardware-marker-label">
                {hardwareLabel(marker, t)}
              </text>
            )}
          </g>
        )
      })}
    </>
  )
}
