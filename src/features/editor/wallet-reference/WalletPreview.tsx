import { useEffect, useMemo, useRef, useState } from 'react'
import type { DocFile } from '../cad/cad-types'
import { downloadFile } from '../editor-utils'
import { exportWalletGlb } from './preview-glb'
import type { InsertView } from './preview-inserts'
import { highlightColors } from './preview-materials'
import type { WalletPose } from './preview-pose'
import { createWalletStage } from './preview-stage'
import { betweenSteps, walletTour, type TourFrame } from './preview-tour'
import type { WalletSpec } from './spec'
import './preview.css'

type Motion = keyof WalletPose
export type WalletInitialPose = { motion: Motion; amount: number; back?: boolean; inserts?: boolean; showId?: boolean; highlight?: string[] }
type Props = { doc: DocFile; spec: WalletSpec; initialPose?: WalletInitialPose }

const motions = {
  open: ['Wrap', 'Closed', 'Open', 88],
  pocket: ['Pouch', 'Latched', 'Lift lid', 100],
  page: ['Pages', 'Stacked', 'Turn', 56],
  explode: ['Layers', 'Together', 'Apart', 100],
} as const

const iconPaths = {
  cards: 'M3 7h16v12H3zM3 11h16M6 4h16v12',
  flip: 'M5 9c1-5 13-5 14 0M16 7l3 3 2-4M19 15c-1 5-13 5-14 0M8 17l-3-3-2 4',
  reset: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M9 12h6m-3-3v6',
  play: 'M8 5v14l11-7z',
  pause: 'M8 5v14M16 5v14',
  before: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  save: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  zoomIn: 'M5 12h14M12 5v14',
  zoomOut: 'M5 12h14',
}

function Icon({ name }: { name: keyof typeof iconPaths }) {
  return <svg width="16" height="16" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={iconPaths[name]} />
  </svg>
}

function insertView(spec: WalletSpec, motion: Motion, amount: number): InsertView {
  if (motion === 'pocket') return amount === 100 ? 'pouch' : 'empty'
  if (spec.design === 'trifold') {
    return motion === 'open' && amount === 100 ? 'wallet' : 'empty'
  }
  if (motion === 'page' && amount >= 30) return 'page'
  return 'empty'
}

function Viewer({ doc, spec, initialPose }: Props) {
  const viewport = useRef<HTMLDivElement>(null)
  const stage = useRef<ReturnType<typeof createWalletStage> | null>(null)
  const [motion, setMotion] = useState<Motion>(initialPose?.motion ?? 'open')
  const [amount, setAmount] = useState<number>(initialPose?.amount ?? motions.open[3])
  const [inserts, setInserts] = useState(initialPose?.inserts ?? false)
  const [showId, setShowId] = useState(initialPose?.showId ?? false)
  const [highlight, setHighlight] = useState(() => [
    ...new Set(initialPose?.highlight?.filter((id) => doc.patternPieces?.some((piece) => piece.id === id))),
  ].slice(0, 2))
  const compare = !!initialPose && !initialPose.highlight?.length
  const [tour, setTour] = useState<{ step: number; playing: boolean } | null>(null)
  const steps = useMemo(() => walletTour(spec), [spec])
  const shown = tour && steps[tour.step]
  const insert = inserts ? insertView(spec, motion, amount) : 'empty'
  const coinBox = spec.design === 'book' && insert === 'pouch'
  const contents = shown ? shown.contents : coinBox && showId ? 'id' : insert
  const [size, setSize] = useState('')
  const [hasInserts, setHasInserts] = useState(false)
  const [back, setBack] = useState(initialPose?.back ?? false)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const pose = useMemo<WalletPose>(() => shown?.pose ?? { open: 1, pocket: 0, page: 0, explode: 0, [motion]: amount / 100 }, [motion, amount, shown])
  const input = useRef({ doc, spec, pose, contents, back, compare, highlight })
  useEffect(() => {
    input.current = { doc, spec, pose, contents, back, compare, highlight }
    if (!shown) stage.current?.show(doc, spec, pose, contents, compare, highlight)
  }, [doc, spec, pose, contents, back, compare, highlight, shown])

  const seen = useRef<TourFrame | null>(null)
  useEffect(() => {
    if (!tour) {
      seen.current = null
      return
    }
    const to = steps[tour.step]
    const from = seen.current ?? to
    const still = from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let wait = 0
    let start = 0
    function draw(now: number) {
      start ||= now
      const time = still ? 1 : Math.min(1, (now - start) / 1500)
      const view = time < 1 ? betweenSteps(from, to, time) : to
      seen.current = view
      stage.current?.show(doc, spec, view.pose, time < 1 ? 'empty' : to.contents, false, [], view.look)
      if (time < 1) frame = requestAnimationFrame(draw)
      else if (tour!.playing) {
        wait = window.setTimeout(() => setTour((now) => now && (
          now.step + 1 < steps.length ? { ...now, step: now.step + 1 } : { ...now, playing: false })), 2900)
      }
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(wait)
    }
  }, [tour, steps, doc, spec])

  useEffect(() => {
    const host = viewport.current!
    // A studio can open on any tab. Don't allocate a GPU context for a hidden preview.
    let queued = 0
    function mount() {
      queued = 0
      if (!host.clientWidth || !host.clientHeight || stage.current) return
      observer.disconnect()
      try {
        stage.current = createWalletStage(host, () => setFailed(true), (mm, shown) => {
          setSize(mm)
          setHasInserts(shown)
        })
        const current = input.current
        stage.current.show(current.doc, current.spec, current.pose, current.contents, current.compare, current.highlight)
        if (current.back) stage.current.reset(true)
      } catch {
        setFailed(true)
      }
    }
    // The stage observes the same host. Register it on the next frame so
    // WebKit finishes delivering the first observation before handoff.
    const observer = new ResizeObserver(() => {
      if (!queued && host.clientWidth && host.clientHeight) queued = requestAnimationFrame(mount)
    })
    observer.observe(host)
    return () => {
      cancelAnimationFrame(queued)
      observer.disconnect()
      stage.current?.dispose()
      stage.current = null
    }
  }, [])

  function leaveTour() {
    if (!tour) return
    setTour(null)
    view(false)
  }

  function startTour() {
    if (tour) {
      leaveTour()
      return
    }
    setHighlight([])
    setInserts(false)
    setBack(false)
    setTour({ step: 0, playing: true })
  }

  function update(m: Motion, amount: number) {
    leaveTour()
    setMotion(m)
    setAmount(amount)
    if (insertView(spec, m, amount) === 'empty') setInserts(false)
  }

  function toggleInserts() {
    leaveTour()
    if (!tour && contents !== 'empty') {
      setInserts(false)
      return
    }
    if (insertView(spec, motion, amount) === 'empty') {
      if (motion === 'pocket') update('pocket', 100)
      else if (spec.design === 'book') update('page', 56)
      else update('open', 100)
    }
    setHighlight([])
    setInserts(true)
  }

  async function save() {
    setSaving(true)
    setSaveError(false)
    try {
      const glb = await exportWalletGlb(doc, spec, pose)
      downloadFile('wallet-' + spec.design + '-' + (tour ? 'tour-' + (tour.step + 1) : motion + '-' + amount) + '.glb', new Uint8Array(glb), 'model/gltf-binary')
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  function view(reverse: boolean) {
    setTour(null)
    stage.current?.reset(reverse)
    setBack(reverse)
  }

  return (
    <section className="wr-preview" aria-label="Wallet assembly">
      <div className="wr-preview-scene">
        <div className="wr-preview-viewport" ref={viewport} tabIndex={failed ? -1 : 0} role="group"
          aria-label="Interactive 3D wallet. Arrow keys rotate, plus and minus zoom, Home resets."
          onDoubleClick={() => view(false)}
          onKeyDown={(event) => {
            if (stage.current?.navigate(event.key)) {
              if (event.key === 'Home') setBack(false)
              event.preventDefault()
              event.stopPropagation()
            }
          }} />
        {failed ? (
          <p className="wr-preview-message" role="status">This view needs WebGL 2. You can still download the GLB or inspect the flat pattern.</p>
        ) : !size ? <p className="wr-preview-message" role="status">Assembling leather…</p> : (
          <>
            <div className="wr-preview-size" title="Width × height × depth of the current pose including thread and hardware">
              <strong>{size}</strong>
              <span>{hasInserts ? 'With inserts' : motion === 'explode' && amount ? 'Separated layers' : 'Empty model'} · W × H × D</span>
            </div>
            <div className="wr-preview-camera" role="group" aria-label="Camera">
              <button type="button" title="Zoom out" aria-label="Zoom out" onClick={() => stage.current?.navigate('-')}><Icon name="zoomOut" /></button>
              <button type="button" title="Zoom in" aria-label="Zoom in" onClick={() => stage.current?.navigate('+')}><Icon name="zoomIn" /></button>
              <button type="button" title="Flip over" aria-label="Flip over" aria-pressed={back} onClick={() => view(!back)}><Icon name="flip" /></button>
              <button type="button" title="Reset view" aria-label="Reset 3D view" onClick={() => view(false)}><Icon name="reset" /></button>
            </div>
            {!tour && <div className="wr-preview-caption">
              <button type="button" aria-pressed={contents !== 'empty'} onClick={toggleInserts}
                title="Show unbranded examples for scale in an open compartment. They are excluded from GLB.">
                <Icon name="cards" />Inserts
              </button>
              {coinBox && <button type="button" aria-pressed={showId} onClick={() => setShowId(!showId)}
                title="Switch between sample coins and a card in the hidden lining">ID slot</button>}
              <span>{contents === 'empty' ? 'Drag to orbit · Pinch or scroll to zoom' :
                hasInserts ? 'For scale · GLB excludes inserts' : 'No insert fits here at this size'}</span>
            </div>}
          </>
        )}
      </div>
      <div className="wr-preview-panel">
        {highlight.length > 0 && (
          <div className="wr-preview-selection" role="group" aria-label="Highlighted pattern pieces">
            {highlight.map((id, index) => {
              const piece = doc.patternPieces?.find((p) => p.id === id)
              return <span key={id}>
                <i style={{ backgroundColor: highlightColors[index] }} aria-hidden="true" />
                <b>{piece?.code}</b> {piece?.name}
              </span>
            })}
            <button type="button" onClick={() => setHighlight([])} aria-label="Clear piece highlights">Clear</button>
          </div>
        )}
        <div className="wr-preview-modes" role="group" aria-label="Inspect motion">
          {(Object.keys(motions) as Motion[]).filter((m) => m !== 'page' || spec.design === 'book').map((m) => (
            <button key={m} type="button" aria-pressed={!tour && motion === m} onClick={() => update(m, motions[m][3])}>{motions[m][0]}</button>
          ))}
          <button type="button" aria-pressed={!!tour} onClick={startTour} title="Walk through the features in order"><Icon name="play" />Tour</button>
        </div>
        <button type="button" className="wr-preview-save" onClick={save} disabled={saving} title="Export the current pose without example inserts as binary glTF in metres">
          <Icon name="save" />{saving ? 'Saving…' : 'Save GLB'}
        </button>
        {tour && shown ? (
          <div className="wr-preview-tour" role="group" aria-label="Feature tour">
            <button type="button" aria-label="Previous feature" disabled={tour.step === 0}
              onClick={() => setTour({ step: tour.step - 1, playing: false })}><Icon name="before" /></button>
            <button type="button" aria-label={tour.playing ? 'Pause tour' : 'Play tour'}
              onClick={() => {
                const again = !tour.playing && tour.step === steps.length - 1
                if (again) seen.current = null
                setTour({ step: again ? 0 : tour.step, playing: !tour.playing })
              }}>
              <Icon name={tour.playing ? 'pause' : 'play'} /></button>
            <button type="button" aria-label="Next feature" disabled={tour.step === steps.length - 1}
              onClick={() => setTour({ step: tour.step + 1, playing: false })}><Icon name="next" /></button>
            <div aria-live="polite"><strong>{tour.step + 1} / {steps.length} · {shown.title}</strong><span>{shown.text}</span></div>
          </div>
        ) : <div className="wr-preview-motion">
          <button type="button" onClick={() => update(motion, 0)}>{motions[motion][1]}</button>
          <input type="range" onPointerDown={() => stage.current?.moving()} min="0" max="100" step="1" value={amount} aria-label={motions[motion][0] + ' motion'}
            aria-valuetext={amount + '%'} onChange={(e) => update(motion, Number(e.target.value))} />
          <button type="button" onClick={() => update(motion, 100)}>{motions[motion][2]}</button>
          <output>{amount}%</output>
        </div>}
        {saveError && <p role="alert">Couldn’t export this pose. Reset the view and try again.</p>}
      </div>
    </section>
  )
}

export function WalletPreview(props: Props) {
  return <Viewer key={props.spec.design} {...props} />
}
