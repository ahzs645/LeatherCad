import { createElement } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanupRender, renderForTest } from '../../../test/render'
import { setEditorLocale } from '../ops/locale-store'
import { DocumentTransferReviewModal, type DocumentTransferReview } from './DocumentTransferReviewModal'

let rendered: ReturnType<typeof renderForTest> | null = null
afterEach(() => { cleanupRender(rendered); rendered = null; setEditorLocale('en') })

const review: DocumentTransferReview = {
  fileName: 'Layer.dxf', title: 'Review DXF import', actionLabel: 'Append', shapes: [], onApply: vi.fn(), onClose: vi.fn(),
  summary: [{ label: 'Drawing size', value: 'Empty drawing' }, { label: 'Source scale', value: '25.4 mm / source unit' }, { label: 'Layers', value: 'Empty drawing' }],
  warnings: ['Unsupported HATCH entities were skipped.', 'Zq was odd.'],
}
const facts = () => [...document.querySelectorAll('.fact-list dd, .window-notice li')].map((node) => node.textContent)

it('shows what is said about a file in Japanese, with the names in it as they are', () => {
  setEditorLocale('ja')
  rendered = renderForTest(createElement(DocumentTransferReviewModal, { review }))
  expect(facts()).toEqual(['空の図面', '元の 1 単位あたり 25.4 mm', 'Empty drawing', '対応していない HATCH を除外しました。', 'Zq was odd.'])
})

it('shows it in English as it was written', () => {
  rendered = renderForTest(createElement(DocumentTransferReviewModal, { review }))
  expect(facts()).toEqual([...review.summary.map(({ value }) => value), ...review.warnings])
})
