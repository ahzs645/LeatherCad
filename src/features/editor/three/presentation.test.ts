import type { KeyboardEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { buildCuttingList } from '../ops/cutting-list'
import { JAPANESE_UI } from '../ops/locale-dictionaries'
import { saidText } from '../preview/cutting-list-sheet'
import { presentationKeys } from '../workbench/presentation-keys'
import { trifoldWallet } from './face-join-fixtures'
import { liftAt, looksOf, slidesOf, SLIDE_MS } from './presentation'

const doc = trifoldWallet()
const list = buildCuttingList({
  objects: doc.objects, lineTypes: doc.lineTypes, foldLines: doc.foldLines, patternPieces: doc.patternPieces ?? [], stitchHoles: doc.stitchHoles ?? [],
  hardwareMarkers: doc.hardwareMarkers ?? [], seamConnections: doc.seamConnections ?? [], faceJoins: doc.faceJoins ?? [],
}, 1.2)
const ids = list.pieces.map(({ id }) => id)
const glued = list.steps.find(({ glue }) => glue)!.glue!.pieceId

describe('the slides of a pattern', () => {
  it('go from the finished piece through its pieces and the joining steps to it folding shut', () => {
    const slides = slidesOf(list, null, { opens: true })
    expect(slides.map(({ id }) => id).slice(0, 2)).toEqual(['finished', 'pieces'])
    expect(slides.at(-1)).toMatchObject({ id: 'done', closed: [0, 1] })
    expect(slides.slice(2, -1).every(({ stepIndex }) => list.steps[stepIndex!].stage === 'join')).toBe(true)
    expect(slides.some(({ lowers }) => lowers)).toBe(true)
    expect(new Set(slides.map(({ id }) => id)).size).toBe(slides.length)
  })

  it('about one piece show where it sits, it alone, and only the steps it takes part in', () => {
    const all = slidesOf(list, null, { opens: true })
    const slides = slidesOf(list, glued, { opens: true })
    expect(slides.map(({ id }) => id).slice(0, 3)).toEqual(['finished', 'where', 'alone'])
    expect(slides[2].aloneId).toBe(glued)
    expect(slides.length).toBeLessThan(all.length + 1)
    expect(slides.some(({ lowers }) => lowers)).toBe(true)
  })

  it('leave a piece that does not open as it is', () => {
    const slides = slidesOf(list, null, { opens: false })
    expect(slides[0].closed).toEqual([1, 1])
    expect(slides.at(-1)).toMatchObject({ closed: [1, 1], said: { text: 'Done' } })
  })

  it('have their titles in Japanese too', () => {
    const own = [null, glued].flatMap((id) => [true, false].flatMap((opens) => slidesOf(list, id, { opens }))).filter(({ id }) => ['finished', 'where', 'alone', 'pieces', 'done'].includes(id))
    for (const { said } of own) expect(JAPANESE_UI[said.text], said.text).toBeTruthy()
    expect(saidText(own[0].said, (text) => text)).toBe('The finished piece')
  })

  it('pick out one piece and let the others be seen through', () => {
    expect(looksOf({ colors: 'made' }, ids, glued)).toBeNull()
    const looks = looksOf({ colors: 'focus' }, ids, glued)!
    expect(looks.get(glued)?.isFaint).toBeUndefined()
    expect(ids.filter((id) => id !== glued).every((id) => looks.get(id)?.isFaint)).toBe(true)
  })

  it('bring a piece down onto its place', () => {
    expect(liftAt(0)).toBe(1)
    expect(liftAt(SLIDE_MS.lowers)).toBe(0)
  })
})

describe('the keys of a presentation', () => {
  const press = (key: string, more: object = {}) => {
    const [go, play] = [vi.fn(), vi.fn()]
    const event = { key, target: { closest: () => null }, stopPropagation: vi.fn(), preventDefault: vi.fn(), ...more }
    presentationKeys({ go, play })(event as unknown as KeyboardEvent<HTMLElement>)
    expect(event.stopPropagation).toHaveBeenCalled()
    return { go, play, event }
  }
  it('turn the slides and play them', () => {
    expect(press('ArrowRight').go).toHaveBeenCalledWith(1)
    expect(press('PageUp').go).toHaveBeenCalledWith(-1)
    expect(press(' ').play).toHaveBeenCalled()
  })
  it('leave the space bar to a button, and shortcuts to the browser', () => {
    expect(press(' ', { target: { closest: () => ({}) } }).play).not.toHaveBeenCalled()
    expect(press('ArrowRight', { metaKey: true }).go).not.toHaveBeenCalled()
  })
})
