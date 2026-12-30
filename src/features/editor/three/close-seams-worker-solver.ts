import { createWorkerSteadySolverPlugin } from '@atelier/sim'
import { closeSeams, type Assembly, type SeamClosure } from './close-seams'

/**
 * Close the seams in a worker of their own, started for the purpose and ended with
 * it: this is a button, pressed now and then. Where there are no workers, or one
 * cannot be started, it is the same function here.
 */
export async function closeSeamsInWorker(assembly: Assembly): Promise<SeamClosure> {
  if (typeof Worker === 'undefined') {
    return closeSeams(assembly)
  }
  const plugin = createWorkerSteadySolverPlugin<null, Assembly, SeamClosure>({
    id: 'leathercad-close-seams',
    createWorker: () => new Worker(new URL('./close-seams.worker.ts', import.meta.url), { type: 'module' }),
  })
  try {
    const session = await plugin.prepare(null, {})
    try {
      return await session.solve(assembly)
    } finally {
      session.dispose()
    }
  } catch {
    return closeSeams(assembly)
  }
}
