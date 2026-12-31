import { useRef, useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { ModalWindow } from './ModalWindow'
import './FontListModal.css'

type FontListModalProps = {
  open: boolean
  fonts: string[]
  onAdd: (fontFamily: string) => void
  onRemove: (fontFamily: string) => void
  onRename: (oldFontFamily: string, newFontFamily: string) => void
  onDuplicate: (fontFamily: string) => void
  onImport: (raw: string) => void
  onExport: () => string
  onSelect: (fontFamily: string) => void
  onClose: () => void
}

export function FontListModal({
  open,
  fonts,
  onAdd,
  onRemove,
  onRename,
  onDuplicate,
  onImport,
  onExport,
  onSelect,
  onClose,
}: FontListModalProps) {
  const t = useTranslate()
  const [draft, setDraft] = useState('')
  const draftRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)

  if (!open) {
    return null
  }

  const handleAdd = () => {
    const value = draft.trim()
    if (!value) return
    onAdd(value)
    setDraft('')
  }

  const handleExport = () => {
    const blob = new Blob([onExport()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'leathercad-font-list.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const [beforeExample, afterExample] = t('Add CSS font-family names (e.g. {example}). The list is persisted per-browser and shown in text-tool font pickers.').split('{example}')

  return (
    <ModalWindow title={t('Edit font list')} onClose={onClose} initialFocusRef={draftRef}>
      <p className="hint">
        {beforeExample}<code>Helvetica, sans-serif</code>{afterExample}
      </p>
      <div className="window-section">
        <div className="font-list-add">
          <input
            ref={draftRef}
            type="text"
            value={draft}
            placeholder="Helvetica, sans-serif"
            aria-label={t('New font family')}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleAdd()
              }
            }}
          />
          <button type="button" onClick={handleAdd} disabled={!draft.trim()}>{t('Add')}</button>
        </div>
        {fonts.length === 0 ? <p className="hint">{t('No fonts added yet.')}</p> : (
          <ul className="font-list">
            {fonts.map((font) => (
              <li key={font}>
                <span style={{ fontFamily: font }}>{font}</span>
                <div className="button-row">
                  <button type="button" onClick={() => onSelect(font)}>{t('Use')}</button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = window.prompt(t('Font family'), font)
                      if (next) onRename(font, next)
                    }}
                  >
                    {t('Rename')}
                  </button>
                  <button type="button" onClick={() => onDuplicate(font)}>{t('Duplicate')}</button>
                  <button type="button" onClick={() => onRemove(font)}>{t('Remove')}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="button-row">
        <button type="button" onClick={() => importRef.current?.click()}>{t('Import')}</button>
        <button type="button" onClick={handleExport}>{t('Export')}</button>
        <input
          ref={importRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            void file.text().then(onImport)
          }}
        />
      </div>
    </ModalWindow>
  )
}
