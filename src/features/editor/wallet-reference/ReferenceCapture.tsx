import { useEffect, useRef, useState } from 'react'
import { ACCEPT_REFERENCE, freezeStill, referenceKind, sourceName, type ColorSampler, type InitialReference, type TraceFrame, type WalletStill } from './capture-files'
import { CaptureRuler } from './capture-ruler'
import { VideoOverview } from './VideoOverview'
import { studies, timeLabel } from './evidence'
import { walletLabels, type WalletDesign, type WalletDimension, type WalletMeasurement } from './spec'
import './capture.css'

type CaptureProps = InitialReference & {
  active?: boolean
  design?: WalletDesign
  targets?: Partial<Record<WalletDimension, number>>
  measurements?: readonly WalletMeasurement[]
  onSampleColor?: ColorSampler
  onCompare?: (still: WalletStill, example: boolean) => void
  onTrace?: TraceFrame
  onMeasure: (measurement: WalletMeasurement) => void
}

type Source = { key: number; file: File; kind: 'image' | 'video' }

export function ReferenceCapture(props: CaptureProps) {
  const picker = useRef<HTMLInputElement>(null)
  const [source, setSource] = useState<Source | null>(null)
  const [showExample, setShowExample] = useState(true)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const open = !!source || !!(showExample && props.initialSrc)
  const choose = () => picker.current?.click()
  const load = (file?: File) => {
    if (!file) return
    const kind = referenceKind(file)
    if (!kind || !file.size) {
      setError('Choose an image or a video with content, such as a JPEG or MP4.')
      return
    }
    setError('')
    setShowExample(false)
    setSource((previous) => ({ key: (previous?.key ?? 0) + 1, file, kind }))
  }
  return (
    <section
      aria-label="Reference measurements"
      className={'wr-capture' + (dragging ? ' is-dragging' : '')}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        event.stopPropagation()
        event.dataTransfer.dropEffect = 'copy'
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        event.stopPropagation()
        setDragging(false)
        load(event.dataTransfer.files[0])
      }}
    >
      <input
        hidden ref={picker} type="file" accept={ACCEPT_REFERENCE} aria-label="Reference image or video"
        onChange={(event) => {
          load(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      {open ? (
        <>
          <div className="wr-capture-header">
            <strong dir="auto" title={source?.file.name ?? props.initialName}>
              {sourceName(source?.file.name ?? props.initialName ?? 'Example frame')}
            </strong>
            <button type="button" onClick={choose}>Replace</button>
            <button type="button" onClick={() => { setError(''); setShowExample(false); setSource(null) }}>Remove</button>
          </div>
          <CaptureSource key={source?.key ?? 'example'} {...props} source={source} />
        </>
      ) : (
        <div className="wr-capture-empty">
          <button type="button" className="wr-capture-drop" onClick={choose}>
            <svg viewBox="0 0 128 86" width="128" height="86" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="18" y="7" width="92" height="58" rx="6" fill="var(--wr-paper)" />
              <path d="M18 24h92M18 30h92M26 43h23M26 50h14M50 50h14" />
              <circle cx="92" cy="45" r="16" fill="var(--wr-soft)" />
              <path d="m88 38 11 7-11 7z" fill="currentColor" strokeLinejoin="round" />
              <path d="M18 70v12M110 70v12M18 76h92M24 73l-6 3 6 3m80-6 6 3-6 3" />
            </svg>
            <strong>Drop an image or video here</strong>
            <span>JPEG, PNG, WebP, MP4 or WebM</span>
            <span className="wr-capture-choose">Choose local file</span>
          </button>
          <p>Use a clear, flat view with a card or ruler beside the wallet. A known edge gives the scale. Four corners correct camera tilt.</p>
          <p>Media stays on this device. Applied measurements include the file name and frame time.</p>
          {props.initialSrc && <button type="button" onClick={() => { setShowExample(true); setError('') }}>Restore example</button>}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}

function CaptureSource({ source, active = true, design, onMeasure, onSampleColor, targets, onCompare, onTrace, measurements = [], ...initial }: CaptureProps & { source: Source | null }) {
  const video = useRef<HTMLVideoElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const [frame, setFrame] = useState<WalletStill | null>(null)
  const [duration, setDuration] = useState(0)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const isVideo = source?.kind === 'video'
  const src = source?.file ?? initial.initialSrc
  const failed = () => setError('The browser could not decode this file. Try a JPEG, PNG or a supported MP4 or WebM video.')

  useEffect(() => {
    const element = isVideo ? video.current : image.current
    if (!element || !src) return
    const url = typeof src === 'string' ? src : URL.createObjectURL(src)
    element.src = url
    return () => {
      element.removeAttribute('src')
      if (typeof src !== 'string') URL.revokeObjectURL(url)
    }
  }, [src, isVideo])

  useEffect(() => {
    if (!active) video.current?.pause()
  }, [active])

  function freeze(element: HTMLVideoElement | HTMLImageElement, at?: number) {
    try {
      setFrame(freezeStill(element, source?.file.name ?? initial.initialName ?? 'Example frame', at))
    } catch {
      setError('This frame could not be captured. Try a local screenshot instead.')
    }
  }

  function seek(to: number) {
    const element = video.current
    if (!element) return
    element.pause()
    element.currentTime = Math.max(0, Math.min(duration, to))
    setTime(element.currentTime)
    setReady(!element.seeking && element.readyState >= 2)
  }

  const hints = design && studies[design].frames.filter(({ time }) => time < duration)
  const saved = measurements.filter((entry) => entry.marks && entry.source === sourceName(source?.file.name ?? initial.initialName ?? ''))
  return (
    <>
      {isVideo ? (
        <div className="wr-capture-video" hidden={!!frame || !!error}>
          <video
            ref={video} playsInline muted preload="auto" aria-label="Local reference video"
            onError={failed}
            onLoadedMetadata={(event) => {
              const length = event.currentTarget.duration
              if (!Number.isFinite(length) || length <= 0) {
                setError('This video has no seekable duration. Save a still image and choose that file.')
                return
              }
              setDuration(length)
            }}
            onLoadedData={() => setReady(true)}
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onSeeking={() => setReady(false)}
            onSeeked={(event) => { setReady(event.currentTarget.readyState >= 2); setTime(event.currentTarget.currentTime) }}
            onCanPlay={() => setReady(true)}
            onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          />
          <div className="wr-capture-timeline">
            <button
              type="button" disabled={!duration}
              onClick={() => {
                const element = video.current
                if (!element) return
                if (element.paused) void element.play().catch((reason: unknown) => {
                  if (!(reason instanceof DOMException && reason.name === 'AbortError')) failed()
                })
                else element.pause()
              }}
            >{playing ? 'Pause' : 'Play'}</button>
            <input
              aria-label="Video position" type="range" min={0} max={duration} step={0.01}
              value={time} disabled={!duration} onChange={(event) => seek(event.target.valueAsNumber)}
            />
            <output>{time.toFixed(2)} / {duration.toFixed(2)} s</output>
            <button
              className="wr-capture-primary" type="button" disabled={!ready || !duration}
              onClick={() => {
                const element = video.current
                if (!element || element.seeking || element.readyState < 2) return
                element.pause()
                freeze(element, element.currentTime)
              }}
            >Use frame</button>
          </div>
          {saved.some(({ timeSec }) => timeSec !== undefined && timeSec <= duration) && (
            <div className="wr-capture-hints">
              <span>Saved times</span>
              {saved.map(({ timeSec, field }) => timeSec !== undefined && timeSec <= duration && (
                <button type="button" key={field} onClick={() => seek(timeSec)}>{walletLabels[field]} · {timeLabel(timeSec)}</button>
              ))}
            </div>
          )}
          {source && duration > 0 && <VideoOverview file={source.file} duration={duration} seek={seek} active={active && !frame && !error} />}
          {hints && hints.length > 0 && (
            <details className="wr-video-study">
              <summary>Jump to times from the original {design && studies[design].name} study</summary>
              <div className="wr-capture-hints">
                {hints.map(({ time: at, title }) => (
                  <button type="button" key={at} onClick={() => seek(at)}>{title} · {timeLabel(at)}</button>
                ))}
              </div>
            </details>
          )}
          <p>Scrub to a sharp frame with a known length. Use the arrow keys on the timeline for 0.01 s steps.</p>
        </div>
      ) : (
        <img hidden ref={image} alt="" onLoad={(event) => freeze(event.currentTarget, source ? undefined : initial.initialTimeSec)} onError={failed} />
      )}
      {error && <p role="alert">{error}</p>}
      {!error && !frame && !isVideo && <p role="status">Reading image…</p>}
      {frame && (
        <CaptureRuler
          frame={frame}
          initialMarks={source ? undefined : initial.initialMarks}
          initialKnownMm={source ? undefined : initial.initialKnownMm}
          initialField={source ? undefined : initial.initialField}
          targets={targets}
          onSampleColor={onSampleColor}
          onCompare={onCompare && (() => onCompare(frame, !source))}
          onTrace={onTrace}
          saved={saved.filter(({ timeSec }) => frame.timeSec === undefined || timeSec === undefined
            ? frame.timeSec === timeSec : Math.abs(frame.timeSec - timeSec) <= 0.01)}
          onMeasure={onMeasure}
          onSeek={isVideo ? () => setFrame(null) : undefined}
        />
      )}
    </>
  )
}
