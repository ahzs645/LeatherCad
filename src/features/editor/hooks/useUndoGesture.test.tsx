import { act, createElement, useLayoutEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../test/render'
import { EditorHistoryStateProvider, useEditorHistoryRefs } from '../state/providers/EditorHistoryStateProvider'
import { useUndoGesture } from './useUndoGesture'

let rendered: ReturnType<typeof renderForTest> | null = null
afterEach(() => {
  cleanupRender(rendered)
  rendered = null
  vi.useRealTimers()
})

function slider() {
  vi.useFakeTimers()
  const flush = vi.fn()
  let begin!: ReturnType<typeof useUndoGesture>
  let refs!: ReturnType<typeof useEditorHistoryRefs>
  function Slider() {
    const start = useUndoGesture(flush)
    const history = useEditorHistoryRefs()
    useLayoutEffect(() => { begin = start; refs = history }, [start, history])
    return null
  }
  rendered = renderForTest(createElement(EditorHistoryStateProvider, null, createElement(Slider)))
  return { begin, flush, suspended: refs.suspendHistoryCaptureRef }
}

describe('slider undo gesture', () => {
  it('resumes recording if focus leaves the window before release', () => {
    const { begin, flush, suspended } = slider()
    act(() => { begin({ pointerId: 1 }) })
    expect(suspended.current).toBe(true)
    window.dispatchEvent(new Event('blur'))
    vi.runAllTimers()
    expect(suspended.current).toBe(false)
    expect(flush).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))
    vi.runAllTimers()
    expect(flush).toHaveBeenCalledTimes(1)
  })

  it('finishes only the initiating pointer and flushes after release', () => {
    const { begin, flush, suspended } = slider()
    act(() => { begin({ pointerId: 2 }) })
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))
    vi.runAllTimers()
    expect(suspended.current).toBe(true)
    window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 2 }))
    expect(suspended.current).toBe(true)
    vi.runAllTimers()
    expect(suspended.current).toBe(false)
    expect(flush).toHaveBeenCalledTimes(1)
  })

  it('releases a pending gesture if the preview closes mid-drag', () => {
    const { begin, flush, suspended } = slider()
    act(() => { begin({ pointerId: 3 }) })
    rendered!.rerender(createElement(EditorHistoryStateProvider, null, null))
    vi.runAllTimers()
    expect(suspended.current).toBe(false)
    expect(flush).toHaveBeenCalledTimes(1)
  })
})
