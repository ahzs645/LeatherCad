import { act, createElement } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../test/render'
import { useSaveShortcut } from './useSaveShortcut'

let rendered: ReturnType<typeof renderForTest> | null = null
afterEach(() => { cleanupRender(rendered); rendered = null; document.body.innerHTML = '' })

it('saves the drawing on Ctrl or Cmd+S, and leaves an open window alone', () => {
  const save = vi.fn()
  function Harness() { useSaveShortcut(save); return null }
  rendered = renderForTest(createElement(Harness))
  const press = (init: KeyboardEventInit) => {
    const event = new KeyboardEvent('keydown', { key: 's', cancelable: true, ...init })
    act(() => { window.dispatchEvent(event) })
    return event.defaultPrevented
  }
  expect(press({ ctrlKey: true })).toBe(true)
  expect(press({ metaKey: true })).toBe(true)
  expect(save).toHaveBeenCalledTimes(2)
  expect(press({})).toBe(false)
  expect(press({ ctrlKey: true, shiftKey: true })).toBe(false)
  document.body.insertAdjacentHTML('beforeend', '<div aria-modal="true"></div>')
  expect(press({ ctrlKey: true })).toBe(true)
  expect(save).toHaveBeenCalledTimes(2)
})
