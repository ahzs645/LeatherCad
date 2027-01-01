import { useEffect, useRef, useState } from 'react'
import type { MotionLayers, MotionStage } from '../../../../scripts/wallet-motion/stage.js'
import { ACCEPT_REFERENCE, referenceKind } from './capture-files'
import { timeLabel } from './evidence'
import type { WalletDesign } from './spec'
import './motion.css'

const chapters: Record<WalletDesign, [number, string][]> = {
  trifold: [[4, 'Front card'], [30, 'Pocket lid'], [38, 'Two lids'], [45, 'Stacked cards'], [55, 'Bill path'],
    [60, 'Back pocket'], [66, 'Lower fold'], [80, 'Side profile'], [82, 'Front cover'], [89, 'Transit card']],
  book: [[1, 'Side profile'], [16, 'Divider'], [62, 'Turning page'], [125, 'Inner flap'], [137, 'Pocket snap'],
    [163, 'Coin box'], [190, 'ID sleeve'], [203, 'Lower fold'], [235, 'Reverse'], [253, 'Turn'], [273, 'Stepped cover']],
}

type LocalMedia = { url: string; kind: 'image' | 'video' }
type Rendered = { index: number; layers: MotionLayers | null }
const FPS = 15

/** The fitted camera is registered to the two original clips and the nominal sizes.
 * An attached clip stays local and is released when the user leaves this view. */
export function WalletMotion({ design }: { design: WalletDesign }) {
  const small = design === 'trifold'
  const clip = small ? 't' : 'b'
  const last = small ? 150 : 288
  const [index, setIndex] = useState(small ? 38 : 163)
  const [playing, setPlaying] = useState(false)
  const [opacity, setOpacity] = useState(20)
  const [outlines, setOutlines] = useState(true)
  const [media, setMedia] = useState<LocalMedia>()
  const [rendered, setRendered] = useState<Rendered>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const engine = useRef<MotionStage | null>(null)
  const localVideo = useRef<HTMLVideoElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const moments = chapters[design]
  const visible = rendered?.index === index ? rendered : undefined

  useEffect(() => () => {
    engine.current?.dispose()
    engine.current = null
  }, [])
  useEffect(() => () => { if (media) URL.revokeObjectURL(media.url) }, [media])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      const { createMotionStage } = await import('../../../../scripts/wallet-motion/stage.js')
      if (cancelled) return
      engine.current ??= createMotionStage()
      const layers = await engine.current.frame(clip, index, 1, {}, false, true)
      if (!cancelled) setRendered({ index, layers })
    }
    // Coalesce slider moves before allocating a new assembly.
    const frame = requestAnimationFrame(() => {
      void run().catch(() => {
        if (!cancelled) {
          setError('Motion requires WebGL 2. You can still open the pattern and use the measuring tools.')
          setPlaying(false)
        }
      })
    })
    return () => { cancelled = true; cancelAnimationFrame(frame) }
  }, [index, clip])

  const seek = () => {
    const video = localVideo.current
    if (video?.readyState && Number.isFinite(video.duration)) {
      video.currentTime = Math.min((rendered?.index ?? index) / FPS, video.duration)
    }
  }
  useEffect(() => {
    const video = localVideo.current
    if (video?.readyState && rendered && Number.isFinite(video.duration)) {
      video.currentTime = Math.min(rendered.index / FPS, video.duration)
    }
  }, [rendered])

  useEffect(() => {
    if (!playing || !visible) return
    const timer = window.setTimeout(() => {
      if (index >= last) setPlaying(false)
      else setIndex(index + 1)
    }, 1000 / FPS)
    return () => window.clearTimeout(timer)
  }, [playing, index, last, visible])

  const jump = (n: number) => {
    setPlaying(false)
    setIndex(n)
  }
  const attach = (file?: File) => {
    if (!file) return
    const kind = referenceKind(file)
    if (!kind) { setError('Choose a photo or video.'); return }
    setPlaying(false)
    setError('')
    setMedia({ kind, url: URL.createObjectURL(file) })
  }
  const unreadable = () => {
    setMedia(undefined)
    setError('This reference could not be read. Try a JPEG, PNG or MP4.')
  }
  const save = async () => {
    if (!engine.current || !visible?.layers || saving) return
    setPlaying(false)
    setSaving(true)
    try {
      const link = document.createElement('a')
      const url = await engine.current.frame(clip, index, 1, {}, true)
      if (url) {
        link.href = url
        link.download = 'wallet-' + design + '-pose-' + index + '.glb'
        link.click()
      }
    } catch { setError('Could not save this pose. Try again.') }
    finally { setSaving(false) }
  }
  return (
    <section className="wr-motion" aria-label="Reference motion">
      <div className="wr-motion-bar">
        <select aria-label="Reference pose" value={moments.some(([n]) => n === index) ? index : ''}
          onChange={(e) => jump(Number(e.target.value))}>
          <option value="" disabled>Choose a pose</option>
          {moments.map(([n, name]) => <option key={n} value={n}>{name} · {timeLabel(n / FPS)}</option>)}
        </select>
        <button className="wr-button" type="button" onClick={() => input.current?.click()}>Add photo or video</button>
        <input ref={input} hidden type="file" aria-label="Motion reference" accept={ACCEPT_REFERENCE} onChange={(e) => {
          attach(e.target.files?.[0])
          e.target.value = ''
        }} />
        {media && <button className="wr-link" type="button" onClick={() => setMedia(undefined)}>Remove</button>}
        <button className="wr-link" type="button" disabled={!visible?.layers || saving} onClick={save}>Save pose GLB</button>
      </div>
      <div className="wr-motion-stage" aria-busy={!visible && !error}>
        {media?.kind === 'video' && <video ref={localVideo} muted playsInline preload="auto" src={media.url} onLoadedMetadata={seek} onError={unreadable} />}
        {media?.kind === 'image' && <img src={media.url} alt="Local reference" onError={unreadable} />}
        {rendered?.layers && <>
          <img src={rendered.layers.photo} alt="Wallet at the reference angle" style={{ opacity: media ? opacity / 100 : 1 }} />
          {outlines && media && <img src={rendered.layers.lines} alt="Projected panel edges" />}
        </>}
        {!rendered && !error && <span>Preparing the 3D view…</span>}
        {rendered && !rendered.layers && <span>No reliable pose here. Choose another frame.</span>}
      </div>
      <div className="wr-motion-controls">
        <div className="wr-motion-bar">
          <button type="button" className="wr-button wr-primary" onClick={() => {
            if (index === last) setIndex(0)
            setPlaying(!playing)
          }}>{playing ? 'Pause' : 'Play'}</button>
          <input type="range" aria-label="Motion frame" min="0" max={last} step="1" value={index}
            onChange={(e) => jump(Number(e.target.value))} />
          <output>{timeLabel(index / FPS)}</output>
        </div>
        {media && <div className="wr-motion-bar">
          <label>Model opacity <input type="range" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} /></label>
          <label><input type="checkbox" checked={outlines} onChange={() => setOutlines(!outlines)} />Contours</label>
        </div>}
        {error && <p role="alert">{error}</p>}
        <p className="wr-note">Estimated poses for the original {small ? 'mini trifold' : 'Stra mini'} clip at the default size.
          Use 3D view for your edits. Local files stay on this device.</p>
      </div>
    </section>
  )
}
