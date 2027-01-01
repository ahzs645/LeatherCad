import { act, useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../../test/render'
import type { PanState } from './canvas-interaction-types'
import { useCanvasPanAndZoom } from './useCanvasPanAndZoom'

vi.mock('../../ops/interface-preferences', () => ({
  useInterfacePreferences: () => ({ wheelMode: 'auto', trackpadSensitivity: 1 }),
}))

function Scene({ mobile, rotate }: { mobile: boolean; rotate?: (angle: number) => void }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const panRef = useRef<PanState | null>(null)
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 })
  const pan = useCanvasPanAndZoom({
    svgRef, panRef, viewport, setViewport, onWheelRotateSelection: rotate,
  })
  return (
    <svg key={mobile ? 'mobile' : 'desktop'} ref={pan.attachCanvas} data-dense-stitches=""
      data-x={viewport.x} data-y={viewport.y} data-scale={viewport.scale}
      onPointerDown={e => pan.beginPan(e.clientX, e.clientY, e.pointerId)}
      onPointerMove={e => pan.handlePanPointerMove(e.clientX, e.clientY, e.pointerId)}
      onPointerUp={e => pan.handlePanPointerUp(e.pointerId, { x: e.clientX, y: e.clientY })} />
  )
}

let view: ReturnType<typeof renderForTest> | null = null
afterEach(() => {
  cleanupRender(view)
  view = null
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function pointer(svg: SVGSVGElement, type: string, clientX = type === 'pointerdown' ? 2 : 12, clientY = 0) {
  act(() => {
    svg.dispatchEvent(new PointerEvent(type, { pointerId: 8, clientX, clientY, bubbles: true }))
  })
}

function wheel(svg: SVGSVGElement, deltaX: number, deltaY: number, ctrlKey = false) {
  const event = Object.assign(
    new MouseEvent('wheel', { clientX: 110, clientY: 40, ctrlKey, cancelable: true }),
    { deltaX, deltaY, deltaMode: 0 },
  )
  act(() => { svg.dispatchEvent(event) })
}

describe('canvas input listeners', () => {
  it('drops the old pan and handles lost capture on the replacement canvas', () => {
    view = renderForTest(<Scene mobile={false} />)
    const old = view.container.querySelector('svg')!
    pointer(old, 'pointerdown')
    pointer(old, 'pointermove')
    expect(old.hasAttribute('data-panning')).toBe(true)

    view.rerender(<Scene mobile />)
    const current = view.container.querySelector('svg')!
    expect(current).not.toBe(old)
    pointer(current, 'pointermove')
    expect(current.hasAttribute('data-panning')).toBe(false)
    pointer(current, 'pointerdown')
    pointer(current, 'pointermove')
    expect(current.hasAttribute('data-panning')).toBe(true)
    pointer(current, 'lostpointercapture')
    expect(current.hasAttribute('data-panning')).toBe(false)
  })

  it('keeps the wheel listener and uses the current selection callback', () => {
    const before = vi.fn()
    const after = vi.fn()
    view = renderForTest(<Scene mobile={false} rotate={before} />)
    const svg = view.container.querySelector('svg')!
    const removed = vi.spyOn(svg, 'removeEventListener')
    view.rerender(<Scene mobile={false} rotate={after} />)
    const wheel = Object.assign(new MouseEvent('wheel', { shiftKey: true, cancelable: true }), { deltaX: 0, deltaY: -80 })
    act(() => { svg.dispatchEvent(wheel) })
    expect(before).not.toHaveBeenCalled()
    expect(after).toHaveBeenCalledWith(1)
    expect(removed.mock.calls.filter(([type]) => type === 'wheel')).toHaveLength(0)
  })

  it('keeps the wheel anchor when a stationary pan button is released', () => {
    view = renderForTest(<Scene mobile={false} />)
    const svg = view.container.querySelector('svg')!
    pointer(svg, 'pointerdown')
    pointer(svg, 'pointermove')
    wheel(svg, 0, -100)
    pointer(svg, 'pointerup')
    expect(Number(svg.dataset.scale)).toBeCloseTo(Math.exp(0.2))
    expect(Number(svg.dataset.x)).toBeCloseTo(110 - 100 * Math.exp(0.2))
    expect(Number(svg.dataset.y)).toBeCloseTo(40 - 40 * Math.exp(0.2))
  })

  it('composes queued wheel, pinch, trackpad and final pointer samples in order', () => {
    view = renderForTest(<Scene mobile={false} />)
    const svg = view.container.querySelector('svg')!
    act(() => {
      pointer(svg, 'pointerdown')
      pointer(svg, 'pointermove')
      wheel(svg, 0, -100)
      wheel(svg, 0, -10, true)
      wheel(svg, 4, 2)
      pointer(svg, 'pointermove', 15, 3)
      pointer(svg, 'pointerup', 19, 8)
    })
    // From the last wheel sample the button travels a further 7 × 8 pixels.
    expect(Number(svg.dataset.scale)).toBeCloseTo(Math.exp(0.3))
    expect(Number(svg.dataset.x)).toBeCloseTo(110 - 100 * Math.exp(0.3) - 4 + 7)
    expect(Number(svg.dataset.y)).toBeCloseTo(40 - 40 * Math.exp(0.3) - 2 + 8)
  })

  it('cancels a queued release if the page is hidden without a blur', () => {
    const cancel = vi.fn()
    vi.stubGlobal('requestAnimationFrame', () => 0)
    vi.stubGlobal('cancelAnimationFrame', cancel)
    view = renderForTest(<Scene mobile={false} />)
    const svg = view.container.querySelector('svg')!
    pointer(svg, 'pointerdown')
    pointer(svg, 'pointermove')
    pointer(svg, 'pointerup')
    expect(svg.hasAttribute('data-panning')).toBe(true)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(svg.hasAttribute('data-panning')).toBe(false)
    expect(cancel).toHaveBeenCalledWith(0)
  })
})
