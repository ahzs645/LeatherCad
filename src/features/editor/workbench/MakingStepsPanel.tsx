import { useEffect, useRef, useState } from 'react'
import { ToolList } from '../components/ToolList'
import type { MakingSteps } from '../hooks/useMakingSteps'
import { useTranslate } from '../hooks/useTranslate'
import { showCuttingList } from '../ops/cutting-list-store'
import { STAGES, THREAD_ENDS, type MakingStage, type MakingStep } from '../ops/making-steps'
import { saidText } from '../preview/cutting-list-sheet'
import { THREAD_SIZES_MM } from '../ops/thread-size'
import { useEditorUISelector } from '../state/providers/EditorUIStateProvider'
import { fillText } from '../ops/fill-text'

const CHOICES = [
  { id: 'holes', name: 'Stitch holes', options: { flat: 'Punched in the flat pieces', glued: 'Pierced through all layers, once glued' } },
  { id: 'corners', name: 'Round corners', options: { flat: 'Cut on every piece', glued: 'Trimmed through all layers, once glued' } },
  { id: 'threadEnds', name: 'Thread ends', options: { melted: 'Melted', glued: 'Glued', inside: 'Hidden between the layers' } satisfies Record<keyof typeof THREAD_ENDS, string> },
] as const

/** Goes through the steps on the model, in the place of opening and closing it. */
export function MakingStepBar({ making }: { making: MakingSteps }) {
  const t = useTranslate()
  const { steps, index, go, show } = making
  const step = steps[index]
  const seen = steps.filter(({ isHidden }) => !isHidden)
  const at = seen.indexOf(step)
  return (
    <div className="open-close-bar making-step-bar" role="group" aria-label={t('Making steps')}>
      <button type="button" disabled={at === 0} onClick={() => go(-1)}>{t('Back.step', 'Back')}</button>
      <p role="status"><small>{fillText(t('Step {step} of {count}'), { step: at + 1, count: seen.length })}</small> {saidText(step.said, t)}</p>
      <button type="button" disabled={at === seen.length - 1} onClick={() => go(1)}>{t('Next')}</button>
      <button type="button" onClick={() => show(null)}>{t('Finished piece')}</button>
    </div>
  )
}

/** Everything there is to do, in order. Read off the drawing, and changed here where one works in another way. */
export function MakingStepsPanel({ making, onPresent }: { making: MakingSteps; onPresent: () => void }) {
  const t = useTranslate()
  const { enabled, isOpen, setIsOpen, steps, index, plan, setPlan, show, add, reset } = making
  const [text, setText] = useState('')
  const current = useRef<HTMLLIElement | null>(null)
  useEffect(() => { void current.current?.scrollIntoView({ block: 'nearest' }) }, [index])
  if (!enabled) return null
  const done = steps.filter(({ isDone, isHidden }) => isDone && !isHidden).length
  const stages = steps.reduce<{ stage: MakingStage; from: number; steps: MakingStep[] }[]>((all, step, at) => {
    const last = all[all.length - 1]
    if (last?.stage === step.stage) last.steps.push(step)
    else all.push({ stage: step.stage, from: at, steps: [step] })
    return all
  }, [])
  return (
    <details className="control-block inspector-disclosure making-steps" open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary>
        <h3>{t('Making steps')}</h3>
        <span>{done > 0 ? fillText(t('{count} done'), { count: done }) : ''}</span>
      </summary>
      {CHOICES.map(({ id, name, options }) => (
        <label key={id} className="field-stack">
          <span>{t(name)}</span>
          <select aria-label={t(name)} value={plan?.[id] ?? Object.keys(options)[0]} onChange={(event) => setPlan({ [id]: event.target.value })}>
            {Object.entries(options).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
          </select>
        </label>
      ))}
      <div className="button-row">
        <button type="button" disabled={steps.length === 0} onClick={() => show(steps.find(({ isHidden }) => !isHidden)?.id ?? null)}>{t('Show from the start')}</button>
        <button type="button" disabled={steps.length === 0} onClick={onPresent}>{t('Present')}</button>
        <button type="button" onClick={() => showCuttingList('steps')}>{t('Instructions…')}</button>
      </div>
      <label className="field-stack">
        <span>{t('Thread')}</span>
        <select aria-label={t('Thread')} value={plan?.threadMm ?? ''} onChange={(event) => setPlan({ threadMm: event.target.value ? Number(event.target.value) : undefined })}>
          <option value="">{making.threadMm === null ? t('As goes with the stitches') : fillText(t('As goes with the stitches ({size} mm)'), { size: making.threadMm })}</option>
          {THREAD_SIZES_MM.map((size) => <option key={size} value={size}>{size} mm</option>)}
        </select>
      </label>
      <ToolList tools={making.tools} />
      {stages.map(({ stage, from, steps: own }) => (
        <section key={from}>
          <h4>{t(STAGES[stage])}</h4>
          <ol start={from + 1}>
            {own.map((step, offset) => <Step key={step.id} step={step} making={making} at={from + offset} current={from + offset === index ? current : undefined} />)}
          </ol>
        </section>
      ))}
      <form className="making-step-add" onSubmit={(event) => { event.preventDefault(); if (text.trim()) { add(text.trim()); setText('') } }}>
        <input type="text" aria-label={t('A step of your own')} placeholder={t('A step of your own')} value={text} maxLength={500} onChange={(event) => setText(event.target.value)} />
        <button type="submit" disabled={!text.trim()}>{t('Add')}</button>
      </form>
      {(plan?.order || plan?.changes) && <button type="button" onClick={reset}>{t('Back to the usual steps')}</button>}
    </details>
  )
}

function Step({ step, making, at, current }: { step: MakingStep; making: MakingSteps; at: number; current?: React.RefObject<HTMLLIElement | null> }) {
  const t = useTranslate()
  const unit = useEditorUISelector((state) => state.displayUnit)
  const { id, isHidden, isDone, note, details, tooEarlyFor } = step
  const { steps, change, move, show, remove } = making
  const title = saidText(step.said, t, unit)
  const missing = steps.find((other) => other.id === tooEarlyFor)
  return (
    <li ref={current} aria-current={current ? 'step' : undefined} className={isHidden ? 'is-left-out' : undefined}>
      <div>
        <input type="checkbox" aria-label={fillText(t('Done: {step}'), { step: title })} checked={isDone === true} disabled={isHidden} onChange={(event) => change(id, { isDone: event.target.checked })} />
        <button type="button" className="making-step-title" disabled={isHidden} onClick={() => show(id)}>{title}</button>
      </div>
      {missing && !isHidden && <p className="hint making-step-early">{fillText(t('This needs another step first: {step}'), { step: saidText(missing.said, t, unit) })}</p>}
      {current && (
        <div className="making-step-more">
          {details.length > 0 && <ul>{details.map((detail) => { const said = `${detail.count ? `${detail.count} × ` : ''}${saidText(detail, t, unit)}`; return <li key={said}>{said}</li> })}</ul>}
          <input key={note ?? ''} type="text" aria-label={t('Note for this step')} placeholder={t('Note')} defaultValue={note ?? ''} maxLength={500} onBlur={(event) => { if (event.target.value !== (note ?? '')) change(id, { note: event.target.value }) }} />
          <div className="button-row">
            <button type="button" disabled={at === 0} onClick={() => move(id, -1)}>{t('Earlier')}</button>
            <button type="button" disabled={at === steps.length - 1} onClick={() => move(id, 1)}>{t('Later')}</button>
            {step.isOwn ? <button type="button" onClick={() => remove(id)}>{t('Remove')}</button> : <button type="button" onClick={() => { change(id, { isHidden: true }); show(null) }}>{t('Leave out')}</button>}
          </div>
        </div>
      )}
      {isHidden && <button type="button" onClick={() => change(id, { isHidden: false })}>{t('Put back')}</button>}
    </li>
  )
}
