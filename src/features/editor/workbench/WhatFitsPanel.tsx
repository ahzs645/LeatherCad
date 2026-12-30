import { useMemo, useState } from 'react'
import { MOST_OF_ONE } from '../fit/contents'
import { MONEY_GROUPS, POCKET_ITEMS, type MoneyGroup } from '../fit/pocket-items'
import { fitItem } from '../fit/pockets'
import { capacityKey, useCapacities } from '../hooks/useCapacities'
import type { ResizeActions } from '../hooks/useResize'
import type { WhatFitsState } from '../hooks/useWhatFits'
import type { DisplayUnit } from '../ops/unit-ops'
import { describeCapacity, describeClosing, describeFit, describePocket } from './what-fits-text'

const BUSINESS_CARD: Record<MoneyGroup, string> = {
  us: 'business-card-us', canada: 'business-card-us', euro: 'business-card-eu', uk: 'business-card-eu', japan: 'business-card-jp',
}

const labelOf = (group: MoneyGroup) => MONEY_GROUPS.find(({ id }) => id === group)!.label

/** Bills, cards and coins at their real size, pocket by pocket, and whether it still closes with them in. */
export function WhatFitsPanel({ whatFits, resize, unit }: { whatFits: WhatFitsState; resize: ResizeActions; unit: DisplayUnit }) {
  const { enabled, fits, contents, setCount, empty, isOpen, setIsOpen } = whatFits
  const [money, setMoney] = useState<MoneyGroup>(() =>
    MONEY_GROUPS.find(({ id }) => contents.some(({ itemId }) => POCKET_ITEMS.some((item) => item.id === itemId && item.group === id)))?.id ?? resize?.drawnFor ?? 'us')
  const items = useMemo(() => POCKET_ITEMS.filter((item) =>
    item.group === money || item.group === 'other' || item.id === 'card' || item.id === BUSINESS_CARD[money]), [money])
  const itemIds = useMemo(() => items.map(({ id }) => id), [items])
  const { capacities, isCounting } = useCapacities(enabled && isOpen ? fits : null, contents, itemIds)
  if (!enabled) {
    return null
  }
  const total = contents.reduce((sum, { count }) => sum + count, 0)
  return (
    <details className="control-block inspector-disclosure what-fits" open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary>
        <h3>What fits</h3>
        <span>{total === 0 ? '' : `${total} in`}</span>
      </summary>
      {fits && fits.pockets.length === 0 && (
        <p className="hint">No pocket found yet. Sew one piece onto another along two or three sides, and it is one.</p>
      )}
      {fits && fits.pockets.length > 0 && (
        <>
          <div className={`what-fits-verdict is-${fits.stacks.length > 0 ? fits.closing.verdict : 'flat'}`} role="status">
            {describeClosing(fits.closing, fits.stacks.length === 0, unit).map((line) => <p key={line}>{line}</p>)}
            {resize && resize.said.map((line) => <p key={line}>{line}</p>)}
            {resize && fits.stacks.length > 0 && fits.closing.verdict !== 'flat' && fits.closing.rooms[0]?.spine && (
              <button type="button" onClick={resize.widen}>Widen until it closes flat</button>
            )}
          </div>
          <label className="field-row">
            <span>Money</span>
            <select aria-label="Money" value={money} onChange={(event) => setMoney(event.target.value as MoneyGroup)}>
              {MONEY_GROUPS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {resize && money !== resize.drawnFor && (
            <div className="what-fits-size">
              <label className="field-row">
                <span>Drawn for</span>
                <select aria-label="Drawn for" value={resize.drawnFor} onChange={(event) => resize.setDrawnFor(event.target.value as MoneyGroup)}>
                  {MONEY_GROUPS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              <button type="button" onClick={() => resize.sizeFor(resize.drawnFor, money)}>Size it for {labelOf(money)} money</button>
            </div>
          )}
          {fits.pockets.map((pocket) => (
            <section key={pocket.id} className="what-fits-pocket" aria-label={pocket.name}>
              <h4>{pocket.name}</h4>
              <p className="hint">{describePocket(pocket, unit)}</p>
              <ul>
                {items.map((item) => {
                  const fit = fits.stacks.find((stack) => stack.pocket === pocket && stack.item === item)?.fit ?? fitItem(pocket, item)
                  const count = contents.find((entry) => entry.pocketId === pocket.id && entry.itemId === item.id)?.count ?? 0
                  const capacity = fit.fits ? capacities?.get(capacityKey(pocket.id, item.id)) : undefined
                  return (
                    <li key={item.id} className={fit.fits ? undefined : 'does-not-fit'}>
                      <span>{item.label}<small>{describeFit(fit, unit)}</small>
                        {capacity && (
                          <small className="what-fits-capacity" aria-busy={isCounting}>
                            {describeCapacity(capacity)}
                            {capacity.flat > 0 && capacity.flat !== count && (
                              <button type="button" aria-label={`Put in ${capacity.flat} ${item.label}, ${pocket.name}`} onClick={() => setCount(pocket.id, item.id, capacity.flat)}>Put in {capacity.flat}</button>
                            )}
                          </small>
                        )}
                      </span>
                      <span className="what-fits-count">
                        <button type="button" aria-label={`Take out one ${item.label}, ${pocket.name}`} disabled={count === 0} onClick={() => setCount(pocket.id, item.id, count - 1)}>−</button>
                        <input
                          type="number" min={0} max={MOST_OF_ONE} value={count} disabled={!fit.fits && count === 0}
                          aria-label={`${item.label} in ${pocket.name}`}
                          onChange={(event) => setCount(pocket.id, item.id, Number(event.target.value) || 0)}
                        />
                        <button type="button" aria-label={`Put in one ${item.label}, ${pocket.name}`} disabled={!fit.fits || count >= MOST_OF_ONE} onClick={() => setCount(pocket.id, item.id, count + 1)}>+</button>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          <button type="button" disabled={total === 0} onClick={empty}>Take everything out</button>
        </>
      )}
    </details>
  )
}
