import { createElement } from 'react'
import { act } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanupRender, click, renderForTest } from '../../../../test/render'
import type { AssemblyDiagnostic } from '../../assembly/assembly-diagnostics'
import { setAssemblyIssues } from '../../ops/assembly-issues'
import { EditorDocumentStateProvider, useEditorDocumentSelector } from '../../state/providers/EditorDocumentStateProvider'
import { EditorLayerStateProvider } from '../../state/providers/EditorLayerStateProvider'
import { SeamIssueLayer } from './SeamIssueLayer'

const issue = (id: string, x: number): AssemblyDiagnostic => ({
  id,
  code: 'fold.radius_too_small',
  severity: 'warning',
  gate: 'fold-preflight',
  message: `Problem ${id}`,
  entityRefs: [],
  metrics: { minRadiusMm: 3 },
  locations: [{ x, y: 20 }],
  suggestedFixes: [{ action: 'increase-fold-radius', label: 'Increase radius', confidence: 1 }],
  blocking: false,
})

let view: ReturnType<typeof renderForTest> | null = null
const seen: unknown[] = []
function Watch() {
  seen.push(useEditorDocumentSelector((state) => state.foldLines))
  return null
}

afterEach(() => {
  cleanupRender(view)
  view = null
  setAssemblyIssues([])
  seen.length = 0
})

const mount = () => {
  view = renderForTest(createElement(EditorLayerStateProvider, null,
    createElement(EditorDocumentStateProvider, null,
      createElement(SeamIssueLayer, { viewport: { x: 5, y: 7, scale: 2 } }),
      createElement(Watch))))
  return view.container
}

describe('SeamIssueLayer', () => {
  it('stands a pin on the place, one for problems that share it, and writes nothing by showing them', () => {
    const container = mount()
    expect(container.querySelector('.seam-issue')).toBeNull()
    act(() => setAssemblyIssues([issue('a', 10), issue('b', 10), issue('c', 40)]))
    const pins = [...container.querySelectorAll<HTMLElement>('.seam-issue')]
    expect(pins.map((pin) => [pin.style.left, pin.style.top])).toEqual([['25px', '47px'], ['85px', '47px']])
    expect(pins[0].textContent).toBe('2')
    expect(new Set(seen).size).toBe(1)
  })

  it('opens on the message with its fix, and closes once the fix is used', () => {
    const container = mount()
    act(() => setAssemblyIssues([issue('a', 10)]))
    click(container.querySelector('.seam-issue-pin')!)
    const card = container.querySelector('.seam-issue-card')!
    expect(card.textContent).toContain('Problem a')
    click(card.querySelector('button')!)
    expect(container.querySelector('.seam-issue-card')).toBeNull()
    expect(new Set(seen).size).toBe(2)
  })
})
