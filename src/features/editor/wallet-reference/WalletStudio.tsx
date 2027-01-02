import { useEffect, useMemo, useRef, useState } from 'react'
import type { DocFile } from '../cad/cad-types'
import type { TraceFrame } from './capture-files'
import { downloadFile } from '../editor-utils'
import { walletDocument, walletFileStem } from './compile'
import { comparisonPose } from './comparison'
import { initialFrame, studies, type StudyFrames } from './evidence'
import { applyMeasurement, MAX_RECIPE_BYTES, parseWalletRecipe, updateRecipe, walletRecipe, type WalletRecipe } from './recipe'
import { walletLabels, type WalletDesign, type WalletMeasurement } from './spec'
import { ReferenceCapture } from './ReferenceCapture'
import { WalletControls } from './WalletControls'
import { ComparePanel, FrameRail, type Comparison } from './WalletCompare'
import { WalletDraft } from './WalletDraft'
import { WalletPreview, type WalletInitialPose } from './WalletPreview'
import { WalletMotion } from './WalletMotion'
import { WalletReview } from './WalletReview'
import './studio.css'

const views = [
  { id: 'model', label: '3D view', path: 'M12 2l9 5v10l-9 5-9-5V7l9-5zM3 7l9 5 9-5M12 12v10' },
  { id: 'motion', label: 'Motion', path: 'M5 4v16l14-8z' },
  { id: 'draft', label: 'Pattern', path: 'M3 4h9v16H3zM16 4h5v6h-5zM16 14h5v6h-5zM6 7h3M6 17h3' },
  { id: 'measure', label: 'Measure', path: 'M3 6h4l2-3h6l2 3h4v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0' },
  { id: 'review', label: 'Fit & build', path: 'M5 5h14v16H5zM9 3h6v4H9zM8 14l3 3 5-6' },
] as const
type View = typeof views[number]['id']
type History = Record<WalletDesign, WalletRecipe[]>
export type WalletSession = { history: History; design: WalletDesign }

type Props = {
  initialDesign?: WalletDesign
  frames?: StudyFrames
  onOpen?: (doc: DocFile) => void
  onTrace?: TraceFrame
  hasDrawing?: boolean
  /** Remembers design parameters while the editor is open. No file bytes are retained. */
  session?: WalletSession
  onSession?: (session: WalletSession) => void
}

function Icon({ path }: { path: string }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

function jsonFile(name: string, data: object) {
  downloadFile(name, JSON.stringify(data, null, 2) + '\n', 'application/json;charset=utf-8')
}

export function WalletStudio({ initialDesign, frames, onOpen, onTrace, hasDrawing, session, onSession }: Props) {
  const [history, setHistory] = useState<History>(() => session?.history ?? {
    trifold: [walletRecipe('trifold')], book: [walletRecipe('book')],
  })
  const [design, setDesign] = useState<WalletDesign>(() => initialDesign ?? session?.design ?? 'trifold')
  const [view, setView] = useState<View>('model')
  const [frameIds, setFrameIds] = useState<Partial<Record<WalletDesign, string>>>({})
  const [frameVersions, setFrameVersions] = useState({ trifold: 0, book: 0 })
  const [comparison, setComparison] = useState<Comparison>()
  const [inspection, setInspection] = useState<WalletInitialPose>()
  const [poseVersion, setPoseVersion] = useState(0)
  const [showControls, setShowControls] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [notice, setNotice] = useState<{ message: string } | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const importId = useRef(0)
  const recipe = history[design].at(-1)!
  const spec = recipe.spec
  const doc = useMemo(() => walletDocument(spec), [spec])
  const name = walletFileStem(spec)
  const inform = (message: string) => setNotice({ message })
  useEffect(() => {
    onSession?.({ history, design })
  }, [history, design, onSession])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5500)
    return () => window.clearTimeout(timer)
  }, [notice])

  const changeView = (next: View, chosen = design, frame?: string) => {
    setConfirming(false)
    setShowControls(false)
    setView(next)
    if (frame) setFrameVersions((before) => ({ ...before, [chosen]: before[chosen] + 1 }))
    if (next === 'measure') setFrameIds((current) => ({
      ...current, [chosen]: frame ?? current[chosen] ?? studies[chosen].calibration.id,
    }))
  }
  const select = (next: WalletDesign) => {
    importId.current++
    if (next !== design) {
      setComparison(undefined)
      setInspection(undefined)
    }
    setDesign(next)
    setConfirming(false)
    setNotice(null)
    if (view === 'measure') changeView('measure', next)
  }
  const commit = (next: WalletRecipe) => {
    setConfirming(false)
    importId.current++
    setHistory((before) => {
      const key = next.spec.design
      const stack = before[key]
      return JSON.stringify(stack.at(-1)) === JSON.stringify(next)
        ? before : { ...before, [key]: [...stack.slice(-29), next] }
    })
  }
  const undo = () => {
    importId.current++
    setConfirming(false)
    setHistory((before) => ({ ...before, [design]: before[design].length > 1 ? before[design].slice(0, -1) : before[design] }))
    setNotice(null)
  }
  const measure = (sample: WalletMeasurement) => {
    try {
      commit(applyMeasurement(recipe, sample))
      inform(walletLabels[sample.field] + ' set to ' + sample.valueMm + ' mm. The drawing and model are updated.')
    } catch (error) {
      inform(error instanceof Error ? error.message : 'Could not apply that reading.')
    }
  }
  const load = async (file?: File) => {
    if (!file) return
    const id = ++importId.current
    try {
      if (file.size > MAX_RECIPE_BYTES) throw new Error('Choose a .wallet.json recipe under 48 KB.')
      const next = parseWalletRecipe(await file.text())
      if (id !== importId.current) return
      select(next.spec.design)
      commit(next)
      changeView('model')
      inform('Loaded the ' + studies[next.spec.design].name.toLowerCase() + ' recipe.')
    } catch (error) {
      if (id === importId.current) inform(error instanceof Error ? error.message : 'Could not read that recipe.')
    }
  }
  const saveCad = () => jsonFile(name + '.doc.json', doc)
  const saveRecipe = () => {
    jsonFile(name + '.wallet.json', recipe)
    inform(recipe.measurements.length ? 'Recipe saved with source labels and marks. Media stays separate.' : 'Recipe saved. Load it here to continue editing.')
  }

  return (
    <div className="wallet-studio" data-offline={!onOpen} data-settings={showControls}>
      <header className="wr-toolrow">
        <div className="wr-brand">
          <span className="wr-stamp"><Icon path="M3 6L17 3v4m-14 0h17v13H3V6M20 11h-6v5h6m-3-2.5h.01" /></span>
          <strong>{onOpen ? studies[design].name : 'Wallet studio'}</strong>
          <span className="wr-brand-note">{onOpen ? 'mm' : 'Leather CAD'}</span>
        </div>
        <nav className="wr-views" aria-label="Studio views">
          {views.map(({ id, label, path }) => (
            <button type="button" key={id} onClick={() => changeView(id)} aria-pressed={!showControls && view === id}>
              <Icon path={path} />{label}
            </button>
          ))}
          <button type="button" className="wr-mobile-settings" aria-pressed={showControls}
            onClick={() => setShowControls((open) => !open)}>
            <Icon path="M3 6h5m4 0h9M3 18h9m4 0h5M8 3h4v6H8zM12 15h4v6h-4z" />Design
          </button>
        </nav>
        <div className="wr-files">
          <input hidden type="file" accept=".json,application/json" aria-label="Wallet recipe" ref={fileInput}
            onChange={(event) => { void load(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
          <button type="button" className="wr-link" onClick={() => fileInput.current?.click()}>Load recipe</button>
          <button type="button" className="wr-button" onClick={saveRecipe}>Save recipe</button>
        </div>
      </header>
      <div className="wr-work">
        <WalletControls recipe={recipe} onDesign={select} onNotice={inform}
          onChange={(patch) => commit(updateRecipe(recipe, patch))} onUndo={undo} canUndo={history[design].length > 1}
          onReset={() => { commit(walletRecipe(design)); inform('Defaults restored. Undo brings back your changes.') }} />
        <div className="wr-main">
          <div hidden={view !== 'model'} className={'wr-pane' + (comparison ? ' wr-comparing' : '')}>
            <WalletPreview key={poseVersion} doc={doc} spec={spec} initialPose={comparison?.pose ?? inspection} />
            {comparison && <ComparePanel still={comparison} onClose={() => setComparison(undefined)} onMeasure={() => changeView('measure')} />}
          </div>
          {view === 'motion' && <div className="wr-pane">
            <WalletMotion key={design} design={design} />
          </div>}
          <div hidden={view !== 'draft'} className="wr-pane">
            <WalletDraft doc={doc} spec={spec} onInspect3D={(highlight) => {
              setComparison(undefined)
              setInspection({ motion: 'explode', amount: 90, highlight })
              setPoseVersion((before) => before + 1)
              changeView('model')
            }} />
          </div>
          {(['trifold', 'book'] as const).map((kind) => frameIds[kind] && (
            <div key={kind} className="wr-pane wr-measure-pane" hidden={view !== 'measure' || design !== kind}>
              <ReferenceCapture key={frameIds[kind] + '-' + frameVersions[kind]} design={kind} active={view === 'measure' && design === kind && !showControls}
                {...initialFrame(kind, frameIds[kind], frames)} targets={history[kind].at(-1)!.spec}
                onMeasure={measure} measurements={history[kind].at(-1)!.measurements}
                onTrace={onTrace}
                onCompare={({ url, name, timeSec }, example) => {
                  setInspection(undefined)
                  setComparison({ url, name, timeSec, pose: example ? comparisonPose(frameIds[kind]) : undefined })
                  setPoseVersion((before) => before + 1)
                  changeView('model')
                }}
                onSampleColor={(field, hex) => {
                  commit(updateRecipe(recipe, { [field]: hex }))
                  inform(({ leatherColor: 'Leather', liningColor: 'Lining', threadColor: 'Thread' })[field] + ' colour sampled. Check the 3D view.')
                }} />
              {frames && <FrameRail design={kind} frames={frames} onChoose={(id) => changeView('measure', kind, id)} />}
            </div>
          ))}
          {view === 'review' && <div className="wr-pane wr-review-pane">
            <WalletReview doc={doc} recipe={recipe} frames={frames} onFrame={(id) => changeView('measure', design, id)} />
          </div>}
          {notice && <div className="wr-notice" role="status">{notice.message}
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message">×</button></div>}
        </div>
      </div>
      <footer className="wr-foot">
        {onOpen && confirming ? (
          <>
            <span>Replace the drawing on screen? Save any other work first.</span>
            <div className="wr-inline">
              <button type="button" className="wr-button" onClick={() => setConfirming(false)}>Keep drawing</button>
              <button type="button" className="wr-button wr-primary" onClick={() => onOpen(doc)}>Open as new project</button>
            </div>
          </>
        ) : (
          <>
            <div className="wr-summary">
              <strong>{spec.widthMm} × {spec.heightMm} mm target</strong>
              <span>{doc.patternPieces?.length} pieces · {doc.foldLines.length} folds</span>
              <span className="wr-note">Prototype · Check on paper first</span>
            </div>
            <div className="wr-inline">
              <button type="button" className={'wr-button' + (!onOpen ? ' wr-primary' : '')}
                title="Download an editable Leather CAD drawing. Use Load JSON in the editor." onClick={saveCad}>
                Save CAD file
              </button>
              {onOpen && <button type="button" className="wr-button wr-primary"
                onClick={() => hasDrawing ? setConfirming(true) : onOpen(doc)}>Open in editor</button>}
            </div>
          </>
        )}
      </footer>
    </div>
  )
}
