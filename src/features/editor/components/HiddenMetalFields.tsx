import { cutCover, cutFiller, cutWrapper, hardwareSceneOf, helperOf, hidingPlace, liesClear, mostMetal, RIDGE_FROM_MM, withoutHelper, type MostMetal } from '../assembly/hidden-metal'
import type { HardwareMarker, HiddenHelper } from '../cad/cad-types'
import { usePieceWorkspace } from '../hooks/canvas-interactions/usePieceWorkspace'
import { useTranslate } from '../hooks/useTranslate'
import { isBar, isBox, ownMagnet, partOf } from '../ops/hardware-parts'
import type { PieceDocument } from '../ops/piece-outline'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'

const NO_LAYERS: never[] = []

/** For metal between two layers: how large a one goes in there, and what keeps it from showing. */
export function HiddenMetalFields({ marker, onChange }: { marker: HardwareMarker; onChange: (patch: Partial<HardwareMarker>) => void }) {
  const t = useTranslate()
  const document = useOptionalEditorDocumentApi()?.state
  const { applyDocument } = usePieceWorkspace(NO_LAYERS)
  if (!document || (marker.kind !== 'plate' && marker.kind !== 'magnet')) return null
  const scene = hardwareSceneOf(document)
  const place = hidingPlace(scene, marker, document)
  // A plate with nothing over it is told about among the problems. A magnet may well lie open.
  if (!place && marker.kind !== 'magnet') return null
  const helpers = { filler: helperOf(document.patternPieces, marker.id, 'filler'), wrapper: helperOf(document.patternPieces, marker.id, 'wrapper'), cover: helperOf(document.patternPieces, marker.id, 'cover') }
  const most = place && mostMetal(place, marker, helpers.wrapper !== null)

  const put = (after: PieceDocument) => applyDocument({ before: document, after })
  const layerId = document.patternPieces.find(({ id }) => id === place?.cover.pieceId)?.layerId ?? marker.layerId
  const cut = { filler: () => place && put(cutFiller(document, scene, marker, place)), wrapper: () => put(cutWrapper(document, marker, layerId)), cover: () => put(cutCover(document, marker, layerId)) }
  const part = partOf(marker)
  /** It was bought in this size, or is one that only fits turned the right way. */
  const isFixed = marker.kind === 'magnet' && (marker.product !== undefined || isBox(marker))
  const sized = ({ lengthMm, widthMm }: MostMetal) => (marker.kind === 'magnet' ? `⌀${lengthMm} mm` : `${lengthMm} × ${widthMm} mm`)
  const offer = (label: string, found: MostMetal | null, testId: string) => found && (found.lengthMm > part.lengthMm || found.widthMm > part.widthMm) && (
    <button type="button" data-testid={testId} onClick={() => onChange(ownMagnet(marker, found))}>{`${t(label)}: ${sized(found)}`}</button>
  )
  const helper = (as: HiddenHelper['as'], labels: { cut: string; again: string; remove: string }) => {
    const piece = helpers[as]
    return (
      <>
        <button type="button" data-testid={`hidden-${as}`} onClick={cut[as]}>{t(piece ? labels.again : labels.cut)}</button>
        {piece && <button type="button" data-testid={`hidden-${as}-remove`} onClick={() => put(withoutHelper(document, piece))}>{t(labels.remove)}</button>}
      </>
    )
  }
  const cover = marker.kind === 'magnet' && helper('cover', { cut: 'Dress it in leather, for a round opening', again: 'Cut the leather discs again', remove: 'Take the leather discs out' })
  if (!place || !most || helpers.cover) return <div className="hidden-metal-fields" data-testid="hidden-metal">{cover}{helpers.cover && <p className="hint">{t('Two discs go round the magnet. It then shows in a round opening as leather, not as metal.')}</p>}</div>
  return (
    <div className="hidden-metal-fields" data-testid="hidden-metal">
      <h4>{t('Hidden between two layers')}</h4>
      {isFixed ? <p className="hint" data-testid="hidden-clear">{t(liesClear(place, marker) ? 'It keeps clear of the stitches, the edges and the folds.' : 'It comes too near to the stitches, an edge or a fold here.')}</p> : <p className="hint">{t(most.same || most.largest ? 'Largest that keeps clear of the stitches, the edges and the folds:' : 'There is no room for it between the stitches here.')}</p>}
      {isBar(marker.kind)
        ? <>{offer('Longest this wide', most.same, 'hidden-longest')}{offer('Largest plate', most.largest, 'hidden-largest')}</>
        : !isFixed && offer('Largest magnet sold', most.same, 'hidden-longest')}
      {helper('filler', { cut: 'Cut a filler to go round it', again: 'Cut the filler again', remove: 'Take the filler out' })}
      {cover}
      {isBar(marker.kind) && helper('wrapper', { cut: 'Cut a wrapper for it', again: 'Cut the wrapper again', remove: 'Take the wrapper out' })}
      <p className="hint" data-testid="hidden-metal-note">
        {helpers.filler ? t('The filler is a piece of its own, as thick as the metal, and is on the cutting list.')
          : part.thicknessMm >= RIDGE_FROM_MM ? t('Without a filler the edges can show through the leather as a ridge.')
            : t('Thin enough to hide under most leather without a filler.')}
      </p>
    </div>
  )
}
