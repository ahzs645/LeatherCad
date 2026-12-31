import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanupRender, click, getByText, renderForTest } from '../../../test/render'
import { createDefaultLineTypes, CUT_LINE_TYPE_ID } from '../cad/line-types'
import { downloadFile } from '../editor-utils'
import { layOutCuttingList, type SheetPages } from '../preview/cutting-list-document'
import { CuttingListModal } from './CuttingListModal'

const corners = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 40 }, { x: 0, y: 40 }]
const panel = {
  id: 'panel', name: 'Panel', boundaryShapeId: '0', internalShapeIds: [], quantity: 1,
  onFold: false, mirrorPair: false, includeInLayout: true, layerId: 'front',
}
const drawing = {
  shapes: corners.map((start, i) => ({
    id: String(i), type: 'line', layerId: 'front', lineTypeId: CUT_LINE_TYPE_ID, start, end: corners[(i + 1) % corners.length],
  })),
  patternPieces: [panel], lineTypes: createDefaultLineTypes(), thicknessMm: 1.2, documentName: 'Wallet',
  foldLines: [], stitchHoles: [], hardwareMarkers: [], seamConnections: [], faceJoins: [],
}

vi.mock('../state/providers/EditorDocumentStateProvider', () => ({ useEditorDocumentSelector: () => drawing }))
vi.mock('../state/providers/EditorPanelStateProvider', () => ({ useEditorPanelSelector: () => 'a4' }))
vi.mock('../state/providers/EditorUIStateProvider', () => ({ useEditorUISelector: () => 'mm' }))
vi.mock('../editor-utils', async (original) => ({ ...await original<typeof import('../editor-utils')>(), downloadFile: vi.fn() }))
vi.mock('../preview/cutting-list-document', () => ({ layOutCuttingList: vi.fn() }))
vi.mock('../preview/instructions-document', () => ({ layOutInstructions: vi.fn() }))

const layout = vi.mocked(layOutCuttingList)
const saved = () => vi.mocked(downloadFile).mock.calls.map(([name]) => name)
const modal = () => <CuttingListModal sheet="list" onClose={() => {}} />
const pages = (name: string): SheetPages => ({
  name, pages: ['<svg/>'], pageText: [name], pageSizes: [{ widthPt: 600, heightPt: 800 }], missing: [],
  pdf: () => new Uint8Array(1), word: async () => new Uint8Array(1),
})
const advance = async (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
const press = (name: string) => click(getByText(document.body, 'button', name))

let view: ReturnType<typeof renderForTest> | null = null
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  drawing.patternPieces = [panel]
})
afterEach(() => {
  cleanupRender(view)
  view = null
  vi.useRealTimers()
  vi.resetAllMocks()
})

it('shares the unfinished preview with both downloads', async () => {
  let finish!: (page: SheetPages) => void
  layout.mockReturnValue(new Promise((resolve) => { finish = resolve }))
  view = renderForTest(modal())
  await advance(0)
  expect(layout).toHaveBeenCalledTimes(1)
  press('Save PDF')
  press('Save for Word')
  await advance(0)
  expect(layout).toHaveBeenCalledTimes(1)
  await act(async () => { finish(pages('Wallet')) })
  expect(saved()).toEqual(['Wallet.pdf', 'Wallet.docx'])
})

it('saves the updated drawing immediately and reuses it when the delayed preview runs', async () => {
  layout.mockResolvedValueOnce(pages('Before')).mockResolvedValue(pages('After'))
  view = renderForTest(modal())
  await advance(0)
  drawing.patternPieces = [{ ...panel, name: 'Changed' }]
  view.rerender(modal())
  press('Save PDF')
  await advance(0)
  expect(saved()).toEqual(['After.pdf'])
  await advance(250)
  expect(layout).toHaveBeenCalledTimes(2)
  expect(view.container.querySelector('img')?.alt).toContain('After')
})

it('retries a failed layout on the next request', async () => {
  layout.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(pages('Retry'))
  view = renderForTest(modal())
  await advance(0)
  expect(view.container.querySelector('[role="alert"]')).not.toBeNull()
  press('Save PDF')
  await advance(0)
  expect(saved()).toEqual(['Retry.pdf'])
  expect(view.container.querySelector('img')?.alt).toContain('Retry')
  expect(view.container.querySelector('[aria-busy]')?.getAttribute('aria-busy')).toBe('false')
  expect(layout).toHaveBeenCalledTimes(2)
})

it('does not replace the new preview if the previous drawing finishes late', async () => {
  let finish!: (page: SheetPages) => void
  layout.mockReturnValueOnce(new Promise((resolve) => { finish = resolve })).mockResolvedValue(pages('New'))
  view = renderForTest(modal())
  await advance(0)
  drawing.patternPieces = [{ ...panel, quantity: 2 }]
  view.rerender(modal())
  await advance(0)
  expect(view.container.querySelector('img')?.alt).toContain('New')
  await act(async () => { finish(pages('Old')) })
  expect(view.container.querySelector('img')?.alt).toContain('New')
})
