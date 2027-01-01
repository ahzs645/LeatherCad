import { Fragment, useEffect, useMemo, useState } from 'react'
import type { DocFile } from '../cad/cad-types'
import { isFound, LIBRARY_PATTERNS, PATTERN_KINDS, pictureOf, type LibraryPattern, type PatternKind } from '../data/pattern-library'
import { useTranslate } from '../hooks/useTranslate'
import { showPatternLibrary } from '../ops/pattern-library-store'
import { showWalletStudio } from '../wallet-reference/studio-store'
import type { PatternSummary } from '../ops/pattern-summary'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useEditorUISelector } from '../state/providers/EditorUIStateProvider'
import { isBuiltInTemplate } from '../templates/template-builtins'
import type { TemplateRepositoryEntry } from '../templates/template-repository'
import { ModalWindow } from './ModalWindow'
import './PatternLibraryModal.css'

type PatternLibraryModalProps = {
  own: TemplateRepositoryEntry[]
  onOpenPattern: (id: string) => void
  onOpenOwn: (entryId: string) => void
  onKeep: (name: string) => void
  onRemoveOwn: (entryId: string) => void
}
type View = PatternKind | 'all' | 'own'
type Shown = Omit<LibraryPattern, 'kind'> & { key: string; picture?: string; kept?: TemplateRepositoryEntry }

/** What a drawing comes to, read and counted once somebody looks at it. */
const summaries = new WeakMap<DocFile, PatternSummary>()
const builtIn = new Map<string, DocFile>()
async function summaryOf({ id, kept }: Pick<Shown, 'id' | 'kept'>): Promise<PatternSummary | null> {
  const [{ readLibraryPattern }, { summarisePattern }] = await Promise.all([import('../data/pattern-library-docs'), import('../ops/pattern-summary')])
  const doc = kept?.doc ?? builtIn.get(id) ?? await readLibraryPattern(id)
  if (!doc) return null
  if (!kept) builtIn.set(id, doc)
  const summary = summaries.get(doc) ?? summarisePattern(doc)
  summaries.set(doc, summary)
  return summary
}

function useSummary(shown: Shown | null) {
  const [found, setFound] = useState<{ key: string; summary: PatternSummary | null } | null>(null)
  const key = shown?.key
  useEffect(() => {
    if (!shown) return
    let isGone = false
    summaryOf(shown).then((summary) => { if (!isGone) setFound({ key: shown.key, summary }) }, () => { if (!isGone) setFound({ key: shown.key, summary: null }) })
    return () => { isGone = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key says which one it is
  }, [key])
  return found && found.key === key ? found : null
}

/** A kept drawing has no photograph, so its pieces are drawn. */
function OwnPicture({ shown }: { shown: Shown }) {
  const t = useTranslate()
  const picture = useSummary(shown)?.summary?.picture
  return picture ? <img src={picture} alt="" /> : <span className="hint">{t('No pieces yet')}</span>
}
const Picture = ({ shown }: { shown: Shown }) => (shown.picture ? <img src={shown.picture} alt="" loading="lazy" /> : <OwnPicture shown={shown} />)

/** Patterns to start from: those that come with the app, and one's own. */
export function PatternLibraryModal({ own, onOpenPattern, onOpenOwn, onKeep, onRemoveOwn }: PatternLibraryModalProps) {
  const t = useTranslate()
  const displayUnit = useEditorUISelector((state) => state.displayUnit)
  const drawing = useOptionalEditorDocumentApi()?.state
  const [view, setView] = useState<View>('all')
  const [looked, setLooked] = useState('')
  const [chosenKey, setChosenKey] = useState<string | null>(null)
  const [name, setName] = useState(() => drawing?.documentName?.trim() ?? '')
  const [removing, setRemoving] = useState<string | null>(null)

  const mine = useMemo(() => own.filter(({ id }) => !isBuiltInTemplate(id)), [own])
  const shown = useMemo<Shown[]>(() => {
    const kept = mine.map((entry) => ({ key: `own:${entry.id}`, id: entry.id, name: entry.name, about: t('Kept in this browser.'), kept: entry }))
    if (view === 'own') return kept.filter((entry) => isFound([entry.name], looked))
    const all = LIBRARY_PATTERNS.filter(({ kind }) => view === 'all' || kind === view).map(({ kind, ...entry }) => ({ ...entry, name: t(entry.name), about: t(entry.about), key: entry.id, picture: pictureOf(entry.id), said: [entry.name, entry.about, entry.credit?.author ?? '', entry.credit?.title ?? '', t(entry.name), t(entry.about), t(PATTERN_KINDS.find(({ id }) => id === kind)!.name)] }))
    return [...all.filter(({ said }) => isFound(said, looked)), ...(view === 'all' ? kept.filter((entry) => isFound([entry.name], looked)) : [])]
  }, [mine, view, looked, t])
  const chosen = shown.find(({ key }) => key === chosenKey) ?? null
  const counted = useSummary(chosen)
  const facts = counted?.summary?.facts(t, displayUnit)

  const close = () => showPatternLibrary(false)
  const open = ({ id, kept }: Shown) => {
    if (kept) onOpenOwn(id)
    else onOpenPattern(id)
    close()
  }
  const isDrawn = (drawing?.shapes.length ?? 0) > 0
  const isKeptAlready = mine.some((entry) => entry.name === name.trim())
  const views: Array<[View, string, number]> = [
    ['all', t('All patterns'), LIBRARY_PATTERNS.length + mine.length],
    ...PATTERN_KINDS.map(({ id, name: kindName }): [View, string, number] => [id, t(kindName), LIBRARY_PATTERNS.filter(({ kind }) => kind === id).length]),
    ['own', t('My patterns'), mine.length],
  ]

  return (
    <ModalWindow
      title={t('Pattern library')} size="xl" className="pattern-library-window window-split" onClose={close}
      footerStart={chosen?.kept && (removing === chosen.key
        ? <button type="button" className="button-danger" onClick={() => { onRemoveOwn(chosen.id); setRemoving(null) }}>{t('Remove it for good')}</button>
        : <button type="button" onClick={() => setRemoving(chosen.key)}>{t('Remove')}</button>)}
      footer={<>
        <button type="button" onClick={close}>{t('Cancel')}</button>
        <button type="button" className="button-primary" data-testid="pattern-open" disabled={!chosen} onClick={() => chosen && open(chosen)}>{t('Open this pattern')}</button>
      </>}
    >
      <div className="window-nav">
        <button type="button" onClick={() => { close(); showWalletStudio(chosen?.walletDesign) }}>{t('Wallet studio')}</button>
        <label className="field-stack"><span>{t('Search')}</span><input type="search" value={looked} onChange={(event) => setLooked(event.target.value)} /></label>
        <nav aria-label={t('Kinds of pattern')}>
          {views.map(([id, label, count]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label} <small>{count}</small></button>)}
        </nav>
      </div>
      <div className="pattern-library-found">
        {view === 'own' && (
          <form className="pattern-library-keep" onSubmit={(event) => { event.preventDefault(); onKeep(name.trim()) }}>
            <label className="field-stack"><span>{t('Keep the open drawing as')}</span><input value={name} onChange={(event) => setName(event.target.value)} /></label>
            <button type="submit" disabled={!isDrawn || !name.trim()}>{t(isKeptAlready ? 'Replace the kept one' : 'Keep it')}</button>
          </form>
        )}
        {shown.length === 0 ? <p className="hint">{t(view === 'own' && mine.length === 0 ? 'Nothing here yet. Open a drawing or read in a pattern PDF, then keep it here.' : 'Nothing found.')}</p> : (
          <ul className="pattern-library-cards">
            {shown.map((entry) => (
              <li key={entry.key}>
                <button type="button" aria-pressed={entry.key === chosenKey} data-testid={`pattern-${entry.key}`} onClick={() => { setChosenKey(entry.key); setRemoving(null) }} onDoubleClick={() => open(entry)}>
                  <span className="pattern-library-picture"><Picture shown={entry} /></span>
                  {entry.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="pattern-library-chosen" aria-live="polite">
        {!chosen ? <p className="hint">{t('Choose a pattern to see what it takes.')}</p> : <>
          <span className="pattern-library-picture"><Picture shown={chosen} /></span>
          <div className="window-section">
            <h3>{chosen.name}</h3>
            <p>{chosen.about}</p>
            {chosen.walletDesign && (
              <button type="button" data-testid="pattern-customize-wallet" onClick={() => {
                close()
                showWalletStudio(chosen.walletDesign)
              }}>{t('Customize in Wallet studio')}</button>
            )}
            {!counted ? <p className="hint">{t('Counting…')}</p> : facts?.length ? <dl className="fact-list">{facts.map(([what, value]) => <Fragment key={what}><dt>{what}</dt><dd>{value}</dd></Fragment>)}</dl> : <p className="hint">{t('No pieces yet')}</p>}
          </div>
          {chosen.credit && (
            <div className="window-section">
              <h3>{t('Made after')}</h3>
              <p><a href={chosen.credit.url} target="_blank" rel="noreferrer">{chosen.credit.title}</a>, {chosen.credit.author}. {t('Terms')}: {t(chosen.credit.terms)}.</p>
              {/NC|personal/.test(chosen.credit.terms) && <p className="hint">{t('Not for making things to sell without asking its maker.')}</p>}
            </div>
          )}
          {isDrawn && <p className="hint">{t('It takes the place of the open drawing. Undo brings that back.')}</p>}
        </>}
      </div>
    </ModalWindow>
  )
}
