import { useState, type ReactNode } from 'react'
import type { HardwareHalf, HardwareKind, HardwareMarker, PieceFace } from '../cad/cad-types'
import { HARDWARE_PRESETS } from '../editor-constants'
import { useSelectedPart } from '../hooks/useSelectedPart'
import { useTranslate } from '../hooks/useTranslate'
import { useClosureFits } from '../ops/closure-fits'
import { showClosureLibrary } from '../ops/closure-library-store'
import { HALF_NAMES, HARDWARE_SIZES, isBar, isMetal, isPart, MAGNET_CARD_HINT, METALS, ownMagnet, partOf, type HardwarePartSettings, type MagnetExtras } from '../ops/hardware-parts'
import { setHardwareSettings, useHardwareSettings } from '../ops/hardware-settings'
import { useEditorPanelActions, useEditorPanelSelector } from '../state/providers/EditorPanelStateProvider'
import { ExpressionField } from './ExpressionField'

const Group = ({ children }: { children: ReactNode }) => <div className="tool-option-group">{children}</div>

/** Half, size and turn of a clasp, a magnet or a trim. */
export function HardwarePartFields({ value, onChange: change, withHalf = true }: {
  value: Pick<HardwareMarker, 'kind' | 'metal'> & Partial<HardwarePartSettings> & MagnetExtras & { label?: string }
  onChange: (patch: Partial<HardwareMarker>) => void
  withHalf?: boolean
}) {
  const t = useTranslate()
  const [ownSize, setOwnSize] = useState(false)
  const { kind } = value
  if (!isPart(kind)) return null
  const part = partOf(value)
  const onChange = (patch: Partial<HardwareMarker>) => change(ownMagnet(value, patch))
  const isBarMagnet = kind === 'magnet' && value.outline === 'bar'
  const isRound = kind === 'magnet' && !isBarMagnet
  const sizes = isBar(kind) || isBarMagnet || value.product ? [] : HARDWARE_SIZES[kind]
  const common = sizes.findIndex(({ lengthMm, widthMm }) => lengthMm === part.lengthMm && widthMm === part.widthMm)
  const free = isBar(kind) || isBarMagnet || value.product !== undefined || ownSize || common < 0
  const number = (key: 'lengthMm' | 'widthMm' | 'thicknessMm' | 'reachMm', label: string, patchOf = (mm: number): Partial<HardwarePartSettings> => ({ [key]: mm })) => (
    <ExpressionField label={label} value={part[key]} unit="mm" min={key === 'lengthMm' || key === 'widthMm' ? 2 : 0.2} testId={`hardware-${key}`} onCommit={(mm) => mm !== null && onChange(patchOf(mm))} />
  )
  return (
    <div className="tool-option-group hardware-part-fields">
      {withHalf && !isBar(kind) && (
        <label className="tool-option-field">
          <span>{t('Half')}</span>
          <select value={part.half} data-testid="hardware-half" onChange={(event) => onChange({ half: event.target.value as HardwareHalf })}>
            {(kind === 'clasp' ? ['flap', 'body', 'lining'] as const : ['flap', 'body'] as const).map((half) => (
              <option key={half} value={half}>{t(HALF_NAMES[kind][half])}</option>
            ))}
          </select>
        </label>
      )}
      {kind === 'magnet' && (
        <>
          <button type="button" data-testid="hardware-library" onClick={() => showClosureLibrary(true)}>{t('From the library…')}</button>
          {value.product && <span className="tool-option-note" data-testid="hardware-product">{`${value.product.supplier} ${value.product.model}`}</span>}
          <label className="tool-option-field">
            <span>{t('Shape')}</span>
            <select value={isBarMagnet ? 'bar' : 'round'} data-testid="hardware-outline" onChange={(event) => onChange(event.target.value === 'bar' ? { outline: 'bar' } : { outline: undefined, widthMm: part.lengthMm })}>
              <option value="round">{t('Round')}</option>
              <option value="bar">{t('Square corners')}</option>
            </select>
          </label>
        </>
      )}
      {sizes.length > 0 && (
        <label className="tool-option-field">
          <span>{t('Size')}</span>
          <select value={free ? 'own' : String(common)} data-testid="hardware-size" onChange={(event) => {
            const picked = sizes[Number(event.target.value)]
            setOwnSize(!picked)
            if (picked) onChange({ lengthMm: picked.lengthMm, widthMm: picked.widthMm })
          }}>
            {sizes.map(({ lengthMm, widthMm }, index) => (
              <option key={lengthMm} value={index}>{kind === 'magnet' ? `⌀${lengthMm} mm` : `${lengthMm} × ${widthMm} mm`}</option>
            ))}
            <option value="own">{t('Other size')}</option>
          </select>
        </label>
      )}
      {free && isRound && number('lengthMm', 'Diameter', (mm) => ({ lengthMm: mm, widthMm: mm }))}
      {free && !isRound && number('lengthMm', 'Length')}
      {free && !isRound && number('widthMm', 'Width')}
      {isBar(kind) && (
        <label className="tool-option-field">
          <span>{t('Made of')}</span>
          <select value={value.metal ?? ''} data-testid="hardware-metal" onChange={(event) => {
            const metal = event.target.value
            onChange(isMetal(metal) ? { metal, ...(kind === 'plate' ? { thicknessMm: METALS[metal].usualMm } : {}) } : { metal: undefined })
          }}>
            <option value="">{t('Any metal')}</option>
            {Object.entries(METALS).map(([metal, { label }]) => <option key={metal} value={metal}>{t(label)}</option>)}
          </select>
        </label>
      )}
      {kind !== 'clasp' && number('thicknessMm', 'Thickness')}
      {kind === 'clasp' && part.half !== 'lining' && number('reachMm', 'Post goes through')}
      {!isRound && (
        <ExpressionField label={t('Rotation')} value={part.rotationDeg} unit="°" testId="hardware-rotation" onCommit={(deg) => deg !== null && onChange({ rotationDeg: deg })} />
      )}
      {kind !== 'clasp' && (
        <label className="tool-option-field">
          <span>{t(kind === 'magnet' ? 'Let into' : 'Lies on')}</span>
          <select value={part.face} data-testid="hardware-face" onChange={(event) => onChange({ face: event.target.value as PieceFace })}>
            <option value="front">{t('its front')}</option>
            <option value="back">{t('its back')}</option>
          </select>
        </label>
      )}
    </div>
  )
}

/** Where a marker is, to the hundredth. */
export function HardwarePositionFields({ marker, onChange }: { marker: HardwareMarker; onChange: (patch: Partial<HardwareMarker>) => void }) {
  return (
    <div className="tool-option-group hardware-part-fields">
      {(['x', 'y'] as const).map((axis) => (
        <ExpressionField key={axis} label={axis.toUpperCase()} value={marker.point[axis]} unit="mm" testId={`hardware-at-${axis}`} onCommit={(mm) => mm !== null && onChange({ point: { ...marker.point, [axis]: mm } })} />
      ))}
    </div>
  )
}

/** Kind and size of the next piece of hardware, for the tools that place one. */
export function NextHardwareFields({ kinds, withHalf }: { kinds: readonly HardwareKind[]; withHalf: boolean }) {
  const t = useTranslate()
  const { hardwarePreset, customHardwareDiameterMm } = useEditorPanelSelector((state) => state)
  const { setHardwarePreset, setCustomHardwareDiameterMm } = useEditorPanelActions()
  const settings = useHardwareSettings()
  const shown = kinds.includes(hardwarePreset) ? hardwarePreset : ''
  return (
    <>
      <Group>
        <label className="tool-option-field">
          <span>{t('Fixing')}</span>
          <select value={shown} data-testid="face-join-kind" onChange={(event) => setHardwarePreset(event.target.value as HardwareKind)}>
            {shown === '' && <option value="" disabled>{t('Choose…')}</option>}
            {kinds.map((kind) => <option key={kind} value={kind}>{t(kind === 'custom' ? 'Custom' : HARDWARE_PRESETS[kind].label)}</option>)}
          </select>
        </label>
        {shown === 'custom' && (
          <ExpressionField label={t('Hole')} value={customHardwareDiameterMm} unit="mm" min={0.1} onCommit={(value) => value !== null && setCustomHardwareDiameterMm(value)} />
        )}
      </Group>
      {shown !== '' && isPart(shown) && (
        <HardwarePartFields key={shown} withHalf={withHalf} value={{ kind: shown, ...settings[shown] }} onChange={(patch) => setHardwareSettings(shown, patch)} />
      )}
    </>
  )
}

const ALL_KINDS = ['snap', 'rivet', 'buckle', 'clasp', 'magnet', 'trim', 'plate', 'custom'] as const

export const HardwareToolFields = () => <NextHardwareFields kinds={ALL_KINDS} withHalf />

export function SelectedHardwareFields() {
  const t = useTranslate()
  const selected = useSelectedPart()
  if (!selected) return null
  const { marker, joinId, update } = selected
  return (
    <>
      <span className="tool-option-note" data-testid="hardware-selected"><strong>{marker.label}</strong></span>
      <HardwarePartFields key={marker.id} value={marker} onChange={update} />
      <HardwarePositionFields key={`${marker.id}-at`} marker={marker} onChange={update} />
      {joinId && <ClosureNote joinId={joinId} />}
      {!joinId && marker.kind === 'magnet' && <span className="tool-option-note closure-note">{t(MAGNET_CARD_HINT)}</span>}
    </>
  )
}

/** How much leather a clasp or a pair of magnets has between its halves, and whether that works. */
export function ClosureNote({ joinId }: { joinId: string }) {
  const t = useTranslate()
  const fit = useClosureFits().find((entry) => entry.joinId === joinId)
  if (!fit) return null
  const numbers = (text: string) => t(text).replace('{leather}', fit.leatherMm.toFixed(1)).replace('{layers}', String(fit.layers)).replace('{most}', fit.allowedMm.toFixed(1))
  return (
    <span className={`tool-option-note closure-note${fit.fits ? '' : ' tool-option-warning'}`} data-testid="closure-fit">
      {fit.kind === 'clasp'
        ? numbers(fit.fits ? 'Flap {leather} mm thick here; the post goes through {most} mm.' : 'Flap {leather} mm thick here, more than the {most} mm the post goes through.')
        : fit.pull ? `${numbers('{leather} mm of leather between the magnets ({layers} layers).')} ${t(fit.fits ? 'Of {bare} kgf on bare metal about {kgf} kgf should be left. An estimate: try it on scraps.' : 'Of {bare} kgf on bare metal only about {kgf} kgf should be left. That hardly holds a flap.').replace('{bare}', String(fit.pull.bareKgf)).replace('{kgf}', fit.pull.kgf.toFixed(2))} ${t(MAGNET_CARD_HINT)}`
        : `${numbers(fit.fits ? '{leather} mm of leather between the magnets ({layers} layers).' : '{leather} mm of leather between the magnets. Over about {most} mm they hardly hold.')} ${t(MAGNET_CARD_HINT)}`}
    </span>
  )
}
