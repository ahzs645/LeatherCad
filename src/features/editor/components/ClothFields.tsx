import type { ClothKind, PieceCloth } from '../cad/cad-types'
import { CLOTH_COLORS, CLOTH_KINDS, CLOTHS, THICKEST_CLOTH_MM, THINNEST_CLOTH_MM, withClothKind } from '../ops/piece-cloth'
import { OwnColor } from './OwnColor'
import { useTranslate } from '../hooks/useTranslate'

/** What a piece is lined with. It shows in 3D, takes up room in “What fits” and is on the cutting list. */
export function ClothFields({ cloth, onChange }: { cloth: PieceCloth | undefined; onChange: (cloth: PieceCloth | undefined) => void }) {
  const t = useTranslate()
  return (
    <>
      <label className="field-row">
        <span>{t('Lined with')}</span>
        <select aria-label={t('Lined with')} value={cloth?.kind ?? ''} onChange={(event) => onChange(withClothKind(cloth, event.target.value as ClothKind | ''))}>
          <option value="">{t('Nothing, bare leather')}</option>
          {CLOTH_KINDS.map((kind) => <option key={kind} value={kind}>{t(CLOTHS[kind].label)}</option>)}
        </select>
      </label>
      {cloth && (
        <>
          <label className="field-row">
            <span>{t('On its')}</span>
            <select aria-label={t('Lined side')} value={cloth.side} onChange={(event) => onChange({ ...cloth, side: event.target.value === 'front' ? 'front' : 'back' })}>
              <option value="back">{t('Back.side', 'Back')}</option>
              <option value="front">{t('Front')}</option>
            </select>
          </label>
          <div className="edge-colors" role="group" aria-label={t('Lining colour')}>
            {CLOTH_COLORS.map(({ label, color }) => (
              <button key={color} type="button" aria-label={t(label)} title={t(label)} aria-pressed={cloth.color === color} style={{ background: color }} onClick={() => onChange({ ...cloth, color })} />
            ))}
            <OwnColor label={t('Another lining colour')} value={cloth.color} onPick={(color) => onChange({ ...cloth, color })} />
          </div>
          <label className="field-row">
            <span>{t('Thickness (mm)')}</span>
            <input
              key={cloth.kind} type="number" aria-label={t('Lining thickness (mm)')} min={THINNEST_CLOTH_MM} max={THICKEST_CLOTH_MM} step={0.05} defaultValue={cloth.thicknessMm}
              onBlur={(event) => {
                const typed = event.target.valueAsNumber
                const thicknessMm = Number.isFinite(typed) ? Math.min(THICKEST_CLOTH_MM, Math.max(THINNEST_CLOTH_MM, typed)) : cloth.thicknessMm
                event.target.value = String(thicknessMm)
                if (thicknessMm !== cloth.thicknessMm) onChange({ ...cloth, thicknessMm })
              }}
            />
          </label>
        </>
      )}
    </>
  )
}
