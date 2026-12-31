import { createElement, type ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../../test/render'
import type { StitchHole } from '../../cad/cad-types'
import { createStitchHolePrimitive } from '../../ops/stitch-hole-render'
import { CanvasStitchLayer } from './CanvasStitchLayer'

vi.mock('../../ops/stitch-hole-render', { spy: true })

const holes: StitchHole[] = (['round', 'slit', 'diamond'] as const).map<StitchHole>((kind, i) => ({
  id: 'hole-' + i, shapeId: 'edge', sequence: i,
  point: { x: 10 * i, y: 20 }, angleDeg: 20, diameterMm: 1.2,
  holeType: i === 0 ? 'round' : 'slit',
  renderShape: kind,
}))

type Props = ComponentProps<typeof CanvasStitchLayer>
function scene(changes: Partial<Props> = {}) {
  return createElement('svg', null, createElement(CanvasStitchLayer, {
    renderableStitchHoles: holes.slice(),
    selectedStitchHoleId: null,
    showStitchSequenceLabels: false,
    onStitchHolePointerDown: vi.fn(),
    renderableSimulatedSegments: [],
    stitchSimulatorSettings: null,
    renderableTerminalHole: null,
    renderablePersistedTerminalHoles: [],
    holeColorById: { 'hole-1': '#112233' },
    viewportScale: 1,
    ...changes,
  }))
}

let view: ReturnType<typeof renderForTest> | null = null
afterEach(() => {
  cleanupRender(view)
  view = null
  vi.clearAllMocks()
})

describe('stitch marks on the canvas', () => {
  it('reuses equal visible lists and keeps the current pointer callback', () => {
    const previous = vi.fn()
    view = renderForTest(scene({ onStitchHolePointerDown: previous }))
    expect(createStitchHolePrimitive).toHaveBeenCalledTimes(3)
    const current = vi.fn()
    view.rerender(scene({ viewportScale: 1.25, onStitchHolePointerDown: current }))
    const dot = view.container.querySelector('.stitch-hole-dot')!
    dot.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(previous).not.toHaveBeenCalled()
    expect(current).toHaveBeenCalledWith(expect.anything(), 'hole-0')
    expect(createStitchHolePrimitive).toHaveBeenCalledTimes(3)
  })

  it('updates selection, colour, geometry and culling without redrawing every hole', () => {
    view = renderForTest(scene())
    vi.clearAllMocks()
    view.rerender(scene({ selectedStitchHoleId: 'hole-1' }))
    const line = view.container.querySelector<SVGLineElement>('[data-stitch-hole-id="hole-1"]')!
    expect(line.classList.contains('stitch-hole-slit-selected')).toBe(true)
    expect(line.style.getPropertyValue('stroke')).toBe('')
    expect(createStitchHolePrimitive).toHaveBeenCalledTimes(1)
    const selection = { renderableStitchHoles: holes, selectedStitchHoleId: 'hole-2' }
    view.rerender(scene(selection))
    expect(line.classList.contains('stitch-hole-slit-selected')).toBe(false)
    expect(line.style.getPropertyValue('stroke')).toBeTruthy()
    expect(createStitchHolePrimitive).toHaveBeenCalledTimes(3)
    const oldStroke = line.style.getPropertyValue('stroke')
    view.rerender(scene({ ...selection, holeColorById: { 'hole-1': '#ff0000' } }))
    expect(line.style.getPropertyValue('stroke')).not.toBe(oldStroke)
    const moved = { ...holes[0], point: { x: 4, y: 2 } }
    view.rerender(scene({ renderableStitchHoles: [holes[2], moved] }))
    expect(view.container.contains(line)).toBe(false)
    expect(view.container.querySelector('.stitch-hole-dot')?.getAttribute('cx')).toBe('4')
    expect(view.container.querySelector('.canvas-stitch-holes > *')?.tagName.toLowerCase()).toBe('polygon')
  })

  it('shows sequence numbers at the zoom boundary and breaks the path at gaps', () => {
    view = renderForTest(scene({ showStitchSequenceLabels: true, viewportScale: 0.54 }))
    const label = () => view!.container.querySelector('.stitch-hole-sequence-label')
    const path = () => view!.container.querySelector('.stitch-thread-line')
    expect(label()).toBeNull()
    expect(path()?.getAttribute('d')).toBe('M0,20L10,20M10,20L20,20')
    view.rerender(scene({ showStitchSequenceLabels: true, viewportScale: 0.55 }))
    expect(label()?.textContent).toBe('1')
    view.rerender(scene({ showStitchSequenceLabels: true, renderableStitchHoles: [holes[0], holes[2]] }))
    expect(path()).toBeNull()
    view.rerender(scene({ showStitchSequenceLabels: false }))
    expect(label()).toBeNull()
  })
})
