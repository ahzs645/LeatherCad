import { act, createElement, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../test/render'
import { EditorStateProviders } from '../state/providers/EditorStateProviders'
import { useExportActions } from './useExportActions'
import { downloadFile } from '../editor-utils'
import type { AnnotationLabel } from '../editor-types'
import type { DocumentTransferReview } from '../components/DocumentTransferReviewModal'
import { HARDWARE_PART_DEFAULTS } from '../ops/hardware-parts'
import type { FoldLine, HardwareMarker, LineShape, LineType, StitchHole } from '../cad/cad-types'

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
      shapes: [line], foldLines: [], stitchHoles: [], lineTypes: [lineType], lineTypesById: { cut: lineType }, patternPiecesById: {}, lineTypeStylesById: { cut: 'solid' }, sketchGroupsById: {}, selectedShapeIdSet: new Set(), visibleLayerIdSet: new Set(['layer']), showAnnotations: false, annotationLabels: [], pieceGrainlineSegments: [], pieceNotchLines: [], piecePlacementGuides: [], exportUnit: 'mm', ...overrides,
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

describe('folds and labels in DXF and PDF', () => {
  const fold = { id: 'f', name: 'Fold', start: { x: 10, y: 0 }, end: { x: 10, y: 10 }, angleDeg: 0, maxAngleDeg: 180 } as FoldLine
  const label = { id: 'l', pieceId: 'p', text: 'Card slot', point: { x: 10, y: 5 }, rotationDeg: 0, fontSizeMm: 2 } as AnnotationLabel
  const run = async (name: 'handleExportDxf' | 'handleExportPdf') => {
    const api = setup({ foldLines: [fold], showAnnotations: true, annotationLabels: [label] })
    act(() => api.getActions()[name]())
    if (name === 'handleExportDxf') {
      await vi.waitFor(() => expect(api.getReview()).toBeDefined())
      act(() => api.getReview()?.onApply())
    }
    await vi.waitFor(() => expect(downloadFile).toHaveBeenCalled())
    return vi.mocked(downloadFile).mock.lastCall?.[1] as string
  }

  it('writes the fold as a dashed line and the label as text, not a line across the leather', async () => {
    const dxf = await run('handleExportDxf')
    expect(dxf.match(/\nLINE\n/g)).toHaveLength(2)
    expect(dxf).toContain('DASHED')
    expect(dxf).toMatch(/\nTEXT\n[\s\S]*\n1\nCard slot\n/)
  })

  it('puts folds, labels, holes and cuts on layers named after the job', async () => {
    const hole = { id: 'h', shapeId: 'line', point: { x: 4, y: 2 }, angleDeg: 0, holeType: 'round', sequence: 0 } as StitchHole
    const rivet = { id: 'r', layerId: 'layer', point: { x: 8, y: 2 }, kind: 'rivet', label: 'Rivet', holeDiameterMm: 3, spacingMm: 0, visible: true } as HardwareMarker
    const api = setup({ foldLines: [fold], showAnnotations: true, annotationLabels: [label], stitchHoles: [hole], hardwareMarkers: [rivet, { ...rivet, id: 'off', visible: false }], layers: [{ id: 'layer', name: 'Front', visible: true, locked: false }] })
    act(() => api.getActions().handleExportDxf())
    await vi.waitFor(() => expect(api.getReview()).toBeDefined())
    act(() => api.getReview()?.onApply())
    const dxf = vi.mocked(downloadFile).mock.lastCall?.[1] as string
    const layers = [...dxf.slice(dxf.indexOf('ENTITIES')).matchAll(/\n0\n([A-Z]+)\n(?:5\n\S+\n)?(?:100\n\S+\n)*8\n(\S+)/g)].map((match) => `${match[1]} ${match[2]}`)
    expect(layers.sort()).toEqual(['CIRCLE HOLES', 'CIRCLE HOLES', 'LINE CUTS', 'LINE FOLDS', 'TEXT LABELS'])
    for (const name of ['HOLES', 'CUTS', 'FOLDS', 'LABELS']) expect(dxf.slice(0, dxf.indexOf('ENTITIES'))).toContain(`\nLAYER\n2\n${name}\n`)
  })

  const clasp = { id: 'c', layerId: 'layer', point: { x: 60, y: 40 }, kind: 'clasp', label: 'Clasp', holeDiameterMm: 0, spacingMm: 0, visible: true, ...HARDWARE_PART_DEFAULTS.clasp } as HardwareMarker
  const layer = { id: 'layer', name: 'Front', visible: true, locked: false }

  it('cuts the window and slits of a clasp, and only marks its plate and a magnet', async () => {
    const magnet = { ...clasp, id: 'm', kind: 'magnet', ...HARDWARE_PART_DEFAULTS.magnet } as HardwareMarker
    const api = setup({ shapes: [], hardwareMarkers: [clasp, magnet], layers: [layer] })
    act(() => api.getActions().handleExportDxf())
    await vi.waitFor(() => expect(api.getReview() ?? vi.mocked(downloadFile).mock.lastCall).toBeDefined())
    act(() => api.getReview()?.onApply())
    const dxf = vi.mocked(downloadFile).mock.lastCall?.[1] as string
    const layers = [...dxf.slice(dxf.indexOf('ENTITIES')).matchAll(/\n0\n([A-Z]+)\n(?:5\n\S+\n)?(?:100\n\S+\n)*8\n(\S+)/g)].map((match) => `${match[1]} ${match[2]}`)
    const count = (wanted: string) => layers.filter((entry) => entry === wanted).length
    expect({ slits: count('LINE HOLES'), windowEnds: count('ARC HOLES'), plate: count('ARC MARKS'), magnet: count('CIRCLE MARKS'), cutMagnet: count('CIRCLE HOLES') })
      .toEqual({ slits: 6, windowEnds: 2, plate: 2, magnet: 1, cutMagnet: 0 })
  })

  it('gives the cutter the window as one closed path among the holes', () => {
    const api = setup({ shapes: [], hardwareMarkers: [{ ...clasp, rotationDeg: 30 }], layers: [layer] })
    act(() => api.getActions().handleExportLaserSvg())
    const root = new DOMParser().parseFromString(vi.mocked(downloadFile).mock.lastCall?.[1] as string, 'image/svg+xml')
    const drawn = (id: string) => [...root.querySelectorAll(`#${id} path, #${id} line`)].map((node) => node.getAttribute('d') ?? 'line')
    expect(drawn('Holes')).toHaveLength(5)
    expect(drawn('Holes').filter((path) => /z\s*$/i.test(path))).toHaveLength(1)
    expect(drawn('Marks')).toHaveLength(1)
  })

  it('does the same in PDF', async () => {
    const pdf = await run('handleExportPdf')
    expect(pdf).toContain('(Card slot) Tj')
    expect(pdf.match(/^S$/gm)).toHaveLength(2)
    expect(pdf).toContain('0.863 0.149 0.149 RG')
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

  it('leaves out holes on hidden layers and keeps them on every kind of visible line', () => {
    const holes = [hole('a', 'hidden', {}), hole('b', 'edge', {}), hole('c', 'seam', {})]
    expect(exported(holes).querySelectorAll('[data-type="stitch-hole"]')).toHaveLength(2)
    expect(exported(holes.slice(0, 1)).querySelectorAll('[data-type="stitch-hole"]')).toHaveLength(0)
  })

  it('states a physical size in millimetres that matches the viewBox', () => {
    const root = exported([hole('round', 'seam', { diameterMm: 2 })])
    const [, , width, height] = root.getAttribute('viewBox')!.split(' ')
    expect(root.getAttribute('width')).toBe(`${width}mm`)
    expect(root.getAttribute('height')).toBe(`${height}mm`)
  })
})
