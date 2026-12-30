import { useMemo } from 'react'
import { faceLinePoints, faceLineRuns, pointAlong, polylineLengthMm } from '../../assembly/face-join-spots'
import type { FaceLine, HardwareMarker, Point, Shape } from '../../cad/cad-types'
import { useFaceJoinActions } from '../../hooks/useFaceJoinActions'
import { useFaceJoinDraft } from '../../ops/face-join-draft'

type Badge = { key: string; joinId: string; letter: string; at: Point; dx: number; dy: number }

/** Where a letter can stand, in screen pixels from its spot. The size is written up and to the right. */
const ROOM_AT_MARKER = [[-11, 11], [-11, -11], [11, 11], [-15, 0], [0, 17], [-28, 11], [-28, -11], [11, 28]]
const ROOM_ON_LINE = Array.from({ length: 9 }, (_, index) => [index * 18, 0])

const pointsText = (points: readonly Point[]) => points.map(({ x, y }) => `${x},${y}`).join(' ')

/**
 * The same letter on both halves of every face join, and both lit up when one is
 * picked. Also what has been picked so far of the join being made.
 */
export function FaceJoinLayer({ shapes, markers, viewportScale, pickable }: {
  shapes: readonly Shape[]
  markers: readonly HardwareMarker[]
  viewportScale: number
  /** Letters take clicks only while nothing is being drawn. */
  pickable: boolean
}) {
  const { listed, selected, select } = useFaceJoinActions()
  const { draft } = useFaceJoinDraft()
  const px = 1 / Math.max(viewportScale, 0.01)
  const shapeById = useMemo(() => new Map(shapes.map((shape) => [shape.id, shape])), [shapes])
  const markerById = useMemo(() => new Map(markers.map((marker) => [marker.id, marker])), [markers])
  if (listed.length === 0 && !draft) return null

  const badges = listed.flatMap(({ join, letter }): Badge[] => {
    if (join.kind === 'fixing') {
      return [join.markerId, join.ontoMarkerId].flatMap((id) => {
        const marker = markerById.get(id)
        return marker ? [{ key: `${join.id}:${id}`, joinId: join.id, letter, at: marker.point, dx: -11, dy: 11 }] : []
      })
    }
    return [join.lines, join.ontoLines].flatMap((lines, index) => {
      const run = faceLineRuns(lines, shapeById)[0]
      return run ? [{ key: `${join.id}:${index}`, joinId: join.id, letter, at: pointAlong(run, polylineLengthMm(run) / 2), dx: 0, dy: 0 }] : []
    })
  })
  // Several joins can sit on one line or close together. Each letter takes the nearest free room.
  const taken: Badge[] = []
  for (const badge of badges) {
    const onLine = badge.dx === 0
    const places = onLine ? ROOM_ON_LINE : ROOM_AT_MARKER
    const free = places.find(([dx, dy]) => taken.every((other) =>
      Math.abs((badge.at.x - other.at.x) / px + dx - other.dx) >= 17 || Math.abs((badge.at.y - other.at.y) / px + dy - other.dy) >= 17))
    const [dx, dy] = free ?? places[0]
    taken.push({ ...badge, dx, dy })
  }

  const line = (entry: FaceLine, className: string) => {
    const points = faceLinePoints(entry, shapeById)
    return points.length > 1 && (
      <polyline key={`${entry.shapeId}:${entry.from ?? 0}`} className={className} points={pointsText(points)} fill="none" strokeWidth={4 * px} />
    )
  }
  const ring = (at: Point, key: string) => <circle key={key} className="face-join-lit" cx={at.x} cy={at.y} r={9 * px} fill="none" strokeWidth={2.5 * px} />
  const lit = selected?.join
  const mates = lit ? taken.filter(({ joinId }) => joinId === lit.id) : []

  return (
    <g className="face-join-layer">
      <g pointerEvents="none">
        {lit?.kind === 'sewn' && [...lit.lines, ...lit.ontoLines].map((entry) => line(entry, 'face-join-lit'))}
        {lit?.kind === 'fixing' && mates.map(({ at, key }) => ring(at, key))}
        {mates.length === 2 && (
          <line className="face-join-link" x1={mates[0].at.x} y1={mates[0].at.y} x2={mates[1].at.x} y2={mates[1].at.y} strokeWidth={1.25 * px} strokeDasharray={`${5 * px} ${4 * px}`} />
        )}
        {draft?.kind === 'fixing' && ring(draft.at, 'draft')}
        {draft?.kind === 'sewn' && [...draft.lines, ...draft.ontoLines].map((entry) => line(entry, 'face-join-lit'))}
      </g>
      {taken.map(({ key, joinId, letter, at, dx, dy }) => (
        <g
          key={key}
          className={`face-join-letter${joinId === lit?.id ? ' is-lit' : ''}`}
          data-testid={`face-join-letter-${letter}`}
          transform={`translate(${at.x} ${at.y}) scale(${px}) translate(${dx} ${dy})`}
          pointerEvents={pickable ? undefined : 'none'}
          onPointerDown={(event) => {
            if (event.pointerType !== 'touch' && event.button !== 0) return
            event.stopPropagation()
            select(joinId === lit?.id ? null : joinId)
          }}
        >
          <circle r={8.5} />
          <text textAnchor="middle" dy="0.35em" fontSize={letter.length > 1 ? 8.5 : 11}>{letter}</text>
        </g>
      ))}
    </g>
  )
}
