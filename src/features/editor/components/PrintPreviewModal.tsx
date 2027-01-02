import { useId } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { clamp } from '../cad/cad-geometry'
import {
  resolvePrintCalibrationDpi,
  type PrintOrientation,
  type PrintPaper,
  type PrintPlan,
} from '../preview/print-preview'
import { ModalWindow } from './ModalWindow'
import './PrintPreviewModal.css'

type PrintPreviewModalProps = {
  open: boolean
  onClose: () => void
  printPaper: PrintPaper
  onSetPrintPaper: (paper: PrintPaper) => void
  printOrientation: PrintOrientation
  onSetPrintOrientation: (orientation: PrintOrientation) => void
  printIntoMargin: boolean
  onSetPrintIntoMargin: (enabled: boolean) => void
  printScalePercent: number
  onSetPrintScalePercent: (scalePercent: number) => void
  printCalibrationXPercent: number
  onSetPrintCalibrationXPercent: (scalePercent: number) => void
  printCalibrationYPercent: number
  onSetPrintCalibrationYPercent: (scalePercent: number) => void
  printTileX: number
  onSetPrintTileX: (tileX: number) => void
  printTileY: number
  onSetPrintTileY: (tileY: number) => void
  printOverlapMm: number
  onSetPrintOverlapMm: (overlapMm: number) => void
  printMarginMm: number
  onSetPrintMarginMm: (marginMm: number) => void
  printSelectedOnly: boolean
  onSetPrintSelectedOnly: (enabled: boolean) => void
  printRulerInside: boolean
  onSetPrintRulerInside: (enabled: boolean) => void
  printRulerAnchorTileIndex: number | null
  onSetPrintRulerAnchorTileIndex: (tileIndex: number | null) => void
  printInColor: boolean
  onSetPrintInColor: (enabled: boolean) => void
  printStitchAsDots: boolean
  onSetPrintStitchAsDots: (enabled: boolean) => void
  printLineThicknessScalePercent: number
  onSetPrintLineThicknessScalePercent: (scalePercent: number) => void
  printShowIgnoredLineTypes: boolean
  onSetPrintShowIgnoredLineTypes: (enabled: boolean) => void
  printPlan: PrintPlan | null
  showPrintAreas: boolean
  onTogglePrintAreas: () => void
  onFitPages: () => void
  onOpenPrintTiles: () => void
}

export function PrintPreviewModal({
  open,
  onClose,
  printPaper,
  onSetPrintPaper,
  printOrientation,
  onSetPrintOrientation,
  printIntoMargin,
  onSetPrintIntoMargin,
  printScalePercent,
  onSetPrintScalePercent,
  printCalibrationXPercent,
  onSetPrintCalibrationXPercent,
  printCalibrationYPercent,
  onSetPrintCalibrationYPercent,
  printTileX,
  onSetPrintTileX,
  printTileY,
  onSetPrintTileY,
  printOverlapMm,
  onSetPrintOverlapMm,
  printMarginMm,
  onSetPrintMarginMm,
  printSelectedOnly,
  onSetPrintSelectedOnly,
  printRulerInside,
  onSetPrintRulerInside,
  printRulerAnchorTileIndex,
  onSetPrintRulerAnchorTileIndex,
  printInColor,
  onSetPrintInColor,
  printStitchAsDots,
  onSetPrintStitchAsDots,
  printLineThicknessScalePercent,
  onSetPrintLineThicknessScalePercent,
  printShowIgnoredLineTypes,
  onSetPrintShowIgnoredLineTypes,
  printPlan,
  showPrintAreas,
  onTogglePrintAreas,
  onFitPages,
  onOpenPrintTiles,
}: PrintPreviewModalProps) {
  const t = useTranslate(), tileId = useId()
  if (!open) {
    return null
  }

  const activeDpiX = resolvePrintCalibrationDpi(printOrientation === 'landscape' ? printCalibrationYPercent : printCalibrationXPercent)
  const activeDpiY = resolvePrintCalibrationDpi(printOrientation === 'landscape' ? printCalibrationXPercent : printCalibrationYPercent)

  const check = (label: string, checked: boolean, onChange: (enabled: boolean) => void) => (
    <label className="check-row"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />{t(label)}</label>
  )
  const percent = (label: string, value: number, onChange: (value: number) => void, min: number, max: number, step: number) => (
    <label className="field-row"><span>{t(label)}</span>
      <input type="number" min={min} max={max} step={step} value={value} onChange={(event) => onChange(clamp(Number(event.target.value) || 100, min, max))} />
    </label>
  )
  const millimetres = (label: string, value: number, onChange: (value: number) => void, disabled = false) => (
    <label className="field-row"><span>{t(label)}</span>
      <input type="number" min={0} max={30} step={0.5} value={value} disabled={disabled} onChange={(event) => onChange(clamp(Number(event.target.value) || 0, 0, 30))} />
    </label>
  )
  const tiles = (label: string, pages: string, value: number, onChange: (value: number) => void) => (
    <div className="field-row">
      <label htmlFor={tileId + label}>{t(label)}</label>
      <div className="print-tiles">
        <button type="button" aria-label={`${t(pages)}: ${t('Remove')}`} title={t('Remove')} disabled={value <= 1} onClick={() => onChange(clamp(value - 1, 1, 25))}>−</button>
        <input id={tileId + label} type="number" min={1} max={25} value={value} onChange={(event) => onChange(clamp(Number(event.target.value) || 1, 1, 25))} />
        <button type="button" aria-label={`${t(pages)}: ${t('Add')}`} title={t('Add')} onClick={() => onChange(clamp(value + 1, 1, 25))}>+</button>
      </div>
    </div>
  )

  return (
    <ModalWindow
      title={t('Print Preview + Tiling', 'Print preview and tiles')} size="l" onClose={onClose}
      footer={<>
        <button type="button" onClick={onFitPages} disabled={!printPlan}>{t('Use enough pages')}</button>
        <button type="button" className="button-primary" onClick={onOpenPrintTiles} disabled={!printPlan}>{t('Open Printable Tiles', 'Open printable tiles')}</button>
      </>}
    >
      <div className="window-columns">
        <div className="window-column">
          <div className="window-section">
            <h3>{t('Page')}</h3>
            <label className="field-row">
              <span>{t('Paper')}</span>
              <select aria-label={t('Paper')} value={printPaper} onChange={(event) => onSetPrintPaper(event.target.value as PrintPaper)}>
                <option value="letter">{t('Letter (215.9 x 279.4mm)')}</option>
                <option value="a4">{t('A4 (210 x 297mm)')}</option>
              </select>
            </label>
            <label className="field-row">
              <span>{t('Orientation')}</span>
              <select aria-label={t('Orientation')} value={printOrientation} onChange={(event) => onSetPrintOrientation(event.target.value as PrintOrientation)}>
                <option value="portrait">{t('Portrait')}</option>
                <option value="landscape">{t('Landscape (auto-flips calibration X/Y)')}</option>
              </select>
            </label>
            {tiles('Tile X', 'Pages X', printTileX, onSetPrintTileX)}
            {tiles('Tile Y', 'Pages Y', printTileY, onSetPrintTileY)}
            {millimetres('Overlap (mm)', printOverlapMm, onSetPrintOverlapMm)}
            {millimetres('Margin (mm)', printMarginMm, onSetPrintMarginMm, printIntoMargin)}
            {check('Print into margin (treat the gutter as printable area)', printIntoMargin, onSetPrintIntoMargin)}
          </div>
          <div className="window-section">
            <h3>{t('Size on paper')}</h3>
            {percent('Scale (%)', printScalePercent, onSetPrintScalePercent, 1, 400, 1)}
            {percent('Calibration X (%)', printCalibrationXPercent, onSetPrintCalibrationXPercent, 50, 200, 0.1)}
            {percent('Calibration Y (%)', printCalibrationYPercent, onSetPrintCalibrationYPercent, 50, 200, 0.1)}
          </div>
        </div>
        <div className="window-column">
          <div className="window-section">
            <h3>{t('What to print')}</h3>
            {check('Print selected shapes only', printSelectedOnly, onSetPrintSelectedOnly)}
            {check('Ruler inside page', printRulerInside, onSetPrintRulerInside)}
            {check('Print in color', printInColor, onSetPrintInColor)}
            {check('Render stitch holes as dots', printStitchAsDots, onSetPrintStitchAsDots)}
            {check('Show non-print line types', printShowIgnoredLineTypes, onSetPrintShowIgnoredLineTypes)}
            {percent('Line thickness (%)', printLineThicknessScalePercent, onSetPrintLineThicknessScalePercent, 5, 400, 5)}
            <label className="check-row"><input type="checkbox" checked={showPrintAreas} onChange={onTogglePrintAreas} />{t('Show print areas on the drawing')}</label>
          </div>
          {printPlan ? (
            <div className="window-section">
              <h3>{t('Result')}</h3>
              <ul className="print-result">
                <li>{t('print.sourceBounds', 'Source bounds: {width} × {height} mm').replace('{width}', String(printPlan.sourceBounds.width)).replace('{height}', String(printPlan.sourceBounds.height))}</li>
                <li>{t('print.coverage', 'Coverage: {width} × {height} mm').replace('{width}', String(printPlan.contentWidthMm)).replace('{height}', String(printPlan.contentHeightMm))}</li>
                <li>{t('print.pages', 'Pages: {count}').replace('{count}', String(printPlan.tiles.length))}</li>
                <li>{t('print.activeDpi', 'Active DPI: {x} × {y}').replace('{x}', String(activeDpiX)).replace('{y}', String(activeDpiY))}</li>
                <li>{t('print.colorRuler', 'Color: {color} | Ruler: {ruler}').replace('{color}', t(printInColor ? 'On' : 'Off')).replace('{ruler}', t(printRulerInside ? 'Inside' : 'Outside'))}</li>
                <li>{t('print.lineSummary', 'Line thickness: {percent}% | Non-print lines: {visibility}').replace('{percent}', String(printLineThicknessScalePercent)).replace('{visibility}', t(printShowIgnoredLineTypes ? 'Shown' : 'Hidden'))}</li>
              </ul>
              {(printPlan.sourceBounds.width * printPlan.effectiveScaleX > printPlan.contentWidthMm + 0.001 ||
                printPlan.sourceBounds.height * printPlan.effectiveScaleY > printPlan.contentHeightMm + 0.001) && (
                <p className="window-notice is-problem" role="status">{t('The drawing exceeds these pages at this scale. Choose “Use enough pages” to print the complete pattern.')}</p>
              )}
              {printRulerInside && printPlan.tiles.length > 1 && (
                <label className="field-row">
                  <span>{t('Anchor the 100mm XY ruler on which page?')}</span>
                  <select value={printRulerAnchorTileIndex ?? ''} onChange={(event) => onSetPrintRulerAnchorTileIndex(event.target.value === '' ? null : Number(event.target.value))}>
                    <option value="">{t('Auto')}</option>
                    {printPlan.tiles.map((_, tileIndex) => (
                      <option key={tileIndex} value={tileIndex}>{t('print.page', 'Page {count}').replace('{count}', String(tileIndex + 1))}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          ) : (
            <p className="window-notice">{t('No shapes available for print preview with current filters.')}</p>
          )}
        </div>
      </div>
    </ModalWindow>
  )
}
