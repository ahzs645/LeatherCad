import { serveSteadySolverPlugin, type SolveWorkerScope } from '@atelier/sim'
import { createNedoBrowserSolver, type NedoBrowserState } from '@atelier/sim-nedo'
import type { NedoReferenceJob } from '@atelier/sim/nedo-reference'

serveSteadySolverPlugin<null, NedoReferenceJob, NedoBrowserState>(
  self as unknown as SolveWorkerScope,
  {
    id: 'leathercad-coupled-trial',
    backend: 'webgpu',
    prepare: async () => ({
      async solve(job, options) {
        const solver = await createNedoBrowserSolver(job, { signal: options?.signal })
        try {
          for (let frame = 0; frame < job.steps; frame++) await solver.step(job.timestepS)
          return solver.state()
        } finally {
          solver.dispose()
        }
      },
      dispose() {},
    }),
  },
  { transferResult: state => [state.positionsM.buffer as ArrayBuffer] },
)
