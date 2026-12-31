import type { Layer } from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import { DEFAULT_FRONT_LAYER_COLOR } from '../editor-constants'
import './LayerColorSettingsSection.css'

type LayerColorSettingsSectionProps = {
  layers: Layer[]
  layerColorsById: Record<string, string>
  layerColorOverrides: Record<string, string>
  frontLayerColor: string
  backLayerColor: string
  onFrontLayerColorChange: (color: string) => void
  onBackLayerColorChange: (color: string) => void
  onSetLayerColorOverride: (layerId: string, color: string) => void
  onClearLayerColorOverride: (layerId: string) => void
  /** Left out where the window around it has the button. */
  onResetLayerColors?: () => void
}

export function LayerColorSettingsSection({
  layers,
  layerColorsById,
  layerColorOverrides,
  frontLayerColor,
  backLayerColor,
  onFrontLayerColorChange,
  onBackLayerColorChange,
  onSetLayerColorOverride,
  onClearLayerColorOverride,
  onResetLayerColors,
}: LayerColorSettingsSectionProps) {
  const t = useTranslate()
  return (
    <div className="layer-colors">
      {onResetLayerColors && <p className="hint">{t('Layer 1 is treated as front. Lower rows move toward back.')}</p>}

      <div className="layer-colors-ends">
        <label className="layer-colors-row">
          <span>{t('Front color')}</span>
          <input type="color" value={frontLayerColor} onChange={(event) => onFrontLayerColorChange(event.target.value)} />
          <input
            type="text"
            value={frontLayerColor}
            onChange={(event) => onFrontLayerColorChange(event.target.value)}
            placeholder="#000000"
            aria-label={t('Front color (hex)')}
          />
        </label>
        <label className="layer-colors-row">
          <span>{t('Back color')}</span>
          <input type="color" value={backLayerColor} onChange={(event) => onBackLayerColorChange(event.target.value)} />
          <input
            type="text"
            value={backLayerColor}
            onChange={(event) => onBackLayerColorChange(event.target.value)}
            placeholder="#000000"
            aria-label={t('Back color (hex)')}
          />
        </label>
        <div className="layer-colors-blend" style={{ background: `linear-gradient(90deg, ${frontLayerColor}, ${backLayerColor})` }} />
      </div>

      <div className="layer-colors-list">
        {layers.map((layer, index) => {
          const color = layerColorsById[layer.id] ?? DEFAULT_FRONT_LAYER_COLOR
          const hasOverride = layer.id in layerColorOverrides
          return (
            <div key={layer.id} className="layer-colors-row">
              <span><small>{index + 1}</small> {layer.name}</span>
              <input type="color" value={color} aria-label={fillText(t('{name} color'), { name: layer.name })} onChange={(event) => onSetLayerColorOverride(layer.id, event.target.value)} />
              <input
                type="text"
                value={color}
                onChange={(event) => onSetLayerColorOverride(layer.id, event.target.value)}
                placeholder="#000000"
                aria-label={fillText(t('{name} color (hex)'), { name: layer.name })}
              />
              <button
                type="button"
                onClick={() => onClearLayerColorOverride(layer.id)}
                disabled={!hasOverride}
                title={t(hasOverride ? 'Remove custom color override' : 'Using continuum color')}
              >
                {t('Auto')}
              </button>
            </div>
          )
        })}
      </div>

      {onResetLayerColors && <div className="button-row"><button type="button" onClick={onResetLayerColors}>{t('Reset colors')}</button></div>}
    </div>
  )
}
