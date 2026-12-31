import { afterEach, expect, it } from 'vitest'
import { cleanupRender, renderForTest } from '../../../../test/render'
import type { StitchHole } from '../../cad/cad-types'
import type { OutlineChain } from '../../ops/outline-detection'
import { CanvasCutEdges, CanvasFirstStitches } from './CanvasCutGuides'

const view = {
  viewBounds: { minX: -20, maxX: 20, minY: 80, maxY: 120 },
  detailPadding: 32, viewportScale: 40,
}

let rendered: ReturnType<typeof renderForTest> | null = null
afterEach(() => {
  cleanupRender(rendered)
  rendered = null
})

it('keeps a long cut edge in view when no vertex is visible', () => {
  const chains: OutlineChain[] = [{
    id: 'panel', shapeIds: [], segments: [], isClosed: true, area: 20000,
    polygon: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 200 }, { x: 0, y: 200 }, { x: 0, y: 0 }],
  }]
  rendered = renderForTest(<svg><CanvasCutEdges {...view} chains={chains} /></svg>)
  const edge = rendered.container.querySelector('polygon')
  expect(edge?.getAttribute('points')).toBe('0,0 100,0 100,200 0,200 0,0')
  const outside = { ...view.viewBounds, minX: 200, maxX: 240 }
  rendered.rerender(<svg><CanvasCutEdges {...view} chains={chains} viewBounds={outside} /></svg>)
  expect(rendered.container.querySelector('polygon')).toBeNull()
})

it('keeps the start of a chain fixed when the view includes only later holes', () => {
  const start: StitchHole = {
    id: 'start', shapeId: 'edge', chainId: 'front', sequence: 1, holeType: 'round',
    point: { x: 0, y: 0 }, angleDeg: 0,
  }
  const later = { ...start, id: 'later', sequence: 2, point: { x: 0, y: 100 } }
  const holes = [later, start]
  rendered = renderForTest(<svg><CanvasFirstStitches {...view} holes={holes} /></svg>)
  expect(rendered.container.querySelector('circle')).toBeNull()
  const wider = { ...view.viewBounds, minY: 0 }
  rendered.rerender(<svg><CanvasFirstStitches {...view} holes={holes} viewBounds={wider} /></svg>)
  const rings = rendered.container.querySelectorAll('circle')
  expect(rings).toHaveLength(1)
  expect(rings[0].getAttribute('cy')).toBe('0')
})
