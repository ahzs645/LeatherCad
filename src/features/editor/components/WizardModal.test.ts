import { createElement } from 'react'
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
})
