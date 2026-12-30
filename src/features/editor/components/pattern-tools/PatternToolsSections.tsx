import { useState } from 'react'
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
  return (
    <div className="window-section">
      <h3>Snap and align</h3>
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
        <span>Enable snapping</span>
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
            <span>{key[0].toUpperCase() + key.slice(1)}</span>
          </label>
        ))}
      </div>
      <label className="field-stack">
        <span>Grid snap step (mm)</span>
        <input
          type="number"
          min={0}
          step={0.5}
          title="0 follows the grid lines on screen"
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
          Align X
        </button>
        <button onClick={() => onAlignSelection('y')} disabled={selectedShapeCount < 2}>
          Align Y
        </button>
        <button onClick={() => onAlignSelection('both')} disabled={selectedShapeCount < 2}>
          Align XY
        </button>
        <button onClick={onAlignSelectionToGrid} disabled={selectedShapeCount === 0}>
          Align to grid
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
  const hasActiveSketchLink = Boolean(activeSketchGroup?.baseGroupId)

  return (
    <div className="window-section">
      <h3>Sub-sketches and annotations</h3>
      <label className="field-stack">
        <span>Active sub-sketch</span>
        <select
          value={activeSketchGroup?.id ?? ''}
          onChange={(event) => onSetActiveSketchGroupId(event.target.value || null)}
        >
          <option value="">None</option>
          {sketchGroups
            .filter((group) => group.layerId === activeLayerId)
            .map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
                {group.visible ? '' : ' (hidden)'}
                {group.locked ? ' (locked)' : ''}
              </option>
            ))}
        </select>
      </label>
      <div className="button-row">
        <button onClick={onCreateSketchGroupFromSelection} disabled={selectedShapeCount === 0}>
          Create from selection
        </button>
        <button onClick={() => onCreateLinkedSketchGroup('copy')} disabled={!activeSketchGroup}>
          Linked copy
        </button>
        <button onClick={() => onCreateLinkedSketchGroup('mirror-x')} disabled={!activeSketchGroup}>
          Linked mirror X
        </button>
        <button onClick={() => onCreateLinkedSketchGroup('mirror-y')} disabled={!activeSketchGroup}>
          Linked mirror Y
        </button>
        <button onClick={onDuplicateActiveSketchGroup} disabled={!activeSketchGroup}>
          Place copy
        </button>
        <button onClick={onRenameActiveSketchGroup} disabled={!activeSketchGroup}>
          Rename
        </button>
        <button onClick={onToggleActiveSketchGroupVisibility} disabled={!activeSketchGroup}>
          {activeSketchGroup?.visible ? 'Hide' : 'Show'}
        </button>
        <button onClick={onToggleActiveSketchGroupLock} disabled={!activeSketchGroup}>
          {activeSketchGroup?.locked ? 'Unlock' : 'Lock'}
        </button>
        <button onClick={onClearActiveSketchGroup} disabled={!activeSketchGroup}>
          Clear active
        </button>
        <button className="button-danger" onClick={onDeleteActiveSketchGroup} disabled={!activeSketchGroup}>
          Delete sub-sketch
        </button>
      </div>
      <div className="field-grid">
        <label className="field-stack">
          <span>Base sketch link</span>
          <select
            value={activeSketchGroup?.baseGroupId ?? ''}
            onChange={(event) =>
              onSetActiveSketchLink({
                baseGroupId: event.target.value || null,
              })
            }
            disabled={!activeSketchGroup}
          >
            <option value="">None (local only)</option>
            {sketchGroups
              .filter((group) => !activeSketchGroup || group.id !== activeSketchGroup.id)
              .map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name} ({group.layerId === activeLayerId ? 'active layer' : 'other layer'})
                </option>
              ))}
          </select>
        </label>
        <label className="field-stack">
          <span>Link mode</span>
          <select
            value={activeSketchGroup?.linkMode ?? 'copy'}
            onChange={(event) =>
              onSetActiveSketchLink({
                linkMode: event.target.value as SketchGroup['linkMode'],
              })
            }
            disabled={!hasActiveSketchLink}
          >
            <option value="copy">Copy</option>
            <option value="mirror-x">Mirror X</option>
            <option value="mirror-y">Mirror Y</option>
          </select>
        </label>
        <label className="field-stack">
          <span>Link offset X (mm)</span>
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
          <span>Link offset Y (mm)</span>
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
          Unlink base sketch
        </button>
      </div>
      <p className="hint">
        Linked sketches stay connected to their base sketch and can still include extra local edits.
      </p>
      <div className="field-grid">
        <label className="field-stack">
          <span>Layer annotation</span>
          <input
            value={activeLayer?.annotation ?? ''}
            placeholder="e.g. Main body"
            onChange={(event) => onSetActiveLayerAnnotation(event.target.value)}
          />
        </label>
        <label className="field-stack">
          <span>Sub-sketch annotation</span>
          <input
            value={activeSketchGroup?.annotation ?? ''}
            placeholder="e.g. Inner pocket"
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
        <span>Show annotation labels on canvas</span>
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
  return (
    <div className="window-section">
      <h3>Parametric constraints</h3>
      <div className="field-grid">
        <label className="field-stack">
          <span>Edge</span>
          <select
            value={constraintEdge}
            onChange={(event) => onSetConstraintEdge(event.target.value as ConstraintEdge)}
          >
            <option value="left">Left</option>
            <option value="right">Right</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
          </select>
        </label>
        <label className="field-stack">
          <span>Offset (mm)</span>
          <input
            type="number"
            min={0}
            step={0.5}
            value={constraintOffsetMm}
            onChange={(event) => onSetConstraintOffsetMm(clamp(Number(event.target.value) || 0, 0, 999))}
          />
        </label>
        <label className="field-stack">
          <span>Align axis</span>
          <select
            value={constraintAxis}
            onChange={(event) => onSetConstraintAxis(event.target.value as ConstraintAxis)}
          >
            <option value="x">X</option>
            <option value="y">Y</option>
            <option value="both">Both</option>
          </select>
        </label>
      </div>
      <div className="button-row">
        <button onClick={onAddEdgeConstraintFromSelection} disabled={selectedShapeCount === 0}>
          Add edge offset
        </button>
        <button onClick={onAddAlignConstraintsFromSelection} disabled={selectedShapeCount < 2}>
          Add align rules
        </button>
        <button onClick={onApplyConstraints} disabled={constraints.length === 0}>
          Apply constraints
        </button>
      </div>
      {constraints.length === 0 ? (
        <p className="hint">No constraints yet.</p>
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
                  ? `${constraint.edge} @ ${constraint.offsetMm.toFixed(1)}mm`
                  : `Align ${constraint.axis}`}
              </span>
              <button onClick={() => onDeleteConstraint(constraint.id)}>Delete</button>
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
  return (
    <div className="window-section">
      <h3>Seam offsets</h3>
      <label className="field-stack">
        <span>Offset distance (mm)</span>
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
          Apply to selection
        </button>
        <button onClick={onClearSeamAllowanceOnSelection} disabled={selectedShapeCount === 0}>
          Clear on selection
        </button>
        <button onClick={onClearAllSeamAllowances} disabled={seamAllowanceCount === 0}>
          Clear all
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
  return (
    <div className="window-section">
      <h3>Corners and geometry</h3>
      <p className="hint">Use two connected lines for bevel/round. Offset and the box stitch helper use current selection.</p>
      <div className="button-row">
        <button onClick={onBevelSelectedCorner} disabled={selectedShapeCount < 2}>
          Bevel corner
        </button>
        <button onClick={onRoundSelectedCorner} disabled={selectedShapeCount < 2}>
          Round corner
        </button>
        <button onClick={onCreateOffsetGeometryFromSelection} disabled={selectedShapeCount === 0}>
          Create offset geometry
        </button>
        <button onClick={onCreateBoxStitchFromSelection} disabled={selectedShapeCount === 0}>
          Box stitch helper
        </button>
      </div>
    </div>
  )
}

export function AiBuilderBlock({ onOpenAiBuilder }: { onOpenAiBuilder: () => void }) {
  return (
    <div className="window-section">
      <h3>AI builder</h3>
      <p className="hint">
        Generate a copyable prompt with supported primitives, then validate pasted AI JSON before loading or inserting it.
      </p>
      <div className="button-row">
        <button onClick={onOpenAiBuilder}>Open AI builder</button>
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
  return (
    <div className="window-section">
      <h3>Boolean operations</h3>
      <p className="hint">
        Select 2+ shapes. For Difference: first-selected group is subject, rest is clip.
      </p>
      <div className="button-row">
        <button disabled={selectedShapeCount < 2} onClick={() => onBooleanOp('union')}>
          Union
        </button>
        <button disabled={selectedShapeCount < 2} onClick={() => onBooleanOp('difference')}>
          Difference
        </button>
        <button disabled={selectedShapeCount < 2} onClick={() => onBooleanOp('intersection')}>
          Intersect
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
  const [clipperOffsetMm, setClipperOffsetMm] = useState(3)
  const [clipperJoinType, setClipperJoinType] = useState<OffsetJoinType>('round')

  return (
    <div className="window-section">
      <h3>Clipper path offset</h3>
      <p className="hint">
        Robust polygon offset with corner treatment. Replaces naive perpendicular offset for closed shapes.
      </p>
      <div className="field-grid">
        <label className="field-stack">
          <span>Offset (mm)</span>
          <input
            type="number"
            step={0.5}
            value={clipperOffsetMm}
            onChange={(event) => setClipperOffsetMm(Number(event.target.value))}
          />
        </label>
        <label className="field-stack">
          <span>Join type</span>
          <select
            value={clipperJoinType}
            onChange={(event) => setClipperJoinType(event.target.value as OffsetJoinType)}
          >
            <option value="round">Round</option>
            <option value="miter">Miter</option>
            <option value="square">Square</option>
          </select>
        </label>
      </div>
      <div className="button-row">
        <button
          disabled={selectedShapeCount === 0}
          onClick={() => onClipperOffset(clipperOffsetMm, clipperJoinType)}
        >
          Offset selection (Clipper)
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
  return (
    <div className="window-section">
      <h3>Text to path</h3>
      <p className="hint">
        Convert selected text shapes to vector outlines using OpenType.js font metrics.
      </p>
      <div className="button-row">
        <button disabled={selectedShapeCount === 0} onClick={onTextToPath}>
          Convert text to paths
        </button>
      </div>
    </div>
  )
}

export function PatternNestingBlock({ onOpenNesting }: { onOpenNesting: () => void }) {
  return (
    <div className="window-section">
      <h3>Pattern nesting</h3>
      <p className="hint">
        NFP nesting algorithm to optimize pattern placement and minimize leather waste.
      </p>
      <div className="button-row">
        <button onClick={onOpenNesting}>Open nesting tool</button>
      </div>
    </div>
  )
}
