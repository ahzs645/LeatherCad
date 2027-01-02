import { createElement, useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanupRender, click, renderForTest } from '../../../test/render'
import type { DockLayoutState } from './workbench-types'
import { clampDockLayoutState, useWorkbenchShellState } from './useWorkbenchShellState'

const STORAGE_KEY = 'leathercad.workbench.layout.v1'

describe('clampDockLayoutState', () => {
  it('shrinks dock widths to preserve the minimum main workspace', () => {
    expect(
      clampDockLayoutState(
        {
          browserWidth: 360,
          inspectorWidth: 420,
          peekWidth: 420,
          splitWidth: null,
          activeInspectorTab: 'inspect',
          inspectorOpen: true,
        },
        1200,
        true,
      ),
    ).toEqual({
      browserWidth: 220,
      inspectorWidth: 300,
      peekWidth: 300,
      splitWidth: null,
      activeInspectorTab: 'inspect',
      inspectorOpen: true,
    })
  })

  it('does not reserve inspector width when the inspector is collapsed', () => {
    expect(
      clampDockLayoutState(
        {
          browserWidth: 360,
          inspectorWidth: 420,
          peekWidth: 420,
          splitWidth: null,
          activeInspectorTab: 'inspect',
          inspectorOpen: false,
        },
        1200,
        true,
      ),
    ).toEqual({
      browserWidth: 318,
      inspectorWidth: 420,
      peekWidth: 300,
      splitWidth: null,
      activeInspectorTab: 'inspect',
      inspectorOpen: false,
    })
  })
})

describe('useWorkbenchShellState', () => {
  const OriginalResizeObserver = globalThis.ResizeObserver
  const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
  const storage = new Map<string, string>()
  let lastRender: ReturnType<typeof renderForTest> | null = null

  /** Wider than 1100 px, where the panels stand beside the drawing. */
  let wide = true

  beforeEach(() => {
    storage.clear()
    wide = true
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ matches: !wide, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList)
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
          storage.set(key, value)
        },
        removeItem: (key: string) => {
          storage.delete(key)
        },
        clear: () => {
          storage.clear()
        },
      },
    })
    globalThis.ResizeObserver = class ResizeObserver {
      private readonly callback: ResizeObserverCallback

      constructor(callback: ResizeObserverCallback) {
        this.callback = callback
      }

      observe(target: Element) {
        this.callback(
          [
            {
              target,
              contentRect: {
                width: 1600,
                height: 900,
                x: 0,
                y: 0,
                top: 0,
                left: 0,
                right: 1600,
                bottom: 900,
                toJSON() {
                  return {}
                },
              },
            } as ResizeObserverEntry,
          ],
          this,
        )
      }

      unobserve() {}

      disconnect() {}
    }
  })

  afterEach(() => {
    vi.restoreAllMocks()
    cleanupRender(lastRender)
    lastRender = null
    globalThis.ResizeObserver = OriginalResizeObserver
    if (originalLocalStorageDescriptor) {
      Object.defineProperty(window, 'localStorage', originalLocalStorageDescriptor)
    }
    storage.clear()
  })

  const readStoredLayout = (): Partial<DockLayoutState> => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return {}
    }

    const parsed: unknown = JSON.parse(raw)
    return typeof parsed === 'object' && parsed !== null ? (parsed) : {}
  }

  it('persists the active inspector tab and clamped dock layout', () => {
    function Harness() {
      const { shellRef, setActiveInspectorTab } = useWorkbenchShellState({
        enabled: true,
        secondaryPreviewMode: '3d-peek',
      })

      useEffect(() => {
        setActiveInspectorTab('piece')
      }, [setActiveInspectorTab])

      return createElement('main', { ref: shellRef, 'data-testid': 'shell-harness' })
    }

    lastRender = renderForTest(createElement(Harness))

    const stored = readStoredLayout()
    expect(stored.activeInspectorTab).toBe('piece')
    expect(stored.inspectorOpen).toBe(true)
    expect(stored.browserWidth).toBe(260)
    expect(stored.inspectorWidth).toBe(340)
    expect(stored.peekWidth).toBe(360)
  })

  it('exposes an imperative setter for inspector tabs', () => {
    function Harness() {
      const shell = useWorkbenchShellState({
        enabled: true,
        secondaryPreviewMode: '3d-peek',
      })

      return createElement(
        'div',
        null,
        createElement('main', { ref: shell.shellRef }),
        createElement(
          'button',
          {
            type: 'button',
            onClick: () => shell.setActiveInspectorTab('document'),
          },
          'Activate Document Tab',
        ),
      )
    }

    lastRender = renderForTest(createElement(Harness))
    click(lastRender.container.querySelector('button'))

    const stored = readStoredLayout()
    expect(stored.activeInspectorTab).toBe('document')
    expect(stored.inspectorOpen).toBe(true)
  })

  it('starts with the inspector closed where it would lie over the drawing', () => {
    wide = false
    function Harness() {
      const shell = useWorkbenchShellState({ enabled: true, secondaryPreviewMode: '3d-peek' })
      return createElement('main', { ref: shell.shellRef, 'data-open': String(shell.effectiveLayout.inspectorOpen) })
    }
    lastRender = renderForTest(createElement(Harness))
    expect(lastRender.container.querySelector('main')!.dataset.open).toBe('false')
  })

  it('persists inspector open and closed state', () => {
    function Harness() {
      const shell = useWorkbenchShellState({
        enabled: true,
        secondaryPreviewMode: '3d-peek',
      })

      return createElement(
        'div',
        null,
        createElement('main', { ref: shell.shellRef }),
        createElement(
          'button',
          {
            type: 'button',
            onClick: shell.toggleInspector,
          },
          'Toggle Inspector',
        ),
      )
    }

    lastRender = renderForTest(createElement(Harness))
    click(lastRender.container.querySelector('button'))

    expect(readStoredLayout().inspectorOpen).toBe(false)
  })
})
