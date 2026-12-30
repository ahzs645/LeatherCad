import { describe, expect, it } from 'vitest'
import { trifoldWallet } from '../three/face-join-fixtures'
import { describeNoteCheck } from '../workbench/what-fits-text'
import { fillFor } from './fill'
import { checkNotes, itemsOf, largestOf, marketsOf, readNoteList, searchMarkets } from './note-list'
import { moneyOf, noteId, pocketItem } from './pocket-items'
import { largestNote } from './resize'
import { filled } from './what-fits-fixture'

const CSV = `\uFEFFmarket_id,market,denomination,long_mm,short_mm,scope,remarks
AAA,Aland,5,120,62,Core,
AAA,Aland,10,120,62,Core,"Quoted, with a ""comma"""
AAA,Aland,20,133,72,Core,
AAA,Aland,500,160,82,Extended,older
BBB,Côte Bleue,50,90,170,Core,"two
lines"
CCC,Old Land,1,121,65,Review,
DDD,No Size,1,,65,Core,
`
const read = (text: string) => { const result = readNoteList('notes.csv', text); if (!result.ok) throw new Error(result.reason); return result.list }

describe('a list of bank notes', () => {
  const list = read(CSV)

  it('is read from a table, whatever way round its sizes are, and says how many rows it left out', () => {
    expect(list.notes).toHaveLength(6)
    expect(list.skipped).toBe(1)
    expect(list.notes[4]).toEqual({ code: 'BBB', market: 'Côte Bleue', value: 50, longMm: 170, shortMm: 90, kind: 'usual' })
    expect(read('Country;Value;Length (mm);Height (mm)\nX;5;120;62').notes[0]).toMatchObject({ code: 'X', value: 5, longMm: 120, shortMm: 62 })
  })

  it('says what is missing', () => {
    expect(readNoteList('a.csv', 'market,denomination\nX,5')).toEqual({ ok: false, reason: expect.stringContaining('No column for long_mm, short_mm') as string })
    expect(readNoteList('a.csv', '')).toMatchObject({ ok: false })
    expect(readNoteList('a.csv', 'market,denomination,long_mm,short_mm\nX,5,0,0')).toMatchObject({ ok: false })
  })

  it('goes by country, by code or by part of a name, with the kinds asked for', () => {
    expect(marketsOf(list.notes, 'usual').map(({ code, notes }) => [code, notes.length])).toEqual([['AAA', 3], ['BBB', 1]])
    const all = marketsOf(list.notes)
    expect(all).toHaveLength(3)
    expect(searchMarkets(all, 'cote, aaa').map(({ code }) => code)).toEqual(['AAA', 'BBB'])
    expect(searchMarkets(all, ' ')).toHaveLength(3)
    expect(searchMarkets(all, 'zzz')).toEqual([])
  })

  it('puts notes of one size together, and names the size in the thing itself', () => {
    const [aland] = marketsOf(list.notes)
    const items = itemsOf(aland)
    expect(items.map(({ label }) => label)).toEqual(['AAA 5, 10', 'AAA 20', 'AAA 500'])
    // A project that holds one needs no list.
    expect(pocketItem(items[1].id)).toBe(items[1])
    expect(items[1]).toMatchObject({ longMm: 133, shortMm: 72, soft: true })
    expect(largestNote(largestOf('Aland', aland.notes))).toMatchObject({ longMm: 160, shortMm: 82, label: 'Aland' })
  })

  it('does not take just anything for a note', () => {
    for (const id of ['note:', 'note:1x1:a', 'note:900x80:a', 'note:80x150:a', 'note:150x80:', 'note:axb:c']) {
      expect(pocketItem(id)).toBeUndefined()
      expect(moneyOf(id)).toBeNull()
    }
    expect(moneyOf(noteId('x', 150, 80))).toMatchObject({ label: 'x', coins: [] })
    expect(moneyOf('us')!.notes).toHaveLength(1)
  })
})

describe('trying every note in every pocket', () => {
  const list = read(CSV)
  const fits = filled(trifoldWallet(90), [])

  it('says which go in, how, and why the others do not', () => {
    const check = checkNotes(fits.pockets, list.notes)
    expect(check.flat + check.folded + check.misses.length).toBe(6)
    expect(check.tightest!.note.shortMm).toBe(90)
    const divider = check.byPocket.find(({ pocket }) => pocket.id === 'divider seam')!
    expect(divider.flat).toBeLessThan(divider.fits)
    expect(describeNoteCheck(check, 'mm').some((line) => /^Divider: \d, .*showing\.$/.test(line))).toBe(true)
    expect(check.notes.find(({ note }) => note.code === 'AAA' && note.value === 5)!.fit.fits).toBe(true)
    const tall = checkNotes(fits.pockets, [{ code: 'Z', market: 'Z', value: 1, longMm: 290, shortMm: 140, kind: 'usual' }])
    expect(tall.misses).toHaveLength(1)
    expect(tall.misses[0].fit.overMm).toBeGreaterThan(0)
    expect(describeNoteCheck(tall, 'mm')[0]).toBe('None of the 1 notes fits.')
    expect(describeNoteCheck(checkNotes(fits.pockets, []), 'mm')).toEqual(['No note to try.'])
    expect(checkNotes([], list.notes).notes).toEqual([])
  })

  it('fills the pockets with notes from the list, and with no coins, of which it has none', () => {
    const [aland] = marketsOf(list.notes, 'usual')
    const load = fillFor(fits, largestOf('Aland', aland.notes))
    expect(load.some(({ itemId }) => itemId.startsWith('note:'))).toBe(true)
    expect(load.some(({ itemId }) => pocketItem(itemId)!.round)).toBe(false)
  })
})
