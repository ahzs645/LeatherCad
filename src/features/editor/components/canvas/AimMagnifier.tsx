import { useId } from 'react'
import { useTranslate } from '../../hooks/useTranslate'
import type { Point, Viewport } from '../../cad/cad-types'
import { MAGNIFICATION, MAGNIFIER_RADIUS_PX, useAim } from '../../ops/aiming'
import { classifyTick, formatRulerLabel, gridLadder, magnifiedGridStep, SURFACE_PALETTES, tickIndexRange, type TickKind } from '../../ops/reference-grid'
import type { DisplayUnit } from '../../ops/unit-ops'

type AimMagnifierProps = {
  /** Id of the drawing group to enlarge. */
  sceneId: string
  viewport: Viewport
  displayUnit: DisplayUnit
  /** Chosen grid step, or 0 to follow the zoom. */
  gridStepMm: number
  showGrid: boolean
  mode: 'light' | 'dark'
  /** Where the point being placed will land, if it is snapped. */
  snapPoint: Point | null
  showDots: boolean
}

/** A round close-up of the drawing under the pointer, with the finer grid it snaps to. */
export function AimMagnifier({ sceneId, viewport, displayUnit, gridStepMm, showGrid, mode, snapPoint, showDots }: AimMagnifierProps) {
  const t = useTranslate()
  const clipId = `${useId()}-magnifier`.replace(/:/g, '')
  const { center, magnified, dots } = useAim()
  if (!magnified || !center) return null

  const palette = SURFACE_PALETTES[mode]
  const radius = MAGNIFIER_RADIUS_PX
  const scale = viewport.scale * MAGNIFICATION
  // The spot under the pointer stays where it is; everything else moves away from it.
  const offsetX = center.x - ((center.x - viewport.x) / viewport.scale) * scale
  const offsetY = center.y - ((center.y - viewport.y) / viewport.scale) * scale
  const stepMm = magnifiedGridStep(gridStepMm, scale, displayUnit)
  const ladder = gridLadder(scale, displayUnit, stepMm)
  const paths: Record<TickKind, string> = { minor: '', small: '', major: '', axis: '' }
  const columns = tickIndexRange((center.x - radius - offsetX) / scale, (center.x + radius - offsetX) / scale, ladder)
  for (let index = columns.first; index <= columns.last; index += 1) {
    paths[classifyTick(index, ladder)] += `M${index * ladder.tickMm * scale + offsetX} ${center.y - radius}v${radius * 2}`
  }
  const rows = tickIndexRange((center.y - radius - offsetY) / scale, (center.y + radius - offsetY) / scale, ladder)
  for (let index = rows.first; index <= rows.last; index += 1) {
    paths[classifyTick(index, ladder)] += `M${center.x - radius} ${index * ladder.tickMm * scale + offsetY}h${radius * 2}`
  }

  return (
    <g className="aim-magnifier" data-testid="aim-magnifier" data-step-mm={stepMm} pointerEvents="none">
      <clipPath id={clipId}><circle cx={center.x} cy={center.y} r={radius} /></clipPath>
      <g clipPath={`url(#${clipId})`}>
        <circle cx={center.x} cy={center.y} r={radius} fill={palette.background} />
        {showGrid && (['minor', 'small', 'major', 'axis'] as const).map((kind) => (
          <path key={kind} d={paths[kind]} stroke={palette[kind]} strokeDasharray={kind === 'minor' ? '3 3' : undefined} fill="none" />
        ))}
        {/* Markers keep their size on screen, so they are drawn here and left out of the enlarged copy. */}
        <use className="aim-magnifier-scene" href={`#${sceneId}`} transform={`translate(${center.x} ${center.y}) scale(${MAGNIFICATION}) translate(${-center.x} ${-center.y})`} />
        {showDots && dots.map(({ point, strong }) => (
          <circle key={`${point.x},${point.y}`} className={strong ? 'snap-dot' : 'snap-dot snap-dot-weak'} cx={point.x * scale + offsetX} cy={point.y * scale + offsetY} r={strong ? 4 : 3} strokeWidth={1.5} />
        ))}
        {snapPoint && (
          <g className="aim-magnifier-target">
            <circle cx={snapPoint.x * scale + offsetX} cy={snapPoint.y * scale + offsetY} r={7} />
            <path d={`M${snapPoint.x * scale + offsetX - 12} ${snapPoint.y * scale + offsetY}h24m-12-12v24`} />
          </g>
        )}
      </g>
      <circle className="aim-magnifier-rim" cx={center.x} cy={center.y} r={radius} />
      <rect className="aim-magnifier-badge" x={center.x - 58} y={center.y + radius - 11} width={116} height={22} rx={4} />
      <text className="aim-magnifier-label" x={center.x} y={center.y + radius + 4}>
        {`${MAGNIFICATION}× · ${t('grid')} ${formatRulerLabel(stepMm, displayUnit)}${displayUnit === 'in' ? '' : ' mm'}`}
      </text>
    </g>
  )
}
