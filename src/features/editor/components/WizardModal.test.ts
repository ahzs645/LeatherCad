import { act, createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { changeValue, cleanupRender, click, getByText, renderForTest } from '../../../test/render'
import { generateWatchStrap, type WatchStrapParams } from '../ops/wizard-ops'
import { WizardModal } from './WizardModal'

let lastRender: ReturnType<typeof renderForTest> | null = null

afterEach(() => {
  cleanupRender(lastRender)
  lastRender = null
})

describe('WizardModal', () => {
  it('prevents rapid duplicate generation from the Generate button', () => {
    const onGenerate = vi.fn()

    lastRender = renderForTest(
      createElement(WizardModal, {
        open: true,
        onClose: () => undefined,
        onGenerate,
        defaultLayerId: 'layer-1',
        defaultLineTypeId: 'line-1',
      }),
    )

    const generateButton = getByText<HTMLButtonElement>(lastRender.container, 'button', 'Generate')
    click(generateButton)
    click(generateButton)

    expect(onGenerate).toHaveBeenCalledTimes(1)
    expect(generateButton.disabled).toBe(true)
    expect(generateButton.textContent).toBe('Generating…')
  })

  it('submits the rounded watch strap option with the expected tip shape value', () => {
    const onGenerate = vi.fn()

    lastRender = renderForTest(
      createElement(WizardModal, {
        open: true,
        onClose: () => undefined,
        onGenerate,
        defaultLayerId: 'layer-1',
        defaultLineTypeId: 'line-1',
      }),
    )

    const tipShapeSelect = Array.from(lastRender.container.querySelectorAll('select')).at(0) ?? null
    changeValue(tipShapeSelect, 'round')
    click(getByText(lastRender.container, 'button', 'Generate'))

    expect(onGenerate).toHaveBeenCalledWith(
      'watch-strap',
      expect.objectContaining({
        tipShape: 'round',
      }),
    )
  })

  it('follows the wrist until a total length is typed, and again once the wrist changes', () => {
    const generate = (edit: (field: (label: string) => HTMLInputElement) => void) => {
      const onGenerate = vi.fn()
      const rendered = renderForTest(createElement(WizardModal, {
        open: true, onClose: () => undefined, onGenerate, defaultLayerId: 'layer-1', defaultLineTypeId: 'line-1',
      }))
      lastRender = rendered
      const field = (label: string) =>
        Array.from(rendered.container.querySelectorAll('label')).find((entry) => entry.textContent?.includes(label))!.querySelector('input')!
      edit(field)
      const shown = field('Total Length').value
      click(getByText(rendered.container, 'button', 'Generate'))
      const length = generateWatchStrap(onGenerate.mock.calls[0][1] as WatchStrapParams).description.match(/([\d.]+)mm total/)?.[1]
      cleanupRender(rendered)
      lastRender = null
      expect(length).toBe(shown)
      return length
    }

    expect(generate(() => undefined)).toBe('168')
    expect(generate((field) => changeValue(field('Wrist'), '140'))).toBe('138')
    expect(generate((field) => changeValue(field('Total Length'), '190'))).toBe('190')
    expect(generate((field) => { changeValue(field('Total Length'), '190'); changeValue(field('Wrist'), '200') })).toBe('198')
  })

  const openWindow = (onGenerate = vi.fn()) => {
    const rendered = renderForTest(createElement(WizardModal, {
      open: true, onClose: () => undefined, onGenerate, defaultLayerId: 'layer-1', defaultLineTypeId: 'line-1',
    }))
    lastRender = rendered
    const byTestId = <T extends Element>(id: string) => rendered.container.querySelector<T>(`[data-testid="${id}"]`)!
    return { ...rendered, onGenerate, byTestId, field: (key: string) => byTestId<HTMLInputElement>(`generator-${key}`) }
  }

  it('marks a value that cannot be and holds back Generate until it is changed', () => {
    const { container, field, byTestId, onGenerate } = openWindow()
    click(getByText(container, 'button', 'Jigsaw'))
    changeValue(field('tabDepth'), '25')
    expect(field('tabDepth').getAttribute('aria-invalid')).toBe('true')
    expect(field('tabDepth').closest('label')?.textContent).toContain('Use 19.5 or less.')
    expect(byTestId<HTMLButtonElement>('generator-create').disabled).toBe(true)
    changeValue(field('tabDepth'), '')
    expect(field('tabDepth').value).toBe('')
    expect(byTestId<HTMLButtonElement>('generator-create').disabled).toBe(true)
    changeValue(field('tabDepth'), '12')
    click(byTestId('generator-create'))
    expect(onGenerate).toHaveBeenCalledWith('jigsaw', expect.objectContaining({ tabDepth: 12, layerId: 'layer-1' }))
  })

  it('draws the pattern again a moment after typing, with its size', () => {
    vi.useFakeTimers()
    try {
      const { container, field, byTestId } = openWindow()
      click(getByText(container, 'button', 'Jigsaw'))
      click(getByText(container, 'button', 'Standard'))
      act(() => { vi.advanceTimersByTime(100) })
      expect(byTestId('generator-size').textContent).toContain('160.0 × 120.0 mm')
      changeValue(field('columns'), '5')
      expect(byTestId('generator-size').textContent).toContain('160.0')
      act(() => { vi.advanceTimersByTime(100) })
      expect(byTestId('generator-size').textContent).toContain('200.0 × 120.0 mm')
      act(() => { field('columns').focus() })
      expect(container.querySelector('.dimension-label')?.textContent).toBe('5')
    } finally {
      vi.useRealTimers()
    }
  })

  it('comes back with the last sizes, and with a saved set', () => {
    const first = openWindow()
    click(getByText(first.container, 'button', 'Dice Cup'))
    changeValue(first.field('height'), '120')
    click(getByText(first.container, 'button', 'Save these sizes…'))
    changeValue(first.container.querySelector<HTMLInputElement>('.generator-size-name input'), 'Tall')
    click(getByText(first.container, 'button', 'Save'))
    changeValue(first.field('height'), '90')
    click(getByText(first.container, 'button', 'Cancel'))
    cleanupRender(first)
    const again = openWindow()
    expect(again.field('height').value).toBe('90')
    click(getByText(again.container, 'button', 'Tall'))
    expect(again.field('height').value).toBe('120')
    click(getByText(again.container, 'button', 'Standard'))
    expect(again.field('height').value).toBe('100')
  })
})
