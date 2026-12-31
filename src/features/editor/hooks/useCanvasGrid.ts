import { useCallback, useMemo, useRef, useState } from 'react'
import { sizeCanvas } from '@atelier/core'
import { useCanvasFrame } from './useCanvasFrame'
import type { Viewport } from '../cad/cad-types'
import { classifyTick, gridLadder, SURFACE_PALETTES, tickIndexRange, type TickKind } from '../ops/reference-grid'
import type { DisplayUnit } from '../ops/unit-ops'

type UseCanvasGridParams = {
  viewport: Viewport
  /** Distance between grid lines; 0 follows the zoom. */
  gridStepMm: number
  displayUnit: DisplayUnit
  showGrid?: boolean
  gridBackgroundMode?: 'light' | 'dark'
}

// The scene moves on every input, but a small pan seldom changes which
// entities it needs. Round outwards and keep an extra tile on all sides so
// splitting the canvas or adding an adjacent piece keeps nearby edges mounted.
const TILE_PX = 256

export function useCanvasViewBounds({ x, y, scale }: Viewport, { width, height }: { width: number; height: number }) {
  const left = Math.floor(-x / TILE_PX) - 1
  const top = Math.floor(-y / TILE_PX) - 1
  const right = Math.ceil((width - x) / TILE_PX) + 1
  const bottom = Math.ceil((height - y) / TILE_PX) + 1
  return useMemo(() => ({
    minX: left * TILE_PX / scale, minY: top * TILE_PX / scale,
    maxX: right * TILE_PX / scale, maxY: bottom * TILE_PX / scale,
  }), [bottom, left, right, scale, top])
}

const DASH_BY_KIND: Record<TickKind, number[]> = { minor: [3, 3], small: [], major: [], axis: [] }
const DRAW_ORDER: TickKind[] = ['minor', 'small', 'major', 'axis']

/**
 * Paints the drafting surface behind the SVG scene: solid background, dashed
 * minor lines, a solid line every 5 (or 4) ticks, a stronger line every 10 (or 8)
 * and the axes. Distances are read from the edge rulers, not from labels inside
 * the drawing area.
 */
export function useCanvasGrid(params: UseCanvasGridParams) {
  const { viewport, gridStepMm, displayUnit, showGrid = true, gridBackgroundMode = 'dark' } = params
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)

  const drawGrid = useCallback((resized: boolean) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    const width = rect.width
    const height = rect.height
    if (width <= 0 || height <= 0) return

    if (resized) setSize(previous => previous?.width === width && previous.height === height ? previous : { width, height })
    sizeCanvas(canvas, Math.round(width * dpr), Math.round(height * dpr))

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const palette = SURFACE_PALETTES[gridBackgroundMode]
    ctx.fillStyle = palette.background
    ctx.fillRect(0, 0, width, height)
    if (!showGrid) return

    const { scale, x: offsetX, y: offsetY } = viewport
    const ladder = gridLadder(scale, displayUnit, gridStepMm)
    const lines: Record<TickKind, Array<{ position: number; vertical: boolean }>> = { minor: [], small: [], major: [], axis: [] }
    const xRange = tickIndexRange(-offsetX / scale, (width - offsetX) / scale, ladder)
    for (let index = xRange.first; index <= xRange.last; index += 1) {
      lines[classifyTick(index, ladder)].push({ position: Math.round(index * ladder.tickMm * scale + offsetX) + 0.5, vertical: true })
    }
    const yRange = tickIndexRange(-offsetY / scale, (height - offsetY) / scale, ladder)
    for (let index = yRange.first; index <= yRange.last; index += 1) {
      lines[classifyTick(index, ladder)].push({ position: Math.round(index * ladder.tickMm * scale + offsetY) + 0.5, vertical: false })
    }

    ctx.save()
    ctx.lineWidth = 1
    for (const kind of DRAW_ORDER) {
      const entries = lines[kind]
      if (entries.length === 0) continue
      ctx.strokeStyle = palette[kind]
      ctx.setLineDash(DASH_BY_KIND[kind])
      ctx.beginPath()
      for (const entry of entries) {
        if (entry.vertical) {
          ctx.moveTo(entry.position, 0)
          ctx.lineTo(entry.position, height)
        } else {
          ctx.moveTo(0, entry.position)
          ctx.lineTo(width, entry.position)
        }
      }
      ctx.stroke()
    }
    ctx.setLineDash([])
    ctx.restore()
  }, [viewport, gridStepMm, displayUnit, showGrid, gridBackgroundMode])

  useCanvasFrame(drawGrid, canvasRef)
  return { canvasRef, size }
}
