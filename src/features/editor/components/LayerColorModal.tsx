import type { Layer } from '../cad/cad-types'
import { LayerColorSettingsSection } from './LayerColorSettingsSection'
import { ModalWindow } from './ModalWindow'

type LayerColorModalProps = {
  open: boolean
  onClose: () => void
  layers: Layer[]
  layerColorsById: Record<string, string>
  layerColorOverrides: Record<string, string>
  frontLayerColor: string
  backLayerColor: string
  onFrontLayerColorChange: (color: string) => void
  onBackLayerColorChange: (color: string) => void
  onSetLayerColorOverride: (layerId: string, color: string) => void
  onClearLayerColorOverride: (layerId: string) => void
  onResetLayerColors: () => void
}

export function LayerColorModal({
  open,
  onClose,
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
}: LayerColorModalProps) {
  if (!open) {
    return null
  }

  return (
    <ModalWindow
      title="Layer colors"
      subtitle="Layer 1 is treated as front. Lower rows move toward back."
      onClose={onClose}
      footerStart={<button type="button" onClick={onResetLayerColors}>Reset colors</button>}
    >
      <LayerColorSettingsSection
        layers={layers}
        layerColorsById={layerColorsById}
        layerColorOverrides={layerColorOverrides}
        frontLayerColor={frontLayerColor}
        backLayerColor={backLayerColor}
        onFrontLayerColorChange={onFrontLayerColorChange}
        onBackLayerColorChange={onBackLayerColorChange}
        onSetLayerColorOverride={onSetLayerColorOverride}
        onClearLayerColorOverride={onClearLayerColorOverride}
      />
    </ModalWindow>
  )
}
