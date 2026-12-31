import { useState } from 'react'
import { useTranslate } from '../../hooks/useTranslate'
import { fillText } from '../../ops/fill-text'
import { clamp } from '../../cad/cad-geometry'
import type {
  ConstraintAxis,
  ConstraintEdge,
  Layer,
  ParametricConstraint,
  SketchGroup,
  SnapSettings,
} from '../../cad/cad-types'
import type { BooleanOp, OffsetJoinType } from '../../ops/clipper-ops'

type SketchLinkMode = NonNullable<SketchGroup['linkMode']>

export type SnapAlignBlockProps = {
  snapSettings: SnapSettings
  onSetSnapSettings: (next: SnapSettings | ((previous: SnapSettings) => SnapSettings)) => void
  selectedShapeCount: number
  onAlignSelection: (axis: 'x' | 'y' | 'both') => void
  onAlignSelectionToGrid: () => void
}

export function SnapAlignBlock({
  snapSettings,
  onSetSnapSettings,
  selectedShapeCount,
  onAlignSelection,
  onAlignSelectionToGrid,
}: SnapAlignBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Snap and align')}</h3>
      <label className="check-row">
        <input
          type="checkbox"
          checked={snapSettings.enabled}
          onChange={(event) =>
            onSetSnapSettings((previous) => ({
              ...previous,
              enabled: event.target.checked,
            }))
          }
        />
        <span>{t('Enable snapping')}</span>
      </label>
      <div className="pattern-tools-snaps">
        {(['grid', 'endpoints', 'midpoints', 'guides', 'hardware'] as const).map((key) => (
          <label key={key} className="check-row">
            <input
              type="checkbox"
              checked={snapSettings[key]}
              onChange={(event) =>
                onSetSnapSettings((previous) => ({
                  ...previous,
                  [key]: event.target.checked,
                }))
              }
            />
            <span>{t(key[0].toUpperCase() + key.slice(1))}</span>
          </label>
        ))}
      </div>
      <label className="field-stack">
        <span>{t('Grid snap step (mm)')}</span>
        <input
          type="number"
          min={0}
          step={0.5}
          title={t('0 follows the grid lines on screen')}
          value={snapSettings.gridStep}
          onChange={(event) =>
            onSetSnapSettings((previous) => ({
              ...previous,
              gridStep: Number(event.target.value) > 0 ? clamp(Number(event.target.value), 0.1, 1000) : 0,
            }))
          }
        />
      </label>
      <div className="button-row">
        <button onClick={() => onAlignSelection('x')} disabled={selectedShapeCount < 2}>
          {t('Align X')}
        </button>
        <button onClick={() => onAlignSelection('y')} disabled={selectedShapeCount < 2}>
          {t('Align Y')}
        </button>
        <button onClick={() => onAlignSelection('both')} disabled={selectedShapeCount < 2}>
          {t('Align XY')}
        </button>
        <button onClick={onAlignSelectionToGrid} disabled={selectedShapeCount === 0}>
          {t('Align to grid')}
        </button>
      </div>
    </div>
  )
}

export type SketchAnnotationsBlockProps = {
  selectedShapeCount: number
  activeLayer: Layer | null
  activeLayerId: string | null
  sketchGroups: SketchGroup[]
  activeSketchGroup: SketchGroup | null
  onSetActiveSketchGroupId: (groupId: string | null) => void
  onCreateSketchGroupFromSelection: () => void
  onCreateLinkedSketchGroup: (mode: SketchLinkMode) => void
  onDuplicateActiveSketchGroup: () => void
  onRenameActiveSketchGroup: () => void
  onToggleActiveSketchGroupVisibility: () => void
  onToggleActiveSketchGroupLock: () => void
  onSetActiveSketchLink: (patch: {
    baseGroupId?: string | null
    linkMode?: SketchGroup['linkMode']
    linkOffsetX?: number
    linkOffsetY?: number
  }) => void
  onClearActiveSketchLink: () => void
  onClearActiveSketchGroup: () => void
  onDeleteActiveSketchGroup: () => void
  onSetActiveLayerAnnotation: (annotation: string) => void
  onSetActiveSketchAnnotation: (annotation: string) => void
  showAnnotations: boolean
  onSetShowAnnotations: (show: boolean) => void
}

export function SketchAnnotationsBlock({
  selectedShapeCount,
  activeLayer,
  activeLayerId,
  sketchGroups,
  activeSketchGroup,
  onSetActiveSketchGroupId,
  onCreateSketchGroupFromSelection,
  onCreateLinkedSketchGroup,
  onDuplicateActiveSketchGroup,
  onRenameActiveSketchGroup,
  onToggleActiveSketchGroupVisibility,
  onToggleActiveSketchGroupLock,
  onSetActiveSketchLink,
  onClearActiveSketchLink,
  onClearActiveSketchGroup,
  onDeleteActiveSketchGroup,
  onSetActiveLayerAnnotation,
  onSetActiveSketchAnnotation,
  showAnnotations,
  onSetShowAnnotations,
}: SketchAnnotationsBlockProps) {
  const t = useTranslate()
  const hasActiveSketchLink = Boolean(activeSketchGroup?.baseGroupId)

  return (
    <div className="window-section">
      <h3>{t('Sub-sketches and annotations')}</h3>
      <label className="field-stack">
        <span>{t('Active sub-sketch')}</span>
        <select
          value={activeSketchGroup?.id ?? ''}
          onChange={(event) => onSetActiveSketchGroupId(event.target.value || null)}
        >
          <option value="">{t('None')}</option>
          {sketchGroups
            .filter((group) => group.layerId === activeLayerId)
            .map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
                {group.visible ? '' : t(' (hidden)')}
                {group.locked ? t(' (locked)') : ''}
              </option>
            ))}
        </select>
      </label>
      <div className="button-row">
        <button onClick={onCreateSketchGroupFromSelection} disabled={selectedShapeCount === 0}>
          {t('Create from selection')}
        </button>
        <button onClick={() => onCreateLinkedSketchGroup('copy')} disabled={!activeSketchGroup}>
          {t('Linked copy')}
        </button>
        <button onClick={() => onCreateLinkedSketchGroup('mirror-x')} disabled={!activeSketchGroup}>
          {t('Linked mirror X')}
        </button>
        <button onClick={() => onCreateLinkedSketchGroup('mirror-y')} disabled={!activeSketchGroup}>
          {t('Linked mirror Y')}
        </button>
        <button onClick={onDuplicateActiveSketchGroup} disabled={!activeSketchGroup}>
          {t('Place copy')}
        </button>
        <button onClick={onRenameActiveSketchGroup} disabled={!activeSketchGroup}>
          {t('Rename')}
        </button>
        <button onClick={onToggleActiveSketchGroupVisibility} disabled={!activeSketchGroup}>
          {t(activeSketchGroup?.visible ? 'Hide' : 'Show')}
        </button>
        <button onClick={onToggleActiveSketchGroupLock} disabled={!activeSketchGroup}>
          {t(activeSketchGroup?.locked ? 'Unlock' : 'Lock')}
        </button>
        <button onClick={onClearActiveSketchGroup} disabled={!activeSketchGroup}>
          {t('Clear active')}
        </button>
        <button className="button-danger" onClick={onDeleteActiveSketchGroup} disabled={!activeSketchGroup}>
          {t('Delete sub-sketch')}
        </button>
      </div>
      <div className="field-grid">
        <label className="field-stack">
          <span>{t('Base sketch link')}</span>
          <select
            value={activeSketchGroup?.baseGroupId ?? ''}
            onChange={(event) =>
              onSetActiveSketchLink({
                baseGroupId: event.target.value || null,
              })
            }
            disabled={!activeSketchGroup}
          >
            <option value="">{t('None (local only)')}</option>
            {sketchGroups
              .filter((group) => !activeSketchGroup || group.id !== activeSketchGroup.id)
              .map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name} ({t(group.layerId === activeLayerId ? 'active layer' : 'other layer')})
                </option>
              ))}
          </select>
        </label>
        <label className="field-stack">
          <span>{t('Link mode')}</span>
          <select
            value={activeSketchGroup?.linkMode ?? 'copy'}
            onChange={(event) =>
              onSetActiveSketchLink({
                linkMode: event.target.value as SketchGroup['linkMode'],
              })
            }
            disabled={!hasActiveSketchLink}
          >
            <option value="copy">{t('Copy')}</option>
            <option value="mirror-x">{t('Mirror X')}</option>
            <option value="mirror-y">{t('Mirror Y')}</option>
          </select>
        </label>
        <label className="field-stack">
          <span>{t('Link offset X (mm)')}</span>
          <input
            type="number"
            step={1}
            value={activeSketchGroup?.linkOffsetX ?? 0}
            onChange={(event) =>
              onSetActiveSketchLink({
                linkOffsetX: Number(event.target.value) || 0,
              })
            }
            disabled={!hasActiveSketchLink}
          />
        </label>
        <label className="field-stack">
          <span>{t('Link offset Y (mm)')}</span>
          <input
            type="number"
            step={1}
            value={activeSketchGroup?.linkOffsetY ?? 0}
            onChange={(event) =>
              onSetActiveSketchLink({
                linkOffsetY: Number(event.target.value) || 0,
              })
            }
            disabled={!hasActiveSketchLink}
          />
        </label>
      </div>
      <div className="button-row">
        <button onClick={onClearActiveSketchLink} disabled={!hasActiveSketchLink}>
          {t('Unlink base sketch')}
        </button>
      </div>
      <p className="hint">
        {t('Linked sketches stay connected to their base sketch and can still include extra local edits.')}
      </p>
      <div className="field-grid">
        <label className="field-stack">
          <span>{t('Layer annotation')}</span>
          <input
            value={activeLayer?.annotation ?? ''}
            placeholder={t('e.g. Main body')}
            onChange={(event) => onSetActiveLayerAnnotation(event.target.value)}
          />
        </label>
        <label className="field-stack">
          <span>{t('Sub-sketch annotation')}</span>
          <input
            value={activeSketchGroup?.annotation ?? ''}
            placeholder={t('e.g. Inner pocket')}
            onChange={(event) => onSetActiveSketchAnnotation(event.target.value)}
            disabled={!activeSketchGroup}
          />
        </label>
      </div>
      <label className="check-row">
        <input
          type="checkbox"
          checked={showAnnotations}
          onChange={(event) => onSetShowAnnotations(event.target.checked)}
        />
        <span>{t('Show annotation labels on canvas')}</span>
      </label>
    </div>
  )
}

export type ConstraintsBlockProps = {
  selectedShapeCount: number
  constraintEdge: ConstraintEdge
  onSetConstraintEdge: (edge: ConstraintEdge) => void
  constraintOffsetMm: number
  onSetConstraintOffsetMm: (offsetMm: number) => void
  constraintAxis: ConstraintAxis
  onSetConstraintAxis: (axis: ConstraintAxis) => void
  onAddEdgeConstraintFromSelection: () => void
  onAddAlignConstraintsFromSelection: () => void
  onApplyConstraints: () => void
  constraints: ParametricConstraint[]
  onToggleConstraintEnabled: (constraintId: string) => void
  onDeleteConstraint: (constraintId: string) => void
}

export function ConstraintsBlock({
  selectedShapeCount,
  constraintEdge,
  onSetConstraintEdge,
  constraintOffsetMm,
  onSetConstraintOffsetMm,
  constraintAxis,
  onSetConstraintAxis,
  onAddEdgeConstraintFromSelection,
  onAddAlignConstraintsFromSelection,
  onApplyConstraints,
  constraints,
  onToggleConstraintEnabled,
  onDeleteConstraint,
}: ConstraintsBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Parametric constraints')}</h3>
      <div className="field-grid">
        <label className="field-stack">
          <span>{t('Edge')}</span>
          <select
            value={constraintEdge}
            onChange={(event) => onSetConstraintEdge(event.target.value as ConstraintEdge)}
          >
            <option value="left">{t('Left')}</option>
            <option value="right">{t('Right')}</option>
            <option value="top">{t('constraint.top', 'Top')}</option>
            <option value="bottom">{t('constraint.bottom', 'Bottom')}</option>
          </select>
        </label>
        <label className="field-stack">
          <span>{t('Offset (mm)')}</span>
          <input
            type="number"
            min={0}
            step={0.5}
            value={constraintOffsetMm}
            onChange={(event) => onSetConstraintOffsetMm(clamp(Number(event.target.value) || 0, 0, 999))}
          />
        </label>
        <label className="field-stack">
          <span>{t('Align axis')}</span>
          <select
            value={constraintAxis}
            onChange={(event) => onSetConstraintAxis(event.target.value as ConstraintAxis)}
          >
            <option value="x">X</option>
            <option value="y">Y</option>
            <option value="both">{t('Both')}</option>
          </select>
        </label>
      </div>
      <div className="button-row">
        <button onClick={onAddEdgeConstraintFromSelection} disabled={selectedShapeCount === 0}>
          {t('Add edge offset')}
        </button>
        <button onClick={onAddAlignConstraintsFromSelection} disabled={selectedShapeCount < 2}>
          {t('Add align rules')}
        </button>
        <button onClick={onApplyConstraints} disabled={constraints.length === 0}>
          {t('Apply constraints')}
        </button>
      </div>
      {constraints.length === 0 ? (
        <p className="hint">{t('No constraints yet.')}</p>
      ) : (
        <div className="pattern-constraints">
          {constraints.map((constraint) => (
            <div key={constraint.id} className="pattern-constraint">
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={constraint.enabled}
                  onChange={() => onToggleConstraintEnabled(constraint.id)}
                />
                <span>{constraint.name}</span>
              </label>
              <span className="hint">
                {constraint.type === 'edge-offset'
                  ? `${t(constraint.edge)} @ ${constraint.offsetMm.toFixed(1)}mm`
                  : fillText(t('Align {axis}'), { axis: t(constraint.axis) })}
              </span>
              <button onClick={() => onDeleteConstraint(constraint.id)}>{t('Delete')}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export type SeamOffsetsBlockProps = {
  selectedShapeCount: number
  seamAllowanceInputMm: number
  onSetSeamAllowanceInputMm: (value: number) => void
  onApplySeamAllowanceToSelection: () => void
  onClearSeamAllowanceOnSelection: () => void
  onClearAllSeamAllowances: () => void
  seamAllowanceCount: number
}

export function SeamOffsetsBlock({
  selectedShapeCount,
  seamAllowanceInputMm,
  onSetSeamAllowanceInputMm,
  onApplySeamAllowanceToSelection,
  onClearSeamAllowanceOnSelection,
  onClearAllSeamAllowances,
  seamAllowanceCount,
}: SeamOffsetsBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Seam offsets')}</h3>
      <label className="field-stack">
        <span>{t('Offset distance (mm)')}</span>
        <input
          type="number"
          min={0.1}
          step={0.5}
          value={seamAllowanceInputMm}
          onChange={(event) => onSetSeamAllowanceInputMm(clamp(Number(event.target.value) || 0.1, 0.1, 150))}
        />
      </label>
      <div className="button-row">
        <button onClick={onApplySeamAllowanceToSelection} disabled={selectedShapeCount === 0}>
          {t('Apply to selection')}
        </button>
        <button onClick={onClearSeamAllowanceOnSelection} disabled={selectedShapeCount === 0}>
          {t('Clear on selection')}
        </button>
        <button onClick={onClearAllSeamAllowances} disabled={seamAllowanceCount === 0}>
          {t('Clear all')}
        </button>
      </div>
    </div>
  )
}

export type GeometryActionsBlockProps = {
  selectedShapeCount: number
  onBevelSelectedCorner: () => void
  onRoundSelectedCorner: () => void
  onCreateOffsetGeometryFromSelection: () => void
  onCreateBoxStitchFromSelection: () => void
}

export function GeometryActionsBlock({
  selectedShapeCount,
  onBevelSelectedCorner,
  onRoundSelectedCorner,
  onCreateOffsetGeometryFromSelection,
  onCreateBoxStitchFromSelection,
}: GeometryActionsBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Corners and geometry')}</h3>
      <p className="hint">{t('Use two connected lines for bevel/round. Offset and the box stitch helper use current selection.')}</p>
      <div className="button-row">
        <button onClick={onBevelSelectedCorner} disabled={selectedShapeCount < 2}>
          {t('Bevel corner')}
        </button>
        <button onClick={onRoundSelectedCorner} disabled={selectedShapeCount < 2}>
          {t('Round corner')}
        </button>
        <button onClick={onCreateOffsetGeometryFromSelection} disabled={selectedShapeCount === 0}>
          {t('Create offset geometry')}
        </button>
        <button onClick={onCreateBoxStitchFromSelection} disabled={selectedShapeCount === 0}>
          {t('Box stitch helper')}
        </button>
      </div>
    </div>
  )
}

export function AiBuilderBlock({ onOpenAiBuilder }: { onOpenAiBuilder: () => void }) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('AI builder')}</h3>
      <p className="hint">
        {t('Generate a copyable prompt with supported primitives, then validate pasted AI JSON before loading or inserting it.')}
      </p>
      <div className="button-row">
        <button onClick={onOpenAiBuilder}>{t('Open AI builder')}</button>
      </div>
    </div>
  )
}

export type BooleanOperationsBlockProps = {
  selectedShapeCount: number
  onBooleanOp: (op: BooleanOp) => void
}

export function BooleanOperationsBlock({
  selectedShapeCount,
  onBooleanOp,
}: BooleanOperationsBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Boolean operations')}</h3>
      <p className="hint">
        {t('Select 2+ shapes. For Difference: first-selected group is subject, rest is clip.')}
      </p>
      <div className="button-row">
        <button disabled={selectedShapeCount < 2} onClick={() => onBooleanOp('union')}>
          {t('Union')}
        </button>
        <button disabled={selectedShapeCount < 2} onClick={() => onBooleanOp('difference')}>
          {t('Difference')}
        </button>
        <button disabled={selectedShapeCount < 2} onClick={() => onBooleanOp('intersection')}>
          {t('Intersect')}
        </button>
        <button disabled={selectedShapeCount < 2} onClick={() => onBooleanOp('xor')}>
          XOR
        </button>
      </div>
    </div>
  )
}

export type ClipperPathOffsetBlockProps = {
  selectedShapeCount: number
  onClipperOffset: (offsetMm: number, joinType: OffsetJoinType) => void
}

export function ClipperPathOffsetBlock({
  selectedShapeCount,
  onClipperOffset,
}: ClipperPathOffsetBlockProps) {
  const t = useTranslate()
  const [clipperOffsetMm, setClipperOffsetMm] = useState(3)
  const [clipperJoinType, setClipperJoinType] = useState<OffsetJoinType>('round')

  return (
    <div className="window-section">
      <h3>{t('Clipper path offset')}</h3>
      <p className="hint">
        {t('Robust polygon offset with corner treatment. Replaces naive perpendicular offset for closed shapes.')}
      </p>
      <div className="field-grid">
        <label className="field-stack">
          <span>{t('Offset (mm)')}</span>
          <input
            type="number"
            step={0.5}
            value={clipperOffsetMm}
            onChange={(event) => setClipperOffsetMm(Number(event.target.value))}
          />
        </label>
        <label className="field-stack">
          <span>{t('Join type')}</span>
          <select
            value={clipperJoinType}
            onChange={(event) => setClipperJoinType(event.target.value as OffsetJoinType)}
          >
            <option value="round">{t('Round')}</option>
            <option value="miter">{t('Miter')}</option>
            <option value="square">{t('Square')}</option>
          </select>
        </label>
      </div>
      <div className="button-row">
        <button
          disabled={selectedShapeCount === 0}
          onClick={() => onClipperOffset(clipperOffsetMm, clipperJoinType)}
        >
          {t('Offset selection (Clipper)')}
        </button>
      </div>
    </div>
  )
}

export type TextToPathBlockProps = {
  selectedShapeCount: number
  onTextToPath: () => void
}

export function TextToPathBlock({
  selectedShapeCount,
  onTextToPath,
}: TextToPathBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Text to path')}</h3>
      <p className="hint">
        {t('Convert selected text shapes to vector outlines using OpenType.js font metrics.')}
      </p>
      <div className="button-row">
        <button disabled={selectedShapeCount === 0} onClick={onTextToPath}>
          {t('Convert text to paths')}
        </button>
      </div>
    </div>
  )
}

export function PatternNestingBlock({ onOpenNesting }: { onOpenNesting: () => void }) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Pattern nesting')}</h3>
      <p className="hint">
        {t('NFP nesting algorithm to optimize pattern placement and minimize leather waste.')}
      </p>
      <div className="button-row">
        <button onClick={onOpenNesting}>{t('Open nesting tool')}</button>
      </div>
    </div>
  )
}
