import { useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import type { Layer, LineType, Point, TracingOverlay } from '../cad/cad-types'
import { useModalDialogFocus } from '../hooks/useModalDialogFocus'
import { usePhotoTrace, type PhotoTraceModel, type SheetId } from '../hooks/usePhotoTrace'
import { useTranslate, type Translator } from '../hooks/useTranslate'
import { suggestedLineType } from '../ops/photo-trace/photo-trace-commit'
import { distanceSlip, KNOWN_SHEETS, shapeMismatch } from '../ops/photo-trace/photo-size'
import { tracedPathData } from '../ops/photo-trace/photo-trace-shapes'
import type { FlatArea, PhotoTraceResult } from '../ops/photo-trace/photo-trace-types'
import { formatDisplayDistance, type DisplayUnit } from '../ops/unit-ops'
import { LengthInput } from './LengthInput'
import { PhotoTraceHandle, PhotoTraceStage } from './PhotoTraceStage'
import './PhotoTraceDialog.css'

export type PhotoTraceTarget = { layerId: string | null; lineTypeId: string; keepPhoto: boolean }

export type PhotoTraceDialogProps = {
  overlay: TracingOverlay | null
  overlays: readonly TracingOverlay[]
  layers: readonly Layer[]
  activeLayerId: string
  lineTypes: readonly LineType[]
  activeLineTypeId: string
  unit: DisplayUnit
  onCreate: (model: PhotoTraceModel, target: PhotoTraceTarget) => Promise<void>
  onClose: () => void
}

/** Put values into a translated sentence. */
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((sentence, [name, value]) => sentence.replace(`{${name}}`, String(value)), text)

export function PhotoTraceDialog(props: PhotoTraceDialogProps) {
  const { overlay, overlays, layers, activeLayerId, lineTypes, activeLineTypeId, unit, onCreate, onClose } = props
  const t = useTranslate()
  const dialogRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  useModalDialogFocus({ dialogRef, open: true, onClose })
  const model = usePhotoTrace(overlay)
  const { source, step, result, settings } = model
  const [held, setHeld] = useState<Point | null>(null)
  const activeLayer = layers.find((layer) => layer.id === activeLayerId) ?? null
  const [ownLayer, setOwnLayer] = useState(true)
  const [lineType, setLineType] = useState<string | null>(null)
  const [keepPhoto, setKeepPhoto] = useState(true)
  const [creating, setCreating] = useState(false)
  const [createFailed, setCreateFailed] = useState(false)

  const layerId = ownLayer || !activeLayer || activeLayer.locked ? null : activeLayer.id
  const lineTypeId = lineType ?? suggestedLineType(settings.mode, lineTypes, activeLineTypeId)
  const pieces = result ? countPieces(result) : 0
  const canCreate = pieces > 0 && !model.working && !creating

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) void model.openFile(file)
  }
  const create = async () => {
    setCreating(true)
    setCreateFailed(false)
    try {
      await onCreate(model, { layerId, lineTypeId, keepPhoto })
    } catch {
      setCreateFailed(true)
      setCreating(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className={`export-options-modal photo-trace${source ? '' : ' photo-trace-choose'}`} role="dialog" aria-modal="true" aria-labelledby="photo-trace-title" ref={dialogRef} tabIndex={-1} onClick={(event) => event.stopPropagation()}>
        <div className="photo-trace-header">
          <h2 id="photo-trace-title">{t('Photo to lines')}</h2>
          {source && <span className="photo-trace-name">{source.name}</span>}
          <button type="button" onClick={onClose}>{t('Cancel')}</button>
        </div>
        <input ref={fileRef} type="file" accept="image/*,.pdf,application/pdf" hidden onChange={chooseFile} data-testid="photo-trace-file" />

        {!source ? (
          <div className="photo-trace-start">
            <p>{t('Turn a photo or scan of a template, a piece of leather or a drawing into lines at its real size.')}</p>
            <p className="hint">{t('Lay it flat on something of another colour and put a sheet of A4 or Letter paper under it, or a bank card beside it. Photograph it from above, from well back, with no hard shadow beside it.')}</p>
            <div className="line-type-modal-actions">
              <button type="button" className="photo-trace-primary" disabled={model.opening} onClick={() => fileRef.current?.click()}>{t('Choose a photo, scan or PDF')}</button>
              {overlays.map((entry) => (
                <button type="button" key={entry.id} disabled={model.opening} onClick={() => void model.openOverlay(entry)}>{fill(t('Use the tracing “{name}”'), { name: entry.name })}</button>
              ))}
            </div>
            <p role="status">{model.opening ? t('Opening…') : ''}</p>
            {model.openError && <p role="alert" className="photo-trace-warning">{t('This file could not be read as a picture. Photos in JPEG, PNG or WebP and PDFs work; save a HEIC photo as JPEG first.')}</p>}
          </div>
        ) : (
          <>
            <div className="photo-trace-steps" role="tablist" aria-label={t('Steps')}>
              <button type="button" role="tab" aria-selected={step === 'size'} onClick={() => model.setStep('size')}>{t('1 Real size')}</button>
              <button type="button" role="tab" aria-selected={step === 'lines'} disabled={!model.ready} onClick={() => model.setStep('lines')}>{t('2 Lines')}</button>
              <button type="button" className="photo-trace-other" onClick={() => fileRef.current?.click()}>{t('Other photo…')}</button>
            </div>
            <div className="photo-trace-body">
              {step === 'size'
                ? <SizeStage model={model} held={held} onHold={setHeld} t={t} />
                : <LinesStage model={model} held={held} onHold={setHeld} t={t} />}
              <div className="photo-trace-controls">
                {model.openError && <p role="alert" className="photo-trace-warning">{t('This file could not be read as a picture. Photos in JPEG, PNG or WebP and PDFs work; save a HEIC photo as JPEG first.')}</p>}
                {step === 'size' ? <SizeControls model={model} unit={unit} t={t} /> : (
                  <>
                    <LinesControls model={model} unit={unit} t={t} />
                    <fieldset>
                      <legend>{t('Put them')}</legend>
                      <label className="layer-toggle-item"><input type="radio" name="photo-trace-layer" checked={layerId === null} onChange={() => setOwnLayer(true)} /><span>{t('On a new layer')}</span></label>
                      <label className="layer-toggle-item"><input type="radio" name="photo-trace-layer" checked={layerId !== null} disabled={!activeLayer || activeLayer.locked} onChange={() => setOwnLayer(false)} />
                        <span>{fill(t('On the active layer, “{name}”'), { name: activeLayer?.name ?? '' })}{activeLayer?.locked ? ` ${t('(it is locked)')}` : ''}</span></label>
                      <label className="field-row"><span>{t('Line type')}</span>
                        <select className="action-select" value={lineTypeId} onChange={(event) => setLineType(event.target.value)}>
                          {lineTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
                        </select></label>
                      {source.overlay && model.size?.kind !== 'corners'
                        ? <p className="hint">{t('The tracing stays where it is and is set to its real size.')}</p>
                        : <label className="layer-toggle-item"><input type="checkbox" checked={keepPhoto} onChange={(event) => setKeepPhoto(event.target.checked)} /><span>{t('Keep the photo under the lines')}</span></label>}
                    </fieldset>
                  </>
                )}
              </div>
            </div>
            <div className="photo-trace-footer">
              {step === 'size'
                ? <button type="button" className="photo-trace-primary" disabled={!model.ready} onClick={() => model.setStep('lines')}>{t('Next: find the lines')}</button>
                : <>
                    <Findings model={model} result={result} pieces={pieces} unit={unit} t={t} />
                    {createFailed && <p role="alert" className="photo-trace-warning">{t('The lines could not be made. Try again, or leave the photo out.')}</p>}
                    <button type="button" className="photo-trace-primary" disabled={!canCreate} onClick={() => void create()}>{creating ? t('Creating…') : t('Create the lines')}</button>
                  </>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

const countPieces = (result: PhotoTraceResult) => result.paths.reduce((sum, path) => sum + (path.circle ? 1 : path.pieces.length), 0)

type PartProps = { model: PhotoTraceModel; t: Translator }
type StagePartProps = PartProps & { held: Point | null; onHold: (at: Point | null) => void }

function Busy({ children }: { children: ReactNode }) {
  return <div className="photo-trace-stage photo-trace-busy" role="status">{children}</div>
}

function SizeStage({ model, held, onHold, t }: StagePartProps) {
  const { loaded, source, choice, setChoice, corners, ends, usedCorners, snap, snapping } = model
  const area = useMemo(() => loaded && { x: 0, y: 0, width: loaded.width, height: loaded.height }, [loaded])
  if (!loaded || !area || !source) return <Busy>{t('Opening…')}</Busy>
  const inside = (p: Point): Point => ({ x: Math.max(0, Math.min(loaded.width, p.x)), y: Math.max(0, Math.min(loaded.height, p.y)) })
  const outline = (points: readonly Point[]) => `M${points.map((p) => `${p.x} ${p.y}`).join('L')}Z`
  return (
    <PhotoTraceStage key={source.key} label={t('The photo. Drag to move it, scroll or pinch to zoom.')} picture={source.url} area={area} loupe={held}>
      {(unit) => (
        <>
          {choice.kind === 'corners' && corners && (
            <>
              <path d={outline(usedCorners ?? corners)} className="photo-trace-under" strokeWidth={3.5 * unit} />
              <path d={outline(usedCorners ?? corners)} className={snapping && snap.fresh && snap.value?.found.every(Boolean) ? 'photo-trace-sheet photo-trace-found' : 'photo-trace-sheet'} strokeWidth={1.5 * unit} />
              {corners.map((p, k) => (
                <PhotoTraceHandle key={k} at={p} unit={unit} label={fill(t('Corner {number}'), { number: k + 1 })} onHold={onHold}
                  onMove={(to) => setChoice((previous) => ({ ...previous, corners: (previous.corners ?? corners).map((old, j) => (j === k ? inside(to) : old)) }))} />
              ))}
            </>
          )}
          {choice.kind === 'distance' && ends && (
            <>
              <path d={`M${ends[0].x} ${ends[0].y}L${ends[1].x} ${ends[1].y}`} className="photo-trace-under" strokeWidth={3.5 * unit} />
              <path d={`M${ends[0].x} ${ends[0].y}L${ends[1].x} ${ends[1].y}`} className="photo-trace-sheet" strokeWidth={1.5 * unit} />
              {ends.map((p, k) => (
                <PhotoTraceHandle key={k} at={p} unit={unit} label={fill(t('Point {number}'), { number: k + 1 })} onHold={onHold}
                  onMove={(to) => setChoice((previous) => {
                    const [a, b] = previous.ends ?? ends
                    return { ...previous, ends: k === 0 ? [inside(to), b] : [a, inside(to)] }
                  })} />
              ))}
            </>
          )}
        </>
      )}
    </PhotoTraceStage>
  )
}

function SizeControls({ model, unit, t }: PartProps & { unit: DisplayUnit }) {
  const { choice, setChoice, source, loaded, size, problem, snap, snapping } = model
  const change = (patch: Partial<typeof choice>) => setChoice((previous) => ({ ...previous, ...patch }))
  const mismatch = size?.kind === 'corners' && problem === null && loaded ? shapeMismatch(size, loaded.width, loaded.height) : null
  const foundSides = snap.value?.found.filter(Boolean).length ?? 0
  return (
    <>
      <p className="photo-trace-next" role="status">
        {choice.kind === 'scale' ? t('A scan taken straight from the glass needs nothing but its resolution.')
          : problem === 'untouched' ? (choice.kind === 'corners'
            ? t('Drag the four round handles onto the corners of the sheet. Near enough is good enough: the edges are found from there.')
            : t('Drag the two handles onto points you have measured, as far apart as you can. This does not straighten a tilted photo.'))
            : choice.kind === 'corners' && snapping && snap.fresh ? (foundSides === 4 ? t('All four edges found.') : fill(t('{count} of 4 edges found. Zoom in and put the corners on by eye where the line is off the edge.'), { count: foundSides }))
              : ''}
      </p>
      {source?.pages && (
        <label className="field-row"><span>{t('Page')}</span>
          <select className="action-select" value={source.pages.page} onChange={(event) => { const { file } = source.pages!; void model.openFile(file as File, Number(event.target.value)) }}>
            {Array.from({ length: source.pages.count }, (_, k) => <option key={k} value={k + 1}>{k + 1}</option>)}
          </select></label>
      )}
      <fieldset>
        <legend>{t('What do you know the size of?')}</legend>
        <label className="layer-toggle-item"><input type="radio" name="photo-trace-size" checked={choice.kind === 'corners'} onChange={() => change({ kind: 'corners' })} /><span>{t('A sheet or card in the photo (also straightens a tilted photo)')}</span></label>
        <label className="layer-toggle-item"><input type="radio" name="photo-trace-size" checked={choice.kind === 'distance'} onChange={() => change({ kind: 'distance' })} /><span>{t('A distance between two points')}</span></label>
        <label className="layer-toggle-item"><input type="radio" name="photo-trace-size" checked={choice.kind === 'scale'} onChange={() => change({ kind: 'scale' })} /><span>{t('The resolution of the scan')}</span></label>
      </fieldset>

      {choice.kind === 'corners' && (
        <>
          <label className="field-row"><span>{t('Sheet or card')}</span>
            <select className="action-select" value={choice.sheet} onChange={(event) => change({ sheet: event.target.value as SheetId })}>
              {KNOWN_SHEETS.map((sheet) => <option key={sheet.id} value={sheet.id}>{t(sheet.label)}</option>)}
              <option value="other">{t('Another size…')}</option>
            </select></label>
          {choice.sheet === 'other' ? (
            <>
              <label className="field-row"><span>{fill(t('Width, along the top ({unit})'), { unit })}</span><LengthInput valueMm={choice.acrossMm} onChangeMm={(acrossMm) => change({ acrossMm })} unit={unit} minMm={1} /></label>
              <label className="field-row"><span>{fill(t('Height, down the side ({unit})'), { unit })}</span><LengthInput valueMm={choice.downMm} onChangeMm={(downMm) => change({ downMm })} unit={unit} minMm={1} /></label>
            </>
          ) : (
            <label className="field-row"><span>{t('It lies')}</span>
              <select className="action-select" value={String(choice.wide)} onChange={(event) => change({ wide: event.target.value === 'auto' ? 'auto' : event.target.value === 'true' })}>
                <option value="auto">{size?.kind === 'corners' && problem === null ? `${t('Automatic')}: ${size.widthMm > size.heightMm ? t('wide') : t('tall')}` : t('Automatic')}</option>
                <option value="true">{t('wide')}</option>
                <option value="false">{t('tall')}</option>
              </select></label>
          )}
          <label className="layer-toggle-item"><input type="checkbox" checked={choice.snap} onChange={(event) => change({ snap: event.target.checked })} /><span>{t('Move the corners onto the edges of the sheet')}</span></label>
        </>
      )}
      {choice.kind === 'distance' && (
        <>
          <label className="field-row"><span>{fill(t('Real distance ({unit})'), { unit })}</span><LengthInput valueMm={choice.lengthMm} onChangeMm={(lengthMm) => change({ lengthMm })} unit={unit} minMm={0.1} /></label>
          {size?.kind === 'distance' && problem === null && <p className="hint">{fill(t('A slip of one pixel at each end changes every length by {percent}%.'), { percent: (distanceSlip(size) * 200).toFixed(2) })}</p>}
        </>
      )}
      {choice.kind === 'scale' && (
        <>
          <label className="field-row"><span>{t('Dots per inch (dpi)')}</span>
            <input type="number" min={10} max={9600} step="any" value={Number.isFinite(choice.mmPerPixel) ? Math.round((25.4 / choice.mmPerPixel) * 100) / 100 : ''}
              onChange={(event) => { const dpi = Number(event.target.value); change({ mmPerPixel: dpi > 0 ? 25.4 / dpi : Number.NaN }) }} /></label>
          {source?.knownFrom && choice.mmPerPixel === source.mmPerPixel && <p className="hint">{source.knownFrom === 'overlay' ? t('Taken from the scale the tracing has in the drawing.') : source.knownFrom === 'pdf' ? t('Taken from the page size in the PDF.') : t('Taken from the scan itself.')}</p>}
        </>
      )}

      {problem === 'no-length' && <p className="photo-trace-warning" role="alert">{t('Type a size larger than zero.')}</p>}
      {problem === 'too-close' && <p className="photo-trace-warning" role="alert">{t('The two points are closer than 10 pixels. Put them further apart.')}</p>}
      {problem === 'not-four-corners' && <p className="photo-trace-warning" role="alert">{t('These four points do not make a sheet: one lies inside the others, or three are in a line.')}</p>}
      {mismatch !== null && Math.abs(mismatch - 1) > 0.07 && (
        <p className="photo-trace-warning" role="alert">{fill(t('The corners look like a sheet {percent}% {way} than this size. Check the size, which way it lies, and the corners.'), { percent: Math.round(Math.abs(mismatch - 1) * 100), way: mismatch > 1 ? t('wider') : t('narrower') })}</p>
      )}
      {loaded && loaded.shrink > 1 && <p className="hint">{fill(t('This photo has {count} million pixels. It is worked on at 16 million.'), { count: Math.round((loaded.width * loaded.height) / 1e6) })}</p>}
    </>
  )
}

const CROP_HANDLES = [
  { id: 'top-left', x: 0, y: 0, cursor: 'nwse-resize' }, { id: 'top', x: 0.5, y: 0, cursor: 'ns-resize' }, { id: 'top-right', x: 1, y: 0, cursor: 'nesw-resize' },
  { id: 'left', x: 0, y: 0.5, cursor: 'ew-resize' }, { id: 'right', x: 1, y: 0.5, cursor: 'ew-resize' },
  { id: 'bottom-left', x: 0, y: 1, cursor: 'nesw-resize' }, { id: 'bottom', x: 0.5, y: 1, cursor: 'ns-resize' }, { id: 'bottom-right', x: 1, y: 1, cursor: 'nwse-resize' },
]

function LinesStage({ model, held, onHold, t }: StagePartProps) {
  const { view, viewError, area, whole, result, setArea, source, working } = model
  // While an edge of the part is dragged only the frame moves; the tracing waits until it is let go.
  const [draft, setDraft] = useState<FlatArea | null>(null)
  if (viewError) return <Busy>{t('The photo could not be straightened with these corners. Go back and check them.')}</Busy>
  if (!view || !area || !whole) return <Busy>{t('Straightening the photo…')}</Busy>
  const frame = draft ?? area
  const least = Math.max(2, Math.min(whole.width, whole.height) * 0.02)
  const worst = result?.paths.reduce<{ error: number; at: Point } | null>((most, path) => (most && most.error >= path.maxError ? most : { error: path.maxError, at: path.maxErrorAt }), null)
  const resize = (hx: number, hy: number, to: Point): FlatArea => {
    const left = hx === 0 ? Math.max(whole.x, Math.min(to.x, frame.x + frame.width - least)) : frame.x
    const right = hx === 1 ? Math.min(whole.x + whole.width, Math.max(to.x, frame.x + least)) : frame.x + frame.width
    const top = hy === 0 ? Math.max(whole.y, Math.min(to.y, frame.y + frame.height - least)) : frame.y
    const bottom = hy === 1 ? Math.min(whole.y + whole.height, Math.max(to.y, frame.y + least)) : frame.y + frame.height
    return { x: left, y: top, width: right - left, height: bottom - top }
  }
  return (
    <PhotoTraceStage key={source?.key} label={t('The straightened photo with the lines found. Drag to move it, scroll or pinch to zoom.')} picture={view.url} area={view.area} loupe={held}>
      {(unit) => (
        <>
          {view.photo && <path className="photo-trace-outside" fillRule="evenodd" d={`M${whole.x} ${whole.y}h${whole.width}v${whole.height}h${-whole.width}ZM${view.photo.map((p) => `${p.x} ${p.y}`).join('L')}Z`} />}
          <path className="photo-trace-shade" fillRule="evenodd" d={`M${whole.x} ${whole.y}h${whole.width}v${whole.height}h${-whole.width}ZM${frame.x} ${frame.y}h${frame.width}v${frame.height}h${-frame.width}Z`} />
          <g className={working ? 'photo-trace-lines photo-trace-stale' : 'photo-trace-lines'} data-testid="photo-trace-lines">
            {result?.paths.map((path, k) => {
              const d = tracedPathData(path)
              return (
                <g key={k}>
                  <path d={d} className="photo-trace-under" strokeWidth={4 * unit} />
                  <path d={d} className={path.touchesBorder ? 'photo-trace-line photo-trace-cut' : 'photo-trace-line'} strokeWidth={1.8 * unit} />
                  {path.pieces.map((piece, j) => <circle key={j} cx={piece.from.x} cy={piece.from.y} r={2.6 * unit} className="photo-trace-joint" />)}
                </g>
              )
            })}
            {worst && worst.error > 0 && <circle cx={worst.at.x} cy={worst.at.y} r={9 * unit} strokeWidth={1.8 * unit} className="photo-trace-worst"><title>{t('The largest error is here')}</title></circle>}
          </g>
          <rect x={frame.x} y={frame.y} width={frame.width} height={frame.height} className="photo-trace-frame" strokeWidth={1.2 * unit} strokeDasharray={`${6 * unit} ${4 * unit}`} />
          {CROP_HANDLES.map(({ id, x, y, cursor }) => (
            <PhotoTraceHandle key={id} shape="square" cursor={cursor} unit={unit * 0.75} at={{ x: frame.x + frame.width * x, y: frame.y + frame.height * y }} label={`${t('Part to trace')}: ${t(id)}`}
              onMove={(to) => setDraft(resize(x, y, to))}
              onHold={(at) => { onHold(null); if (!at && draft) { setArea(draft); setDraft(null) } }} />
          ))}
        </>
      )}
    </PhotoTraceStage>
  )
}

function Slider({ label, value, shown, min, max, step, onChange }: { label: string; value: number; shown: string; min: number; max: number; step: number; onChange: (value: number) => void }) {
  return (
    <label className="photo-trace-slider"><span>{label}</span><output>{shown}</output>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} aria-valuetext={shown} onChange={(event) => onChange(Number(event.target.value))} /></label>
  )
}

function LinesControls({ model, unit, t }: PartProps & { unit: DisplayUnit }) {
  const { settings, setSettings, result, whole, sheetArea, setArea, size } = model
  const length = (mm: number) => formatDisplayDistance(mm, unit, unit === 'in' ? 3 : 2)
  const outline = settings.mode === 'outline'
  return (
    <>
      <fieldset>
        <legend>{t('What to find')}</legend>
        <label className="layer-toggle-item"><input type="radio" name="photo-trace-mode" checked={outline} onChange={() => setSettings({ mode: 'outline' })} /><span>{t('The outline of an object')}</span></label>
        <label className="layer-toggle-item"><input type="radio" name="photo-trace-mode" checked={!outline} onChange={() => setSettings({ mode: 'lines' })} /><span>{t('Dark lines on paper')}</span></label>
      </fieldset>
      <Slider label={t('Tolerance')} value={Math.log10(settings.toleranceMm)} min={Math.log10(0.05)} max={Math.log10(3)} step={0.01} shown={length(settings.toleranceMm)}
        onChange={(value) => setSettings({ toleranceMm: Math.round(10 ** value * 100) / 100 })} />
      <p className="hint">{t('Larger gives fewer, plainer lines; smaller follows the edge more closely.')}</p>
      <Slider label={outline ? t('How much counts as the object') : t('How dark a line has to be')} value={settings.level} min={0.1} max={0.9} step={0.01}
        shown={settings.level === 0.5 ? t('Automatic') : `${settings.level > 0.5 ? '+' : '−'}${Math.round(Math.abs(settings.level - 0.5) * 100)}`} onChange={(level) => setSettings({ level })} />
      {settings.level !== 0.5 && <button type="button" onClick={() => setSettings({ level: 0.5 })}>{t('Back to automatic')}</button>}
      <Slider label={t('Ignore marks smaller than')} value={settings.speckMm} min={0.5} max={30} step={0.5} shown={length(settings.speckMm)} onChange={(speckMm) => setSettings({ speckMm })} />
      {outline ? (
        <>
          <label className="layer-toggle-item"><input type="checkbox" checked={settings.holes} onChange={(event) => setSettings({ holes: event.target.checked })} /><span>{t('Holes too')}</span></label>
          <label className="field-row"><span>{t('The object is')}</span>
            <select className="action-select" value={String(settings.dark)} onChange={(event) => setSettings({ dark: event.target.value === 'auto' ? 'auto' : event.target.value === 'true' })}>
              <option value="auto">{settings.dark === 'auto' && result ? `${t('Automatic')}: ${result.dark ? t('darker') : t('lighter')}` : t('Automatic')}</option>
              <option value="true">{t('darker than what it lies on')}</option>
              <option value="false">{t('lighter than what it lies on')}</option>
            </select></label>
          <label className="field-row"><span>{t('Tell it apart by')}</span>
            <select className="action-select" value={settings.signal} onChange={(event) => setSettings({ signal: event.target.value as typeof settings.signal })}>
              <option value="auto">{settings.signal === 'auto' && result ? `${t('Automatic')}: ${result.signal === 'colour' ? t('colour') : t('brightness')}` : t('Automatic')}</option>
              <option value="brightness">{t('brightness')}</option>
              <option value="colour">{t('colour, which leaves shadows out')}</option>
            </select></label>
        </>
      ) : (
        <Slider label={t('Bridge gaps up to')} value={settings.gapMm} min={0} max={15} step={0.5} shown={length(settings.gapMm)} onChange={(gapMm) => setSettings({ gapMm })} />
      )}
      <label className="layer-toggle-item"><input type="checkbox" checked={settings.evenLight} onChange={(event) => setSettings({ evenLight: event.target.checked })} /><span>{t('Even out the light')}</span></label>
      <fieldset>
        <legend>{t('Part to trace')}</legend>
        <div className="line-type-modal-actions">
          <button type="button" disabled={!whole} onClick={() => whole && setArea(whole)}>{t('Whole photo')}</button>
          {sheetArea && <button type="button" onClick={() => setArea(sheetArea)}>{t('Inside the sheet')}</button>}
        </div>
        <p className="hint">{t('Or drag the dashed frame.')}</p>
        {size?.kind === 'corners' && <label className="layer-toggle-item"><input type="checkbox" checked={settings.skipReference} onChange={(event) => setSettings({ skipReference: event.target.checked })} /><span>{t('Leave out the sheet or card itself')}</span></label>}
      </fieldset>
    </>
  )
}

/** What was found, in numbers, and anything that looks wrong with it. */
function Findings({ model, result, pieces, unit, t }: PartProps & { result: PhotoTraceResult | null; pieces: number; unit: DisplayUnit }) {
  const { settings, working, traceError } = model
  const length = (mm: number) => formatDisplayDistance(mm, unit, unit === 'in' ? 4 : 2)
  if (traceError) return <p role="alert" className="photo-trace-warning">{t('Finding the lines failed. Try a smaller part of the photo.')}</p>
  if (!result) return <p role="status">{t('Finding the lines…')}</p>
  const largest = result.paths.reduce((most, path) => Math.max(most, path.maxError), 0)
  const closed = result.paths.filter((path) => path.closed || path.circle).length
  const cut = result.paths.filter((path) => path.touchesBorder).length
  const pixel = fill(t('One pixel is {length}.'), { length: formatDisplayDistance(result.mmPerPixel, unit, unit === 'in' ? 4 : 3) })
  const warnings = [
    pieces === 0 && (settings.mode === 'outline'
      ? t('Nothing was found. Check that the object lies inside the dashed frame, or tell whether it is lighter or darker.')
      : t('No lines were found. Check the dashed frame, or let paler lines count.')),
    cut > 0 && settings.mode === 'outline' && t('An outline, dashed in the picture, runs off the part being traced and follows its edge. Make the frame larger, or move the object.'),
    result.leftOut > 0 && fill(t('{count} more shapes were left out. This is usually the grain of a table: trace a smaller part, or ignore larger marks.'), { count: result.leftOut }),
    settings.mode === 'outline' && result.leftOut === 0 && result.paths.length > 25 && t('So many outlines are usually the grain of a table or a pattern on it. Try telling the object apart by colour, or ignore larger marks.'),
    settings.mode === 'outline' && pieces > 0 && result.clarity < 0.9 && t('The object and what it lies on are hard to tell apart here. Look along the whole edge before you use it, or photograph it on something of another colour.'),
    settings.toleranceMm < result.mmPerPixel && fill(t('The tolerance is finer than the photo shows: {length} is one pixel.'), { length: length(result.mmPerPixel) }),
    pieces > 0 && largest > settings.toleranceMm * 1.15 && t('One place is further off than the tolerance. It is ringed in the picture.'),
  ].filter((text): text is string => typeof text === 'string')
  return (
    <div className="photo-trace-findings">
      <p role="status" data-testid="photo-trace-findings">
        <strong>{fill(t('Shapes: {count}'), { count: pieces })}</strong>{' · '}
        {closed > 0 && `${fill(t('closed outlines: {count}'), { count: closed })} · `}
        {closed < result.paths.length && `${fill(t('open lines: {count}'), { count: result.paths.length - closed })} · `}
        {fill(t('largest error {length}'), { length: length(largest) })}{' · '}{pixel}
        {result.specks > 0 && ` · ${fill(t('{count} small marks ignored'), { count: result.specks })}`}
        {result.skippedReference && ` · ${t('the sheet or card is left out')}`}
        {working && ` · ${t('working…')}`}
      </p>
      {warnings.map((text) => <p key={text} role="alert" className="photo-trace-warning">{text}</p>)}
    </div>
  )
}
