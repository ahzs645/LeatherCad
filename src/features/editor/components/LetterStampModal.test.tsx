import { afterEach, expect, it, vi } from 'vitest'
import { cleanupRender, click, renderForTest } from '../../../test/render'
import { loadLetterStampFontSets } from '../ops/letter-stamp-fontsets'
import { LetterStampModal } from './LetterStampModal'

let view: ReturnType<typeof renderForTest> | null = null
afterEach(() => { cleanupRender(view); localStorage.clear(); vi.unstubAllGlobals() })

it('names a font set in the window itself, without a browser prompt', () => {
  const prompt = vi.fn()
  vi.stubGlobal('prompt', prompt)
  view = renderForTest(<LetterStampModal open onClose={vi.fn()} onGenerate={vi.fn()} defaultLayerId="layer" defaultLineTypeId="cut" />)
  const button = (label: string) => [...document.querySelectorAll('button')].filter((entry) => entry.textContent === label).at(-1)!
  click(button('Save as'))
  const { value } = document.querySelector<HTMLInputElement>('form input')!
  expect(value).toMatch(/mm$/)
  click(button('Save font set'))
  expect(loadLetterStampFontSets().map(({ name }) => name)).toEqual([value])
  expect(document.querySelector('form')).toBeNull()
  click(button('Rename'))
  expect(document.querySelector<HTMLInputElement>('form input')!.value).toBe(value)
  expect(prompt).not.toHaveBeenCalled()
})
