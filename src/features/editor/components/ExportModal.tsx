import { useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { ModalWindow } from './ModalWindow'

type ExportFormat = 'json' | 'lcad' | 'stl' | 'garment-json' | 'lcc' | 'svg' | 'pdf' | 'dxf' | 'laser-svg'

type ExportModalProps = {
  open: boolean
  onClose: () => void
  showPrintAreas: boolean
  onTogglePrintAreas: () => void
  onOpenExportOptions: () => void
  onOpenPrintPreview: () => void
  onSaveJson: () => void
  onSaveLcad: () => void
  onOpenStlExport: () => void
  onExportGarmentJson: () => void
  onSaveLcc: () => void
  onExportSvg: () => void
  onExportPdf: () => void
  onExportDxf: () => void
  onExportLaserSvg: () => void
  onCopySvg: (kind: 'drawing' | 'cutter') => void
}

const FORMAT_OPTIONS: Array<{ value: ExportFormat; label: string; description: string }> = [
  { value: 'json', label: 'JSON document', description: 'Saves the editable project state as a JSON file.' },
  { value: 'lcad', label: 'LCAD (Web)', description: 'Exports supported geometry in the Leathercraft CAD Web format, with conversion warnings.' },
  { value: 'stl', label: 'STL / jig', description: 'Opens thickness, stitch-hole and positioning-jig settings for 3D printing.' },
  { value: 'garment-json', label: 'Garment JSON', description: 'Exports ordered piece geometry, seams, and 3D placements for interchange.' },
  { value: 'lcc', label: 'LCC (LeathercraftCAD)', description: 'Saves in LeathercraftCAD v2.8 format for cross-app compatibility.' },
  { value: 'svg', label: 'SVG', description: 'Vector export for editing, plotting, and browser preview.' },
  { value: 'pdf', label: 'PDF', description: 'Print-friendly export for sharing and archive workflows.' },
  { value: 'dxf', label: 'DXF', description: 'CAD export for CAM/CNC workflows with DXF options.' },
  { value: 'laser-svg', label: 'SVG for a cutter', description: 'Hairlines at true size with a layer and colour for each job: labels, marks, folds, holes, then cuts from the inside out.' },
]

export function ExportModal({
  open,
  onClose,
  showPrintAreas,
  onTogglePrintAreas,
  onOpenExportOptions,
  onOpenPrintPreview,
  onSaveJson,
  onSaveLcad,
  onOpenStlExport,
  onExportGarmentJson,
  onSaveLcc,
  onExportSvg,
  onExportPdf,
  onExportDxf,
  onExportLaserSvg,
  onCopySvg,
}: ExportModalProps) {
  const t = useTranslate()
  const [format, setFormat] = useState<ExportFormat>('svg')

  if (!open) {
    return null
  }

  const selectedFormat = FORMAT_OPTIONS.find((option) => option.value === format) ?? FORMAT_OPTIONS[0]
  const primaryActionLabel =
    format === 'json' ? 'Save JSON' : format === 'lcad' ? 'Save LCAD' : format === 'stl' ? 'Configure STL / jig' : format === 'garment-json' ? 'Export garment JSON' : format === 'lcc' ? 'Save LCC' : `Export ${selectedFormat.label}`

  const handleRunExport = () => {
    if (format === 'lcad') { onSaveLcad(); onClose(); return }
    if (format === 'stl') { onClose(); onOpenStlExport(); return }
    if (format === 'json') {
      onSaveJson()
      onClose()
      return
    }

    if (format === 'lcc') {
      onSaveLcc()
      onClose()
      return
    }

    if (format === 'garment-json') {
      onExportGarmentJson()
      onClose()
      return
    }

    if (format === 'svg') {
      onExportSvg()
      onClose()
      return
    }

    if (format === 'pdf') {
      onExportPdf()
      onClose()
      return
    }

    if (format === 'dxf') {
      onExportDxf()
      onClose()
      return
    }

    onExportLaserSvg()
    onClose()
  }

  const handleOpenExportOptions = () => {
    onClose()
    onOpenExportOptions()
  }

  const handleOpenPrintPreview = () => {
    onClose()
    onOpenPrintPreview()
  }

  return (
    <ModalWindow
      title={t('export.center', 'Export center')}
      subtitle={t('Pick an output format, then run the export.')}
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        {(format === 'svg' || format === 'laser-svg') && (
          <button type="button" data-testid="copy-svg" onClick={() => { onCopySvg(format === 'svg' ? 'drawing' : 'cutter'); onClose() }}>{t('Copy SVG')}</button>
        )}
        <button type="button" className="button-primary" onClick={handleRunExport}>{t(`export.run.${format}`, primaryActionLabel)}</button>
      </>}
    >
      <div className="window-section">
        <label className="field-row">
          <span>{t('export.format', 'Format')}</span>
          <select value={format} onChange={(event) => setFormat(event.target.value as ExportFormat)}>
            {FORMAT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(`export.format.${option.value}`, option.label)}
              </option>
            ))}
          </select>
        </label>
        <p className="hint">{t(selectedFormat.description)}</p>
      </div>
      <div className="window-section">
        <h3>{t('Before you export')}</h3>
        <div className="button-row">
          <button type="button" onClick={handleOpenExportOptions}>{t('Export options')}</button>
          <button type="button" onClick={handleOpenPrintPreview}>{t('Print preview')}</button>
        </div>
        <label className="check-row"><input type="checkbox" checked={showPrintAreas} onChange={onTogglePrintAreas} />{t('Show print areas on the drawing')}</label>
      </div>
    </ModalWindow>
  )
}
