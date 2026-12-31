import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { clamp, distance } from '../cad/cad-geometry'
import type { Point } from '../cad/cad-types'
import { partBounds, type DraftBounds, type DraftPart } from './draft'
import type { DraftJoin } from './draft-joins'

const initial = { x: 0, y: 0, zoom: 1 }
type Focus = 'all' | 'piece' | 'pair'
type Frame = Focus | (typeof initial & { layout: string })
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** One coordinate transform for drawing, zooming at a pointer and measuring
 * on the scale bar. Zoom 1 fits the entire sheet, independent of print scale. */
export function useDraftCamera(parts: DraftPart[], active: DraftPart, join?: DraftJoin) {
  const svg = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ width: 720, height: 400 })
  useLayoutEffect(() => {
    const node = svg.current
    if (!node) return
    const sizeChanged = () => {
      const { width, height } = node.getBoundingClientRect()
      if (width > 0 && height > 0) setSize({ width, height })
    }
    sizeChanged()
    const observer = new ResizeObserver(sizeChanged)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const [frame, setFrame] = useState<Frame>('all')
  // A change in dimensions can move a piece to a new column. Keep a fitted
  // view on its actual pieces and discard a manual pan from an older layout.
  const framing = useMemo(() => {
    const bounds = partBounds(parts)
    const layout = JSON.stringify(parts.map(p => p.bounds))
    const fit = (b: DraftBounds) => Math.max(0.01, Math.min((size.width - 44) / b.width, (size.height - 88) / b.height))
    const base = fit(bounds)
    const mx = bounds.minX + bounds.width / 2, my = bounds.minY + bounds.height / 2
    const fitted = (b: DraftBounds) => {
      const zoom = clamp(fit(b) / base, 1, 12)
      return zoom === 1 ? initial : { x: b.minX + b.width / 2 - mx, y: b.minY + b.height / 2 - my, zoom }
    }
    const pair = join && parts.filter(p => [join.first.id, join.second.id].includes(p.piece.id))
    const views = { all: initial, piece: fitted(active.bounds), pair: pair?.length ? fitted(partBounds(pair)) : initial }
    const resolve = (f: Frame) => typeof f === 'string' ? views[f] : f.layout === layout ? f : initial
    return { resolve, layout, bounds, base, mx, my }
  }, [parts, active, join, size])

  const camera = framing.resolve(frame)
  const cx = size.width / 2, cy = (size.height - 24) / 2
  const scale = camera.zoom * framing.base
  const transform = `translate(${cx} ${cy}) scale(${scale}) translate(${-framing.mx - camera.x} ${-framing.my - camera.y})`
  const move = useCallback((ratio: number, from: Point = { x: cx, y: cy }, to = from) => {
    const { layout, bounds, base } = framing
    setFrame(current => {
      const prev = framing.resolve(current)
      const zoom = clamp(prev.zoom * ratio, 1, 12)
      if (zoom === 1) return 'all'
      const x = prev.x + ((from.x - cx) / prev.zoom - (to.x - cx) / zoom) / base
      const y = prev.y + ((from.y - cy) / prev.zoom - (to.y - cy) / zoom) / base
      return { layout, zoom, x: clamp(x, -bounds.width / 2, bounds.width / 2), y: clamp(y, -bounds.height / 2, bounds.height / 2) }
    })
  }, [framing, cx, cy])

  const focus = (target: Focus = 'all') => setFrame(target)
  useEffect(() => {
    const node = svg.current
    if (!node) return
    const wheel = (e: WheelEvent) => {
      if (camera.zoom === 1 && e.deltaY > 0 && !e.ctrlKey) return
      const rect = node.getBoundingClientRect()
      e.preventDefault()
      const dy = e.deltaY * (e.deltaMode === 1 ? 15 : 1)
      move(Math.exp(clamp(-dy / 500, -0.7, 0.7)), { x: e.clientX - rect.left, y: e.clientY - rect.top })
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => node.removeEventListener('wheel', wheel)
  }, [move, camera.zoom])

  const pointers = useRef(new Map<number, Point>())
  const local = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || pointers.current.size >= 2) return
    pointers.current.set(e.pointerId, local(e))
    if (pointers.current.size === 2) e.currentTarget.setPointerCapture(e.pointerId)
  }
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    const old = pointers.current.get(e.pointerId)
    if (!old) return
    const next = local(e)
    const other = [...pointers.current.values()].find(p => p !== old)
    if (other) {
      const ratio = distance(next, other) / Math.max(1, distance(old, other))
      move(ratio, middle(old, other), middle(next, other))
    } else {
      if (!e.currentTarget.hasPointerCapture(e.pointerId) && distance(old, next) < 4) return
      e.currentTarget.setPointerCapture(e.pointerId)
      move(1, old, next)
    }
    pointers.current.set(e.pointerId, next)
  }
  const end = (e: PointerEvent<SVGSVGElement>) => pointers.current.delete(e.pointerId)
  const keyboard = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === '+' || e.key === '=') move(1.4)
    else if (e.key === '-') move(1 / 1.4)
    else if (e.key === '0' || e.key === 'Home') focus()
    else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      const dx = e.key === 'ArrowRight' ? -32 : e.key === 'ArrowLeft' ? 32 : 0
      const dy = e.key === 'ArrowDown' ? -32 : e.key === 'ArrowUp' ? 32 : 0
      move(1, undefined, { x: cx + dx, y: cy + dy })
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  return {
    transform, scale, move, focus, zoom: camera.zoom,
    handlers: {
      ref: svg, viewBox: `0 0 ${size.width} ${size.height}`,
      onPointerDown: down, onPointerMove: drag, onPointerUp: end, onPointerCancel: end,
      onPointerLeave: end, onKeyDown: keyboard,
    },
  }
}
