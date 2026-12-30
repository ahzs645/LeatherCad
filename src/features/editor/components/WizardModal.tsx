import { useEffect, useId, useRef, useState } from 'react'
import { useGeneratedPattern } from '../hooks/useGeneratedPattern'
import { useModalDialogFocus } from '../hooks/useModalDialogFocus'
import { useTranslate } from '../hooks/useTranslate'
import type { GeneratedPattern } from '../ops/generated-patterns'
import {
  cleanValues,
  generatePattern,
  generatorOf,
  generatorParams,
  generatorProblems,
  GENERATORS,
  shownFields,
  standardValues,
  type Generator,
  type GeneratorField,
  type GeneratorProblem,
  type GeneratorValues,
} from '../ops/generator-fields'
import { editGeneratedGroup } from '../ops/generator-session'
import { deleteSizes, getGeneratorSizes, rememberSizes, saveSizes, useGeneratorSizes } from '../ops/generator-sizes'
import type { GeneratorParams, WizardResult, WizardType } from '../ops/wizard-types'
import { GeneratorPreview } from './GeneratorPreview'

const PREVIEW_WAIT_MS = 100

type WizardModalProps = {
  open: boolean
  onClose: () => void
  /** With `replace`, the new shapes take the place of that pattern. */
  onGenerate: (type: WizardType, params: GeneratorParams, ...replace: [] | [GeneratedPattern]) => void
  defaultLayerId: string
  defaultLineTypeId: string
}

const lastValues = (generator: Generator) => cleanValues(generator, getGeneratorSizes().last[generator.type])

/** The pattern for these values, a moment after the last keystroke. Keeps the last good one while there is a mistake. */
function usePreview(generator: Generator, values: GeneratorValues, broken: boolean) {
  const make = () => ({ type: generator.type, result: generatePattern(generator.type, generatorParams(generator.type, values, '', '')) })
  const [shown, setShown] = useState<{ type: WizardType; result: WizardResult } | null>(() => (broken ? null : make()))
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return undefined
    }
    if (broken) return undefined
    const timer = setTimeout(() => setShown(make()), PREVIEW_WAIT_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `make` is these values.
  }, [generator, values, broken])
  return shown?.type === generator.type ? shown.result : null
}

export function WizardModal({ open, ...rest }: WizardModalProps) {
  return open ? <GeneratorWindow {...rest} /> : null
}

function GeneratorWindow({ onClose, onGenerate, defaultLayerId, defaultLineTypeId }: Omit<WizardModalProps, 'open'>) {
  const t = useTranslate()
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const { edited, locked, selected } = useGeneratedPattern()
  const [generator, setGenerator] = useState(() => edited?.generator ?? generatorOf(getGeneratorSizes().type ?? '') ?? GENERATORS[0])
  const [values, setValues] = useState(() => edited?.values ?? lastValues(generator))
  // What stands in a field while it is being typed: "", "5." and the like are not values yet.
  const [typing, setTyping] = useState<{ key: string; text: string } | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const [newName, setNewName] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const isGeneratingRef = useRef(false)

  const problems = generatorProblems(generator, values)
  const fields = shownFields(generator, values)
  const result = usePreview(generator, values, problems.length > 0)
  const pointed = fields.find((field) => field.key === (hovered ?? focused))
  const decided = pointed?.kind === 'number' && pointed.decides ? pointed.decides : null

  /** Sizes of a pattern being edited belong to that pattern, not to the next new one. */
  const remember = () => {
    if (!edited && problems.length === 0) rememberSizes(generator.type, values)
  }
  const close = () => {
    remember()
    editGeneratedGroup(null)
    onClose()
  }
  useModalDialogFocus({
    dialogRef,
    open: true,
    // Escape leaves the name being typed first, then the window.
    onClose: () => (newName === null ? close() : setNewName(null)),
  })

  const show = (next: Generator, nextValues: GeneratorValues) => {
    setGenerator(next)
    setValues(nextValues)
    setTyping(null)
    setHovered(null)
    setAsking(false)
  }
  const change = (key: string, value: number | string | boolean) => {
    setAsking(false)
    setValues((previous) => {
      const next = { ...previous, [key]: value }
      return generator.settle?.(next, key) ?? next
    })
  }

  const generate = (replace: GeneratedPattern | null) => {
    if (isGeneratingRef.current || problems.length > 0) return
    isGeneratingRef.current = true
    setIsGenerating(true)
    remember()
    editGeneratedGroup(null)
    const params = generatorParams(generator.type, values, defaultLayerId, defaultLineTypeId)
    if (replace) onGenerate(generator.type, params, replace)
    else onGenerate(generator.type, params)
  }
  const amount = (problem: GeneratorProblem) => t(problem.message).replace('{amount}', String(Number((problem.amount ?? 0).toFixed(2))))

  return (
    <div className="modal-overlay" onClick={close}>
      <div className="modal-content generator-window" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()}>
        <h3 id={titleId}>{edited ? `${t('Edit')}: ${t(generator.label)}` : t('Pattern generators')}</h3>

        {!edited && (
          <div className="button-row" role="group" aria-label={t('Generator')}>
            {GENERATORS.map((entry) => (
              <button
                key={entry.type}
                type="button"
                className={entry === generator ? 'active' : ''}
                aria-pressed={entry === generator}
                onClick={() => {
                  remember()
                  show(entry, lastValues(entry))
                }}
              >
                {t(entry.label)}
              </button>
            ))}
          </div>
        )}
        {!edited && selected?.generator && (
          <p className="generator-selected">
            {t('Selected on the drawing')}: {selected.name}.{' '}
            <button
              type="button"
              onClick={() => {
                const chosen = generatorOf(selected.generator?.type ?? '')
                if (!chosen) return
                remember()
                editGeneratedGroup(selected.id)
                show(chosen, cleanValues(chosen, selected.generator?.values))
              }}
            >
              {t('Edit in generator')}
            </button>
          </p>
        )}

        <div className="generator-body">
          <div className="generator-view">
            <GeneratorPreview result={result} measure={pointed ? result?.measures[decided ?? pointed.key] : undefined} outdated={problems.length > 0} />
            <p className="generator-note" data-testid="generator-note">
              {decided ? `${t(pointed!.label)}: ${t('counts towards')} ${t(generator.fields.find((field) => field.key === decided)!.label)}.` : pointed?.note ? t(pointed.note) : ''}
            </p>
          </div>

          <div className="generator-settings">
            <SavedSizes generator={generator} values={values} broken={problems.length > 0} name={newName} onName={setNewName} onUse={(next) => show(generator, next)} />
            {generator.type === 'watch-strap' && values.lengthTyped === true && (
              <div className="button-row">
                <button type="button" onClick={() => show(generator, generator.settle!(values, 'wristCircumference'))}>{t('Calc Fit')}</button>
              </div>
            )}
            {fields.map((field) => (
              <Field
                key={field.key}
                field={field}
                value={values[field.key]}
                text={typing?.key === field.key ? typing.text : null}
                problem={problems.filter(({ key }) => key === field.key).map(amount)[0]}
                onType={(text) => {
                  setTyping({ key: field.key, text })
                  change(field.key, text.trim() === '' ? Number.NaN : Number(text))
                }}
                onChange={(value) => change(field.key, value)}
                onFocus={() => setFocused(field.key)}
                onBlur={() => {
                  setFocused(null)
                  if (Number.isFinite(values[field.key])) setTyping(null)
                }}
                onHover={(over) => setHovered(over ? field.key : null)}
              />
            ))}
            {generator.type === 'jigsaw' && values.randomizeTabs === true && (
              <div className="button-row">
                <button type="button" onClick={() => change('randomSeed', Math.max(1, Math.floor(Math.random() * 2147483647)))}>{t('Random')}</button>
              </div>
            )}
          </div>
        </div>

        {asking && edited?.changed && (
          <div className="generator-question" role="alert" data-testid="generator-question">
            <p>
              {t('This pattern was changed by hand after it was made. Replacing it loses those changes.')}
              {edited.changed.shapes > 0 && ` ${t('Shapes that differ')}: ${edited.changed.shapes}.`}
              {edited.changed.stitchHoles > 0 && ` ${t('Stitch holes on it')}: ${edited.changed.stitchHoles}.`}
            </p>
            <div className="button-row">
              <button type="button" onClick={() => generate(edited)}>{t('Replace it')}</button>
              <button type="button" onClick={() => generate(null)}>{t('Keep it and add a new one')}</button>
              <button type="button" onClick={() => setAsking(false)}>{t('Back')}</button>
            </div>
          </div>
        )}

        <div className="modal-actions">
          {problems.length > 0 && <span className="generator-stop">{t('Change the marked values first.')}</span>}
          {locked && <span className="generator-stop">{t('This pattern is locked. Unlock it to replace it.')}</span>}
          <button type="button" onClick={close}>{t('Cancel')}</button>
          <button
            type="button"
            className="primary"
            data-testid="generator-create"
            disabled={isGenerating || problems.length > 0 || locked || asking}
            onClick={() => (edited?.changed ? setAsking(true) : generate(edited))}
          >
            {isGenerating ? t('Generating…') : edited ? t('Update pattern') : t('Generate')}
          </button>
        </div>
      </div>
    </div>
  )
}

type FieldProps = {
  field: GeneratorField
  value: number | string | boolean
  text: string | null
  problem?: string
  onType: (text: string) => void
  onChange: (value: string | boolean) => void
  onFocus: () => void
  onBlur: () => void
  onHover: (over: boolean) => void
}

function Field({ field, value, text, problem, onType, onChange, onFocus, onBlur, onHover }: FieldProps) {
  const t = useTranslate()
  const problemId = useId()
  const watch = { onFocus, onBlur, onPointerEnter: () => onHover(true), onPointerLeave: () => onHover(false) }
  if (field.kind === 'toggle') {
    return (
      <label className="layer-toggle-item" {...watch}>
        <input type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} />
        <span>{t(field.label)}</span>
      </label>
    )
  }
  if (field.kind === 'choice') {
    return (
      <label className="field-row" {...watch}>
        <span>{t(field.label)}</span>
        <select value={String(value)} onChange={(event) => onChange(event.target.value)}>
          {field.options.map(([option, label]) => <option key={option} value={option}>{t(label)}</option>)}
        </select>
      </label>
    )
  }
  return (
    <label className={`field-row${problem ? ' has-problem' : ''}`} {...watch}>
      <span>{t(field.label)}{field.unit ? ` (${field.unit})` : ''}</span>
      <input
        type="number"
        min={field.min}
        max={field.max}
        step={field.step}
        value={text ?? (Number.isFinite(value) ? String(value) : '')}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? problemId : undefined}
        data-testid={`generator-${field.key}`}
        onChange={(event) => onType(event.target.value)}
      />
      {problem && <small id={problemId} className="generator-problem">{problem}</small>}
    </label>
  )
}

/** Named sets of values, next to the standard one. */
function SavedSizes({ generator, values, broken, name, onName, onUse }: {
  generator: Generator
  values: GeneratorValues
  broken: boolean
  /** The name being typed for a new set, or null. */
  name: string | null
  onName: (name: string | null) => void
  onUse: (values: GeneratorValues) => void
}) {
  const t = useTranslate()
  const { sets, lasting } = useGeneratorSizes()
  const saved = sets[generator.type] ?? []
  const now = JSON.stringify(values)
  const standard = standardValues(generator)
  const trimmed = name?.trim() ?? ''
  const save = () => {
    if (trimmed === '' || broken) return
    saveSizes(generator.type, trimmed, values)
    onName(null)
  }
  return (
    <div className="generator-sizes" role="group" aria-label={t('Saved sizes')}>
      <button type="button" className={now === JSON.stringify(standard) ? 'active' : ''} onClick={() => onUse(standard)}>{t('Standard')}</button>
      {saved.map((set) => {
        const own = cleanValues(generator, set.values)
        return (
          <span key={set.name} className="generator-size-set">
            <button type="button" className={now === JSON.stringify(own) ? 'active' : ''} onClick={() => onUse(own)}>{set.name}</button>
            <button type="button" aria-label={`${t('Delete')} ${set.name}`} title={`${t('Delete')} ${set.name}`} onClick={() => deleteSizes(generator.type, set.name)}>×</button>
          </span>
        )
      })}
      {name === null ? (
        <button type="button" disabled={broken} onClick={() => onName('')}>{t('Save these sizes…')}</button>
      ) : (
        <span className="generator-size-name">
          <input
            // The person just asked to name the set.
            autoFocus
            value={name}
            maxLength={40}
            placeholder={t('Name')}
            aria-label={t('Name for these sizes')}
            onChange={(event) => onName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') save()
            }}
          />
          <button type="button" disabled={trimmed === '' || broken} onClick={save}>{saved.some((set) => set.name === trimmed) ? t('Replace') : t('Save')}</button>
        </span>
      )}
      {!lasting && <small>{t('This browser does not keep them. They are gone when the page closes.')}</small>}
    </div>
  )
}
