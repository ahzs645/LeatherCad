import { useRef, useState } from 'react'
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
  const importInputRef = useRef<HTMLInputElement | null>(null)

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
    const fontSet = fontSets.find((entry) => entry.id === id)
    if (!fontSet) {
      return
    }
    setFontFamily(fontSet.fontFamily)
    setStampSizeMm(fontSet.stampSizeMm)
    setSpacingMm(fontSet.spacingMm)
    setLineSpacingMm(fontSet.lineSpacingMm)
  }

  function handleSaveFontSet() {
    const name = window.prompt('Font set name', `${fontFamily} ${stampSizeMm}mm`)?.trim()
    if (!name) {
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
  }

  function handleSaveFontSetChanges() {
    if (!selectedFontSetId) {
      handleSaveFontSet()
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
    if (!selected) {
      return
    }
    const name = window.prompt('Font set name', selected.name)?.trim()
    if (!name) {
      return
    }
    persistFontSets(fontSets.map((entry) => entry.id === selected.id ? { ...entry, name } : entry))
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
    try {
      const imported = parseLetterStampFontSets(await file.text())
      persistFontSets([...imported, ...fontSets])
      setSelectedFontSetId(imported[0]?.id ?? selectedFontSetId)
    } catch {
      window.alert('Could not import letter stamp font sets')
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
    const nextFont = window.prompt('Font family', fontFamily)?.trim()
    if (nextFont) {
      setFontFamily(nextFont)
    }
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
    setCalcSummary(`${placements.length} stamps across ${rows} line${rows === 1 ? '' : 's'}`)
  }

  return (
    <ModalWindow
      title="Letter stamp"
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="button-primary" onClick={handleGenerate}>Generate</button>
      </>}
    >
      <div className="window-section">
        <label className="field-stack">
          <span>Text</span>
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="button-row">
          <button type="button" onClick={handleMakePlaceholder}>Fill in A–Z and 0–9</button>
          <button type="button" onClick={handleCalc}>Count stamps</button>
          {calcSummary && <span className="hint">{calcSummary}</span>}
        </div>
      </div>

      <div className="window-section">
        <label className="field-row">
          <span>Stamp size (mm)</span>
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
          <span>Spacing (mm)</span>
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
          <span>Line spacing (mm)</span>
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
          <span>Alignment</span>
          <select value={alignment} onChange={(e) => setAlignment(e.target.value as 'left' | 'center' | 'right')}>
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>
        <label className="field-row">
          <span>Baseline angle (deg)</span>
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
          <span>Font family</span>
          <input type="text" value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} />
        </label>
      </div>

      <div className="window-section">
        <label className="field-row">
          <span>Font set</span>
          <select value={selectedFontSetId} onChange={(e) => handleApplyFontSet(e.target.value)}>
            <option value="">Not saved</option>
            {fontSets.map((fontSet) => (
              <option key={fontSet.id} value={fontSet.id}>
                {fontSet.name}
              </option>
            ))}
          </select>
        </label>
        <div className="button-row">
          <button type="button" onClick={handleSaveFontSetChanges}>{selectedFontSetId ? 'Save changes' : 'Save font set'}</button>
          <button type="button" onClick={handleSaveFontSet}>Save as</button>
          <button type="button" onClick={handleRenameFontSet} disabled={!selectedFontSetId}>Rename</button>
          <button type="button" onClick={handleEditFont}>Edit font</button>
          <button type="button" onClick={() => importInputRef.current?.click()}>Import</button>
          <button type="button" onClick={handleExportFontSets} disabled={fontSets.length === 0}>Export</button>
          <button type="button" className="button-danger" onClick={handleDeleteFontSet} disabled={!selectedFontSetId}>Delete font set</button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => void handleImportFontSets(event.target.files?.[0] ?? null)}
          />
        </div>
      </div>
    </ModalWindow>
  )
}
