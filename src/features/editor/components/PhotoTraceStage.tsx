import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import type { Point } from '../cad/cad-types'
import type { FlatArea } from '../ops/photo-trace/photo-trace-types'
import { useTranslate } from '../hooks/useTranslate'

type Look = { x: number; y: number; width: number }

type StageProps = {
  label: string
  picture: string | null
  /** Where the picture lies, in the units the children are drawn in. */
  area: FlatArea
  /** A place to show magnified in the corner, such as the one being dragged under a finger. */
  loupe: Point | null
  /** Drawn over the picture; `unit` is how many units one screen pixel is worth. */
  children: (unit: number) => ReactNode
}

/** A picture that can be moved about and zoomed, with things drawn over it at a steady size on screen. */
export function PhotoTraceStage({ label, picture, area, loupe, children }: StageProps) {
  const t = useTranslate()
  const svgRef = useRef<SVGSVGElement>(null)
  const [box, setBox] = useState({ width: 1, height: 1 })
  const [look, setLook] = useState<Look | null>(null)
  const pointers = useRef(new Map<number, Point>())

  const fitted = Math.max(area.width, (area.height * box.width) / box.height) * 1.06
  const now: Look = look ?? { x: area.x + area.width / 2, y: area.y + area.height / 2, width: fitted }
  const unit = now.width / box.width
  const height = unit * box.height

  const zoomAbout = useCallback((clientX: number, clientY: number, factor: number, by: Point = { x: 0, y: 0 }) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return
    setLook((previous) => {
      const from = previous ?? { x: area.x + area.width / 2, y: area.y + area.height / 2, width: fitted }
      const width = Math.min(fitted * 1.5, Math.max(fitted / 60, from.width * factor))
      const before = from.width / rect.width
      const after = width / rect.width
      const dx = clientX - rect.left - rect.width / 2
      const dy = clientY - rect.top - rect.height / 2
      return { x: from.x + dx * (before - after) - by.x * after, y: from.y + dy * (before - after) - by.y * after, width }
    })
  }, [area.x, area.y, area.width, area.height, fitted])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const measure = () => {
      const rect = svg.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) setBox({ width: rect.width, height: rect.height })
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(svg)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const svg = svgRef.current
    // React listens for the wheel passively, which would scroll the dialog as well.
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      zoomAbout(event.clientX, event.clientY, Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.004))
    }
    svg?.addEventListener('wheel', onWheel, { passive: false })
    return () => svg?.removeEventListener('wheel', onWheel)
  }, [zoomAbout])

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const before = pointers.current.get(event.pointerId)
    if (!before) return
    const others = [...pointers.current].filter(([id]) => id !== event.pointerId).map(([, p]) => p)
    const after = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, after)
    if (others.length === 0) {
      zoomAbout(after.x, after.y, 1, { x: after.x - before.x, y: after.y - before.y })
      return
    }
    const [other] = others
    const spread = (p: Point) => Math.max(10, Math.hypot(p.x - other.x, p.y - other.y))
    zoomAbout((after.x + other.x) / 2, (after.y + other.y) / 2, spread(before) / spread(after), { x: (after.x - before.x) / 2, y: (after.y - before.y) / 2 })
  }
  const onPointerEnd = (event: ReactPointerEvent<SVGSVGElement>) => pointers.current.delete(event.pointerId)

  const step = (factor: number) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (rect) zoomAbout(rect.left + rect.width / 2, rect.top + rect.height / 2, factor)
  }
  const image = picture && <image href={picture} x={area.x} y={area.y} width={area.width} height={area.height} preserveAspectRatio="none" />
  const loupeSpan = Math.min(fitted / 12, unit * 34)
  const loupeOnLeft = loupe !== null && loupe.x > now.x

  return (
    <div className="photo-trace-stage">
      <svg
        ref={svgRef}
        role="group"
        aria-label={label}
        viewBox={`${now.x - now.width / 2} ${now.y - height / 2} ${now.width} ${height}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {image}
        {children(unit)}
      </svg>
      {loupe && (
        <svg className={`photo-trace-loupe${loupeOnLeft ? ' photo-trace-loupe-left' : ''}`} aria-hidden="true" viewBox={`${loupe.x - loupeSpan} ${loupe.y - loupeSpan} ${loupeSpan * 2} ${loupeSpan * 2}`}>
          {image}
          <path
            d={`M${loupe.x - loupeSpan} ${loupe.y}H${loupe.x - loupeSpan * 0.12}M${loupe.x + loupeSpan * 0.12} ${loupe.y}H${loupe.x + loupeSpan}M${loupe.x} ${loupe.y - loupeSpan}V${loupe.y - loupeSpan * 0.12}M${loupe.x} ${loupe.y + loupeSpan * 0.12}V${loupe.y + loupeSpan}`}
            className="photo-trace-cross"
          />
        </svg>
      )}
      <div className="photo-trace-zoom">
        <button type="button" onClick={() => step(1 / 1.5)} aria-label={t('Zoom in')} title={t('Zoom in')}>+</button>
        <button type="button" onClick={() => step(1.5)} aria-label={t('Zoom out')} title={t('Zoom out')}>−</button>
        <button type="button" onClick={() => setLook(null)}>{t('Fit')}</button>
      </div>
    </div>
  )
}

type HandleProps = {
  at: Point
  unit: number
  label: string
  shape?: 'round' | 'square'
  cursor?: string
  onMove: (to: Point) => void
  /** Told where it is while it is held, and null when it is let go. */
  onHold: (at: Point | null) => void
}

/** Something to drag. It keeps its distance from the pointer, so taking hold of it does not shift it. */
export function PhotoTraceHandle({ at, unit, label, shape = 'round', cursor = 'grab', onMove, onHold }: HandleProps) {
  const drag = useRef<{ x: number; y: number; at: Point } | null>(null)
  const size = 7 * unit
  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    if (!by) return
    event.preventDefault()
    const stride = event.shiftKey ? unit * 10 : unit
    const to = { x: at.x + by[0] * stride, y: at.y + by[1] * stride }
    onMove(to)
    onHold(to)
  }
  return (
    <g
      className="photo-trace-handle"
      role="button"
      tabIndex={0}
      aria-label={label}
      style={{ cursor }}
      onKeyDown={onKeyDown}
      onBlur={() => onHold(null)}
      onPointerDown={(event) => {
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { x: event.clientX, y: event.clientY, at }
        onHold(at)
      }}
      onPointerMove={(event) => {
        if (!drag.current) return
        event.stopPropagation()
        const { x, y, at: from } = drag.current
        const to = { x: from.x + (event.clientX - x) * unit, y: from.y + (event.clientY - y) * unit }
        onMove(to)
        onHold(to)
      }}
      onPointerUp={(event) => {
        event.stopPropagation()
        drag.current = null
        onHold(null)
      }}
      onPointerCancel={() => {
        drag.current = null
        onHold(null)
      }}
    >
      <circle cx={at.x} cy={at.y} r={22 * unit} className="photo-trace-grip" />
      {shape === 'round'
        ? <circle cx={at.x} cy={at.y} r={size} strokeWidth={2.5 * unit} className="photo-trace-knob" />
        : <rect x={at.x - size} y={at.y - size} width={size * 2} height={size * 2} strokeWidth={2.5 * unit} className="photo-trace-knob" />}
      {shape === 'round' && <circle cx={at.x} cy={at.y} r={1.2 * unit} className="photo-trace-dot" />}
    </g>
  )
}
