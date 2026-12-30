import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { FILM_FPS, filmFrames, filmViews, smoothed } from './opening-film'

describe('a film of it opening', () => {
  it('starts shut, stands open, ends shut and moves without a jump', () => {
    const frames = filmFrames(4)
    expect(frames[0].closed).toBe(1)
    expect(frames[frames.length - 1].closed).toBe(1)
    const open = frames.flatMap(({ closed }, index) => (closed < 1e-9 ? [index] : []))
    expect(open.length).toBeGreaterThan(FILM_FPS)
    expect(open[open.length - 1] - open[0]).toBe(open.length - 1)
    for (const [index, frame] of frames.entries()) {
      const next = frames[(index + 1) % frames.length]
      expect(Math.abs(next.closed - frame.closed)).toBeLessThan(0.05)
      expect(Math.abs(next.turn - frame.turn)).toBeLessThan(0.02)
    }
  })

  it('smooths round the end into the start', () => {
    expect(smoothed(Array.from({ length: 100 }, () => 3)).every((value) => Math.abs(value - 3) < 1e-9)).toBe(true)
    expect(smoothed(Array.from({ length: 100 }, (_, index) => (index === 0 ? 1 : 0)))[99]).toBeGreaterThan(0)
  })

  it.each([['square', 1], ['tall', 9 / 16], ['wide', 16 / 9]])('keeps all of it in a %s picture, also a flap swinging at the camera', (_, aspect) => {
    const frames = filmFrames(2)
    // A box whose flap sweeps out and is far from the box half way.
    const cornersAt = (closed: number) => [-1, 1].flatMap((x) => [0, 0.2 + 2 * Math.sin(Math.PI * closed)].flatMap((y) => [-0.5, 0.5 + 3 * (1 - closed)].map((z) => new Vector3(x, y, z))))
    const views = filmViews(frames, cornersAt, new Vector3(0.3, 0.6, 1).normalize(), 38, aspect)
    const camera = new PerspectiveCamera(38, aspect, 0.01, 100)
    let largest = 0
    views.forEach(({ position, center }, index) => {
      camera.position.copy(position)
      camera.lookAt(center)
      camera.updateMatrixWorld()
      for (const corner of cornersAt(frames[index].closed)) {
        const seen = corner.clone().project(camera)
        largest = Math.max(largest, Math.abs(seen.x), Math.abs(seen.y))
      }
    })
    expect(largest).toBeLessThan(0.82)
    expect(largest).toBeGreaterThan(0.7)
  })
})
