/** Closing the seams, off the main thread. Curving leather both ways takes about a second. */

import { serveSteadySolverPlugin, type SolveWorkerScope } from '@atelier/sim'
import { closeSeams, type Assembly, type SeamClosure } from './close-seams'

serveSteadySolverPlugin<null, Assembly, SeamClosure>(self as unknown as SolveWorkerScope, {
  id: 'leathercad-close-seams',
  backend: 'cpu',
  prepare: async () => ({
    solve: async (assembly) => closeSeams(assembly),
    dispose: () => {},
  }),
})
