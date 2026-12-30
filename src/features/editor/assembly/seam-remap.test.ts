import { describe, expect, it } from 'vitest'
import type { DocFile, SeamConnection } from '../cad/cad-types'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { parseImportedJsonDocument } from '../editor-json-import'
import { insertTemplateDocIntoCurrent } from '../templates/template-repository'

const edges = (seams: SeamConnection[]) => seams.flatMap((seam) =>
  [seam.from, seam.to, seam.fromSpan, seam.toSpan, ...(seam.fromSpans ?? []), ...(seam.toSpans ?? [])].filter((edge) => edge !== undefined))

/** Seams, holes and leather all name drawn edges by id, and opening a file gives every shape a new one. */
describe('seams after a drawing is reopened or inserted', () => {
  it.each(SEAMED_PATTERN_PRESETS.map((preset) => [preset.id, preset.doc] as const))('%s keeps each seam on its drawn edge', (_id, source) => {
    const fill = { id: 'f', name: 'Hide', imageDataUrl: 'data:image/png;base64,AA==', color: '#aa7744', bitmapWidth: 1, bitmapHeight: 1, x: 0, y: 0, widthMm: 100, heightMm: 100, rotationDeg: 0, crop: { x: 0, y: 0, width: 1, height: 1 }, assignedShapeIds: [source.objects[0].id], visible: true, opacity: 1 }
    const { doc } = parseImportedJsonDocument(JSON.stringify({ ...source, leatherImageFills: [fill] } satisfies DocFile))
    const position = new Map(doc.objects.map((shape, index) => [shape.id, index]))
    const before = edges(source.seamConnections ?? []).map((edge) => source.objects.findIndex((shape) => shape.id === edge.boundaryShapeId))
    expect(before.every((index) => index >= 0)).toBe(true)
    expect(edges(doc.seamConnections ?? []).map((edge) => position.get(edge.boundaryShapeId ?? ''))).toEqual(before)
    expect(doc.leatherImageFills?.[0]?.assignedShapeIds).toEqual([doc.objects[0].id])

    const inserted = insertTemplateDocIntoCurrent(source, [], [], [], [], [])
    const shapeIds = new Set(inserted.shapes.map((shape) => shape.id))
    const pieceIds = new Set(inserted.insertedPatternPieces.map((piece) => piece.id))
    const copied = edges(inserted.insertedSeamConnections)
    expect(copied).toHaveLength(before.length)
    expect(copied.every((edge) => shapeIds.has(edge.boundaryShapeId ?? '') && pieceIds.has(edge.pieceId))).toBe(true)
  })
})
