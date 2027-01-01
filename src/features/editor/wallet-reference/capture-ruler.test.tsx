import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { changeValue, cleanupRender, click, getByText, renderForTest } from '../../../test/render'
import { CaptureRuler } from './capture-ruler'
import { applyMeasurement, parseWalletRecipe, walletRecipe } from './recipe'
import type { WalletMeasurement } from './spec'

const frame = { url: 'blob:temporary-local-media', width: 720, height: 1280, name: 'trifold.mp4', timeSec: 4 }
const marks = [{ x: 221, y: 438 }, { x: 526, y: 414 }, { x: 191, y: 441 }, { x: 555, y: 412 }]
  .map(({ x, y }) => ({ x: x / frame.width, y: y / frame.height }))

let view: ReturnType<typeof renderForTest> | null = null
afterEach(() => {
  cleanupRender(view)
  view = null
})

describe('reference ruler', () => {
  it('previews and applies a colour only on request, without losing the measured segment', () => {
    const onSampleColor = vi.fn()
    const onMeasure = vi.fn()
    const sample = (_at: unknown, n: number) => n === 5 ? '#692116' : '#422120'
    view = renderForTest(<CaptureRuler frame={{ ...frame, sample }} onMeasure={onMeasure} onSampleColor={onSampleColor} initialMarks={marks} />)
    const { container } = view
    click(getByText(container, 'button', 'Sample colour'))
    expect(container.textContent).toContain('#692116')
    click(getByText(container, 'button', '1 pixel'))
    expect(onSampleColor).not.toHaveBeenCalled()
    click(getByText(container, 'button', 'Use for thread'))
    expect(onSampleColor).toHaveBeenCalledWith('threadColor', '#422120')
    click(getByText(container, 'button', 'Back to ruler'))
    expect(container.textContent).toContain('102.17 mm')
    expect(onMeasure).not.toHaveBeenCalled()
  })

  it('only changes the recipe on explicit application and drops all image content', () => {
    const start = walletRecipe('trifold')
    const onMeasure = vi.fn<(entry: WalletMeasurement) => void>()
    view = renderForTest(<CaptureRuler frame={frame} onMeasure={onMeasure} targets={start.spec} initialMarks={marks} />)
    const { container } = view
    expect(container.textContent).toContain('102.17 mm')
    expect(container.textContent).toContain('+0.17 mm')
    expect(onMeasure).not.toHaveBeenCalled()
    click(getByText(container, 'button', 'Apply measurement'))
    const entry = onMeasure.mock.calls[0][0]
    expect(entry).toMatchObject({ field: 'widthMm', source: frame.name, timeSec: 4, method: 'scale', knownMm: 85.6, marks })
    const saved = JSON.stringify(applyMeasurement(start, entry))
    expect(saved).not.toContain('temporary-local-media')
    expect(parseWalletRecipe(saved).spec.widthMm).toBe(102.17)
    click(getByText(container, 'button', 'Clear length'))
    expect(container.querySelector('output')).toBeNull()
    expect(getByText<HTMLButtonElement>(container, 'button', 'Apply measurement').disabled).toBe(true)
    expect(container.textContent).toContain('85.60 mm')
  })

  it('blocks out-of-range values and averages pitch over whole intervals', () => {
    const onMeasure = vi.fn<(entry: WalletMeasurement) => void>()
    view = renderForTest(<CaptureRuler frame={frame} onMeasure={onMeasure} initialMarks={marks} />)
    const { container } = view
    changeValue(container.querySelector('select'), 'stitchPitchMm')
    const apply = getByText<HTMLButtonElement>(container, 'button', 'Apply measurement')
    expect(apply.disabled).toBe(true)
    changeValue(container.querySelector('input'), '30.5')
    expect(apply.disabled).toBe(true)
    changeValue(container.querySelector('input'), '30')
    expect(apply.disabled).toBe(false)
    click(apply)
    expect(onMeasure.mock.calls[0][0]).toMatchObject({ field: 'stitchPitchMm', intervals: 30, valueMm: 3.41 })
  })

  it('recalls a saved interval measurement at a different resolution without applying it', () => {
    const onMeasure = vi.fn<(entry: WalletMeasurement) => void>()
    const entry: WalletMeasurement = {
      field: 'stitchPitchMm', method: 'scale', knownMm: 85.6, intervals: 30, valueMm: 3.41,
      source: frame.name, timeSec: 4, marks,
    }
    view = renderForTest(
      <CaptureRuler frame={{ ...frame, width: 360, height: 640 }} onMeasure={onMeasure} saved={[entry]} />,
    )
    const { container } = view
    expect(container.querySelector('output')).toBeNull()
    click(getByText(container, 'button', 'Restore stitch pitch · 3.41 mm'))
    expect(container.textContent).toContain('3.41 mm')
    expect(onMeasure).not.toHaveBeenCalled()
    click(getByText(container, 'button', 'Apply measurement'))
    expect(onMeasure.mock.calls[0][0]).toMatchObject(entry)
  })

  it('requires fresh calibration when switching methods and supports keyboard placement', () => {
    const onMeasure = vi.fn<(entry: WalletMeasurement) => void>()
    view = renderForTest(<CaptureRuler frame={frame} onMeasure={onMeasure} initialMarks={marks} />)
    const { container } = view
    click(getByText(container, 'button', 'Reset marks'))
    click(getByText(container, 'button', '4 corners'))
    expect(container.querySelector('output')).toBeNull()
    changeValue(container.querySelector('input'), '95')
    for (let i = 0; i < 6; i++) {
      const pick = container.querySelector('[data-pick]')
      expect(pick).toBeTruthy()
      act(() => { pick?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' })) })
    }
    click(getByText(container, 'button', 'Apply measurement'))
    const entry = onMeasure.mock.calls[0][0]
    expect(entry).toMatchObject({ method: 'plane', knownMm: 95, knownHeightMm: 53.98, valueMm: 95 })
    expect(entry.marks).toHaveLength(6)
  })
})
