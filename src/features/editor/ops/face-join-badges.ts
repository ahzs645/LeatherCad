/** Where the letters of the face joins stand: the same letter on both halves of a join. */

import { faceLineRuns, pointAlong, polylineLengthMm } from '../assembly/face-join-spots'
import type { FaceJoin, HardwareMarker, Point, Shape } from '../cad/cad-types'

/** A spot on the page, and how many screen pixels from it the letter stands. */
export type FaceJoinBadge = { key: string; joinId: string; letter: string; at: Point; dx: number; dy: number }

/** Where a letter can stand, in screen pixels from its spot. The size is written up and to the right. */
const ROOM_AT_MARKER = [[-11, 11], [-11, -11], [11, 11], [-15, 0], [0, 17], [-28, 11], [-28, -11], [11, 28]]
const ROOM_ON_LINE = Array.from({ length: 9 }, (_, index) => [index * 18, 0])

export function faceJoinBadges(listed: ReadonlyArray<{ join: FaceJoin; letter: string }>, shapes: readonly Shape[], markers: readonly HardwareMarker[], scale: number): FaceJoinBadge[] {
  if (listed.length === 0) return []
  const px = 1 / Math.max(scale, 0.01)
  const shapeById = new Map(shapes.map((shape) => [shape.id, shape]))
  const markerById = new Map(markers.map((marker) => [marker.id, marker]))
  const badges = listed.flatMap(({ join, letter }): FaceJoinBadge[] => {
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
  const taken: FaceJoinBadge[] = []
  for (const badge of badges) {
    const onLine = badge.dx === 0
    const places = onLine ? ROOM_ON_LINE : ROOM_AT_MARKER
    const free = places.find(([dx, dy]) => taken.every((other) =>
      Math.abs((badge.at.x - other.at.x) / px + dx - other.dx) >= 17 || Math.abs((badge.at.y - other.at.y) / px + dy - other.dy) >= 17))
    const [dx, dy] = free ?? places[0]
    taken.push({ ...badge, dx, dy })
  }
  return taken
}
