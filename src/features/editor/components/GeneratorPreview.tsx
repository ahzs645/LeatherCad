import { useEffect, useMemo, useRef, useState } from 'react'
import { arcPath } from '../cad/cad-geometry'
import type { Shape } from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'
import { drawDimension } from '../ops/dimension-drawing'
import { computeBoundsFromShapes } from '../ops/pattern-ops'
import type { GeneratorMeasure, WizardResult } from '../ops/wizard-types'
import { DimensionGraphic } from './canvas/DimensionGraphic'

const PADDING_PX = 30
const GAP_PX = 14
const TEXT_PX = 13

function pathOf(shape: Shape): string {
  if (shape.type === 'line') return `M${shape.start.x} ${shape.start.y}L${shape.end.x} ${shape.end.y}`
  if (shape.type === 'arc') return arcPath(shape.start, shape.mid, shape.end)
  if (shape.type === 'bezier') return `M${shape.start.x} ${shape.start.y}Q${shape.control.x} ${shape.control.y} ${shape.end.x} ${shape.end.y}`
  return ''
}

type Bounds = NonNullable<ReturnType<typeof computeBoundsFromShapes>>

/** The dimension stands on the outside of what it measures, seen from the middle of the pattern. */
function measureDrawing({ from, to, text }: GeneratorMeasure, bounds: Bounds, scale: number) {
  const across = { x: from.y - to.y, y: to.x - from.x }
  const outward = across.x * ((from.x + to.x - bounds.minX - bounds.maxX) / 2) + across.y * ((from.y + to.y - bounds.minY - bounds.maxY) / 2)
  return drawDimension({
    id: 'measure', kind: 'aligned', start: from, end: to, text,
    offsetMm: (outward < 0 ? -GAP_PX : GAP_PX) / scale, fontSizeMm: TEXT_PX / scale,
    layerId: '', lineTypeId: '',
  }, 'mm')
}

type GeneratorPreviewProps = {
  result: WizardResult | null
  measure?: GeneratorMeasure
  /** The settings have a mistake: this is the last pattern that worked. */
  outdated: boolean
}

export function GeneratorPreview({ result, measure, outdated }: GeneratorPreviewProps) {
  const t = useTranslate()
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 420, height: 320 })
  useEffect(() => {
    const element = frame.current
    if (!element || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) setSize({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const bounds = useMemo(() => (result ? computeBoundsFromShapes(result.shapes) : null), [result])
  const path = useMemo(() => result?.shapes.map(pathOf).join('') ?? '', [result])
  if (!bounds) return <div className="generator-preview" ref={frame} />
  const width = bounds.maxX - bounds.minX
  const height = bounds.maxY - bounds.minY
  const scale = Math.max(0.001, Math.min((size.width - 2 * PADDING_PX) / Math.max(width, 1), (size.height - 2 * PADDING_PX) / Math.max(height, 1)))
  const x = size.width / 2 - ((bounds.minX + bounds.maxX) / 2) * scale
  const y = size.height / 2 - ((bounds.minY + bounds.maxY) / 2) * scale
  const drawing = measure && !outdated ? measureDrawing(measure, bounds, scale) : null
  return (
    <figure className={`generator-figure${outdated ? ' is-outdated' : ''}`}>
      <div className="generator-preview" ref={frame}>
        <svg viewBox={`0 0 ${size.width} ${size.height}`} role="img" aria-label={t('Preview of the pattern')} data-testid="generator-preview">
          <g transform={`translate(${x} ${y}) scale(${scale})`}>
            <path className="generator-outline" d={path} />
            {measure && drawing && (
              <>
                <line className="generator-measured" x1={measure.from.x} y1={measure.from.y} x2={measure.to.x} y2={measure.to.y} />
                <DimensionGraphic drawing={drawing} viewportScale={scale} />
              </>
            )}
          </g>
        </svg>
      </div>
      <figcaption data-testid="generator-size">
        {outdated ? t('Shown with the last values that worked.') : `${t('Overall size')}: ${width.toFixed(1)} × ${height.toFixed(1)} mm`}
      </figcaption>
    </figure>
  )
}
