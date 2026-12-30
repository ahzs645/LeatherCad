import { useMemo, useRef, useState } from 'react'
import { useEditorLocale, useTranslate } from '../hooks/useTranslate'
import { buildCuttingList } from '../ops/cutting-list'
import { costsOf, loadPrices, savePrices, type CostLine, type MaterialPrices } from '../ops/material-prices'
import { amountText, cuttingListHtml, DM2_PER_FT2, fitOnePage, M_PER_YARD, moneyText, printSheet } from '../preview/cutting-list-sheet'
import type { PrintPaper } from '../preview/print-preview'
import { useEditorDocumentSelector } from '../state/providers/EditorDocumentStateProvider'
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

export function CuttingListModal({ onClose }: { onClose: () => void }) {
  const t = useTranslate()
  const language = useEditorLocale()
  const drawing = useEditorDocumentSelector(({ shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, threePreviewSettings, documentName }) =>
    ({ shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, thicknessMm: threePreviewSettings.thicknessMm, documentName }))
  const displayUnit = useEditorUISelector((state) => state.displayUnit)
  const printPaper = useEditorPanelSelector((state) => state.printPaper)
  const [prices, setPrices] = useState(loadPrices)
  const [paper, setPaper] = useState<PrintPaper>(printPaper)
  const [title, setTitle] = useState((drawing.documentName ?? '').replace(/(\.doc)?\.(json|lcad|lcc)$/i, ''))
  const [notice, setNotice] = useState('')
  const [frameHeight, setFrameHeight] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)

  const { shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, thicknessMm } = drawing
  const list = useMemo(() => buildCuttingList({ objects: shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins }, thicknessMm),
    [shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, thicknessMm])
  const { lines, total, isComplete } = costsOf(list, prices)
  const html = useMemo(() => cuttingListHtml(list, {
    title: title.trim() || t('Untitled pattern'), thicknessMm, unit: displayUnit, paper, prices, t, language, date: new Date().toLocaleDateString(language, { dateStyle: 'medium' }),
  }), [list, title, thicknessMm, displayUnit, paper, prices, t, language])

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
          <h2 id="cutting-list-title">{t('Cutting list')}</h2>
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
                <h3>{t('What you pay')}</h3>
                <p className="hint">{t('Leave a price empty if you do not know it. Prices stay in this browser for the next pattern.')}</p>
                <label className="field-row"><span>{t('Currency')}</span><input type="text" maxLength={4} value={prices.currency} onChange={(event) => change({ ...prices, currency: event.target.value })} /></label>
                {lines.map((line) => {
                  const label = line.kind === 'fitting' ? line.label : t(line.label)
                  return (
                    <label className="field-row" key={`${line.kind}:${line.label}:${displayUnit}`}>
                      <span>{label} <small>{amountText(line, displayUnit)}, {perText(line)}</small></span>
                      <PriceField label={`${label}, ${perText(line)}`} value={line.each === null ? null : line.each * scaleOf(line)} onChange={(price) => setPrice(line, price)} />
                    </label>
                  )
                })}
                <label className="field-row">
                  <span>{t('Extra leather for offcuts (%)')}</span>
                  <input type="number" min={0} max={300} step={5} value={prices.wastePercent} onChange={(event) => change({ ...prices, wastePercent: Math.min(300, Math.max(0, Number(event.target.value) || 0)) })} />
                </label>
                {lines.some(({ cost }) => cost !== null) && <p className="cutting-list-total" role="status"><span>{t(isComplete ? 'Total' : 'Total so far')}</span> <strong>{moneyText(total, prices.currency)}</strong></p>}
                <button type="button" onClick={() => setNotice(printSheet(html, paper) ? '' : t('The browser did not open the page. Allow pop-ups for this site and try again.'))}>{t('Print or save as PDF')}</button>
                {notice && <p className="hint" role="alert">{notice}</p>}
              </div>
              <div className="cutting-list-page" data-paper={paper}>
                <iframe
                  ref={frame} title={t('The page as it prints')} srcDoc={html} style={{ height: frameHeight || undefined }}
                  onLoad={() => {
                    const page = frame.current?.contentDocument
                    if (!page) return
                    fitOnePage(page, paper)
                    setFrameHeight(page.documentElement.scrollHeight)
                  }}
                />
              </div>
            </div>
          )}
      </div>
    </div>
  )
}
