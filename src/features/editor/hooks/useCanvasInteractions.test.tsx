import { act, createElement, useEffect, useMemo, useRef, useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanupRender, click, renderForTest } from '../../../test/render'
import type { LineType, Shape } from '../cad/cad-types'
import { DEFAULT_SNAP_SETTINGS } from '../editor-constants'
import { EditorPanelStateProvider } from '../state/providers/EditorPanelStateProvider'
import { EditorToolSessionProvider } from '../state/providers/EditorToolSessionProvider'
import { EditorToolStateProvider, useEditorToolSelector } from '../state/providers/EditorToolStateProvider'
import { EditorUIStateProvider } from '../state/providers/EditorUIStateProvider'
import { useCanvasInteractions } from './useCanvasInteractions'
import type { PanState } from './canvas-interactions/canvas-interaction-types'

let lastRender: ReturnType<typeof renderForTest> | null = null

afterEach(() => {
  cleanupRender(lastRender)
  lastRender = null
})

const cutLineType: LineType = {
  id: 'cut',
  name: 'Cut',
  role: 'cut',
  style: 'solid',
  color: '#111827',
  visible: true,
}

const initialLine: Shape = {
  id: 'trim-line',
  type: 'line',
  layerId: 'layer',
  lineTypeId: 'cut',
  start: { x: 0, y: 0 },
  end: { x: 10, y: 0 },
}

const containedLine: Shape = {
  id: 'contained-line',
  type: 'line',
  layerId: 'layer',
  lineTypeId: 'cut',
  start: { x: 0, y: 0 },
  end: { x: 2, y: 0 },
}

const crossingLine: Shape = {
  id: 'crossing-line',
  type: 'line',
  layerId: 'layer',
  lineTypeId: 'cut',
  start: { x: 4, y: 0 },
  end: { x: 8, y: 0 },
}

function dispatchPointer(node: Element, type: string, init: PointerEventInit) {
  const PointerEventCtor = window.PointerEvent ?? window.MouseEvent
  act(() => {
    node.dispatchEvent(
      new PointerEventCtor(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        clientX: 0,
        clientY: 0,
        ...init,
      }),
    )
  })
}

function ToolStateProbe() {
  const state = useEditorToolSelector((toolState) => ({
    cadCommandMode: toolState.cadCommandMode,
    commandPreviewShapes: toolState.commandPreviewShapes,
  }))
  return createElement('output', { 'data-testid': 'tool-state' }, JSON.stringify(state))
}

type HarnessProps = {
  initialShapes?: Shape[]
  initialSelectedShapeIds?: string[]
}

function Harness({
  initialShapes = [initialLine],
  initialSelectedShapeIds = ['trim-line'],
}: HarnessProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const panRef = useRef<PanState | null>(null)
  const [shapes, setShapes] = useState<Shape[]>(initialShapes)
  const [selectedShapeIds, setSelectedShapeIds] = useState<string[]>(initialSelectedShapeIds)
  const shapesById = useMemo(() => Object.fromEntries(shapes.map((shape) => [shape.id, shape])), [shapes])
  const interactions = useCanvasInteractions({
    svgRef,
    panRef,
    viewport: { x: 0, y: 0, scale: 1 },
    activeLayerId: 'layer',
    activeLineTypeId: 'cut',
    activeSketchGroup: null,
    snapSettings: { ...DEFAULT_SNAP_SETTINGS, enabled: false },
    foldLines: [],
    displayShapes: shapes,
    snapShapes: shapes,
    customSnapPoint: null,
    stitchTargetShapes: shapes,
    visibleHardwareMarkers: [],
    lineTypesById: { cut: cutLineType },
    shapesById,
    layers: [{ id: 'layer', name: 'Layer', visible: true, locked: false }],
    stitchHoles: [],
    patternPieces: [],
    pieceNotches: [],
    seamConnections: [],
    hardwareMarkers: [],
    selectedShapeIds,
    selectedStitchHoleId: null,
    selectedHardwareMarkerId: null,
    setViewport: () => undefined,
    setShapes,
    setStitchHoles: () => undefined,
    setSelectedStitchHoleId: () => undefined,
    setPieceNotches: () => undefined,
    setSeamConnections: () => undefined,
    setHardwareMarkers: () => undefined,
    setSelectedHardwareMarkerId: () => undefined,
    setFoldLines: () => undefined,
    setDimensionLines: () => undefined,
    setSelectedShapeIds,
    ensureActiveLayerWritable: () => true,
    ensureActiveLineTypeWritable: () => true,
  })

  useEffect(() => {
    if (!svgRef.current) return
    Object.defineProperty(svgRef.current, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200, x: 0, y: 0, toJSON: () => ({}) }),
    })
  }, [])

  return createElement(
    'div',
    null,
    createElement('button', { type: 'button', onClick: () => interactions.runPrecisionCommand('trim') }, 'Trim'),
    createElement('button', { type: 'button', onClick: () => interactions.runPrecisionCommand('finish') }, 'Finish'),
    createElement('button', { type: 'button', 'data-testid': 'offset', onClick: () => interactions.runPrecisionCommand('offset') }, 'Offset'),
    createElement('button', { type: 'button', 'data-testid': 'corner', onClick: () => interactions.runPrecisionCommand('corner') }, 'Corner'),
    createElement('svg', {
      ref: svgRef,
      'data-testid': 'canvas',
      onPointerDown: interactions.handlePointerDown,
      onPointerMove: interactions.handlePointerMove,
      onPointerUp: interactions.handlePointerUp,
    }),
    createElement('output', { 'data-testid': 'shapes' }, JSON.stringify(shapes)),
    createElement('output', { 'data-testid': 'selected' }, JSON.stringify(selectedShapeIds)),
    createElement('output', { 'data-testid': 'interaction-preview' }, JSON.stringify(interactions.interactionPreview)),
    createElement(ToolStateProbe),
  )
}

function renderHarness(props?: HarnessProps) {
  lastRender = renderForTest(
    createElement(
      EditorUIStateProvider,
      null,
      createElement(
        EditorPanelStateProvider,
        null,
        createElement(
          EditorToolStateProvider,
          null,
          createElement(EditorToolSessionProvider, null, createElement(Harness, props)),
        ),
      ),
    ),
  )
  return lastRender
}

function readJson<T>(container: ParentNode, testId: string): T {
  return JSON.parse(container.querySelector(`[data-testid="${testId}"]`)?.textContent ?? 'null') as T
}

describe('useCanvasInteractions CAD command mode', () => {
  it('previews, commits, and clears a trim command through pointer events', () => {
    const rendered = renderHarness()
    const canvas = rendered.container.querySelector('[data-testid="canvas"]')

    click(rendered.container.querySelector('button'))
    dispatchPointer(canvas!, 'pointermove', { clientX: 6, clientY: 0 })

    const previewState = readJson<{ cadCommandMode: string | null; commandPreviewShapes: Shape[] }>(rendered.container, 'tool-state')
    expect(previewState.cadCommandMode).toBe('trim')
    expect(previewState.commandPreviewShapes).toHaveLength(1)
    if (previewState.commandPreviewShapes[0].type !== 'line') throw new Error('Expected a line trim preview')
    expect(previewState.commandPreviewShapes[0].start.x).toBe(0)
    expect(previewState.commandPreviewShapes[0].end.x).toBe(6)

    dispatchPointer(canvas!, 'pointerdown', { clientX: 6, clientY: 0 })

    const shapes = readJson<Shape[]>(rendered.container, 'shapes')
    const selected = readJson<string[]>(rendered.container, 'selected')
    const committedState = readJson<{ cadCommandMode: string | null; commandPreviewShapes: Shape[] }>(rendered.container, 'tool-state')
    if (shapes[0].type !== 'line') throw new Error('Expected a committed trimmed line')
    expect(shapes[0].start.x).toBe(0)
    expect(shapes[0].end.x).toBe(6)
    expect(selected).toEqual(['trim-line'])
    expect(committedState.cadCommandMode).toBeNull()
    expect(committedState.commandPreviewShapes).toEqual([])

    click(rendered.container.querySelectorAll('button')[1])
    const clearedState = readJson<{ cadCommandMode: string | null; commandPreviewShapes: Shape[] }>(rendered.container, 'tool-state')
    expect(clearedState.cadCommandMode).toBeNull()
    expect(clearedState.commandPreviewShapes).toEqual([])
  })
})

describe('useCanvasInteractions CAD selection box', () => {
  it('selects only fully contained shapes for left-to-right drags', () => {
    const rendered = renderHarness({
      initialShapes: [containedLine, crossingLine],
      initialSelectedShapeIds: [],
    })
    const canvas = rendered.container.querySelector('[data-testid="canvas"]')

    dispatchPointer(canvas!, 'pointerdown', { clientX: -1, clientY: -1 })
    dispatchPointer(canvas!, 'pointermove', { clientX: 3, clientY: 1 })

    const preview = readJson<{ kind: string; mode: string }>(rendered.container, 'interaction-preview')
    expect(preview.kind).toBe('selection-box')
    expect(preview.mode).toBe('contained')

    dispatchPointer(canvas!, 'pointerup', { clientX: 3, clientY: 1 })

    expect(readJson<string[]>(rendered.container, 'selected')).toEqual(['contained-line'])
  })

  it('selects crossing shapes for right-to-left drags', () => {
    const rendered = renderHarness({
      initialShapes: [containedLine, crossingLine],
      initialSelectedShapeIds: [],
    })
    const canvas = rendered.container.querySelector('[data-testid="canvas"]')

    dispatchPointer(canvas!, 'pointerdown', { clientX: 6, clientY: -1 })
    dispatchPointer(canvas!, 'pointermove', { clientX: 1, clientY: 1 })

    const preview = readJson<{ kind: string; mode: string }>(rendered.container, 'interaction-preview')
    expect(preview.kind).toBe('selection-box')
    expect(preview.mode).toBe('crossing')

    dispatchPointer(canvas!, 'pointerup', { clientX: 1, clientY: 1 })

    expect(readJson<string[]>(rendered.container, 'selected')).toEqual(['contained-line', 'crossing-line'])
  })
})

const rectangle = (id: string, x: number, y: number, width: number, height: number): Shape[] => {
  const corners = [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }]
  return corners.map((corner, index) => ({
    id: `${id}${index}`, type: 'line', layerId: 'layer', lineTypeId: 'cut', start: corner, end: corners[(index + 1) % 4],
  }))
}

function canvasClick(canvas: Element, x: number, y: number, init: PointerEventInit = {}) {
  dispatchPointer(canvas, 'pointerdown', { clientX: x, clientY: y, ...init })
  dispatchPointer(canvas, 'pointerup', { clientX: x, clientY: y, ...init })
}

describe('useCanvasInteractions picking', () => {
  const setup = (selected: string[] = []) => {
    const rendered = renderHarness({
      initialShapes: [
        { id: 'far', type: 'line', layerId: 'layer', lineTypeId: 'cut', start: { x: 0, y: 40 }, end: { x: 100, y: 40 } },
        { id: 'near', type: 'line', layerId: 'layer', lineTypeId: 'cut', start: { x: 0, y: 55 }, end: { x: 100, y: 55 } },
      ],
      initialSelectedShapeIds: selected,
    })
    return { rendered, canvas: rendered.container.querySelector('[data-testid="canvas"]')! }
  }
  const selection = (rendered: ReturnType<typeof renderHarness>) => readJson<string[]>(rendered.container, 'selected')

  it('selects a line from 11 px away but not from 13', () => {
    const { rendered, canvas } = setup()
    canvasClick(canvas, 50, 66)
    expect(selection(rendered)).toEqual(['near'])
    canvasClick(canvas, 50, 68)
    expect(selection(rendered)).toEqual([])
  })

  it('takes the nearer of two lines in reach', () => {
    const { rendered, canvas } = setup()
    canvasClick(canvas, 50, 45)
    expect(selection(rendered)).toEqual(['far'])
  })

  it('wants a closer aim when adding, and adding again takes the line back out', () => {
    const { rendered, canvas } = setup(['far'])
    canvasClick(canvas, 50, 65, { shiftKey: true })
    expect(selection(rendered)).toEqual(['far'])
    canvasClick(canvas, 50, 62, { shiftKey: true })
    expect(selection(rendered)).toEqual(['far', 'near'])
    canvasClick(canvas, 50, 62, { shiftKey: true })
    expect(selection(rendered)).toEqual(['far'])
  })

  it('does not move a shape when a click shakes', () => {
    const { rendered, canvas } = setup(['near'])
    dispatchPointer(canvas, 'pointerdown', { clientX: 50, clientY: 56 })
    dispatchPointer(canvas, 'pointermove', { clientX: 52, clientY: 58 })
    dispatchPointer(canvas, 'pointerup', { clientX: 52, clientY: 58 })
    expect(readJson<Shape[]>(rendered.container, 'shapes')[1]).toMatchObject({ start: { x: 0, y: 55 } })
  })

  it('drags a selected line from beside it', () => {
    const { rendered, canvas } = setup(['near'])
    dispatchPointer(canvas, 'pointerdown', { clientX: 50, clientY: 60 })
    dispatchPointer(canvas, 'pointermove', { clientX: 70, clientY: 80 })
    dispatchPointer(canvas, 'pointerup', { clientX: 70, clientY: 80 })
    expect(readJson<Shape[]>(rendered.container, 'shapes')[1]).toMatchObject({ start: { x: 20, y: 75 }, end: { x: 120, y: 75 } })
  })

  it('leaves a sloped line alone when a crossing box only meets its bounding box', () => {
    const rendered = renderHarness({
      initialShapes: [{ id: 'slope', type: 'line', layerId: 'layer', lineTypeId: 'cut', start: { x: 0, y: 0 }, end: { x: 100, y: 100 } }],
      initialSelectedShapeIds: [],
    })
    const canvas = rendered.container.querySelector('[data-testid="canvas"]')!
    dispatchPointer(canvas, 'pointerdown', { clientX: 95, clientY: 5 })
    dispatchPointer(canvas, 'pointermove', { clientX: 70, clientY: 30 })
    dispatchPointer(canvas, 'pointerup', { clientX: 70, clientY: 30 })
    expect(selection(rendered)).toEqual([])
  })
})

describe('useCanvasInteractions offset and corner modes', () => {
  it('insets the outline around the pointer, and stays on for the next one', () => {
    const rendered = renderHarness({ initialShapes: rectangle('r', 20, 20, 100, 60), initialSelectedShapeIds: [] })
    const canvas = rendered.container.querySelector('[data-testid="canvas"]')!
    click(rendered.container.querySelector('[data-testid="offset"]'))
    dispatchPointer(canvas, 'pointermove', { clientX: 70, clientY: 50 })
    expect(readJson<{ commandPreviewShapes: Shape[] }>(rendered.container, 'tool-state').commandPreviewShapes).toHaveLength(4)
    canvasClick(canvas, 70, 50)
    const shapes = readJson<Shape[]>(rendered.container, 'shapes')
    expect(shapes).toHaveLength(8)
    const xs = shapes.slice(4).flatMap((shape) => (shape.type === 'line' ? [shape.start.x, shape.end.x] : []))
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([23, 117])
    expect(readJson<{ cadCommandMode: string }>(rendered.container, 'tool-state').cadCommandMode).toBe('offset')
  })

  it('takes the whole outline from a click on one side, then offsets to the side clicked', () => {
    const rendered = renderHarness({ initialShapes: rectangle('r', 20, 20, 100, 60), initialSelectedShapeIds: [] })
    const canvas = rendered.container.querySelector('[data-testid="canvas"]')!
    click(rendered.container.querySelector('[data-testid="offset"]'))
    canvasClick(canvas, 70, 22)
    expect(readJson<string[]>(rendered.container, 'selected')).toHaveLength(4)
    canvasClick(canvas, 70, 5)
    const xs = readJson<Shape[]>(rendered.container, 'shapes').slice(4).flatMap((shape) => (shape.type === 'line' ? [shape.start.x, shape.end.x] : []))
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([17, 123])
  })

  it('rounds the corner that is clicked', () => {
    const rendered = renderHarness({ initialShapes: rectangle('r', 20, 20, 100, 60), initialSelectedShapeIds: [] })
    const canvas = rendered.container.querySelector('[data-testid="canvas"]')!
    click(rendered.container.querySelector('[data-testid="corner"]'))
    canvasClick(canvas, 123, 83)
    const shapes = readJson<Shape[]>(rendered.container, 'shapes')
    expect(shapes).toHaveLength(5)
    expect(shapes[1]).toMatchObject({ start: { x: 120, y: 20 }, end: { x: 120, y: 75 } })
    expect(shapes[2]).toMatchObject({ start: { x: 115, y: 80 }, end: { x: 20, y: 80 } })
    expect(shapes[4].type).toBe('arc')
  })
})
