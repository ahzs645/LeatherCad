import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { openPrintWindow, printPages } from '../documents/document-pages'
import { downloadFile } from '../editor-utils'
import { useEditorLocale, useTranslate } from '../hooks/useTranslate'
import { buildCuttingList } from '../ops/cutting-list'
import { LEATHER_SOURCES } from '../ops/leather-needed'
import { costsOf, loadPrices, savePrices, type CostLine, type MaterialPrices } from '../ops/material-prices'
import { useClosureStock } from '../ops/closure-stock'
import { useOwnTools } from '../ops/making-tools'
import { showCuttingList, type PrintedSheet } from '../ops/cutting-list-store'
import { layOutCuttingList, type SheetOptions, type SheetPages } from '../preview/cutting-list-document'
import { layOutInstructions } from '../preview/instructions-document'
import { layoutNotes, amountText, DM2_PER_FT2, M_PER_YARD, moneyText } from '../preview/cutting-list-sheet'
import type { PrintPaper } from '../preview/print-preview'
import { useEditorDocumentSelector } from '../state/providers/EditorDocumentStateProvider'
import { ToolList } from './ToolList'
import { useEditorPanelSelector } from '../state/providers/EditorPanelStateProvider'
import { useEditorUISelector } from '../state/providers/EditorUIStateProvider'

/** A price the way it was typed: what is half typed must not be rewritten under the cursor. */
function PriceField({ label, value, onChange }: { label: string; value: number | null; onChange: (value: number | null) => void }) {
  const [typed, setTyped] = useState(value === null ? '' : String(Number(value.toFixed(4))))
  return (
    <input
      type="text" inputMode="decimal" aria-label={label} value={typed}
      onChange={(event) => {
        setTyped(event.target.value)
        const text = event.target.value.trim().replace(',', '.')
        const price = Number(text)
        if (text === '') onChange(null)
        else if (Number.isFinite(price) && price >= 0) onChange(price)
      }}
    />
  )
}

/** Today, in figures where the name of the month needs letters that a page has no font for, or only a large one. */
function dateIn(language: string) {
  const today = new Date()
  const named = today.toLocaleDateString(language, { dateStyle: 'medium' })
  return /[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Common}]/u.test(named) ? today.toLocaleDateString(language) : named
}

const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
/** The pages wait for the typing to stop. */
const PAUSE_MS = 200

export function CuttingListModal({ sheet, onClose }: { sheet: PrintedSheet; onClose: () => void }) {
  const t = useTranslate()
  const language = useEditorLocale()
  const drawing = useEditorDocumentSelector(({ shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, making, threePreviewSettings, documentName }) =>
    ({ shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, making, thicknessMm: threePreviewSettings.thicknessMm, documentName }))
  const displayUnit = useEditorUISelector((state) => state.displayUnit)
  const printPaper = useEditorPanelSelector((state) => state.printPaper)
  const own = useOwnTools()
  const { have } = useClosureStock()
  const [prices, setPrices] = useState(loadPrices)
  const [paper, setPaper] = useState<PrintPaper>(printPaper)
  const [title, setTitle] = useState((drawing.documentName ?? '').replace(/(\.doc)?\.(json|lcad|lcc)$/i, ''))
  const [notice, setNotice] = useState('')
  const hasPages = useRef(false)
  const [shown, setShown] = useState<{ options: SheetOptions; sheet: PrintedSheet; laid: SheetPages } | null>(null)

  const { shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, making, thicknessMm } = drawing
  const document = useMemo(() => ({ objects: shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, making }),
    [shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, making])
  const list = useMemo(() => buildCuttingList(document, thicknessMm), [document, thicknessMm])
  const { lines, total, isComplete } = costsOf(list, prices)
  const options = useMemo<SheetOptions>(() => ({
    title: title.trim() || t('Untitled pattern'), thicknessMm, unit: displayUnit, paper, prices, t, date: dateIn(language), own,
  }), [title, thicknessMm, displayUnit, paper, prices, t, language, own])

  const layOut = useCallback(() => (sheet === 'list' ? layOutCuttingList(list, options) : layOutInstructions(list, document, options)), [document, list, options, sheet])

  // The pages on screen are the pages of the file: they come from the same layout.
  useEffect(() => {
    if (list.pieces.length === 0) return
    let isWanted = true
    const timer = setTimeout(() => {
      layOut().then((laid) => {
        if (!isWanted) return
        hasPages.current = true
        setShown({ options, sheet, laid })
        setNotice('')
      }, () => {
        if (isWanted) setNotice(t('The page could not be made. Check the connection and try again.'))
      })
    }, hasPages.current ? PAUSE_MS : 0)
    return () => {
      isWanted = false
      clearTimeout(timer)
    }
  }, [layOut, list, options, sheet, t])
  const isCurrent = shown?.options === options && shown.sheet === sheet
  const laidNow = () => (isCurrent ? Promise.resolve(shown.laid) : layOut())

  const save = async (kind: 'pdf' | 'docx') => {
    try {
      const laid = await laidNow()
      const name = `${laid.name.replace(/[\\/:*?"<>|]+/g, '-')}.${kind}`
      if (kind === 'pdf') downloadFile(name, laid.pdf(), 'application/pdf')
      else downloadFile(name, await laid.word(), WORD)
      setNotice('')
    } catch {
      setNotice(t('The file could not be made. Try again.'))
    }
  }
  const print = async () => {
    const popup = openPrintWindow()
    if (!popup) return setNotice(t('The browser did not open the page. Allow pop-ups for this site and try again.'))
    try {
      const laid = await laidNow()
      printPages(popup, laid, laid.name, language)
      setNotice('')
    } catch {
      popup.close()
      setNotice(t('The page could not be made. Check the connection and try again.'))
    }
  }

  const source = LEATHER_SOURCES.find(({ wastePercent }) => wastePercent === prices.wastePercent)?.id ?? 'own'
  const change = (next: MaterialPrices) => {
    setPrices(next)
    savePrices(next)
  }
  const isImperial = displayUnit === 'in'
  /** Prices are kept for a dm² and a metre whichever units they are typed in. */
  const scaleOf = ({ kind }: CostLine) => (!isImperial || kind === 'fitting' ? 1 : kind === 'leather' ? DM2_PER_FT2 : M_PER_YARD)
  const perText = ({ kind }: CostLine) => t(kind === 'leather' ? (isImperial ? 'per ft²' : 'per dm²') : kind === 'thread' ? (isImperial ? 'per yard' : 'per metre') : 'each')
  const setPrice = (line: CostLine, typed: number | null) => {
    const price = typed === null ? null : typed / scaleOf(line)
    if (line.kind === 'thread') return change({ ...prices, threadPerM: price })
    const group = line.kind === 'leather' ? 'leather' : 'fittings'
    const key = line.kind === 'leather' ? line.label : list.fittings.find(({ label }) => label === line.label)!.key
    const kept = Object.entries(prices[group]).filter(([known]) => known !== key)
    change({ ...prices, [group]: Object.fromEntries(price === null ? kept : [...kept, [key, price]]) })
  }

  return (
    <div className="modal-backdrop" onClick={onClose} onKeyDown={(event) => { if (event.key === 'Escape') onClose() }} role="presentation">
      <div className="cutting-list-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="cutting-list-title">
        <div className="layer-color-modal-header">
          <h2 id="cutting-list-title">{t(sheet === 'list' ? 'Cutting list' : 'Making instructions')}</h2>
          <button type="button" onClick={() => showCuttingList(sheet === 'list' ? 'steps' : 'list')}>{t(sheet === 'list' ? 'Making instructions' : 'Cutting list')}</button>
          <button type="button" autoFocus onClick={onClose}>{t('Done')}</button>
        </div>
        {list.pieces.length === 0
          ? <p className="hint">{t('There are no pattern pieces with a closed outline yet. Select an outline and make it a piece first.')}</p>
          : (
            <div className="cutting-list-body">
              <div className="cutting-list-form">
                <label className="field-row"><span>{t('Name on the page')}</span><input type="text" value={title} placeholder={t('Untitled pattern')} onChange={(event) => setTitle(event.target.value)} /></label>
                <label className="field-row">
                  <span>{t('Paper')}</span>
                  <select value={paper} onChange={(event) => setPaper(event.target.value as PrintPaper)}>
                    <option value="letter">{t('Letter (215.9 x 279.4mm)')}</option>
                    <option value="a4">{t('A4 (210 x 297mm)')}</option>
                  </select>
                </label>
                {sheet === 'steps' && <p className="hint">{t('The steps are read off the drawing. Change their order, add your own or write notes under “Making steps” in the 3D view.')}</p>}
                {sheet === 'list' && <>
                <h3>{t('What you pay')}</h3>
                <p className="hint">{t('Leave a price empty if you do not know it. Prices stay in this browser for the next pattern.')}</p>
                <label className="field-row"><span>{t('Currency')}</span><input type="text" maxLength={4} value={prices.currency} onChange={(event) => change({ ...prices, currency: event.target.value })} /></label>
                {lines.map((line) => {
                  const label = line.kind === 'fitting' ? line.label : t(line.label)
                  const productId = line.kind === 'fitting' ? list.fittings.find((entry) => entry.label === line.label)?.productId : undefined
                  const there = productId ? have[productId] ?? 0 : null
                  return (
                    <label className="field-row" key={`${line.kind}:${line.label}:${displayUnit}`}>
                      <span>{label} <small>{amountText(line, displayUnit)}, {perText(line)}{there !== null && `. ${t(there >= line.amount ? '{count} in your drawer, enough' : '{count} in your drawer, {more} to buy').replace('{count}', String(there)).replace('{more}', String(line.amount - there))}`}</small></span>
                      <PriceField label={`${label}, ${perText(line)}`} value={line.each === null ? null : line.each * scaleOf(line)} onChange={(price) => setPrice(line, price)} />
                    </label>
                  )
                })}
                <label className="field-row">
                  <span>{t('Leather cut from')}</span>
                  <select value={source} onChange={(event) => { const chosen = LEATHER_SOURCES.find(({ id }) => id === event.target.value); if (chosen) change({ ...prices, wastePercent: chosen.wastePercent }) }}>
                    {LEATHER_SOURCES.map(({ id, name, wastePercent }) => <option key={id} value={id}>{`${t(name)} (+${wastePercent}%)`}</option>)}
                    {source === 'own' && <option value="own">{`${t('Your own figure')} (+${prices.wastePercent}%)`}</option>}
                  </select>
                </label>
                <label className="field-row">
                  <span>{t('Extra leather for offcuts (%)')}</span>
                  <input type="number" min={0} max={300} step={5} value={prices.wastePercent} onChange={(event) => change({ ...prices, wastePercent: Math.min(300, Math.max(0, Number(event.target.value) || 0)) })} />
                </label>
                {layoutNotes(list, t, displayUnit).map((note) => <p className="hint" key={note}>{note}</p>)}
                {lines.some(({ cost }) => cost !== null) && <p className="cutting-list-total" role="status"><span>{t(isComplete ? 'Total' : 'Total so far')}</span> <strong>{moneyText(total, prices.currency)}</strong></p>}
                </>}
                <ToolList tools={list.tools} />
                <div className="cutting-list-actions">
                  <button type="button" onClick={() => void save('pdf')}>{t('Save PDF')}</button>
                  <button type="button" onClick={() => void print()}>{t('Print')}</button>
                  <button type="button" onClick={() => void save('docx')}>{t('Save for Word')}</button>
                </div>
                {notice && <p className="hint" role="alert">{notice}</p>}
                {shown && shown.laid.missing.length > 0 && <p className="hint">{t('The page has no letters for {letters} and shows boxes instead.').replace('{letters}', () => shown.laid.missing.join(' '))}</p>}
              </div>
              <div className="cutting-list-page" role="group" aria-label={t('The page as it prints')} aria-busy={!isCurrent}>
                {shown
                  ? shown.laid.pages.map((page, index, { length }) => (
                    <img
                      key={index} src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(page)}`} width={shown.laid.pageSizes[index].widthPt} height={shown.laid.pageSizes[index].heightPt}
                      alt={`${t('Page {page} of {count}').replace('{page}', String(index + 1)).replace('{count}', String(length))}\n${shown.laid.pageText[index]}`}
                    />
                  ))
                  : !notice && <p className="hint">{t('Making the page…')}</p>}
              </div>
            </div>
          )}
      </div>
    </div>
  )
}
