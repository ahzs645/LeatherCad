import type { FoldInstructionNode, FoldLine } from '../cad/cad-types'

/** Which way a fold is moved: across itself, to the right, or down for one that lies level. */
export function acrossFold({ start, end }: FoldLine) {
  const length = Math.hypot(end.x - start.x, end.y - start.y) || 1
  const [x, y] = [(end.y - start.y) / length, -(end.x - start.x) / length]
  const turned = x < -1e-6 || (Math.abs(x) <= 1e-6 && y < 0)
  const across = turned ? { x: -x, y: -y } : { x, y }
  return { ...across, way: Math.abs(across.y) < 1e-3 ? 'right' as const : Math.abs(across.x) < 1e-3 ? 'down' as const : 'across' as const }
}

/** Where a fold lies after it is moved across itself. */
export function movedFold(fold: FoldLine, byMm: number): Pick<FoldLine, 'start' | 'end'> {
  const { x, y } = acrossFold(fold)
  const by = (point: FoldLine['start']) => ({ x: point.x + x * byMm, y: point.y + y * byMm })
  return { start: by(fold.start), end: by(fold.end) }
}

/** A timeline without a fold that is gone; steps that only folded that one go with it. */
export function timelineWithout(timeline: FoldInstructionNode[] | undefined, foldId: string): FoldInstructionNode[] | undefined {
  const left = timeline?.flatMap((step) => {
    if (!step.commands?.some(({ foldLineId }) => foldLineId === foldId)) return [step]
    const commands = step.commands.filter(({ foldLineId }) => foldLineId !== foldId)
    return commands.length > 0 ? [{ ...step, commands }] : []
  })
  return left?.length ? left : undefined
}
