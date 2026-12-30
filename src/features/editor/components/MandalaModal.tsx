import { useState, type ReactNode } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { useOptionalDisplayUnit } from '../state/providers/EditorUIStateProvider'
import { LengthInput } from './LengthInput'
import { ModalWindow } from './ModalWindow'
import type { MandalaSettings, GoldenSpiralParams } from '../ops/mandala-ops'
import './MandalaModal.css'

type MandalaTab = 'radial' | 'spiral' | 'golden' | 'silver' | 'mirror'

const TABS: [MandalaTab, string][] = [
  ['radial', 'Radial symmetry'],
  ['spiral', 'Golden spiral'],
  ['golden', 'Golden ratio'],
  ['silver', 'White-silver'],
  ['mirror', 'Mirror item'],
]

type MandalaModalProps = {
  open: boolean
  onClose: () => void
  onGenerateRadial: (settings: MandalaSettings) => void
  onGenerateSpiral: (params: GoldenSpiralParams) => void
  onGenerateGoldenGuides: (center: { x: number; y: number }, size: number) => void
  onGenerateWhiteSilverGuides: (center: { x: number; y: number }, size: number) => void
  onMirrorSelectionAcrossAxis?: (axisAngleDeg: number) => void
  onUseSelectionAsCenter?: () => { x: number; y: number } | null
  onGenerateIntersections?: () => void
  onClearIntersections?: () => void
  onOpenHelp?: () => void
  selectedShapeCount?: number
  defaultLayerId: string
  defaultLineTypeId: string
  circleTemplateName?: string
  onChangeCircleTemplateName?: (value: string) => void
}

export function MandalaModal({
  open,
  onClose,
  onGenerateRadial,
  onGenerateSpiral,
  onGenerateGoldenGuides,
  onGenerateWhiteSilverGuides,
  onMirrorSelectionAcrossAxis,
  onUseSelectionAsCenter,
  onGenerateIntersections,
  onClearIntersections,
  onOpenHelp,
  selectedShapeCount = 0,
  defaultLayerId,
  defaultLineTypeId,
  circleTemplateName = 'Mandala Section',
  onChangeCircleTemplateName,
}: MandalaModalProps) {
  const t = useTranslate()
  const [unit] = useOptionalDisplayUnit()
  const [activeTab, setActiveTab] = useState<MandalaTab>('radial')
  const [mirrorAxisAngleDeg, setMirrorAxisAngleDeg] = useState(0)

  // Radial Symmetry state
  const [segmentCount, setSegmentCount] = useState(8)
  const [radialCenterX, setRadialCenterX] = useState(0)
  const [radialCenterY, setRadialCenterY] = useState(0)
  const [radius, setRadius] = useState(100)
  const [mirrorSegments, setMirrorSegments] = useState(false)
  const [relativeDiameterPercent, setRelativeDiameterPercent] = useState(100)
  const [includeCircleTemplate, setIncludeCircleTemplate] = useState(true)
  const [includeDivisionLines, setIncludeDivisionLines] = useState(true)
  const [rotationDeg, setRotationDeg] = useState(0)
  const [noIntersectionCalc, setNoIntersectionCalc] = useState(false)

  // Golden Spiral state
  const [spiralCenterX, setSpiralCenterX] = useState(0)
  const [spiralCenterY, setSpiralCenterY] = useState(0)
  const [startRadius, setStartRadius] = useState(10)
  const [turns, setTurns] = useState(4)

  // Golden Ratio state
  const [goldenCenterX, setGoldenCenterX] = useState(0)
  const [goldenCenterY, setGoldenCenterY] = useState(0)
  const [goldenSize, setGoldenSize] = useState(200)

  const validRadial = Number.isInteger(segmentCount) && segmentCount >= 2 && segmentCount <= 360 && Number.isFinite(radialCenterX) && Number.isFinite(radialCenterY) && Number.isFinite(radius) && radius > 0 && Number.isFinite(rotationDeg) && Number.isFinite(relativeDiameterPercent) && relativeDiameterPercent > 0
  const validSpiral = Number.isFinite(spiralCenterX) && Number.isFinite(spiralCenterY) && Number.isFinite(startRadius) && startRadius > 0 && Number.isInteger(turns) && turns >= 1 && turns <= 30
  const validGuides = Number.isFinite(goldenCenterX) && Number.isFinite(goldenCenterY) && Number.isFinite(goldenSize) && goldenSize > 0
  const validMirror = Number.isFinite(mirrorAxisAngleDeg)
  const validCurrent = activeTab === 'radial' ? validRadial : activeTab === 'spiral' ? validSpiral : activeTab === 'mirror' ? validMirror : validGuides

  if (!open) {
    return null
  }

  function handleGenerateRadial() {
    if (!validRadial) return
    onGenerateRadial({
      segmentCount,
      center: { x: radialCenterX, y: radialCenterY },
      radius,
      mirrorSegments,
      relativeDiameterPercent,
      includeCircleTemplate,
      includeDivisionLines,
      rotationDeg,
      noIntersectionCalc,
    })
  }

  function applySelectionCenter() {
    const center = onUseSelectionAsCenter?.()
    if (!center) return
    setRadialCenterX(center.x)
    setRadialCenterY(center.y)
    setSpiralCenterX(center.x)
    setSpiralCenterY(center.y)
    setGoldenCenterX(center.x)
    setGoldenCenterY(center.y)
  }

  function handleGenerateSpiral() {
    if (!validSpiral) return
    onGenerateSpiral({
      center: { x: spiralCenterX, y: spiralCenterY },
      startRadius,
      turns,
      layerId: defaultLayerId,
      lineTypeId: defaultLineTypeId,
    })
  }

  function handleGenerateGolden() {
    if (!validGuides) return
    onGenerateGoldenGuides({ x: goldenCenterX, y: goldenCenterY }, goldenSize)
  }

  function handleGenerateSilver() {
    if (!validGuides) return
    onGenerateWhiteSilverGuides({ x: goldenCenterX, y: goldenCenterY }, goldenSize)
  }

  function handleApplyMirror() {
    if (onMirrorSelectionAcrossAxis && validMirror) {
      onMirrorSelectionAcrossAxis(mirrorAxisAngleDeg)
    }
  }

  const length = (label: string, valueMm: number, onChangeMm: (mm: number) => void, minMm?: number) => (
    <label className="field-row">
      <span>{t(label)} ({unit})</span>
      <LengthInput unit={unit} valueMm={valueMm} onChangeMm={onChangeMm} minMm={minMm} />
    </label>
  )
  const number = (label: string, value: number, onChange: (value: number) => void, limits: { min?: number; max?: number } = {}) => (
    <label className="field-row">
      <span>{t(label)}</span>
      <input type="number" step={1} {...limits} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
  const check = (label: string, checked: boolean, onChange: (checked: boolean) => void) => (
    <label className="check-row">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{t(label)}</span>
    </label>
  )

  const actions: Record<MandalaTab, () => void> = {
    radial: handleGenerateRadial,
    spiral: handleGenerateSpiral,
    golden: handleGenerateGolden,
    silver: handleGenerateSilver,
    mirror: handleApplyMirror,
  }
  const guideFields = (
    <>
      {length('Center X', goldenCenterX, setGoldenCenterX)}
      {length('Center Y', goldenCenterY, setGoldenCenterY)}
      {length('Size', goldenSize, setGoldenSize, 10)}
    </>
  )
  const panels: Record<MandalaTab, ReactNode> = {
    radial: (
      <>
        <div className="window-section">
          <label className="field-row">
            <span>{t('Segments')}</span>
            <span className="mandala-segments">
              <input type="range" min={4} max={36} step={1} value={segmentCount} onChange={(e) => setSegmentCount(Number(e.target.value))} />
              <span>{segmentCount}</span>
            </span>
          </label>
          {length('Center X', radialCenterX, setRadialCenterX)}
          {length('Center Y', radialCenterY, setRadialCenterY)}
          {length('Radius', radius, setRadius, 1)}
          {number('Rotation (°)', rotationDeg, setRotationDeg)}
          {number('Relative diameter (%)', relativeDiameterPercent, setRelativeDiameterPercent, { min: 1, max: 400 })}
          <div className="button-row">
            <button type="button" onClick={applySelectionCenter} disabled={!onUseSelectionAsCenter || selectedShapeCount === 0}>
              {t('Set center from selection')}
            </button>
          </div>
        </div>
        <div className="window-section">
          {check('Mirror alternating segments', mirrorSegments, setMirrorSegments)}
          {check('Division lines', includeDivisionLines, setIncludeDivisionLines)}
          {check('Circle template', includeCircleTemplate, setIncludeCircleTemplate)}
          {includeCircleTemplate ? (
            <label className="field-row">
              <span>{t('Template name')}</span>
              <input
                type="text"
                value={circleTemplateName}
                onChange={(event) => onChangeCircleTemplateName?.(event.target.value)}
              />
            </label>
          ) : null}
        </div>
        <div className="window-section">
          {check('No intersection calculation', noIntersectionCalc, setNoIntersectionCalc)}
          <div className="button-row">
            <button type="button" onClick={onGenerateIntersections} disabled={noIntersectionCalc || !onGenerateIntersections}>
              {t('Calculate intersections')}
            </button>
            <button type="button" onClick={onClearIntersections} disabled={!onClearIntersections}>
              {t('Clear intersections')}
            </button>
          </div>
        </div>
      </>
    ),
    spiral: (
      <div className="window-section">
        {length('Center X', spiralCenterX, setSpiralCenterX)}
        {length('Center Y', spiralCenterY, setSpiralCenterY)}
        {length('Start radius', startRadius, setStartRadius, 1)}
        {number('Turns', turns, setTurns, { min: 1, max: 8 })}
      </div>
    ),
    golden: <div className="window-section">{guideFields}</div>,
    silver: (
      <div className="window-section">
        <p className="hint">{t('White-silver ratio guides (1:√2). Uses the same center and size fields as the golden-ratio tab.')}</p>
        {guideFields}
      </div>
    ),
    mirror: (
      <div className="window-section">
        <p className="hint">{t('Mirror the selected shapes across an axis through the rotation pivot (or selection center if no pivot is set). Axis angle 0° is horizontal, 90° is vertical, 45° mirrors diagonally — useful for mirroring across a mandala spoke.')}</p>
        <p>{t('Selected shapes:')} <strong>{selectedShapeCount}</strong></p>
        {number('Axis angle (°)', mirrorAxisAngleDeg, setMirrorAxisAngleDeg)}
        <div className="button-row">
          {[0, 45, 90, 135].map((angle) => (
            <button key={angle} type="button" onClick={() => setMirrorAxisAngleDeg(angle)}>{angle}°</button>
          ))}
        </div>
      </div>
    ),
  }

  return (
    <ModalWindow
      title={t('Mandala / golden ratio')}
      onClose={onClose}
      headerExtra={onOpenHelp && <button type="button" onClick={onOpenHelp}>{t('Help')}</button>}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button
          type="button"
          className="button-primary"
          disabled={!validCurrent || (activeTab === 'mirror' && (selectedShapeCount === 0 || !onMirrorSelectionAcrossAxis))}
          onClick={actions[activeTab]}
        >
          {t(activeTab === 'mirror' ? 'Mirror' : 'Generate')}
        </button>
      </>}
    >
      <div className="segmented" role="group" aria-label={t('Kind of pattern')}>
        {TABS.map(([tab, label]) => (
          <button key={tab} type="button" className={activeTab === tab ? 'active' : ''} aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)}>
            {t(label)}
          </button>
        ))}
      </div>
      {!validCurrent && <p role="alert" className="window-notice is-problem">{t('Enter finite coordinates and positive lengths. Radial divisions must be 2–360; spiral turns must be 1–30.')}</p>}
      {panels[activeTab]}
      {activeTab !== 'mirror' && <p className="hint">{t('Lengths use the selected display unit; geometry is stored in millimetres.')}</p>}
    </ModalWindow>
  )
}
