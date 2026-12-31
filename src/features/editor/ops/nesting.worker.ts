import { nestPieces, type NestingConfig, type NestingPiece } from './nesting-ops'

type NestingRequest = {
  pieces: NestingPiece[]
  width: number
  height: number
  config: NestingConfig
}

self.onmessage = ({ data }: MessageEvent<NestingRequest>) => {
  try {
    const { pieces, width, height, config } = data
    const result = nestPieces(pieces, width, height, config, (progress) => self.postMessage({ progress }))
    self.postMessage({ result })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Could not lay out the pieces.' })
  }
}
