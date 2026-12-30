/** Straightening and tracing a photo, off the main thread. A large one takes about a second. */

import { createPhotoTraceServer, type PhotoTraceCall } from './photo-trace-protocol'

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<{ id: number; call: PhotoTraceCall }>) => void) | null
  postMessage: (message: unknown, transfer?: Transferable[]) => void
}
const serve = createPhotoTraceServer()
// One at a time, in the order they came.
let last: Promise<unknown> = Promise.resolve()

scope.onmessage = ({ data: { id, call } }) => {
  last = last.then(async () => {
    try {
      const answer = await serve(call)
      const picture = answer && 'picture' in answer ? [answer.picture.data.buffer] : []
      scope.postMessage({ id, answer }, picture)
    } catch (error) {
      scope.postMessage({ id, error: error instanceof Error ? error.message : String(error) })
    }
  })
}
