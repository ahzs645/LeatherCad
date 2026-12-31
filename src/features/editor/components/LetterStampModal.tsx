import { useEffect, useRef, useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import type { LetterStampParams } from '../ops/letter-stamp-ops'
import { computeStampPlacements, getDefaultLetterStampParams } from '../ops/letter-stamp-ops'
import {
  createLetterStampFontSet,
  loadLetterStampFontSets,
  parseLetterStampFontSets,
  saveLetterStampFontSets,
  serializeLetterStampFontSets,
  type LetterStampFontSet,
} from '../ops/letter-stamp-fontsets'
import { ModalWindow } from './ModalWindow'

type LetterStampModalProps = {
  open: boolean
  onClose: () => void
  onGenerate: (params: LetterStampParams) => void
  defaultLayerId: string
  defaultLineTypeId: string
}

export function LetterStampModal({
  open,
  onClose,
  onGenerate,
  defaultLayerId,
  defaultLineTypeId,
}: LetterStampModalProps) {
  const t = useTranslate()
  const defaults = getDefaultLetterStampParams()

  const [text, setText] = useState(defaults.text)
  const [stampSizeMm, setStampSizeMm] = useState(defaults.stampSizeMm)
  const [spacingMm, setSpacingMm] = useState(defaults.spacingMm)
  const [lineSpacingMm, setLineSpacingMm] = useState(defaults.lineSpacingMm)
  const [alignment, setAlignment] = useState<'left' | 'center' | 'right'>(defaults.alignment)
  const [baselineAngleDeg, setBaselineAngleDeg] = useState(defaults.baselineAngleDeg)
  const [fontFamily, setFontFamily] = useState(defaults.fontFamily)
  const [fontSets, setFontSets] = useState<LetterStampFontSet[]>(() => loadLetterStampFontSets())
  const [selectedFontSetId, setSelectedFontSetId] = useState('')
  const [calcSummary, setCalcSummary] = useState('')
  /** The name being typed: for the chosen font set, or for a new one. */
  const [naming, setNaming] = useState<{ isNew: boolean; name: string } | null>(null)
  const [importFailed, setImportFailed] = useState(false)
  const importInputRef = useRef<HTMLInputElement | null>(null)
  const nameInputRef = useRef<HTMLInputElement | null>(null)
  const fontInputRef = useRef<HTMLInputElement | null>(null)
  const namingWhat = naming && (naming.isNew ? 'new' : selectedFontSetId)
  useEffect(() => { if (namingWhat) nameInputRef.current?.select() }, [namingWhat])

  if (!open) {
    return null
  }

  function handleGenerate() {
    onGenerate({
      text,
      stampSizeMm,
      spacingMm,
      lineSpacingMm,
      alignment,
      baselineAngleDeg,
      origin: { x: 0, y: 0 },
      fontFamily,
      layerId: defaultLayerId,
      lineTypeId: defaultLineTypeId,
    })
  }

  function persistFontSets(nextFontSets: LetterStampFontSet[]) {
    setFontSets(nextFontSets)
    saveLetterStampFontSets(nextFontSets)
  }

  function handleApplyFontSet(id: string) {
    setSelectedFontSetId(id)
    setNaming(null)
    const fontSet = fontSets.find((entry) => entry.id === id)
    if (!fontSet) {
      return
    }
    setFontFamily(fontSet.fontFamily)
    setStampSizeMm(fontSet.stampSizeMm)
    setSpacingMm(fontSet.spacingMm)
    setLineSpacingMm(fontSet.lineSpacingMm)
  }

  function handleName() {
    const name = naming?.name.trim()
    if (!naming || !name) {
      return
    }
    setNaming(null)
    if (!naming.isNew) {
      persistFontSets(fontSets.map((entry) => entry.id === selectedFontSetId ? { ...entry, name } : entry))
      return
    }
    const fontSet = createLetterStampFontSet({
      name,
      fontFamily,
      stampSizeMm,
      spacingMm,
      lineSpacingMm,
    })
    persistFontSets([fontSet, ...fontSets])
    setSelectedFontSetId(fontSet.id)
  }

  function handleDeleteFontSet() {
    if (!selectedFontSetId) {
      return
    }
    persistFontSets(fontSets.filter((entry) => entry.id !== selectedFontSetId))
    setSelectedFontSetId('')
    setNaming(null)
  }

  const nameNewFontSet = () => setNaming({ isNew: true, name: `${fontFamily} ${stampSizeMm}mm` })

  function handleSaveFontSetChanges() {
    if (!selectedFontSetId) {
      nameNewFontSet()
      return
    }
    persistFontSets(fontSets.map((fontSet) =>
      fontSet.id === selectedFontSetId
        ? { ...fontSet, fontFamily, stampSizeMm, spacingMm, lineSpacingMm }
        : fontSet,
    ))
  }

  function handleRenameFontSet() {
    const selected = fontSets.find((entry) => entry.id === selectedFontSetId)
    if (selected) setNaming({ isNew: false, name: selected.name })
  }

  function handleExportFontSets() {
    const blob = new Blob([serializeLetterStampFontSets(fontSets)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'letter-stamp-font-sets.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function handleImportFontSets(file: File | null) {
    if (!file) {
      return
    }
    setImportFailed(false)
    try {
      const imported = parseLetterStampFontSets(await file.text())
      persistFontSets([...imported, ...fontSets])
      setSelectedFontSetId(imported[0]?.id ?? selectedFontSetId)
      setNaming(null)
    } catch {
      setImportFailed(true)
    } finally {
      if (importInputRef.current) {
        importInputRef.current.value = ''
      }
    }
  }

  function handleMakePlaceholder() {
    setText('ABCDEFGHIJKLMNOPQRSTUVWXYZ\n0123456789')
  }

  function handleEditFont() {
    fontInputRef.current?.focus()
    fontInputRef.current?.select()
  }

  function handleCalc() {
    const placements = computeStampPlacements({
      text,
      stampSizeMm,
      spacingMm,
      lineSpacingMm,
      alignment,
      baselineAngleDeg,
      origin: { x: 0, y: 0 },
      fontFamily,
      layerId: defaultLayerId,
      lineTypeId: defaultLineTypeId,
    })
    const rows = new Set(placements.map((placement) => placement.row)).size
    setCalcSummary(fillText(t(rows === 1 ? '{stamps} stamps across {rows} line' : '{stamps} stamps across {rows} lines'), { stamps: placements.length, rows }))
  }

  return (
    <ModalWindow
      title={t('Letter stamp')}
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" onClick={handleGenerate}>{t('Generate')}</button>
      </>}
    >
      <div className="window-section">
        <label className="field-stack">
          <span>{t('Text')}</span>
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="button-row">
          <button type="button" onClick={handleMakePlaceholder}>{t('Fill in A–Z and 0–9')}</button>
          <button type="button" onClick={handleCalc}>{t('Count stamps')}</button>
          {calcSummary && <span className="hint">{calcSummary}</span>}
        </div>
      </div>

      <div className="window-section">
        <label className="field-row">
          <span>{t('Stamp size (mm)')}</span>
          <input
            type="number"
            min={4}
            max={20}
            step={0.5}
            value={stampSizeMm}
            onChange={(e) => setStampSizeMm(Number(e.target.value))}
          />
        </label>
        <label className="field-row">
          <span>{t('Spacing (mm)')}</span>
          <input
            type="number"
            min={0}
            max={20}
            step={0.5}
            value={spacingMm}
            onChange={(e) => setSpacingMm(Number(e.target.value))}
          />
        </label>
        <label className="field-row">
          <span>{t('Line spacing (mm)')}</span>
          <input
            type="number"
            min={0}
            max={30}
            step={0.5}
            value={lineSpacingMm}
            onChange={(e) => setLineSpacingMm(Number(e.target.value))}
          />
        </label>
        <label className="field-row">
          <span>{t('Alignment')}</span>
          <select value={alignment} onChange={(e) => setAlignment(e.target.value as 'left' | 'center' | 'right')}>
            <option value="left">{t('Left')}</option>
            <option value="center">{t('Center')}</option>
            <option value="right">{t('Right')}</option>
          </select>
        </label>
        <label className="field-row">
          <span>{t('Baseline angle (deg)')}</span>
          <input
            type="number"
            min={0}
            max={360}
            step={1}
            value={baselineAngleDeg}
            onChange={(e) => setBaselineAngleDeg(Number(e.target.value))}
          />
        </label>
        <label className="field-row">
          <span>{t('Font family')}</span>
          <input ref={fontInputRef} type="text" value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} />
        </label>
      </div>

      <div className="window-section">
        <label className="field-row">
          <span>{t('Font set')}</span>
          <select value={selectedFontSetId} onChange={(e) => handleApplyFontSet(e.target.value)}>
            <option value="">{t('Not saved')}</option>
            {fontSets.map((fontSet) => (
              <option key={fontSet.id} value={fontSet.id}>
                {fontSet.name}
              </option>
            ))}
          </select>
        </label>
        <div className="button-row">
          <button type="button" onClick={handleSaveFontSetChanges}>{t(selectedFontSetId ? 'Save changes' : 'Save font set')}</button>
          <button type="button" onClick={nameNewFontSet}>{t('Save as')}</button>
          <button type="button" onClick={handleRenameFontSet} disabled={!selectedFontSetId}>{t('Rename')}</button>
          <button type="button" onClick={handleEditFont}>{t('Edit font')}</button>
          <button type="button" onClick={() => importInputRef.current?.click()}>{t('Import')}</button>
          <button type="button" onClick={handleExportFontSets} disabled={fontSets.length === 0}>{t('Export')}</button>
          <button type="button" className="button-danger" onClick={handleDeleteFontSet} disabled={!selectedFontSetId}>{t('Delete font set')}</button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => void handleImportFontSets(event.target.files?.[0] ?? null)}
          />
        </div>
        {naming && (
          <form className="window-section" onSubmit={(event) => { event.preventDefault(); handleName() }}>
            <label className="field-row">
              <span>{t('Font set name')}</span>
              <input ref={nameInputRef} type="text" value={naming.name} onChange={(event) => setNaming({ ...naming, name: event.target.value })} />
            </label>
            <div className="button-row">
              <button type="submit" disabled={!naming.name.trim()}>{t(naming.isNew ? 'Save font set' : 'Rename')}</button>
              <button type="button" onClick={() => setNaming(null)}>{t('Cancel')}</button>
            </div>
          </form>
        )}
        {importFailed && <p className="window-notice is-problem" role="alert">{t('Could not import letter stamp font sets')}</p>}
      </div>
    </ModalWindow>
  )
}
