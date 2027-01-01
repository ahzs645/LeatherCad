/** The same renderer powers Wallet studio, offline comparisons and batch exports. */
export type MotionClip = 't' | 'b'
export type MotionLayers = { photo: string; lines: string }
export type MotionStage = {
  frame(clip: MotionClip, frame: number, resolution: number, options: { orbit?: [number, number] }, save: false, layers: true): Promise<MotionLayers | null>
  frame(clip: MotionClip, frame: number, resolution: number, options: object, save: true): Promise<string | null>
  dispose(): void
}
export function createMotionStage(): MotionStage
