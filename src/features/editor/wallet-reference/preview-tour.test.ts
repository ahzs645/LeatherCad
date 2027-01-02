import { describe, expect, it } from 'vitest'
import { buildWalletPattern } from './pattern'
import { samplePlan } from './preview-inserts'
import { betweenSteps, walletTour } from './preview-tour'
import { walletDefaults } from './spec'

describe.each(['trifold', 'book'] as const)('%s tour', (design) => {
  it.each(['left', 'right'] as const)('shows each insert it names and never opens a closed wallet inside, %s hand', (hand) => {
    const spec = { ...walletDefaults(design), hand }
    const doc = buildWalletPattern(spec)
    const steps = walletTour(spec)
    for (const { contents, title } of steps) {
      if (contents !== 'empty') expect(samplePlan(doc, spec, contents).examples.length, title).toBeGreaterThan(0)
    }
    for (const [i, to] of steps.slice(1).entries()) {
      const from = steps[i]
      expect(betweenSteps(from, to, 0)).toEqual({ pose: from.pose, look: from.look })
      expect(betweenSteps(from, to, 1)).toEqual({ pose: to.pose, look: to.look })
      for (let t = 0; t <= 1; t += 0.05) {
        const { pose, look } = betweenSteps(from, to, t)
        if (pose.open < 0.999) expect(pose.pocket + pose.page, to.title).toBeLessThan(1e-9)
        expect(Math.hypot(...look), to.title).toBeGreaterThan(0.3)
      }
    }
  })
})

it('looks at the book from its opening for either hand', () => {
  const [left, right] = (['left', 'right'] as const).map((hand) => walletTour({ ...walletDefaults('book'), hand }))
  left.forEach(({ look }, i) => expect(right[i].look).toEqual([-look[0], look[1], look[2]]))
})
