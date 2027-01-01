import { memo } from 'react'
import type { StitchHolePrimitive } from '../ops/stitch-hole-render'
import { dimensions, ink, type DraftPart } from './draft'
import type { DraftJoin } from './draft-joins'

type Layers = { stitch: boolean; fold: boolean; snap: boolean }

function drawHole(hole: StitchHolePrimitive, i: number) {
  if (hole.kind === 'circle') return <circle key={i} cx={hole.center.x} cy={hole.center.y} r={hole.radiusMm} />
  if (hole.kind === 'polygon') return <polygon key={i} points={hole.points.map(p => `${p.x},${p.y}`).join(' ')} />
  return <line key={i} x1={hole.start.x} y1={hole.start.y} x2={hole.end.x} y2={hole.end.y} stroke={ink.hole} strokeWidth={hole.strokeWidthMm} />
}

/** Pan and zoom can update at pointer speed without rebuilding each hole. */
const PartDrawing = memo(function PartDrawing({ part, layers }: { part: DraftPart; layers: Layers }) {
  return <>
    <path className="wr-draft-outline" d={part.cuts.join(' ')} fillRule="evenodd" />
    {layers.stitch && <g fill={ink.hole}>
      <path d={part.stitches.join(' ')} fill="none" stroke={ink.stitch} strokeWidth=".85" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
      {part.holes.map(drawHole)}
    </g>}
    {layers.fold && part.folds.map(f => <line key={f.id} x1={f.start.x} y1={f.start.y} x2={f.end.x} y2={f.end.y}
      stroke={ink.fold} strokeWidth="1.25" strokeDasharray="7 3 1 3" vectorEffect="non-scaling-stroke" />)}
    {layers.snap && part.snaps.map(m => <g key={m.id} transform={`translate(${m.point.x} ${m.point.y})`} stroke={ink.snap}>
      <title>{m.label} · Ø{m.holeDiameterMm} mm post hole</title>
      <circle r={(m.lengthMm ?? m.holeDiameterMm) / 2} fill="none" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
      <circle r={m.holeDiameterMm / 2} fill="#ffe6ea" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
    </g>)}
  </>
})

function PartLabel({ part, scale }: { part: DraftPart; scale: number }) {
  const { bounds: b, piece } = part
  const font = Math.min(12, 11.25 * scale)
  if (font < 6) return null
  const nameWidth = font * (piece.name.length * 0.52 + 0.6)
  const name = nameWidth + font * 1.5 <= (b.width + 6) * scale
  const x = b.minX + b.width / 2 - (name ? nameWidth / scale / 2 : 0)
  return <g transform={`translate(${x} ${b.minY - Math.min(8, 14 / scale)}) scale(${font / scale})`} fontSize="1">
    <rect x="-.72" y="-.66" width="1.44" height="1.32" rx=".32" />
    <text y=".35" textAnchor="middle" fontWeight="700">{piece.code}</text>
    {name && <>
      <rect x="1" y="-.6" width={nameWidth / font} height="1.2" style={{ fill: 'var(--wr-canvas)' }} />
      <text x="1.2" y=".35" className="wr-draft-label">{piece.name}</text>
    </>}
  </g>
}

function Match({ join, scale }: { join: DraftJoin; scale: number }) {
  const a = join.first.focus, b = join.second.focus
  const cx = (a.x + b.x) / 2 + (a.y - b.y) * 0.1
  const cy = (a.y + b.y) / 2 + (b.x - a.x) * 0.1
  const path = `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`
  return <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} stroke="white" strokeWidth="4" vectorEffect="non-scaling-stroke" />
    <path d={path} stroke="#a34e1a" strokeWidth="1.8" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
    {[join.first, join.second].map(({ focus, paths }, i) => <g key={i}>
      {paths.map((points, j) => <polyline key={j} points={points.map(p => `${p.x},${p.y}`).join(' ')}
        stroke="#cd631b" strokeWidth="3" vectorEffect="non-scaling-stroke" />)}
      <circle cx={focus.x} cy={focus.y} r={5 / scale} stroke="white" fill="#a34e1a" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </g>)}
  </g>
}

export function DraftCanvas({ parts, layers, join, active, scale, select }: {
  parts: DraftPart[]; layers: Layers; join?: DraftJoin; active: DraftPart; scale: number
  select: (part: DraftPart, focus?: boolean) => void
}) {
  const state = (part: DraftPart) => ({
    'data-selected': part === active,
    'data-linked': join && [join.first.id, join.second.id].includes(part.piece.id),
  })
  return <>
    {parts.map(part => {
      const id = part.piece.id
      return <g key={id} className="wr-draft-part" role="button" tabIndex={0}
        aria-label={`Inspect ${part.piece.code} · ${part.piece.name}`} aria-pressed={active === part}
        {...state(part)} onClick={() => select(part)} onDoubleClick={() => select(part, true)}
        onKeyDown={e => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          e.stopPropagation()
          select(part)
        }}>
        <title>{part.piece.name} · {dimensions(part.bounds)}</title>
        <rect className="wr-draft-hit" x={part.bounds.minX} y={part.bounds.minY - 15}
          width={part.bounds.width} height={15} opacity={0} />
        <PartDrawing part={part} layers={layers} />
      </g>
    })}
    {join && <Match join={join} scale={scale} />}
    <g pointerEvents="none" aria-hidden="true">
      {parts.map(part => <g key={part.piece.id} className="wr-draft-caption" {...state(part)}>
        <PartLabel part={part} scale={scale} />
      </g>)}
    </g>
  </>
}
