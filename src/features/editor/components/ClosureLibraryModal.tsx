import { useMemo, useState } from 'react'
import { hardwareSceneOf, hidingPlace, liesClear } from '../assembly/hidden-metal'
import { useClosureLibrary } from '../hooks/useClosureLibrary'
import { useSelectedPart } from '../hooks/useSelectedPart'
import { useTranslate } from '../hooks/useTranslate'
import { useClosureFits } from '../ops/closure-fits'
import { isSideways, isSteel, markerOf, NO_FILTER, perClosing, searchLibrary, sizeText, WAY_IDS, WAYS, type LibraryFilter, type LibraryItem, type WayId } from '../ops/closure-library'
import { layerOver, PIECE_ROOM_MM, spotsOf } from '../ops/closure-spots'
import { setHave, setMarked, useClosureStock } from '../ops/closure-stock'
import { uid } from '../cad/cad-geometry'
import type { HardwareMarker, PieceFace } from '../cad/cad-types'
import { footprintOf, HARDWARE_PART_DEFAULTS, isShown, TAPE } from '../ops/hardware-parts'
import { setHardwareSettings } from '../ops/hardware-settings'
import { pullShare } from '../ops/magnet-pull'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useEditorPanelActions } from '../state/providers/EditorPanelStateProvider'
import { useEditorSelectionActions, useOptionalEditorSelection } from '../state/providers/EditorSelectionStateProvider'
import { useEditorToolActions, useEditorToolSelector } from '../state/providers/EditorToolStateProvider'
import { useEditorUIActions } from '../state/providers/EditorUIStateProvider'
import { contains, distanceToLoop } from '../three/face-join-placement'

/** The list is read down to here before anybody looks further. */
const SHOWN_AT_FIRST = 60
const kgf = (value: number) => (value >= 10 ? value.toFixed(1) : value.toFixed(2).replace(/0$/, ''))

function NumberFilter({ label, unit, value, onChange }: { label: string; unit: string; value: number | null; onChange: (value: number | null) => void }) {
  return (
    <label className="field-row">
      <span>{label}</span>
      <input type="number" min={0} step="any" value={value ?? ''} placeholder={unit} onChange={(event) => onChange(event.target.value === '' || Number(event.target.value) <= 0 ? null : Number(event.target.value))} />
    </label>
  )
}

/** Magnets and closures to buy: find one that fits, put it where it goes, and know how many there are. */
export function ClosureLibraryModal({ onClose }: { onClose: () => void }) {
  const t = useTranslate()
  const { items, hasFailed } = useClosureLibrary()
  const stock = useClosureStock()
  const documentApi = useOptionalEditorDocumentApi()!
  const drawing = documentApi.state
  const selectedShapeIds = useOptionalEditorSelection()?.state.selectedShapeIds
  const selected = useSelectedPart()
  const { setSelectedHardwareMarkerId, setSelectedShapeIds } = useEditorSelectionActions()
  const { setHardwarePreset } = useEditorPanelActions()
  const { setActiveTool } = useEditorToolActions()
  const tool = useEditorToolSelector((state) => state.tool)
  const { setStatus } = useEditorUIActions()
  const magnet = selected?.marker.kind === 'magnet' ? selected.marker : null
  const fit = useClosureFits().find(({ joinId }) => joinId === selected?.joinId)

  const [filter, setFilter] = useState<LibraryFilter>(NO_FILTER)
  const [which, setWhich] = useState<'all' | 'marked' | 'have'>('all')
  const [most, setMost] = useState(SHOWN_AT_FIRST)
  const [chosenId, setChosenId] = useState<string | null>(magnet?.product?.id ?? null)
  const [leatherMm, setLeatherMm] = useState(() => fit?.leatherMm ?? 2 * drawing.threePreviewSettings.thicknessMm)
  const [spotAt, setSpotAt] = useState(0)
  const [count, setCount] = useState(1)
  const [roomTyped, setRoom] = useState<number | null>(null)
  const [tapeMm, setTapeMm] = useState(60)
  const [face, setFace] = useState<PieceFace>('back')
  const [onlyFitting, setOnlyFitting] = useState(false)
  const set = (patch: Partial<LibraryFilter>) => { setFilter((was) => ({ ...was, ...patch })); setMost(SHOWN_AT_FIRST) }

  const { shapes, lineTypes, patternPieces } = drawing
  const spots = useMemo(() => (magnet ? [] : spotsOf({ shapes, lineTypes, patternPieces }, selectedShapeIds ?? [])), [magnet, shapes, lineTypes, patternPieces, selectedShapeIds])
  const spot = spots[Math.min(spotAt, spots.length - 1)] ?? null
  const roomMm = roomTyped ?? (spot?.kind === 'area' ? (spot.piece ? PIECE_ROOM_MM : 0.5) : PIECE_ROOM_MM)
  const layOver = useMemo(() => (spot ? layerOver(spot, roomMm) : null), [spot, roomMm])

  /** Whether another one goes where the selected magnet is, and where its other half is. */
  const fitsHere = useMemo(() => {
    if (!magnet) return null
    const scene = hardwareSceneOf(drawing)
    const mate = drawing.faceJoins.flatMap((join) => (join.kind !== 'fixing' ? [] : join.markerId === magnet.id ? [join.ontoMarkerId] : join.ontoMarkerId === magnet.id ? [join.markerId] : []))
    const halves = drawing.hardwareMarkers.filter(({ id }) => id === magnet.id || mate.includes(id)).map((marker) => {
      const place = hidingPlace(scene, marker, drawing)
      const piece = scene.meshes.find(({ pieceId }) => pieceId === scene.placed.find((entry) => entry.marker.id === marker.id)?.pieceId)
      return { marker, place, piece }
    })
    return (patch: Partial<HardwareMarker>) => halves.every(({ marker, place, piece }) => {
      const put = { ...marker, ...patch }
      if (place && !isShown(put)) return liesClear(place, put)
      return !piece || footprintOf(put).every((corner) => contains(piece.outer, corner) && distanceToLoop(piece.outer, corner) >= 1)
    })
  }, [drawing, magnet])

  const fits = useMemo(() => {
    if (!items || (!fitsHere && !layOver)) return null
    return new Set(items.filter((item) => {
      const patch = markerOf(item, tapeMm)
      return fitsHere ? fitsHere(patch) : layOver!(patch, count) !== null
    }).map(({ id }) => id))
  }, [items, fitsHere, layOver, count, tapeMm])

  const found = useMemo(() => {
    const listed = searchLibrary(items ?? [], filter).filter(({ id }) => (which === 'marked' ? stock.marked.includes(id) : which === 'have' ? stock.have[id] : true) && (!onlyFitting || !fits || fits.has(id)))
    const first = ({ id, isStarter }: LibraryItem) => (stock.have[id] ? 4 : 0) + (stock.marked.includes(id) ? 2 : 0) + (isStarter ? 1 : 0)
    return listed.map((item, index) => ({ item, index })).sort((a, b) => first(b.item) - first(a.item) || a.index - b.index).map(({ item }) => item)
  }, [items, filter, which, stock, onlyFitting, fits])
  const suppliers = useMemo(() => [...new Set((items ?? []).map(({ supplier }) => supplier))].sort((a, b) => a.localeCompare(b)), [items])
  const chosen = items?.find(({ id }) => id === chosenId) ?? null

  const through = (item: LibraryItem) => (item.pullOf === 'steel' && item.pullKgf && !isSideways(item) ? item.pullKgf * pullShare({ kind: 'magnet', ...markerOf(item, tapeMm) }, leatherMm) : null)
  const patch = chosen ? markerOf(chosen, tapeMm) : null
  const laid = patch && layOver ? layOver(patch, count) : null
  const nextFace: PieceFace = patch && isShown(patch) ? 'front' : 'back'

  const choose = (item: LibraryItem) => {
    setChosenId(item.id)
    setFace(isShown(markerOf(item)) ? 'front' : 'back')
  }
  const done = (said: string) => {
    setStatus(said)
    onClose()
  }
  const useHere = () => {
    if (!patch || !selected) return
    selected.update(patch)
    done(`${t('Magnet changed to')} ${chosen!.model}`)
  }
  const putIn = () => {
    if (!patch || !laid || !spot) return
    const made = laid.map((place): HardwareMarker => ({
      ...HARDWARE_PART_DEFAULTS.magnet, ...patch, ...place, id: uid(), layerId: spot.layerId, kind: 'magnet', label: chosen!.model, holeDiameterMm: 0, spacingMm: 0, notes: '', visible: true, face, inArea: spot.shapeIds,
    }))
    documentApi.actions.setHardwareMarkers((previous) => [...previous, ...made])
    setSelectedShapeIds([])
    setSelectedHardwareMarkerId(made[0].id)
    done(`${made.length} × ${chosen!.model}: ${t('put on the leather')}`)
  }
  const useNext = () => {
    if (!patch) return
    setHardwareSettings('magnet', { ...patch, face: nextFace })
    setHardwarePreset('magnet')
    // Joining two pieces with it is under way: go on with that.
    if (tool !== 'face-fixing') setActiveTool('hardware')
    onClose()
  }

  const spotName = (entry: (typeof spots)[number]) => (entry.kind === 'line' ? t(entry.inside ? 'Along the selected edge' : 'Along the selected line') : entry.piece ? `${t('In the middle of')} ${entry.piece.name || t('Piece')}` : t('In the outlined area'))
  const isTape = chosen?.family === TAPE

  return (
    <div className="modal-backdrop" onClick={onClose} onKeyDown={(event) => { if (event.key === 'Escape') onClose() }} role="presentation">
      <div className="closure-library-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="closure-library-title">
        <div className="layer-color-modal-header">
          <h2 id="closure-library-title">{t('Magnets and closures')}</h2>
          <button type="button" onClick={onClose}>{t('Done')}</button>
        </div>
        {!items ? <p className="hint" role="status">{t(hasFailed ? 'The list could not be read. Check the connection and open it again.' : 'Reading the list…')}</p> : (
          <div className="closure-library-body">
            <div className="closure-library-filters">
              <label className="field-row"><span>{t('Search')}</span><input type="search" autoFocus value={filter.text} placeholder={t('12x2, N52, gold, a shop')} onChange={(event) => set({ text: event.target.value })} /></label>
              <label className="field-row">
                <span>{t('How it goes in')}</span>
                <select value={filter.way} onChange={(event) => set({ way: event.target.value as WayId | '' })}>
                  <option value="">{t('Any way')}</option>
                  {WAY_IDS.map((id) => <option key={id} value={id}>{t(WAYS[id].label)}</option>)}
                </select>
              </label>
              <label className="field-row">
                <span>{t('Shape')}</span>
                <select value={filter.shape} onChange={(event) => set({ shape: event.target.value as LibraryFilter['shape'] })}>
                  <option value="">{t('Any shape')}</option>
                  <option value="round">{t('Round')}</option>
                  <option value="bar">{t('Square corners')}</option>
                  <option value="ring">{t('Ring')}</option>
                </select>
              </label>
              <NumberFilter label={t('Across at most')} unit="mm" value={filter.mostLongMm} onChange={(mostLongMm) => set({ mostLongMm })} />
              <NumberFilter label={t('Thick at most')} unit="mm" value={filter.mostThickMm} onChange={(mostThickMm) => set({ mostThickMm })} />
              <NumberFilter label={t('Pulls at least')} unit="kgf" value={filter.leastKgf} onChange={(leastKgf) => set({ leastKgf })} />
              <label className="field-row">
                <span>{t('Shop')}</span>
                <select value={filter.supplier} onChange={(event) => set({ supplier: event.target.value })}>
                  <option value="">{t('Any shop')}</option>
                  {suppliers.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              <label className="field-row">
                <span>{t('Show')}</span>
                <select value={which} onChange={(event) => setWhich(event.target.value as typeof which)}>
                  <option value="all">{t('The whole library')}</option>
                  <option value="have">{t('What I have')}</option>
                  <option value="marked">{t('What I marked')}</option>
                </select>
              </label>
              <label className="check-row"><input type="checkbox" checked={filter.onlyStarters} onChange={(event) => set({ onlyStarters: event.target.checked })} /><span>{t('Only the usual ones to start with')}</span></label>
              {fits && <label className="check-row"><input type="checkbox" checked={onlyFitting} onChange={(event) => setOnlyFitting(event.target.checked)} /><span>{t(magnet ? 'Only what fits where the selected magnet is' : 'Only what fits the selected place')}</span></label>}
              <NumberFilter label={t('Leather between the halves')} unit="mm" value={leatherMm} onChange={(mm) => setLeatherMm(Math.min(20, mm ?? 0))} />
              <p className="hint">{t('The pull through leather is worked out from the size of the magnet. Glue and a flap that peels take more off, so try it on scraps.')}</p>
            </div>
            <div className="closure-library-list">
              <p className="hint" role="status" data-testid="closure-count">{t('{count} of {all}').replace('{count}', String(found.length)).replace('{all}', String(items.length))}</p>
              <table>
                <thead><tr><th scope="col">{t('Model')}</th><th scope="col">{t('Size')}</th><th scope="col">{t('Pull')}</th><th scope="col">{t('Through leather')}</th><th scope="col">{t('In my drawer')}</th></tr></thead>
                <tbody>
                  {found.slice(0, most).map((item) => {
                    const left = through(item)
                    return (
                      <tr key={item.id} className={[item.id === chosenId ? 'is-chosen' : '', fits && !fits.has(item.id) ? 'does-not-fit' : ''].join(' ').trim() || undefined}>
                        <th scope="row"><button type="button" aria-pressed={item.id === chosenId} onClick={() => choose(item)}>{stock.marked.includes(item.id) ? '★ ' : ''}{item.model}</button><small>{item.supplier}, {t(item.family)}</small></th>
                        <td>{sizeText(item)}{fits && !fits.has(item.id) && <small>{t('Does not fit here')}</small>}</td>
                        <td>{item.pullKgf ? `${kgf(item.pullKgf)} kgf` : item.gfPerCm2 ? `${item.gfPerCm2} gf/cm²` : '–'}{item.pullOf === 'closure' && <small>{t('as a closure')}</small>}</td>
                        <td>{left === null ? '–' : `${t('about')} ${kgf(left)} kgf`}</td>
                        <td>{stock.have[item.id] ?? ''}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {found.length > most && <button type="button" onClick={() => setMost(most + 100)}>{t('Show more')}</button>}
              {found.length === 0 && <p className="hint">{t('Nothing in the library is like that. Take a limit away.')}</p>}
            </div>
            <div className="closure-library-chosen" data-testid="closure-chosen">
              {!chosen || !patch ? <p className="hint">{t('Pick one in the list to see it closer and to put it on the leather.')}</p> : <>
                <h3>{chosen.model}</h3>
                <p>{chosen.supplier}, {t(chosen.family)}<br />{sizeText(chosen)}{chosen.grade ? `, ${chosen.grade}` : ''}{chosen.finish ? `, ${chosen.finish}` : ''}</p>
                {chosen.thickMm === null && <p className="hint">{t('The shop does not say how thick it is. It is drawn 2 mm thick.')}</p>}
                {chosen.prongs && <p className="hint">{t('Prongs {apart} mm apart and {long} mm long.').replace('{apart}', String(chosen.prongs.apartMm)).replace('{long}', String(chosen.prongs.longMm))}</p>}
                {chosen.mate && <p className="hint">{chosen.mate}</p>}
                {isSideways(chosen) && <p className="hint is-warning" role="alert">{t('Its poles are at the sides. Two of these do not hold face to face.')}</p>}
                {chosen.check && !isSideways(chosen) && <p className="hint is-warning">{chosen.check}</p>}
                {chosen.notes && <p className="hint">{chosen.notes}</p>}
                {isSteel(chosen) && <p className="hint">{t('Plain steel for one side. Leather then counts twice, so it holds less than a second magnet would.')}</p>}
                <p><a href={chosen.source} target="_blank" rel="noreferrer">{t('Where this comes from')}</a></p>
                <label className="field-row"><span>{t('In my drawer')}</span><input type="number" min={0} step={1} value={stock.have[chosen.id] ?? 0} data-testid="closure-have" onChange={(event) => setHave(chosen.id, Number(event.target.value) || 0)} /></label>
                <label className="check-row"><input type="checkbox" checked={stock.marked.includes(chosen.id)} onChange={(event) => setMarked(chosen.id, event.target.checked)} /><span>{t('Mark it')}</span></label>
                {isTape && <NumberFilter label={t('Cut to')} unit="mm" value={tapeMm} onChange={(mm) => setTapeMm(Math.max(2, Math.min(1000, mm ?? 60)))} />}

                <h4>{t('Put it on the leather')}</h4>
                {magnet && <>
                  <p className="hint" data-testid="closure-fits">{t(fitsHere!(patch) ? 'It fits where the selected magnet is.' : 'It is too large for where the selected magnet is, or comes too near to stitches or an edge.')}</p>
                  <button type="button" data-testid="closure-use-here" onClick={useHere}>{t(isSteel(chosen) ? 'Use it for this half' : 'Use it here')}</button>
                </>}
                {spot && <>
                  {spots.length > 1 && (
                    <label className="field-row">
                      <span>{t('Where')}</span>
                      <select value={spotAt} data-testid="closure-where" onChange={(event) => { setSpotAt(Number(event.target.value)); setRoom(null) }}>{spots.map((entry, index) => <option key={entry.kind} value={index}>{spotName(entry)}</option>)}</select>
                    </label>
                  )}
                  {spots.length === 1 && <p className="hint">{spotName(spot)}</p>}
                  <label className="field-row"><span>{t('How many')}</span><input type="number" min={1} max={50} value={count} data-testid="closure-count-in" onChange={(event) => setCount(Math.min(50, Math.max(1, Math.round(Number(event.target.value)) || 1)))} /></label>
                  <label className="field-row"><span>{t(spot.kind === 'line' ? 'In from the edge' : 'Room round it')}</span><input type="number" min={0} step="any" value={roomMm} data-testid="closure-room" onChange={(event) => setRoom(Math.max(0, Number(event.target.value) || 0))} /></label>
                  <label className="field-row">
                    <span>{t(isShown(patch) ? 'Shows on' : 'Let into')}</span>
                    <select value={face} data-testid="closure-face" onChange={(event) => setFace(event.target.value as PieceFace)}><option value="front">{t('its front')}</option><option value="back">{t('its back')}</option></select>
                  </label>
                  <p className="hint" data-testid="closure-fits">{t(laid ? 'It fits, and moves along when these lines are moved.' : 'It does not fit there with that much room. Take fewer, a smaller one or less room.')}</p>
                  <button type="button" data-testid="closure-put" disabled={!laid} onClick={putIn}>{t('Put it in')}</button>
                </>}
                {!magnet && !spot && <p className="hint">{t('Select an outline, a piece or an edge first, and it goes there by itself. Select a magnet to change it for this one.')}</p>}
                <button type="button" data-testid="closure-next" onClick={useNext}>{t('Place it by hand')}</button>
                <p className="hint">{t(perClosing(chosen) === 2 ? 'A closing takes two of these, one in each side.' : 'Sold as a set for one closing.')}</p>
              </>}
            </div>
          </div>
        )}
        <p className="hint closure-library-about">
          {t('Sizes and pulls as the shops give them, gathered on 30 December 2026 and not tested. Measure what you bought before you cut.')} <a href={`${import.meta.env.BASE_URL}licenses/closures.txt`} target="_blank" rel="noreferrer">{t('Sources')}</a>
        </p>
      </div>
    </div>
  )
}
