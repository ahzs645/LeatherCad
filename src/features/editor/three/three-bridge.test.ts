import { describe, expect, it } from 'vitest'
import type { ThreePreviewSettings } from '../cad/cad-types'
import type { AssembledPieceModel } from './assembled-model-builder'
import { isOnlyScrubChange, pieceModelAt } from './three-bridge'

function previewSettings(overrides: Partial<ThreePreviewSettings> = {}): ThreePreviewSettings {
  return {
    mode: 'final',
    explodedFactor: 0.35,
    finalFoldProgress: 1,
    finalFoldCamera: 'orbit',
    thicknessMm: 1.8,
    showSeams: true,
    showEdgeLabels: false,
    showPieceOutlines: false,
    showStressOverlay: true,
    showFoldStressOverlay: false,
    showFoldClashOverlay: false,
    usePhysicsRelaxation: true,
    ...overrides,
  }
}

describe('isOnlyScrubChange', () => {
  it('detects progress-only updates so the bridge can preserve the camera', () => {
    expect(isOnlyScrubChange(previewSettings(), previewSettings({ finalFoldProgress: 0.42 }))).toBe(true)
  })

  it('treats the sew scrubber the same way', () => {
    expect(isOnlyScrubChange(previewSettings(), previewSettings({ sewnStitchCount: 12 }))).toBe(true)
    expect(
      isOnlyScrubChange(previewSettings({ sewnStitchCount: 12 }), previewSettings({ sewnStitchCount: 40 })),
    ).toBe(true)
  })

  it('does not suppress fitting when the final camera preset changes', () => {
    expect(isOnlyScrubChange(
      previewSettings(),
      previewSettings({ finalFoldProgress: 0, finalFoldCamera: 'pattern' }),
    )).toBe(false)
  })

  it('does not suppress fitting when a scrub rides along with a real change', () => {
    expect(
      isOnlyScrubChange(previewSettings(), previewSettings({ sewnStitchCount: 12, explodedFactor: 1.2 })),
    ).toBe(false)
  })

  it('is not a change at all when nothing moved', () => {
    expect(isOnlyScrubChange(previewSettings(), previewSettings())).toBe(false)
  })
})

describe('pieceModelAt', () => {
  const square = (x: number, y: number, size: number) => [
    { x, y }, { x: x + size, y }, { x: x + size, y: y + size }, { x, y: y + size },
  ]
  const model = (pieceId: string, outer: ReturnType<typeof square>, holes: Array<ReturnType<typeof square>> = []) =>
    ({ pieceMesh: { pieceId, outer, holes } }) as unknown as AssembledPieceModel
  const shell = model('shell', square(0, 0, 100), [square(80, 80, 10)])
  const pocket = model('pocket', square(20, 20, 30))
  const at = (x: number, y: number) => pieceModelAt([shell, pocket], { x, y })?.pieceMesh.pieceId

  it('finds the piece under a point, the inner one where one lies inside another', () => {
    expect(at(10, 10)).toBe('shell')
    expect(at(30, 30)).toBe('pocket')
  })

  it('finds nothing off the leather or in a cutout', () => {
    expect(at(150, 10)).toBeUndefined()
    expect(at(85, 85)).toBeUndefined()
  })
})
