import { useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { ModalWindow } from './ModalWindow'
import './HelpModal.css'

type HelpLink = {
  label: string
  url: string
}

const EXTERNAL_LINKS: HelpLink[] = [
  { label: 'Website', url: 'https://www.leathercraftcad.com' },
  { label: 'FAQ', url: 'https://www.leathercraftcad.com/faq' },
  { label: 'Release notes', url: 'https://www.leathercraftcad.com/release-notes' },
  { label: 'YouTube', url: 'https://www.youtube.com/@leathercraftcad' },
  { label: 'Twitter / X', url: 'https://twitter.com/leathercraftcad' },
  { label: 'Donation', url: 'https://www.leathercraftcad.com/donation' },
  { label: 'License agreement', url: 'https://www.leathercraftcad.com/license' },
]

const CRYPTO_WALLETS: Array<{ label: string; address: string }> = [
  { label: 'Bitcoin (BTC)', address: 'bc1qexampleexampleexampleexampleexampleex' },
  { label: 'Ethereum (ETH)', address: '0xExampleExampleExampleExampleExampleExample' },
  { label: 'Stellar (XLM)', address: 'GEXAMPLEEXAMPLEEXAMPLEEXAMPLEEXAMPLEEXAMPLE' },
  { label: 'Ripple (XRP)', address: 'rEXAMPLEEXAMPLEEXAMPLEEXAMPLEEXAMP' },
]

const LICENSE_TEXT = `MIT License

LeatherCad is an open-source reimplementation of Leathercraft CAD (Taiwan Studio).
Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the inclusion of the original copyright notice in all copies or
substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
`

const README_TEXT = `LeatherCad — quick start

1. Pick a tool from the top ribbon (Line, Arc, Bezier, Rect, Ellipse, …).
2. Click on the canvas to place anchor points.
3. Switch line types or assign holes via the Stitch / Line Type panel.
4. Use File → Save Project to export an .lcc file, or Export → SVG / DXF / PDF
   to send patterns to a laser cutter or printer.
5. Patterns to start from (wallets, card holders, bags …) are under
   Draft → Patterns, where you can also keep your own.

For more detail visit https://www.leathercraftcad.com/docs.
`

type HelpModalTab = 'about' | 'shortcuts' | 'license' | 'readme' | 'donation' | 'links'
  | 'release' | 'parity'

type HelpModalProps = {
  open: boolean
  onClose: () => void
}

const TABS: Array<{ id: HelpModalTab; label: string }> = [
  { id: 'about', label: 'About' },
  { id: 'shortcuts', label: 'Shortcuts' },
  { id: 'release', label: 'Release notes' },
  { id: 'parity', label: 'Parity' },
  { id: 'readme', label: 'Read me' },
  { id: 'license', label: 'License' },
  { id: 'donation', label: 'Donation' },
  { id: 'links', label: 'Resources' },
]

const SHORTCUTS = [
  'Tools: A select, L line, Shift+L polyline, R rectangle, E circle, Shift+E ellipse, V arc, B Bézier, Shift+B cubic, T text, P stitch, F fold, Shift+F freehand, H hardware, W seam, Shift+W seam+, U notch, C cut, # dimension',
  '1–9 and 0: use line type 1 to 10, or give it to the selected shapes; Ctrl/Cmd-click a line type to hide or show it',
  'Escape: cancel the shape in progress → back to Select → clear the selection → return to the previous tool',
  'Enter (with a selection): edit position and size in the inspector',
  'Arrows nudge the selection 1 mm (Shift 0.1 mm); with nothing selected they pan',
  'Cmd/Ctrl+arrows nudge 1 mm, +Shift 0.1 mm, +Alt 0.01 mm',
  'Cmd/Ctrl+Z undo, Cmd/Ctrl+Shift+Z or Cmd/Ctrl+Y redo',
  'Cmd/Ctrl+C / X / V clipboard, Cmd/Ctrl+D duplicate',
  'Cmd/Ctrl+A select all, Cmd/Ctrl+, options',
  'Delete / Backspace removes selected shapes',
  'S edge rulers, G grid, N mm/inch, Shift+T tracing overlays',
  '[ ] rotate 1°, { } rotate 5°',
  'Z extends/trims selected linework',
  'F5 toggles dimension annotations',
  'F6 toggles the stitching simulator',
  '+ / - adjusts simulator thread thickness',
  '= cycles even/odd stitch visibility',
  'Touch: pinch zoom, two-finger pan, two-finger double tap undo, three-finger double tap redo',
  'Number fields accept arithmetic and units: 100/3, 20+5, 5/32in, 1 1/4"',
  'Mobile: 2D / 3D / Split buttons switch workspace focus',
]

const RELEASE_NOTES = [
  'Catalog manager now supports editable shops, groups, items, item search, thumbnail grid mode, and group/item move/duplicate/delete workflows.',
  'Template repository folders support nested parents and clearer folder paths when moving templates.',
  'Pricking iron toolbox supports .lccp import/export, custom groups, preset duplication, reorder controls, and visual blade previews.',
  'PDF tracing supports page switching, page browser buttons, DPI scaling, and ruler calibration.',
  'Font list management supports import/export, rename, duplicate, remove, and use actions.',
]

const PARITY_NOTES = [
  'Source app: Leathercraft_CAD_v2.8.3 macOS ARM extraction.',
  'Major parity covered: drafting, line palette, layers, stitch holes, pricking irons, tracing, SVG/DXF/PDF workflows, templates, catalogs, print calibration, bonus generators, mandala helpers, and 3D preview extensions.',
  'Known intentional differences: remote version checks and member entitlement handshakes are offline-friendly or out of scope for this web rebuild.',
]

function copyToClipboard(value: string) {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return
  }
  navigator.clipboard.writeText(value).catch(() => {
    // Ignore clipboard errors — non-secure contexts will reject silently.
  })
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  const t = useTranslate()
  const [activeTab, setActiveTab] = useState<HelpModalTab>('about')
  if (!open) {
    return null
  }

  return (
    <ModalWindow title={t('Help and about')} size="l" className="help-window" onClose={onClose}>
      <div className="window-with-nav">
        <div className="window-nav" role="tablist" aria-label={t('Help sections')} aria-orientation="vertical">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {t(tab.label)}
            </button>
          ))}
        </div>

        {activeTab === 'about' && (
          <section className="window-section">
            <h3>{t('About LeatherCad')}</h3>
            <p>
              {t('LeatherCad is an open web reimplementation of Leathercraft CAD (Taiwan Studio, 2024). Built with React, TypeScript, and Three.js.')}
            </p>
          </section>
        )}

        {activeTab === 'shortcuts' && (
          <section className="window-section">
            <h3>{t('Keyboard shortcuts')}</h3>
            <ul>
              {SHORTCUTS.map((shortcut) => (
                <li key={shortcut}>{t(shortcut)}</li>
              ))}
            </ul>
          </section>
        )}

        {activeTab === 'release' && (
          <section className="window-section">
            <h3>{t('Release notes')}</h3>
            <ul>
              {RELEASE_NOTES.map((note) => (
                <li key={note}>{t(note)}</li>
              ))}
            </ul>
          </section>
        )}

        {activeTab === 'parity' && (
          <section className="window-section">
            <h3>{t('Source-app parity')}</h3>
            <ul>
              {PARITY_NOTES.map((note) => (
                <li key={note}>{t(note)}</li>
              ))}
            </ul>
          </section>
        )}

        {activeTab === 'readme' && (
          <section className="window-section">
            <h3>{t('Read me')}</h3>
            <pre className="help-text">{t('help.readme', README_TEXT)}</pre>
          </section>
        )}

        {activeTab === 'license' && (
          <section className="window-section">
            <h3>{t('License agreement')}</h3>
            <pre className="help-text">{LICENSE_TEXT}</pre>
          </section>
        )}

        {activeTab === 'donation' && (
          <section className="window-section">
            <h3>{t('Support development')}</h3>
            <p>
              {t('LeatherCad is free and open-source. If you find it useful, you can donate via the following methods.')}
            </p>
            <ul>
              <li>
                <a href="https://www.buymeacoffee.com/leathercraftcad" target="_blank" rel="noreferrer noopener">
                  Buy Me a Coffee
                </a>
              </li>
              <li>
                <a href="https://www.leathercraftcad.com/donation" target="_blank" rel="noreferrer noopener">
                  {t('Other payment options')}
                </a>
              </li>
            </ul>
            <h4>{t('Crypto wallets')}</h4>
            <div className="help-wallets">
              {CRYPTO_WALLETS.map((wallet) => (
                <div key={wallet.label}>
                  <span>{wallet.label}</span>
                  <code>{wallet.address}</code>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(wallet.address)}
                    title={t('Copy wallet address')}
                  >
                    {t('Copy')}
                  </button>
                </div>
              ))}
            </div>
            <p className="hint">
              {t("Wallet addresses shown are placeholders — replace with project owner's actual addresses.")}
            </p>
          </section>
        )}

        {activeTab === 'links' && (
          <section className="window-section">
            <h3>{t('Resources')}</h3>
            <ul>
              {EXTERNAL_LINKS.map((link) => (
                <li key={link.url}>
                  <a href={link.url} target="_blank" rel="noreferrer noopener">
                    {t(link.label)}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </ModalWindow>
  )
}
