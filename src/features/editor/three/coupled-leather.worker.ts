import { serveSteadySolverPlugin, type SolveWorkerScope } from '@atelier/sim'
import { runNedoTrial, type NedoBrowserState, type NedoTrialQuery } from '@atelier/sim-nedo'

serveSteadySolverPlugin<null, NedoTrialQuery, NedoBrowserState, number>(
  self as unknown as SolveWorkerScope,
  {
    id: 'leathercad-coupled-trial',
    backend: 'worker',
    prepare: async () => ({
      async solve({ job, execution }, options) {
        const { state } = await runNedoTrial(job, {
          execution,
          signal: options?.signal,
          onProgress: step => options?.onProgress?.(step),
        })
        return state
      },
      dispose() {},
    }),
  },
  { transferResult: state => [state.positionsM.buffer as ArrayBuffer] },
)
