import { describe, expect, it } from 'vitest'
import type { HardwareMarker } from '../cad/cad-types'
import { canvasLabels, placePieceNames, sameLabelInputs, type CanvasLabelSource } from './canvas-labels'

const within = [{ x: 0, y: 0 }, { x: 70, y: 0 }, { x: 70, y: 110 }, { x: 0, y: 110 }]
const name = { id: 'name', text: 'Snap pocket x1', point: { x: 35, y: 55 }, pieceId: 'pocket', fontSizeMm: 6, kind: 'piece' as const, within, isMoved: false }
const snap = { id: 'snap', layerId: 'one', groupId: null, point: { x: 35, y: 54 }, kind: 'snap', label: 'Snap 1', holeDiameterMm: 3.8, spacingMm: 0, notes: '', visible: true } as unknown as HardwareMarker
const source: CanvasLabelSource = {
  names: [name], seams: [{ id: 'seam', text: '4.0mm seam', box: { minX: -4, minY: -4, maxX: 74, maxY: 114 } }], markers: [snap], selectedMarkerId: null,
  foldLines: [], grainlines: [{ start: { x: 35, y: 0 }, end: { x: 35, y: 110 } }], shapes: [], dimensions: [], badges: [], scale: 2,
}
const written = (more: Partial<CanvasLabelSource> = {}) => new Map(canvasLabels({ ...source, ...more }).map((label) => [label.id, label]))

describe('what is written on the canvas', () => {
  it('reuses filtered lists and refreshes changed obstacles, labels, selection and locale', () => {
    expect(sameLabelInputs(source, { ...source, seams: source.seams.map(entry => ({ ...entry })), names: [...source.names], markers: [...source.markers] })).toBe(true)
    for (const patch of [
      { scale: 1 }, { t: (text: string) => text }, { selectedMarkerId: 'snap' },
      { markers: [] }, { names: [{ ...name, text: 'Edited' }] }, { grainlines: [] },
      { badges: [{ x: 4, y: 5 }] }, { seams: [] }, { seams: [{ ...source.seams[0], text: '6mm' }] },
    ]) expect(sameLabelInputs(source, { ...source, ...patch })).toBe(false)
  })

  it('writes the name clear of the snap in it, and the seam outside', () => {
    const labels = written()
    expect([...labels.keys()]).toEqual(['name', 'hardware-label-snap', 'seam-label-seam'])
    expect(Math.abs(labels.get('name')!.at.y - 54)).toBeGreaterThan(5)
    expect(labels.get('seam-label-seam')!.at.y).toBeGreaterThan(114)
  })

  it('writes what a part measures only for the one that is picked', () => {
    expect(written().get('hardware-label-snap')?.text).toBe('Snap 1')
    expect(written({ selectedMarkerId: 'snap' }).get('hardware-label-snap')).toMatchObject({ text: 'Snap 1 (3.8mm)', isSelected: true })
  })

  it('leaves a name that was moved by hand where it is', () => {
    expect(written({ names: [{ ...name, isMoved: true }] }).get('name')?.at).toEqual(name.point)
  })

  it('prints the name clear of the snap too', () => {
    const [printed] = placePieceNames([name], source)
    expect(Math.abs(printed.point.y - 54)).toBeGreaterThan(5)
    expect(printed.fontSizeMm).toBe(6)
  })
})
