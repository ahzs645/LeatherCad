import { describe, expect, it } from 'vitest'
import { Color } from 'three'
import { referenceTickLadder } from '../ops/reference-grid'
import { GroundGrid, gridLineColor } from './ground-grid'

const view = { targetX: 0, targetZ: 0, distance: 2 }

describe('GroundGrid', () => {
  it('rules the ground with the tick the flat canvas would use at the same zoom', () => {
    const grid = new GroundGrid()
    grid.place({ y: 0, zeroX: 0, zeroZ: 0, worldPerMm: 0.005 })
    // 600 px to a world unit is 3 px to a millimetre.
    expect(grid.updateView({ ...view, pixelsPerWorld: 600 })).toEqual(referenceTickLadder(3, 'mm'))
    expect(grid.mesh.material.uniforms.uTickMm.value).toBe(5)
    expect(grid.mesh.material.uniforms.uLargeEvery.value).toBe(10)
  })

  it('switches to the inch ladder with the display unit', () => {
    const grid = new GroundGrid()
    grid.place({ y: 0, zeroX: 0, zeroZ: 0, worldPerMm: 0.005 })
    grid.setUnit('in')
    expect(grid.updateView({ ...view, pixelsPerWorld: 600 })).toEqual(referenceTickLadder(3, 'in'))
    expect(grid.mesh.material.uniforms.uTickMm.value).toBeCloseTo(25.4 / 4)
    expect(grid.mesh.material.uniforms.uSmallEvery.value).toBe(4)
  })

  it('shows the palette as the flat canvas mixes it, on dark and on light', () => {
    for (const background of ['#0a1220', '#eef4ff']) {
      const ground = new Color(background)
      const line = gridLineColor('rgba(216, 212, 204, 0.31)', ground)
      // Mixed by light, as the renderer does, then read back as a screen value.
      const shown = ground.clone().lerp(new Color(line.x, line.y, line.z), line.w).convertLinearToSRGB().g
      const paper = ground.clone().convertLinearToSRGB().g
      expect(shown).toBeCloseTo(paper + (212 / 255 - paper) * 0.31, 4)
    }
  })

  it('never writes depth or covers what is drawn after it', () => {
    const { mesh } = new GroundGrid()
    expect(mesh.material.depthWrite).toBe(false)
    expect(mesh.material.depthTest).toBe(true)
    expect(mesh.renderOrder).toBeLessThan(0)
  })
})
