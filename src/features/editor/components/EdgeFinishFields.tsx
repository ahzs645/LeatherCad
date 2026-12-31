import type { EdgeSealer, PieceEdgeFinish } from '../cad/cad-types'
import { DEFAULT_EDGE_PAINT_COLOR } from '../editor-constants'
import { EDGE_COLORS, EDGE_SEALERS, edgeColor, edgeKind, withEdge, type EdgeKind } from '../ops/edge-finish'
import { OwnColor } from './OwnColor'
import { useTranslate } from '../hooks/useTranslate'

/** How cut edges are finished, coloured and sealed. Null: the pieces shown differ. */
export function EdgeFinishFields({ finish, onChange }: { finish: PieceEdgeFinish | null; onChange: (change: (finish: PieceEdgeFinish | undefined) => PieceEdgeFinish) => void }) {
  const t = useTranslate()
  const set = (change: Parameters<typeof withEdge>[1]) => onChange((previous) => withEdge(previous, change))
  const kind = finish && edgeKind(finish)
  const color = finish && edgeColor(finish)
  return (
    <>
      <label className="field-row">
        <span>{t('Edge finish')}</span>
        <select aria-label={t('Edge finish')} value={kind ?? ''} onChange={(event) => set({ kind: event.target.value as EdgeKind })}>
          {kind === null && <option value="" disabled>{t('Different per piece')}</option>}
          <option value="raw">{t('Left raw')}</option>
          <option value="burnish">{t('Burnished')}</option>
          <option value="paint">{t('Edge paint')}</option>
        </select>
      </label>
      {finish && kind !== 'raw' && (
        <>
          <div className="edge-colors" role="group" aria-label={t('Edge colour')}>
            {kind === 'burnish' && (
              <button type="button" className="edge-color-own" aria-pressed={color === null} onClick={() => set({ color: undefined })}>{t('Leather’s own')}</button>
            )}
            {EDGE_COLORS.map((entry) => (
              <button key={entry.color} type="button" aria-label={t(entry.label)} title={t(entry.label)} aria-pressed={color === entry.color} style={{ background: entry.color }} onClick={() => set({ color: entry.color })} />
            ))}
            <OwnColor label={t('Another edge colour')} value={color ?? DEFAULT_EDGE_PAINT_COLOR} onPick={(picked) => set({ color: picked })} />
          </div>
          <label className="field-row">
            <span>{t('Sealed with')}</span>
            <select aria-label={t('Sealed with')} value={finish.sealer ?? 'none'} onChange={(event) => set({ sealer: event.target.value as EdgeSealer })}>
              {Object.entries(EDGE_SEALERS).map(([id, { label }]) => <option key={id} value={id}>{t(label)}</option>)}
            </select>
          </label>
        </>
      )}
    </>
  )
}
