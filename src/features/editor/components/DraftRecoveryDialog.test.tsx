import { createElement } from 'react'
import { afterEach, expect, it } from 'vitest'
import { cleanupRender, renderForTest } from '../../../test/render'
import type { DraftRecoveryDialogProps } from '../hooks/useDraftRecovery'
import { DraftRecoveryDialog } from './DraftRecoveryDialog'

let rendered: ReturnType<typeof renderForTest> | null = null
afterEach(() => { cleanupRender(rendered); rendered = null; document.body.innerHTML = '' })

const nothing = () => undefined
const props = {
  loading: true, draft: undefined, drafts: [], selected: 0, onSelect: nothing, error: '', busy: false, failure: '',
  canDismissFailure: false, onRetry: nothing, explicitTransfer: false, onRecover: nothing, onDiscard: nothing,
  onDownloadDraft: nothing, onDownloadCurrent: nothing, onDismissFailure: nothing,
} as unknown as DraftRecoveryDialogProps

it('leaves the keyboard alone while saved drafts are being checked', () => {
  const field = document.body.appendChild(document.createElement('input'))
  field.focus()
  rendered = renderForTest(createElement(DraftRecoveryDialog, props))
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(document.activeElement).toBe(field)
  expect(document.querySelector('[role="status"]')?.textContent).toContain('Checking saved drafts')
})

it('asks in a window once a draft is found', () => {
  const draft = { key: 'a', snapshot: { savedAt: 1, serializedDoc: '{}', reason: 'autosave' } }
  rendered = renderForTest(createElement(DraftRecoveryDialog, { ...props, loading: false, draft, drafts: [draft] } as unknown as DraftRecoveryDialogProps))
  expect(document.querySelector('[role="dialog"]')).not.toBeNull()
})
