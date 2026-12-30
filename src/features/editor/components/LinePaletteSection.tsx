import { useState, type KeyboardEvent } from 'react'
import type { LineType, LineTypeRole, LineTypeStyle } from '../cad/cad-types'
import { LINE_TYPE_STYLES, lineTypeColorForSurface, lineTypeStrokeDasharray, resolveLineTypeStrokeWidthMm, shouldIgnoreLineTypeInPrint } from '../cad/line-types'
import { useLinePalette, type LinePalette } from '../hooks/useLinePalette'
import { useTranslate } from '../hooks/useTranslate'
import { LINE_TYPE_ROLES, lineTypeName } from '../ops/line-type-ops'
import { CanvasContextMenu, type ContextMenuItem } from './CanvasContextMenu'

type Surface = LinePalette['surface']

const STYLE_NAMES: Record<LineTypeStyle, string> = {
  solid: 'Solid', dashed: 'Dashed', dotted: 'Dotted', 'dash-dot': 'Dash dot', 'dash-dot-dot': 'Dash dot dot', center: 'Centre line',
}
const KEYS = '1234567890'

/** The line as it is drawn. */
function LineSample({ lineType, surface, width }: { lineType: LineType; surface: Surface; width: number }) {
  return (
    <svg className={`line-sample on-${surface}`} viewBox={`0 0 ${width} 14`} aria-hidden="true">
      <line
        x1={3} x2={width - 3} y1={7} y2={7} stroke={lineTypeColorForSurface(lineType, surface)}
        strokeWidth={Math.min(5, Math.max(1, resolveLineTypeStrokeWidthMm(lineType) * 2.2))}
        strokeDasharray={lineTypeStrokeDasharray(lineType.style)?.split(' ').map((length) => Number(length) * 0.55).join(' ')}
      />
    </svg>
  )
}

function LineTypeEditor({ palette, lineType, surface }: { palette: LinePalette; lineType: LineType; surface: Surface }) {
  const t = useTranslate()
  const change = (patch: Partial<LineType>) => palette.change(lineType.id, patch)
  const color = lineTypeColorForSurface(lineType, surface)
  const setColor = (value: string) => {
    const hex = `#${value.trim().replace(/^#/, '').toLowerCase()}`
    if (/^#[0-9a-f]{6}$/.test(hex)) change({ color: hex, colorLight: surface === 'light' ? hex : undefined })
  }
  return (
    <div className="line-type-edit-grid">
      <label className="field-row">
        <span>{t('Name')}</span>
        <input value={lineTypeName(lineType)} placeholder={t('What you use it for')} onChange={(event) => change({ name: event.target.value.slice(0, 60) || 'Custom' })} />
      </label>
      <label className="field-row">
        <span>{t('Used for')}</span>
        <select className="action-select" value={lineType.role} onChange={(event) => change({ role: event.target.value as LineTypeRole })}>
          {LINE_TYPE_ROLES.map(([role, label]) => <option key={role} value={role}>{t(label)}</option>)}
        </select>
      </label>
      <label className="field-row">
        <span>{t('Style')}</span>
        <select className="action-select" value={lineType.style} onChange={(event) => change({ style: event.target.value as LineTypeStyle })}>
          {LINE_TYPE_STYLES.map((style) => <option key={style} value={style}>{t(STYLE_NAMES[style])}</option>)}
        </select>
      </label>
      <label className="field-row">
        <span>{t('Thickness (mm)')}</span>
        <input
          type="number" min={0.1} max={20} step={0.1} key={lineType.id} defaultValue={resolveLineTypeStrokeWidthMm(lineType)}
          onChange={(event) => { if (Number(event.target.value) > 0) change({ strokeWidthMm: resolveLineTypeStrokeWidthMm({ strokeWidthMm: Number(event.target.value) }) }) }}
        />
      </label>
      <div className="field-row">
        <span id="line-type-color">{t('Color')}</span>
        <input type="color" aria-labelledby="line-type-color" value={color} onChange={(event) => setColor(event.target.value)} />
        <input className="line-type-hex" type="text" maxLength={7} spellCheck={false} key={color} defaultValue={color} aria-label={t('Color code')} onChange={(event) => setColor(event.target.value)} />
      </div>
      <label className="layer-toggle-item">
        <input type="checkbox" checked={shouldIgnoreLineTypeInPrint(lineType)} onChange={(event) => change({ ignoreInPrint: event.target.checked })} />
        <span>{t('Leave out of prints')}</span>
      </label>
      <div className="line-type-modal-actions">
        <button type="button" onClick={() => palette.reset(lineType.id)}>{t('Reset this line type')}</button>
        <button type="button" onClick={palette.resetAll}>{t('Reset all')}</button>
      </div>
    </div>
  )
}

/**
 * The numbered line types as small samples of the line itself. Pressing one draws with it
 * and gives it to what is selected.
 */
export function LinePaletteSection() {
  const t = useTranslate()
  const palette = useLinePalette()
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  if (!palette) return null
  const { active, counts, lineTypes, surface } = palette
  const roleName = (lineType: LineType) => t(LINE_TYPE_ROLES.find(([role]) => role === lineType.role)![1])
  const describe = (lineType: LineType) => [
    roleName(lineType), lineTypeName(lineType),
    t(counts[lineType.id] === 1 ? '{n} shape' : '{n} shapes').replace('{n}', String(counts[lineType.id] ?? 0)),
    lineType.visible ? '' : t('hidden'), shouldIgnoreLineTypeInPrint(lineType) ? t('not printed') : '',
  ].filter(Boolean).join(' · ')

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [...event.currentTarget.querySelectorAll('button')]
    const at = buttons.indexOf(event.target as HTMLButtonElement)
    const perRow = buttons.filter((button) => button.offsetTop === buttons[0].offsetTop).length
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: perRow, ArrowUp: -perRow }[event.key]
    if (step === undefined || at < 0) return
    event.preventDefault()
    event.stopPropagation()
    buttons[at + step]?.focus()
  }

  const target = menu && lineTypes.find((lineType) => lineType.id === menu.id)
  const found = target ? palette.selectable(target.id).length : 0
  const items: ContextMenuItem[] = target ? [
    { id: 'edit', group: 'use', label: 'Edit this line type', onSelect: () => { palette.use(target.id); setIsEditing(true) } },
    { id: 'toggle', group: 'use', label: target.visible ? 'Hide this line type' : 'Show this line type', onSelect: () => palette.toggle(target.id) },
    { id: 'only', group: 'use', label: 'Show only this line type', onSelect: () => palette.showOnly(target.id) },
    { id: 'all', group: 'use', label: 'Show all line types', onSelect: palette.showAll },
    { id: 'select', group: 'select', label: t('Select all its shapes ({n})').replace('{n}', String(found)), disabled: found === 0 || !target.visible, onSelect: () => palette.selectAll(target.id) },
    { id: 'unselect', group: 'select', label: 'Take its shapes out of the selection', disabled: palette.selectedCount === 0, onSelect: () => palette.unselect(target.id) },
    { id: 'keep', group: 'select', label: 'Keep only its shapes selected', disabled: palette.selectedCount === 0, onSelect: () => palette.unselectOthers(target.id) },
    { id: 'reset', group: 'reset', label: 'Reset this line type', onSelect: () => palette.reset(target.id) },
  ] : []

  return (
    <div className="line-palette">
      <div className="line-palette-grid" role="group" aria-label={t('Line Types')} onKeyDown={onKeyDown}>
        {lineTypes.map((lineType, index) => (
          <button
            key={lineType.id} type="button" tabIndex={lineType.id === active?.id ? 0 : -1}
            className={`line-swatch on-${surface} ${lineType.visible ? '' : 'is-hidden'} ${counts[lineType.id] ? 'is-used' : ''}`}
            aria-pressed={lineType.id === active?.id} aria-label={`${index + 1} · ${describe(lineType)}`}
            title={`${index + 1} · ${describe(lineType)}${KEYS[index] ? ` · ${t('Key')} ${KEYS[index]}` : ''}`}
            onClick={(event) => (event.ctrlKey || event.metaKey ? palette.toggle(lineType.id) : event.detail < 2 && palette.use(lineType.id))}
            onDoubleClick={() => setIsEditing(true)}
            onContextMenu={(event) => {
              event.preventDefault()
              setMenu({ id: lineType.id, x: event.clientX, y: event.clientY })
            }}
          >
            <LineSample lineType={lineType} surface={surface} width={34} />
            <span>{index + 1}</span>
          </button>
        ))}
      </div>
      <p className="hint">
        {palette.selectedCount > 0
          ? t('Press one to give it to what is selected.')
          : t('Press one to draw with it. Double-click to edit it, right-click for more.')}
      </p>
      {active && (
        <div className="line-palette-active">
          <LineSample lineType={active} surface={surface} width={80} />
          <strong>{lineTypes.indexOf(active) + 1}</strong>
          <span>{describe(active)}</span>
          <button type="button" aria-expanded={isEditing} onClick={() => setIsEditing(!isEditing)}>{t(isEditing ? 'Done' : 'Edit')}</button>
        </div>
      )}
      {active && isEditing && <LineTypeEditor palette={palette} lineType={active} surface={surface} />}
      {lineTypes.some((lineType) => !lineType.visible) && (
        <button type="button" onClick={palette.showAll}>{t('Show all line types')}</button>
      )}
      <CanvasContextMenu open={menu !== null} x={menu?.x ?? 0} y={menu?.y ?? 0} items={items} label="Line type actions" onClose={() => setMenu(null)} />
    </div>
  )
}
