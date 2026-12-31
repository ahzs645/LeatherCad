import { useEffect, useMemo, useRef, useState } from 'react'
import { MOST_OF_ONE } from '../fit/contents'
import { fillFor, usesOf } from '../fit/fill'
import { itemsOf, largestOf, marketsOf, type NoteKind } from '../fit/note-list'
import { MONEY_GROUPS, moneyOf, pocketItem, POCKET_ITEMS, type MoneyGroup, type MoneyId, type PocketItem } from '../fit/pocket-items'
import { fitItem } from '../fit/pockets'
import { capacityKey, useCapacities } from '../hooks/useCapacities'
import { useNoteList } from '../hooks/useNoteList'
import type { ResizeActions } from '../hooks/useResize'
import type { WhatFitsState } from '../hooks/useWhatFits'
import type { DisplayUnit } from '../ops/unit-ops'
import { NoteListPanel } from './NoteListPanel'
import { describeCapacity, describeClosing, describeFit, describePocket, describeUses } from './what-fits-text'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

const BUSINESS_CARD: Record<MoneyGroup, string> = {
  us: 'business-card-us', canada: 'business-card-us', euro: 'business-card-eu', uk: 'business-card-eu', japan: 'business-card-jp',
}

const labelOf = (id: MoneyId) => moneyOf(id)!.label
/** How a country on a list goes by in the choice of money. */
const LISTED = 'list:'
const largestItem = (items: PocketItem[]) => items.reduce((best, item) => (item.longMm * item.shortMm > best.longMm * best.shortMm ? item : best))
const isUsual = (id: string): id is MoneyGroup => MONEY_GROUPS.some((group) => group.id === id)

/** Bills, cards and coins at their real size, pocket by pocket, and whether it still closes with them in. */
export function WhatFitsPanel({ whatFits, resize, unit, selectedPieceIds, onSelectPiece }: {
  whatFits: WhatFitsState
  resize: ResizeActions
  unit: DisplayUnit
  selectedPieceIds: ReadonlySet<string>
  onSelectPiece: (pieceId: string) => void
}) {
  const t = useTranslate()
  const { enabled, fits, contents, setCount, setContents, isOpen, setIsOpen } = whatFits
  const noteList = useNoteList(isOpen)
  const { list } = noteList
  const [kind, setKind] = useState<NoteKind>('usual')
  const [chosen, setChosen] = useState<string>(() =>
    MONEY_GROUPS.find(({ id }) => contents.some(({ itemId }) => pocketItem(itemId)?.group === id))?.id ?? (isUsual(resize?.drawnFor ?? 'us') ? resize?.drawnFor ?? 'us' : 'us'))
  const markets = useMemo(() => (list ? marketsOf(list.notes) : []), [list])
  const market = markets.find(({ code }) => chosen === LISTED + code)
  // The notes asked for, or all there are when a country has only others.
  const listed = useMemo(() => market && { ...market, notes: marketsOf(market.notes, kind)[0]?.notes ?? market.notes }, [kind, market])
  const usual: MoneyGroup = isUsual(chosen) ? chosen : 'us'
  const money: MoneyId = useMemo(() => (listed ? largestOf(listed.market, listed.notes) : usual), [listed, usual])
  // Put in by itself is a note there is, not the longest and the tallest in one.
  const carried: MoneyId = useMemo(() => (listed ? largestItem(itemsOf(listed)).id as MoneyId : usual), [listed, usual])
  const items = useMemo(() => {
    const cards = ['card', 'id-card', ...(listed ? [] : [BUSINESS_CARD[usual]])]
    const shown = [...cards.map((id) => pocketItem(id)!), ...(listed ? itemsOf(listed) : POCKET_ITEMS.filter(({ group }) => group === usual)), ...POCKET_ITEMS.filter(({ group }) => group === 'other')]
    // What is in there can always be taken out again.
    const inside = contents.flatMap(({ itemId }) => pocketItem(itemId) ?? []).filter((item, index, all) => !shown.includes(item) && all.indexOf(item) === index)
    return [...shown, ...inside]
  }, [contents, listed, usual])
  const itemIds = useMemo(() => items.map(({ id }) => id), [items])
  const { capacities, isCounting } = useCapacities(enabled && isOpen ? fits : null, contents, itemIds)
  const uses = useMemo(() => new Map(enabled && isOpen && fits ? fits.pockets.map((pocket) => [pocket.id, usesOf(fits, pocket, money)]) : []), [enabled, fits, isOpen, money])
  // Picked on the model, its pocket comes into view here.
  const picked = useRef<HTMLElement | null>(null)
  // In braces: newer browsers return a promise here, which React would take for a clean-up.
  useEffect(() => { void picked.current?.scrollIntoView({ block: 'nearest' }) }, [selectedPieceIds])
  if (!enabled) {
    return null
  }
  const total = contents.reduce((sum, { count }) => sum + count, 0)
  return (
    <details className="control-block inspector-disclosure what-fits" open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary>
        <h3>{t('What fits')}</h3>
        <span>{total === 0 ? '' : fillText(t('{count} in'), { count: total })}</span>
      </summary>
      {fits && fits.pockets.length === 0 && (
        <p className="hint">{t('No pocket found yet. Sew one piece onto another along two or three sides, and it is one.')}</p>
      )}
      {fits && fits.pockets.length > 0 && (
        <>
          <div className={`what-fits-verdict is-${fits.stacks.length > 0 ? fits.closing.verdict : 'flat'}`} role="status">
            {describeClosing(fits.closing, fits.stacks.length === 0, unit, t).map((line) => <p key={line}>{line}</p>)}
            {resize && resize.said.map((line) => <p key={line}>{line}</p>)}
            {resize && fits.stacks.length > 0 && fits.closing.verdict !== 'flat' && fits.closing.rooms[0]?.spine && (
              <button type="button" onClick={resize.widen}>{t('Widen until it closes flat')}</button>
            )}
          </div>
          <label className="field-row">
            <span>{t('Money')}</span>
            <select aria-label={t('Money')} value={market ? chosen : usual} onChange={(event) => setChosen(event.target.value)}>
              {MONEY_GROUPS.map(({ id, label }) => <option key={id} value={id}>{t(label)}</option>)}
              {list && (
                <optgroup label={list.name}>
                  {markets.map(({ code, market: name }) => <option key={code} value={LISTED + code}>{name} ({code})</option>)}
                </optgroup>
              )}
            </select>
          </label>
          <button type="button" disabled={![...uses.values()].some((list) => list.length > 0)} onClick={() => setContents(fillFor(fits, carried))}>{t('Fill the pockets for me')}</button>
          {resize && money !== resize.drawnFor && (
            <div className="what-fits-size">
              <label className="field-row">
                <span>{t('Drawn for')}</span>
                <select aria-label={t('Drawn for')} value={resize.drawnFor} onChange={(event) => resize.setDrawnFor(event.target.value as MoneyId)}>
                  {!isUsual(resize.drawnFor) && <option value={resize.drawnFor}>{labelOf(resize.drawnFor)}</option>}
                  {MONEY_GROUPS.map(({ id, label }) => <option key={id} value={id}>{t(label)}</option>)}
                </select>
              </label>
              <button type="button" onClick={() => resize.sizeFor(resize.drawnFor, money)}>{fillText(t('Size it for {money} money'), { money: t(labelOf(money)) })}</button>
            </div>
          )}
          <NoteListPanel
            noteList={noteList} pockets={fits.pockets} unit={unit} kind={kind} onSetKind={setKind}
            onPickMarket={(code) => setChosen(LISTED + code)} onSizeFor={resize ? (to) => resize.sizeFor(resize.drawnFor, to) : undefined}
          />
          {fits.pockets.map((pocket) => (
            <section
              key={pocket.id} className="what-fits-pocket" aria-label={pocket.name}
              ref={selectedPieceIds.has(pocket.pieceId) ? picked : undefined} aria-current={selectedPieceIds.has(pocket.pieceId) || undefined}
            >
              <h4>
                {pocket.name}
                <button type="button" aria-label={fillText(t('Show {pocket} on the model'), { pocket: pocket.name })} onClick={() => onSelectPiece(pocket.pieceId)}>{t('Show')}</button>
              </h4>
              <p className="hint">{describePocket(pocket, unit, t)}</p>
              <p className="hint">{describeUses(uses.get(pocket.id) ?? [], t)}</p>
              <ul>
                {items.map((item) => {
                  const fit = fits.stacks.find((stack) => stack.pocket === pocket && stack.item === item)?.fit ?? fitItem(pocket, item)
                  const count = contents.find((entry) => entry.pocketId === pocket.id && entry.itemId === item.id)?.count ?? 0
                  const capacity = fit.fits ? capacities?.get(capacityKey(pocket.id, item.id)) : undefined
                  const named = { item: t(item.label), pocket: pocket.name, count: capacity?.flat ?? 0 }
                  return (
                    <li key={item.id} className={fit.fits ? undefined : 'does-not-fit'}>
                      <span>{named.item}<small>{describeFit(fit, unit, t)}</small>
                        {capacity && (
                          <small className="what-fits-capacity" aria-busy={isCounting}>
                            {describeCapacity(capacity, t)}
                            {capacity.flat > 0 && capacity.flat !== count && (
                              <button type="button" aria-label={fillText(t('Put in {count} {item}, {pocket}'), named)} onClick={() => setCount(pocket.id, item.id, capacity.flat)}>{fillText(t('Put in {count}'), named)}</button>
                            )}
                          </small>
                        )}
                      </span>
                      <span className="what-fits-count">
                        <button type="button" aria-label={fillText(t('Take out one {item}, {pocket}'), named)} disabled={count === 0} onClick={() => setCount(pocket.id, item.id, count - 1)}>−</button>
                        <input
                          type="number" min={0} max={MOST_OF_ONE} value={count} disabled={!fit.fits && count === 0}
                          aria-label={fillText(t('{item} in {pocket}'), named)}
                          onChange={(event) => setCount(pocket.id, item.id, Number(event.target.value) || 0)}
                        />
                        <button type="button" aria-label={fillText(t('Put in one {item}, {pocket}'), named)} disabled={!fit.fits || count >= MOST_OF_ONE} onClick={() => setCount(pocket.id, item.id, count + 1)}>+</button>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          <button type="button" disabled={total === 0} onClick={() => setContents([])}>{t('Take everything out')}</button>
        </>
      )}
    </details>
  )
}
