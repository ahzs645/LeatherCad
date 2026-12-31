import { useState } from 'react'
import { useStatusText } from '../hooks/useStatusText'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import type { PatternPiece, PieceGrainline, Shape } from '../cad/cad-types'
import type { OutlineChain } from '../ops/outline-detection'
import { nestPieces, patternPiecesToNestingPieces, type NestingResult, type NestingConfig, DEFAULT_NESTING_CONFIG } from '../ops/nesting-ops'
import { polygonToLineShapes } from '../ops/polygon-ops'
import { ModalWindow } from './ModalWindow'
import './NestingModal.css'

export type NestingModalProps = {
  open: boolean
  onClose: () => void
  patternPieces: PatternPiece[]
  pieceGrainlines: PieceGrainline[]
  patternPieceChainsByShapeId: Map<string, OutlineChain>
  selectedShapeIds: Set<string>
  activeLayerId: string
  activeLineTypeId: string
  onApplyNesting: (createdShapes: Shape[]) => void
}

export function NestingModal({
  open,
  onClose,
  patternPieces,
  pieceGrainlines,
  patternPieceChainsByShapeId,
  selectedShapeIds,
  activeLayerId,
  activeLineTypeId,
  onApplyNesting,
}: NestingModalProps) {
  const t = useTranslate()
  const say = useStatusText()
  const [hideWidth, setHideWidth] = useState(900)
  const [hideHeight, setHideHeight] = useState(600)
  const [spacing, setSpacing] = useState(DEFAULT_NESTING_CONFIG.spacing)
  const [iterations, setIterations] = useState(DEFAULT_NESTING_CONFIG.iterations)
  const [rotations, setRotations] = useState('0,90,180,270')
  const [respectGrainline, setRespectGrainline] = useState(DEFAULT_NESTING_CONFIG.respectGrainline)
  const [hideGrainAxis, setHideGrainAxis] = useState<NestingConfig['hideGrainAxis']>(DEFAULT_NESTING_CONFIG.hideGrainAxis)
  const [result, setResult] = useState<NestingResult | null>(null)
  const [status, setStatus] = useState('')

  if (!open) return null

  function runNesting() {
    const config: NestingConfig = {
      rotations: rotations
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n)),
      spacing: Math.max(0, spacing),
      iterations: Math.max(1, iterations),
      respectGrainline,
      hideGrainAxis,
    }
    const pieces = patternPiecesToNestingPieces(
      patternPieces,
      patternPieceChainsByShapeId,
      selectedShapeIds,
      pieceGrainlines,
      config,
    )
    if (pieces.length === 0) {
      setStatus(t('No valid pattern pieces found. Select piece boundaries or mark pieces for layout.'))
      setResult(null)
      return
    }
    config.rotations = config.rotations.length > 0 ? config.rotations : [0]

    const nestResult = nestPieces(pieces, hideWidth, hideHeight, config)
    const constrainedPieceCount = pieces.filter(
      (piece) => piece.allowedRotations?.length && piece.allowedRotations.length < config.rotations.length,
    ).length
    setResult(nestResult)
    setStatus(fillText(t(constrainedPieceCount > 0
      ? 'Placed {placed} piece(s), waste: {waste}%, {unplaced} unplaced, {limited} with grain/orientation limits'
      : 'Placed {placed} piece(s), waste: {waste}%, {unplaced} unplaced'), {
      placed: nestResult.placements.length, waste: nestResult.wastePercent.toFixed(1), unplaced: nestResult.unplaced.length, limited: constrainedPieceCount,
    }))
  }

  function applyResult() {
    if (!result) return

    const created: Shape[] = []

    // Create hide boundary rectangle
    const hideShapes = polygonToLineShapes(
      [
        { x: 0, y: 0 },
        { x: hideWidth, y: 0 },
        { x: hideWidth, y: hideHeight },
        { x: 0, y: hideHeight },
      ],
      activeLayerId,
      activeLineTypeId,
      undefined,
      true,
    )
    created.push(...hideShapes)

    // Create nested piece outlines
    for (const placement of result.placements) {
      const lines = polygonToLineShapes(
        placement.polygon,
        activeLayerId,
        activeLineTypeId,
        undefined,
        true,
      )
      created.push(...lines)
    }

    onApplyNesting(created)
    setStatus(fillText(t('Applied nesting: {count} shapes created'), { count: created.length }))
  }

  const count = selectedShapeIds.size || patternPieces.length
  const runLabel = selectedShapeIds.size > 0
    ? count === 1 ? 'Run nesting ({count} selected shape)' : 'Run nesting ({count} selected shapes)'
    : count === 1 ? 'Run nesting ({count} piece)' : 'Run nesting ({count} pieces)'

  return (
    <ModalWindow
      title={t('Pattern nesting')}
      subtitle={t('Lays the pattern pieces out on a hide with little waste.')}
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className={result ? undefined : 'button-primary'} onClick={runNesting}>
          {fillText(t(runLabel), { count })}
        </button>
        {result && <button type="button" className="button-primary" onClick={applyResult}>{t('Apply layout')}</button>}
      </>}
    >
      <div className="window-section">
        <h3>{t('nesting.hideDimensions', 'Hide dimensions')}</h3>
        <label className="field-row">
          <span>{t('Width (mm)')}</span>
          <input type="number" step={10} min={100} value={hideWidth} onChange={(e) => setHideWidth(Number(e.target.value))} />
        </label>
        <label className="field-row">
          <span>{t('Height (mm)')}</span>
          <input type="number" step={10} min={100} value={hideHeight} onChange={(e) => setHideHeight(Number(e.target.value))} />
        </label>
      </div>

      <div className="window-section">
        <h3>{t('Nesting settings')}</h3>
        <label className="field-row">
          <span>{t('Spacing (mm)')}</span>
          <input type="number" step={0.5} min={0} value={spacing} onChange={(e) => setSpacing(Number(e.target.value))} />
        </label>
        <label className="field-row">
          <span>{t('Iterations')}</span>
          <input type="number" step={1} min={1} max={20} value={iterations} onChange={(e) => setIterations(Number(e.target.value))} />
        </label>
        <label className="field-row">
          <span>{t('Rotations (deg)')}</span>
          <input type="text" value={rotations} onChange={(e) => setRotations(e.target.value)} placeholder="0,90,180,270" />
        </label>
        <label className="check-row">
          <input type="checkbox" checked={respectGrainline} onChange={(e) => setRespectGrainline(e.target.checked)} />
          <span>{t('Respect piece grainlines')}</span>
        </label>
        <label className="field-row">
          <span>{t('Hide grain axis')}</span>
          <select value={hideGrainAxis} onChange={(e) => setHideGrainAxis(e.target.value as NestingConfig['hideGrainAxis'])} disabled={!respectGrainline}>
            <option value="vertical">{t('Vertical')}</option>
            <option value="horizontal">{t('Horizontal')}</option>
          </select>
        </label>
        <p className="hint">{t('Piece orientation and fixed/auto grainline settings can reduce each piece’s allowed rotations.')}</p>
      </div>

      {status && (
        <div className="window-section">
          <h3>{t('Result')}</h3>
          <p role="status">{say(status)}</p>
          {result && <p className="hint">{fillText(t('Used area: {area} mm²'), { area: result.usedArea.toFixed(0) })}</p>}
          {result && result.unplaced.length > 0 && (
            <p className="window-notice is-problem">{fillText(t('Unplaced pieces: {names}'), { names: result.unplaced.join(', ') })}</p>
          )}
          {result && (
            <svg className="nesting-picture" viewBox={`-5 -5 ${hideWidth + 10} ${hideHeight + 10}`} role="img" aria-label={t('Pieces laid out on the hide')}>
              <rect className="nesting-hide" x={0} y={0} width={hideWidth} height={hideHeight} />
              {result.placements.map((p, i) => (
                <polygon key={i} points={p.polygon.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ')} />
              ))}
            </svg>
          )}
        </div>
      )}
    </ModalWindow>
  )
}
