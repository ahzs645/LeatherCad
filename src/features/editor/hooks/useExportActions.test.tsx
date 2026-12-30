import { act, createElement, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../test/render'
import { EditorStateProviders } from '../state/providers/EditorStateProviders'
import { useExportActions } from './useExportActions'
import { downloadFile } from '../editor-utils'
import type { DocumentTransferReview } from '../components/DocumentTransferReviewModal'
import type { LineShape, LineType, StitchHole } from '../cad/cad-types'

vi.mock('../editor-utils', async importOriginal => ({ ...await importOriginal<typeof import('../editor-utils')>(), downloadFile: vi.fn() }))
let rendered: ReturnType<typeof renderForTest> | null = null
afterEach(() => { cleanupRender(rendered); rendered = null; vi.clearAllMocks() })

function setup(overrides: Partial<Parameters<typeof useExportActions>[0]> = {}) {
  let actions!: ReturnType<typeof useExportActions>, review: DocumentTransferReview | undefined
  let changeSession!: (value: number) => void
  const line: LineShape = { id: 'line', type: 'line', layerId: 'layer', lineTypeId: 'cut', start: { x: 0, y: 0 }, end: { x: 20, y: 10 }, opacity: 0.4 }
  const lineType: LineType = { id: 'cut', name: 'Cut', color: '#111111', role: 'cut', style: 'solid', visible: true }
  function Harness() {
    const [session, setSession] = useState(0)
    changeSession = setSession
    actions = useExportActions({ documentSessionKey: session, onReviewExport: value => { review = value },
      shapes: [line], foldLines: [], stitchHoles: [], lineTypes: [lineType], lineTypesById: { cut: lineType }, patternPiecesById: {}, lineTypeStylesById: { cut: 'solid' }, sketchGroupsById: {}, selectedShapeIdSet: new Set(), visibleLayerIdSet: new Set(['layer']), showAnnotations: false, annotationLabels: [], pieceGrainlineSegments: [], pieceNotchLines: [], piecePlacementGuides: [], stitchAlwaysShapeIdSet: new Set(), exportUnit: 'mm', ...overrides,
    })
    return null
  }
  rendered = renderForTest(createElement(EditorStateProviders, null, createElement(Harness)))
  return { getActions: () => actions, getReview: () => review, changeSession: (value: number) => changeSession(value) }
}

describe('DXF loss review', () => {
  it('shows real encoder losses before downloading and requires the explicit action', async () => {
    const api = setup()
    act(() => api.getActions().handleExportDxf())
    await vi.waitFor(() => expect(api.getReview()).toBeDefined())
    expect(downloadFile).not.toHaveBeenCalled()
    expect(api.getReview()?.warnings.join(' ')).toMatch(/opacity/i)
    act(() => api.getReview()?.onApply())
    expect(downloadFile).toHaveBeenCalledWith('leathercraft-export.dxf', expect.stringContaining('ENTITIES'), 'application/dxf')
  })

  it('rejects a previous document export when the document is replaced during review', async () => {
    const api = setup()
    act(() => api.getActions().handleExportDxf())
    await vi.waitFor(() => expect(api.getReview()).toBeDefined())
    const previous = api.getReview()
    act(() => api.changeSession(1))
    act(() => previous?.onApply())
    expect(downloadFile).not.toHaveBeenCalled()
  })
})

describe('laser SVG', () => {
  const cut: LineType = { id: 'cut', name: 'Cut', color: '#111111', role: 'cut', style: 'solid', visible: true }
  const stitch: LineType = { id: 'stitch', name: 'Stitch', color: '#22aa22', role: 'stitch', style: 'dashed', visible: true }
  const line = (id: string, lineTypeId: string, y: number, layerId = 'layer'): LineShape =>
    ({ id, type: 'line', layerId, lineTypeId, start: { x: 0, y }, end: { x: 40, y } })
  const hole = (id: string, shapeId: string, extra: Partial<StitchHole>): StitchHole =>
    ({ id, shapeId, point: { x: 40, y: 20 }, angleDeg: 0, holeType: 'round', sequence: 0, ...extra })
  const exported = (stitchHoles: StitchHole[], extra: Partial<Parameters<typeof useExportActions>[0]> = {}) => {
    const api = setup({
      shapes: [line('edge', 'cut', 0), line('seam', 'stitch', 20), line('hidden', 'stitch', 10, 'hidden-layer')],
      lineTypes: [cut, stitch], lineTypesById: { cut, stitch }, lineTypeStylesById: { cut: 'solid', stitch: 'dashed' }, stitchHoles, ...extra,
    })
    act(() => api.getActions().handleExportLaserSvg())
    const svg = vi.mocked(downloadFile).mock.lastCall?.[1] as string
    return new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
  }

  it('cuts round, slit and diamond stitch holes as unfilled outlines', () => {
    const root = exported([
      hole('round', 'seam', { diameterMm: 2 }),
      hole('slit', 'seam', { holeType: 'slit', heightMm: 3 }),
      hole('diamond', 'seam', { renderShape: 'diamond', widthMm: 1, heightMm: 3 }),
    ])
    const holes = [...root.querySelectorAll('[data-type="stitch-hole"]')]
    expect(holes.map((entry) => entry.tagName)).toEqual(['circle', 'line', 'polygon'])
    expect(holes.every((entry) => entry.getAttribute('fill') === 'none')).toBe(true)
    expect(holes[0].getAttribute('r')).toBe('1')
  })

  it('leaves out holes on hidden layers and on lines that do not show them', () => {
    const holes = [hole('a', 'hidden', {}), hole('b', 'edge', {}), hole('c', 'seam', {})]
    expect(exported(holes).querySelectorAll('[data-type="stitch-hole"]')).toHaveLength(1)
    expect(exported(holes, { stitchAlwaysShapeIdSet: new Set(['edge']) }).querySelectorAll('[data-type="stitch-hole"]')).toHaveLength(2)
  })

  it('states a physical size in millimetres that matches the viewBox', () => {
    const root = exported([hole('round', 'seam', { diameterMm: 2 })])
    const [, , width, height] = root.getAttribute('viewBox')!.split(' ')
    expect(root.getAttribute('width')).toBe(`${width}mm`)
    expect(root.getAttribute('height')).toBe(`${height}mm`)
  })
})
