import { useMemo, useRef, useState } from 'react'
import { checkNotes, largestOf, marketsOf, NOTE_KINDS, searchMarkets, valueLabel, type ListedNote, type NoteKind, type NoteMarket } from '../fit/note-list'
import type { MoneyId } from '../fit/pocket-items'
import type { Pocket } from '../fit/pockets'
import type { NoteListState } from '../hooks/useNoteList'
import type { DisplayUnit } from '../ops/unit-ops'
import { describeNoteCheck, describeNoteFit, noteSize } from './what-fits-text'
import { useTranslate } from '../hooks/useTranslate'
import { fillText, type Translate } from '../ops/fill-text'

const KIND_LABELS: Record<NoteKind, string> = {
  usual: 'Notes in use', 'less common': 'Less common ones too', historical: 'All, with old and doubtful ones',
}

const labelFor = (markets: readonly NoteMarket[], t: Translate) => (markets.length === 1 ? markets[0].market : markets.length <= 4 ? markets.map(({ code }) => code).join(', ') : fillText(t('{count} countries'), { count: markets.length }))

/** Every bank note on the list, the app's or somebody's own, tried in every pocket. */
export function NoteListPanel({ noteList, pockets, unit, kind, onSetKind, onPickMarket, onSizeFor }: {
  noteList: NoteListState
  pockets: readonly Pocket[]
  unit: DisplayUnit
  kind: NoteKind
  onSetKind: (kind: NoteKind) => void
  onPickMarket: (code: string) => void
  onSizeFor?: (money: MoneyId) => void
}) {
  const t = useTranslate()
  const { list, isOwn, said, load, remove } = noteList
  const [search, setSearch] = useState('')
  const input = useRef<HTMLInputElement | null>(null)
  const [expanded, setExpanded] = useState(isOwn)
  const markets = useMemo(() => (expanded && list ? searchMarkets(marketsOf(list.notes, kind), search) : []), [expanded, kind, list, search])
  const check = useMemo(() => checkNotes(pockets, markets.flatMap(({ notes }) => notes)), [markets, pockets])
  const rows = useMemo(() => {
    const missed = new Map<string, typeof check.misses>()
    for (const miss of check.misses) missed.set(miss.note.code, [...(missed.get(miss.note.code) ?? []), miss])
    const area = ({ longMm, shortMm }: ListedNote) => longMm * shortMm
    return markets.map(({ code, market, notes }) => ({ code, market, notes, misses: missed.get(code) ?? [], largest: notes.reduce((best, note) => (area(note) > area(best) ? note : best)) }))
      .sort((a, b) => Number(b.misses.length > 0) - Number(a.misses.length > 0) || a.market.localeCompare(b.market))
  }, [check, markets])
  const pick = (
    <input
      ref={input} type="file" hidden accept=".csv,text/csv" aria-label={t('Bank note list')}
      onChange={(event) => { const [file] = event.target.files ?? []; event.target.value = ''; if (file) void load(file) }}
    />
  )
  const panel = !list ? (
    <div className="note-list">
      <button type="button" onClick={() => input.current?.click()}>{t('Use my own list…')}</button>
      {said && <p className="hint">{said}</p>}
    </div>
  ) : (
    <details className="note-list" key={list.name} open={isOwn || !!said} onToggle={(event) => setExpanded(event.currentTarget.open)}>
      <summary>{t(isOwn ? 'Every note on my list' : 'Every bank note of the world')}</summary>
      <p className="hint">
        {isOwn ? `${fillText(t('{list}: {count} notes.'), { list: list.name, count: valueLabel(list.notes.length) })} ` : (
          <>{fillText(t('{count} notes, gathered on 30 December 2026. Measure a note before you cut leather for it.'), { count: valueLabel(list.notes.length) })} <a href={`${import.meta.env.BASE_URL}licenses/bank-notes.txt`} target="_blank" rel="noreferrer">{t('Sources')}</a>. </>
        )}
        {said}
      </p>
      <div className="button-row">
        <button type="button" onClick={() => input.current?.click()}>{t(isOwn ? 'Load another…' : 'Use my own list…')}</button>
        {isOwn && <button type="button" onClick={remove}>{t('Back to the world list')}</button>}
      </div>
      <p className="hint">{t('An own list is a CSV file with the columns market, denomination, long_mm and short_mm.')}</p>
      <label className="field-row">
        <span>{t('Which notes')}</span>
        <select aria-label={t('Which notes')} value={kind} onChange={(event) => onSetKind(event.target.value as NoteKind)}>
          {NOTE_KINDS.map((id) => <option key={id} value={id}>{t(KIND_LABELS[id])}</option>)}
        </select>
      </label>
      <label className="field-row">
        <span>{t('Countries')}</span>
        <input type="search" aria-label={t('Countries')} placeholder={t('All, or CAD, Japan, euro')} value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <div className={`what-fits-verdict is-${check.misses.length > 0 ? 'open' : 'flat'}`} role="status" aria-label={t('Notes that fit')}>
        {describeNoteCheck(check, unit, t).map((line) => <p key={line}>{line}</p>)}
      </div>
      {onSizeFor && markets.length > 0 && check.misses.length > 0 && (
        <button type="button" onClick={() => onSizeFor(largestOf(labelFor(markets, t), markets.flatMap(({ notes }) => notes)))}>{fillText(t('Size it for {markets}'), { markets: labelFor(markets, t) })}</button>
      )}
      {rows.length > 0 && (
        <div className="note-list-table">
          <table>
            <thead><tr><th scope="col">{t('Country')}</th><th scope="col">{t('Largest')}</th><th scope="col">{t('Fit')}</th></tr></thead>
            <tbody>
              {rows.map(({ code, market, notes, misses, largest }) => (
                <tr key={code} className={misses.length > 0 ? 'does-not-fit' : undefined}>
                  <th scope="row">
                    <button type="button" title={fillText(t('Put in {market} notes'), { market })} onClick={() => onPickMarket(code)}>{market}</button>
                    {misses.map(({ note, fit }) => (
                      <small key={`${note.value} ${note.longMm} ${note.shortMm} ${note.kind}`}>{valueLabel(note.value)}, {noteSize(note, unit)}: {describeNoteFit(fit, unit, t)}</small>
                    ))}
                  </th>
                  <td>{noteSize(largest, unit)}</td>
                  <td>{fillText(t('{fits} of {count}'), { fits: notes.length - misses.length, count: notes.length })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  )
  // The world list can finish loading while the system file picker is
  // open. Keep its input in place until the file selection arrives.
  return <>{pick}{panel}</>
}
