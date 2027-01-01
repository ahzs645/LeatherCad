import { useMemo, useState } from 'react'
import type { DocFile } from '../cad/cad-types'
import { downloadFile } from '../editor-utils'
import { walletFileStem } from './compile'
import { dimensions, draftParts, snapLabels, type DraftPart } from './draft'
import { useDraftCamera } from './draft-camera'
import { DraftCanvas } from './draft-canvas'
import { draftJoins } from './draft-joins'
import { buildFitSamplesHtml, buildWalletPrintHtml } from './draft-print'
import { buildWalletSvg } from './draft-svg'
import type { WalletSpec } from './spec'
import './draft.css'

type Props = {
  doc: DocFile
  spec: WalletSpec
  /** Active native piece first, followed by its mate when tracing a join. */
  onInspect3D?: (pieceIds: string[]) => void
}

const switches = [['stitch', 'Stitch'], ['fold', 'Fold'], ['snap', 'Snap']] as const

function DraftView({ doc, spec, parts, onInspect3D }: Props & { parts: DraftPart[] }) {
  const [layers, setLayers] = useState({ stitch: true, fold: true, snap: true })
  const [printFallback, setPrintFallback] = useState(false)
  const [pieceId, setPieceId] = useState('')
  const [joinId, setJoinId] = useState('')
  const joins = useMemo(() => draftJoins(doc), [doc])
  const active = parts.find(p => p.piece.id === pieceId) ?? parts[0]
  const matches = joins.filter(j => j.first.id === active.piece.id || j.second.id === active.piece.id)
  const join = matches.find(j => j.id === joinId)
  const camera = useDraftCamera(parts, active, join)
  const mm = [100, 50, 20, 10, 5, 2, 1].find(n => camera.scale * n <= 100) ?? 1
  const code = (id: string) => parts.find(p => p.piece.id === id)?.piece.code
  const select = (part: DraftPart, focus = false) => {
    setPieceId(part.piece.id)
    setJoinId('')
    if (focus) camera.focus('piece')
  }
  const trace = (id: string) => {
    setJoinId(id)
    camera.focus(id ? 'pair' : 'all')
  }
  const inspect = () => {
    const id = active.piece.id
    const mate = join && (join.first.id === id ? join.second.id : join.first.id)
    onInspect3D?.(mate && mate !== id ? [id, mate] : [id])
  }
  const save = () => downloadFile(`${walletFileStem(spec)}.svg`, buildWalletSvg(doc, spec), 'image/svg+xml;charset=utf-8')
  const print = (choice: string) => {
    const samples = choice.startsWith('samples-')
    const paper = samples ? choice.slice('samples-'.length) : choice
    if (paper !== 'a4' && paper !== 'letter') return
    const html = samples ? buildFitSamplesHtml(paper) : buildWalletPrintHtml(doc, spec, paper)
    try {
      const popup = window.open('', '_blank')
      if (popup) {
        popup.opener = null
        popup.document.open()
        popup.document.write(html)
        popup.document.close()
        setPrintFallback(false)
        return
      }
    } catch { /* Embedded browsers may prohibit opening or writing a local tab. */ }
    setPrintFallback(true)
    const stem = samples ? 'wallet-fit-samples' : walletFileStem(spec)
    downloadFile(`${stem}-${paper}.html`, html, 'text/html;charset=utf-8')
  }

  return <section className="wr-draft" aria-label="Wallet pattern">
    <div className="wr-draft-tools">
      <div className="wr-draft-legend" role="group" aria-label="Pattern layers">
        <span><i data-type="cut" />Cut</span>
        {switches.map(([key, label]) => <button type="button" key={key}
          aria-pressed={layers[key]} title={`Show or hide ${label.toLowerCase()} marks on screen`}
          onClick={() => setLayers(prev => ({ ...prev, [key]: !prev[key] }))}>
          <i data-type={key} />{label}
        </button>)}
      </div>
      <select className="wr-draft-print" aria-label="Print pattern at actual size" value="" onChange={e => print(e.target.value)}>
        <option value="" disabled>Print…</option>
        <optgroup label="Pattern">
          <option value="a4">A4</option>
          <option value="letter">US Letter</option>
        </optgroup>
        <optgroup label="Cards, notes and coin">
          <option value="samples-a4">Fit samples · A4</option>
          <option value="samples-letter">Fit samples · US Letter</option>
        </optgroup>
      </select>
      <button type="button" className="wr-draft-save" onClick={save} aria-label="Download full-size SVG"
        title="Download the full sheet with all marks. Print at 100% and check the 50 mm gauge.">
        <svg viewBox="0 0 20 20" width="16" height="16" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true">
          <path d="M10 2v10m-4-4 4 4 4-4M3 12v4h14v-4" />
        </svg>
        SVG 1:1
      </button>
    </div>

    <div className="wr-draft-paper">
      <svg className="wr-draft-sheet" {...camera.handlers} role="group" tabIndex={0}
        aria-label="Select a pattern piece. Drag to pan when zoomed. Use plus or minus to zoom, arrow keys to pan and 0 to fit.">
        <g transform={camera.transform}>
          <DraftCanvas parts={parts} active={active} layers={layers} join={join} scale={camera.scale} select={select} />
        </g>
      </svg>
      {printFallback && <button className="wr-draft-fallback" type="button" onClick={() => setPrintFallback(false)}>
        Preview blocked. Open the downloaded HTML file to print at 100%. ×
      </button>}
      <div className="wr-draft-scale" style={{ width: mm * camera.scale }}>{mm} mm</div>
      <div className="wr-draft-zoom">
        <button type="button" onClick={() => camera.move(1 / 1.4)} disabled={camera.zoom === 1} aria-label="Zoom out">−</button>
        <span>{Number(camera.zoom.toFixed(1))}×</span>
        <button type="button" onClick={() => camera.move(1.4)} disabled={camera.zoom === 12} aria-label="Zoom in">+</button>
        <button type="button" onClick={() => camera.focus()} title="Fit all pieces">Fit</button>
      </div>
    </div>

    <div className="wr-draft-inspector">
      <div className="wr-draft-fields">
        <label>Piece
          <select value={active.piece.id} onChange={e => select(parts[e.target.selectedIndex], camera.zoom > 1)}>
            {parts.map(({ piece }) => <option key={piece.id} value={piece.id}>{piece.code} · {piece.name}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => camera.focus('piece')} title="Fit selected piece">Focus</button>
        <label>Trace join
          <select value={join?.id ?? ''} disabled={!matches.length} onChange={e => trace(e.target.value)}>
            <option value="">{matches.length === 1 ? '1 connection' : `${matches.length} connections`}</option>
            {matches.map(m => <option key={m.id} value={m.id}>{code(m.first.id)} ↔ {code(m.second.id)} · {m.name}</option>)}
          </select>
        </label>
        {onInspect3D && <button type="button" className="wr-draft-inspect" onClick={inspect}
          aria-label="Inspect in 3D" title={join ? 'Show the connected pieces in 3D' : 'Show this piece in 3D'}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 2l9 5v10l-9 5-9-5V7l9-5zM3 7l9 5 9-5M12 12v10" />
          </svg>
          In 3D
        </button>}
      </div>
      <p aria-live="polite">
        <strong>{dimensions(active.bounds)} · {active.holes.length} stitch holes</strong>{' '}
        {active.snaps.length > 0 && <strong>· {snapLabels(active)}</strong>}
        {join ? <span>
          {join.name} · {code(join.first.id)} ↔ {code(join.second.id)}
          {join.first.paths.length === 0 ? ' · Check the post on scrap'
            : Math.abs(join.first.lengthMm - join.second.lengthMm) < 0.05 ? ` · ${join.first.lengthMm.toFixed(1)} mm each`
            : ` · ${join.first.lengthMm.toFixed(1)} / ${join.second.lengthMm.toFixed(1)} mm`}
        </span> : active.piece.notes}
      </p>
    </div>
  </section>
}

export function WalletDraft({ doc, spec, onInspect3D }: Props) {
  const parts = useMemo(() => draftParts(doc), [doc])
  return parts.length ? <DraftView key={spec.design} doc={doc} spec={spec} parts={parts} onInspect3D={onInspect3D} /> : <p>No pattern pieces in this draft.</p>
}
