import type { FaceJoin, FaceLine } from './cad/cad-types'

const isId = (value: unknown): value is string => typeof value === 'string' && value.length > 0
const isShare = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1

const lineList = (value: unknown): FaceLine[] => (Array.isArray(value) ? value as unknown[] : []).flatMap((entry): FaceLine[] => {
  if (typeof entry !== 'object' || entry === null) return []
  const { shapeId, from, to } = entry as Record<string, unknown>
  if (!isId(shapeId)) return []
  // One end alone is enough: the other is then the end of the line.
  const [start, end] = [isShare(from) ? from : 0, isShare(to) ? to : 1]
  return [{ shapeId, ...(start < end && (start > 0 || end < 1) ? { from: start, to: end } : {}) }]
})

export function parseFaceJoin(value: unknown): FaceJoin | null {
  if (typeof value !== 'object' || value === null) return null
  const entry = value as Record<string, unknown>
  if (!isId(entry.id) || !isId(entry.pieceId) || !isId(entry.ontoPieceId)) return null
  const base = {
    id: entry.id,
    ...(typeof entry.name === 'string' && entry.name.trim() ? { name: entry.name.trim() } : {}),
    pieceId: entry.pieceId,
    ontoPieceId: entry.ontoPieceId,
    side: entry.side === 'back' ? 'back' as const : 'front' as const,
    ...(entry.faceDown === true ? { faceDown: true } : {}),
  }
  if (entry.kind === 'fixing') {
    if (!isId(entry.markerId) || !isId(entry.ontoMarkerId) || entry.markerId === entry.ontoMarkerId) return null
    return {
      ...base,
      kind: 'fixing',
      markerId: entry.markerId,
      ontoMarkerId: entry.ontoMarkerId,
      ...(typeof entry.turnDeg === 'number' && Number.isFinite(entry.turnDeg) ? { turnDeg: entry.turnDeg } : {}),
    }
  }
  if (entry.kind !== 'sewn') return null
  const [lines, ontoLines] = [lineList(entry.lines), lineList(entry.ontoLines)]
  if (lines.length === 0 || ontoLines.length === 0) return null
  return { ...base, kind: 'sewn', lines, ontoLines, ...(entry.turned === true ? { turned: true } : {}) }
}
