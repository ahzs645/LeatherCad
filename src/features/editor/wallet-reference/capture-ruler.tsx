import { useState } from 'react'
import type { Point } from '../cad/cad-types'
import { KNOWN_SHEETS, shapeMismatch } from '../ops/photo-trace/photo-size'
import { calibrateReference, designGuide, measureReference, type ReferenceScale } from './capture-geometry'
import { CaptureStage } from './capture-stage'
import type { ColorSampler, InitialReference, TraceFrame, WalletStill } from './capture-files'
import { walletDimensions, walletLabels, walletRanges, type WalletDimension, type WalletMeasurement } from './spec'

type RulerProps = InitialReference & {
  frame: WalletStill
  targets?: Partial<Record<WalletDimension, number>>
  onSampleColor?: ColorSampler
  onCompare?: () => void
  onTrace?: TraceFrame
  saved?: readonly WalletMeasurement[]
  onMeasure: (measurement: WalletMeasurement) => void
  onSeek?: () => void
}

const CARD = KNOWN_SHEETS.find((item) => item.id === 'card')!
const validMark = (p: Point) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1
const guideFor: Partial<Record<WalletDimension, string>> = {
  thicknessMm: 'Measure a single layer in profile. A loaded wallet gives the wrong thickness.',
  stitchPitchMm: 'Mark the first and last holes. Count the gaps between them.',
  radiusMm: 'Measure from the centre of the corner arc to its edge.',
  foldAllowanceMm: 'Use only a known extra length from a flat pattern.',
}

export function CaptureRuler({ frame, initialMarks, initialKnownMm, initialField, targets, onMeasure, onSampleColor, onCompare, onTrace, saved = [], onSeek }: RulerProps) {
  const seed = initialMarks?.every(validMark)
    ? initialMarks.map((p) => ({ x: p.x * frame.width, y: p.y * frame.height }))
    : []
  const [method, setMethod] = useState<ReferenceScale['method']>('scale')
  const [points, setPoints] = useState(() => seed.slice(0, 2))
  const [ends, setEnds] = useState(() => seed.slice(2, 4))
  const [known, setKnown] = useState(String(initialKnownMm ?? CARD.longMm))
  const [knownHeight, setKnownHeight] = useState(String(CARD.shortMm))
  const [editingScale, setEditingScale] = useState(points.length < 2)
  const [field, setField] = useState<WalletDimension>(initialField ?? 'widthMm')
  const [gaps, setGaps] = useState('1')
  const [applied, setApplied] = useState(false)
  const [sampling, setSampling] = useState(false)
  const [sampleAt, setSampleAt] = useState({ x: frame.width / 2, y: frame.height / 2 })
  const [sampleSize, setSampleSize] = useState<1 | 5>(5)
  const swatch = sampling && onSampleColor && frame.sample?.(sampleAt, sampleSize)
  const scale = { method, points, knownMm: Number(known), knownHeightMm: Number(knownHeight) }
  const { projection, error } = calibrateReference(scale)
  const mismatch = projection?.size.kind === 'corners' && shapeMismatch(projection.size, frame.width, frame.height)
  const count = field === 'stitchPitchMm' ? Number(gaps) : 1
  const validCount = Number.isInteger(count) && count >= 1 && count <= 100
  const result = validCount && measureReference(scale, ends, count)
  const measured = result ? Math.round(result.valueMm * 100) / 100 : null
  const range = walletRanges[field]
  const fits = measured !== null && measured >= range.min && measured <= range.max
  const need = method === 'plane' ? 4 : 2
  const settingScale = editingScale || !projection
  const target = targets?.[field]
  const guide = !settingScale && projection && target && validCount ? designGuide(projection, ends, target * count) : null
  const delta = target !== undefined && measured !== null ? measured - target : null
  const current = settingScale ? points : ends
  const inProgress = current.length < (settingScale ? need : 2)

  function pick(next: Point[]) {
    setApplied(false)
    if (settingScale) {
      setPoints(next)
      if (next.length === need && next.length > points.length && calibrateReference({ ...scale, points: next }).projection) {
        setEditingScale(false)
      }
    } else {
      setEnds(next)
    }
  }

  function resetScale(next: ReferenceScale['method']) {
    setMethod(next)
    setPoints([])
    setEnds([])
    setEditingScale(true)
    setApplied(false)
  }

  function recall(entry: WalletMeasurement) {
    if (!entry.marks) return
    const pixels = entry.marks.map(({ x, y }) => ({ x: x * frame.width, y: y * frame.height }))
    setMethod(entry.method)
    setKnown(String(entry.knownMm))
    setKnownHeight(String(entry.knownHeightMm ?? CARD.shortMm))
    setField(entry.field)
    setGaps(String(entry.intervals ?? 1))
    setPoints(pixels.slice(0, -2))
    setEnds(pixels.slice(-2))
    setEditingScale(false)
    setSampling(false)
    setApplied(false)
  }

  function apply() {
    if (!fits || !result || !projection || settingScale) return
    onMeasure({
      field, valueMm: measured, source: frame.name,
      ...(frame.timeSec === undefined ? {} : { timeSec: frame.timeSec }),
      method, knownMm: scale.knownMm,
      ...(method === 'plane' ? { knownHeightMm: scale.knownHeightMm } : {}),
      ...(count > 1 ? { intervals: count } : {}),
      sensitivityMm: Math.round(result.sensitivityMm * 1000) / 1000,
      marks: [...points, ...ends].map((p) => ({ x: p.x / frame.width, y: p.y / frame.height })),
    })
    setApplied(true)
  }

  const prompt = !inProgress ? 'Drag a mark to refine it. Arrow keys move a focused mark.'
    : !settingScale ? `Mark ${ends.length ? 'the end' : 'the start'} of the length to measure.`
    : method === 'plane' ? 'Mark four corners in order. Start along the known width.'
    : `Mark ${points.length ? 'the other' : 'one'} end of the known edge.`

  return (
    <div className="wr-capture-body">
      <div className="wr-capture-picture">
        <div className="wr-capture-details">
          <span>{frame.timeSec !== undefined && `${frame.timeSec.toFixed(2)} s · `}{frame.width} × {frame.height} px</span>
          {onCompare && <button type="button" onClick={onCompare}>Compare in 3D</button>}
          {frame.sample && onSampleColor && (
            <button type="button" aria-pressed={sampling} onClick={() => setSampling(!sampling)}>
              {swatch ? 'Back to ruler' : 'Sample colour'}
            </button>
          )}
          {onSeek && <button type="button" onClick={onSeek}>Change frame</button>}
        </div>
        <CaptureStage
          frame={frame} scale={scale} ends={ends} settingScale={settingScale} onPick={pick} guide={guide}
          sample={swatch ? { at: sampleAt, move: setSampleAt } : undefined}
        />
        {swatch ? <p>Tap the image or drag the square to pick a colour. Zoom in to sample a stitch.</p> : (
          <div className="wr-capture-edit">
            <span aria-live="polite">{prompt}</span>
            <button type="button" disabled={!current.length} onClick={() => pick(current.slice(0, -1))}>Undo point</button>
            <button type="button" disabled={!points.length && !ends.length} onClick={() => resetScale(method)}>Reset marks</button>
          </div>
        )}
      </div>

      {swatch && onSampleColor ? (
        <ColorTools hex={swatch} size={sampleSize} setSize={setSampleSize} onSampleColor={onSampleColor} />
      ) : (
        <div className="wr-capture-tools" onChangeCapture={() => setApplied(false)}>
          <div className="wr-capture-tool">
            <div className="wr-capture-tool-title">
              <strong>1 · Set scale</strong>
              <span>{points.length} / {need}</span>
              {!settingScale && <button type="button" onClick={() => { setEditingScale(true); setApplied(false) }}>Edit scale</button>}
            </div>
            {settingScale ? (
              <>
                <div className="wr-capture-method">
                  <button type="button" aria-pressed={method === 'scale'} onClick={() => method !== 'scale' && resetScale('scale')}>2 points</button>
                  <button type="button" aria-pressed={method === 'plane'} onClick={() => method !== 'plane' && resetScale('plane')}>4 corners</button>
                </div>
                <div className="wr-capture-values">
                  <label>
                    {method === 'plane' ? 'Width (mm)' : 'Known edge (mm)'}
                    <input type="number" min="0.001" max="100000" step="any" value={known} onChange={(e) => setKnown(e.target.value)} />
                  </label>
                  {method === 'plane' && (
                    <label>
                      Height (mm)
                      <input type="number" min="0.001" max="100000" step="any" value={knownHeight} onChange={(e) => setKnownHeight(e.target.value)} />
                    </label>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => { setKnown(String(CARD.longMm)); setKnownHeight(String(CARD.shortMm)); setApplied(false) }}
                >Use ID-1 card · {method === 'plane' ? '85.60 × 53.98' : '85.60'} mm</button>
                <p>{method === 'plane' ? 'Use the corners of a flat rectangle to correct camera tilt.' : 'Use a front view. For a tilted view, choose 4 corners.'}</p>
                {error && points.length === need && <p role="alert">{error}</p>}
                {projection && <button type="button" className="wr-capture-primary" onClick={() => setEditingScale(false)}>Measure with this scale</button>}
              </>
            ) : (
              <span className="wr-capture-summary">
                {Number(known).toFixed(2)}{method === 'plane' && ` × ${Number(knownHeight).toFixed(2)}`} mm · {method === 'plane' ? 'Perspective corrected' : 'Edge scale'}
              </span>
            )}
            {mismatch && (mismatch < 0.85 || mismatch > 1.15) && <p className="wr-capture-warning">Check the rectangle. Its first side must match the width.</p>}
          </div>
          <div className="wr-capture-tool">
            <div className="wr-capture-tool-title">
              <strong>2 · Measure</strong>
              <span>{ends.length} / 2</span>
              {!settingScale && ends.length > 0 && <button type="button" onClick={() => pick([])}>Clear length</button>}
            </div>
            <label>
              Apply to
              <select value={field} onChange={(event) => setField(event.target.value as WalletDimension)}>
                {walletDimensions.map((key) => <option key={key} value={key}>{walletLabels[key]}</option>)}
              </select>
            </label>
            {field === 'stitchPitchMm' && (
              <label>
                Gaps between holes
                <input type="number" min={1} max={100} step={1} value={gaps} onChange={(e) => setGaps(e.target.value)} />
              </label>
            )}
            {guideFor[field] && <p>{guideFor[field]}</p>}
            {!validCount && <p role="alert">Enter 1 to 100 whole gaps.</p>}
            {!settingScale && ends.length === 2 && validCount && !result && (
              <p role="alert">This measurement is unstable. Use a longer edge or a less tilted view.</p>
            )}
            {!settingScale && result && measured !== null && (
              <>
                <output className="wr-capture-reading">≈ {measured.toFixed(2)} mm</output>
                {target !== undefined && delta !== null && (
                  <p className="wr-capture-delta">
                    {guide && <span aria-hidden="true">◇ </span>}
                    Design {target.toFixed(2)} mm · {delta > 0 ? '+' : ''}{delta.toFixed(2)} mm
                  </p>
                )}
                <p>Moving one mark 1 px in X or Y shifts this by {result.sensitivityMm < 0.01 ? '<0.01' : `up to ${result.sensitivityMm.toFixed(2)}`} mm.</p>
                {!fits && <p role="alert">{walletLabels[field]} accepts {range.min}–{range.max} mm. Check the scale or choose another field.</p>}
              </>
            )}
            <button type="button" className="wr-capture-primary" disabled={settingScale || !fits} onClick={apply}>
              {applied && (target === undefined || measured === target) ? 'Applied ✓' : 'Apply measurement'}
            </button>
          </div>
          <p>Measure on the same flat surface as the reference. Depth, curvature and lens distortion can change the result.</p>
          {saved.length > 0 && (
            <div className="wr-capture-tool">
              <strong>Saved marks</strong>
              {saved.map((entry) => (
                <button type="button" key={entry.field} onClick={() => recall(entry)}>
                  Restore {walletLabels[entry.field].toLowerCase()} · {entry.valueMm} mm
                </button>
              ))}
              <p>The source label and time match. Check that the points still align before applying.</p>
            </div>
          )}
          {onTrace && !settingScale && projection && (
            <div className="wr-capture-tool">
              <button type="button" onClick={() => onTrace(frame, projection.size)}>Trace flat piece</button>
              <p>Review the outline in Photo to lines. Approved lines go beside the current drawing.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

type ColorToolsProps = {
  hex: string
  size: 1 | 5
  setSize: (size: 1 | 5) => void
  onSampleColor: ColorSampler
}

function ColorTools({ hex, size, setSize, onSampleColor }: ColorToolsProps) {
  return (
    <div className="wr-capture-tools">
      <div className="wr-capture-tool">
        <strong>Colour sample</strong>
        <div className="wr-capture-method">
          <button type="button" aria-pressed={size === 1} onClick={() => setSize(1)}>1 pixel</button>
          <button type="button" aria-pressed={size === 5} onClick={() => setSize(5)}>5 × 5 mean</button>
        </div>
        <output className="wr-capture-swatch"><span style={{ background: hex }} />{hex}</output>
        <button type="button" className="wr-capture-primary" onClick={() => onSampleColor('leatherColor', hex)}>Use for leather</button>
        <button type="button" onClick={() => onSampleColor('liningColor', hex)}>Use for lining</button>
        <button type="button" onClick={() => onSampleColor('threadColor', hex)}>Use for thread</button>
      </div>
      <p>Highlights, shadows and camera settings affect the colour. Try several spots away from glare.</p>
    </div>
  )
}
