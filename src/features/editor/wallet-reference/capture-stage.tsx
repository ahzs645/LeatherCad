import { useRef, useState, type PointerEvent } from 'react'
import type { Point } from '../cad/cad-types'
import { PhotoTraceHandle, PhotoTraceStage } from '../components/PhotoTraceStage'
import '../components/PhotoTraceDialog.css'
import { calibrateReference, referenceGrid, type ReferenceScale } from './capture-geometry'
import type { WalletStill } from './capture-files'

type StageProps = {
  frame: WalletStill
  scale: ReferenceScale
  ends: Point[]
  guide?: Point | null
  sample?: { at: Point; move: (at: Point) => void }
  settingScale: boolean
  onPick: (points: Point[]) => void
}

const asPoints = (points: Point[]) => points.map((p) => `${p.x},${p.y}`).join(' ')

export function CaptureStage({ frame, scale, ends, settingScale, onPick, guide, sample }: StageProps) {
  const [loupe, setLoupe] = useState<Point | null>(null)
  const tap = useRef<{ id: number; x: number; y: number; at: Point } | null>(null)
  const { width, height } = frame
  const current = settingScale ? scale.points : ends
  const needed = settingScale && scale.method === 'plane' ? 4 : 2
  const picking = !!sample || current.length < needed
  const { projection } = calibrateReference(scale)
  const inside = (p: Point) => ({
    x: Math.max(0, Math.min(width, p.x)),
    y: Math.max(0, Math.min(height, p.y)),
  })
  const mark = (at: Point) => {
    if (sample) sample.move(inside(at))
    else if (picking) onPick([...current, inside(at)])
  }

  // PhotoTraceStage handles pan, pinch and zoom. Capture only a still primary tap on the picture itself.
  const start = (event: PointerEvent<HTMLDivElement>) => {
    tap.current = null
    if (!picking || !event.isPrimary || event.button !== 0 || !(event.target instanceof SVGGraphicsElement)) return
    // The handle's transparent touch target extends beyond its visible knob. A nearby tap is still a pick.
    if (!event.target.hasAttribute('data-pick') && !event.target.closest('.photo-trace-handle')) return
    const matrix = event.target.getScreenCTM()
    if (!matrix) return
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    if (Number.isFinite(x) && Number.isFinite(y)) {
      tap.current = { id: event.pointerId, x: event.clientX, y: event.clientY, at: { x, y } }
    }
  }
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    const pending = tap.current
    tap.current = null
    if (pending && pending.id === event.pointerId && Math.hypot(pending.x - event.clientX, pending.y - event.clientY) < 5) {
      if (sample || current.every((p) => Math.hypot(pending.at.x - p.x, pending.at.y - p.y) >= 2)) mark(pending.at)
    }
  }

  return (
    <div
      className="wr-capture-stage" onPointerDownCapture={start} onPointerUpCapture={finish}
      onPointerCancelCapture={() => { tap.current = null }}
    >
      <PhotoTraceStage
        label="Wallet reference" picture={frame.url} area={{ x: 0, y: 0, width, height }}
        loupe={loupe}
      >
        {(u) => (
          <>
            {picking && (
              <rect
                data-pick="" role="button" tabIndex={0} width={width} height={height} fill="transparent"
                aria-label={sample ? 'Centre colour sample' : `Place ${settingScale ? 'reference' : 'measurement'} point ${current.length + 1} of ${needed}`}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  event.stopPropagation()
                  if (sample) return mark({ x: width / 2, y: height / 2 })
                  const [x, y] = [[0.25, 0.3], [0.75, 0.3], [0.75, 0.7], [0.25, 0.7]][current.length]
                  mark({ x: width * x, y: height * (settingScale ? y : 0.6) })
                }}
              />
            )}
            {sample && (
              <g color="white">
                <PhotoTraceHandle
                  at={sample.at} unit={u} label="Colour sample" shape="square" onHold={setLoupe}
                  onMove={(point) => sample.move(inside(point))}
                />
                <circle cx={sample.at.x} cy={sample.at.y} r={u * 1.5} stroke="#162c27" strokeWidth={u} fill="white" pointerEvents="none" />
              </g>
            )}
            {!sample && projection && referenceGrid(projection).map((points, i) => (
              <polyline
                key={i} points={asPoints(points)} stroke="#ffd974" strokeWidth={u}
                strokeDasharray={`${3 * u} ${3 * u}`} pointerEvents="none"
              />
            ))}
            {!sample && guide && (
              <g pointerEvents="none">
                <polyline
                  points={asPoints([ends[0], guide])} stroke="white" strokeWidth={u * 2}
                  strokeDasharray={`${4 * u} ${4 * u}`}
                />
                <rect
                  transform={`translate(${guide.x} ${guide.y}) rotate(45)`} x={-9 * u} y={-9 * u}
                  width={18 * u} height={18 * u} fill="none" stroke="white" strokeWidth={u * 2}
                />
              </g>
            )}
            {!sample && [scale.points, ends].map((points, row) => {
              const editing = settingScale === (row === 0)
              const path = row === 0 && points.length === 4 ? [...points, points[0]] : points
              const color = row === 0 ? '#ffdc72' : '#65ffe0'
              return (
                <g key={row} style={{ color }}>
                  <g fill="none" pointerEvents="none">
                    <polyline points={asPoints(path)} stroke="#13211e" strokeOpacity={0.65} strokeWidth={u * 4} />
                    <polyline points={asPoints(path)} stroke="currentColor" strokeWidth={u * 2} />
                  </g>
                  {points.map((at, i) => (
                    <g key={i}>
                      {editing ? (
                        <PhotoTraceHandle
                          at={at} unit={u} label={`${settingScale ? 'Scale' : 'Measurement'} point ${i + 1}`}
                          onHold={setLoupe} onMove={(to) => onPick(current.map((p, index) => index === i ? inside(to) : p))}
                        />
                      ) : (
                        <circle cx={at.x} cy={at.y} r={u * 3.5} fill="currentColor" stroke="#13211e" strokeWidth={u} pointerEvents="none" />
                      )}
                      {editing && (
                        <text
                          x={at.x} y={at.y + (at.y > 24 * u ? -12 : 22) * u} textAnchor="middle"
                          fontSize={12 * u} fontWeight={700} fill="currentColor" stroke="#12211d" strokeWidth={3 * u}
                          paintOrder="stroke" pointerEvents="none"
                        >
                          {settingScale ? i + 1 : 'AB'[i]}
                        </text>
                      )}
                    </g>
                  ))}
                </g>
              )
            })}
          </>
        )}
      </PhotoTraceStage>
    </div>
  )
}
