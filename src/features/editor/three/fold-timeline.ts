import type { FoldInstructionNode, FoldLine, FoldStepCommand } from '../cad/cad-types'
import type { FinalProductDiagnostic } from './final-product-types'

export type { FoldInstructionNode, FoldStepCommand } from '../cad/cad-types'

export type CompiledFoldTimelineStep = {
  id: string
  label: string
  start: number
  end: number
  commands: FoldStepCommand[]
}

export type FoldTimelineCompileInput = {
  foldLines: FoldLine[]
  instructions?: FoldInstructionNode[]
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 1))
}

function commandDuration(commands: FoldStepCommand[]) {
  const durations = commands
    .map((command) => command.duration)
    .filter((duration): duration is number => typeof duration === 'number' && Number.isFinite(duration) && duration > 0)
  return Math.max(1, ...durations)
}

function collectInstructionSteps(node: FoldInstructionNode): Array<{ id: string; label: string; commands: FoldStepCommand[] }> {
  const ownSteps = node.commands && node.commands.length > 0
    ? [{ id: node.id, label: node.label ?? node.id, commands: node.commands }]
    : []
  const childSteps = (node.children ?? []).flatMap(collectInstructionSteps)
  return [...ownSteps, ...childSteps]
}

function defaultInstructionSteps(foldLines: FoldLine[]) {
  return foldLines.map((foldLine) => ({
    id: `fold-step-${foldLine.id}`,
    label: foldLine.name || foldLine.id,
    commands: [{ foldLineId: foldLine.id, targetAngleDeg: foldLine.angleDeg }],
  }))
}

export function compileFoldTimeline({ foldLines, instructions = [] }: FoldTimelineCompileInput): CompiledFoldTimelineStep[] {
  const rawSteps = instructions.length > 0
    ? instructions.flatMap(collectInstructionSteps)
    : defaultInstructionSteps(foldLines)
  const totalDuration = rawSteps.reduce((sum, step) => sum + commandDuration(step.commands), 0)
  if (totalDuration <= 0) {
    return []
  }

  let cursor = 0
  return rawSteps.map((step, index) => {
    const duration = commandDuration(step.commands)
    const start = cursor / totalDuration
    cursor += duration
    return {
      id: step.id || `fold-step-${index + 1}`,
      label: step.label || step.id || `Fold step ${index + 1}`,
      start,
      end: cursor / totalDuration,
      commands: step.commands.map((command) => ({ ...command })),
    }
  })
}

export function validateFoldTimeline(
  timeline: CompiledFoldTimelineStep[],
  foldLines: FoldLine[],
): FinalProductDiagnostic[] {
  const diagnostics: FinalProductDiagnostic[] = []
  const foldLineIds = new Set(foldLines.map((foldLine) => foldLine.id))
  const stepIds = new Set<string>()

  for (const step of timeline) {
    if (stepIds.has(step.id)) {
      diagnostics.push({
        id: `fold-timeline-duplicate-step-${step.id}`,
        code: 'fold-timeline-duplicate-step',
        severity: 'warning',
        message: `Fold timeline step ${step.id} is duplicated.`,
      })
    }
    stepIds.add(step.id)

    if (step.end <= step.start) {
      diagnostics.push({
        id: `fold-timeline-invalid-window-${step.id}`,
        code: 'fold-timeline-invalid-window',
        severity: 'warning',
        message: `Fold timeline step ${step.label} has an invalid progress window.`,
      })
    }

    for (const command of step.commands) {
      if (!foldLineIds.has(command.foldLineId)) {
        diagnostics.push({
          id: `fold-timeline-missing-fold-${step.id}-${command.foldLineId}`,
          code: 'fold-timeline-missing-fold',
          severity: 'warning',
          message: `Fold timeline step ${step.label} references missing fold line ${command.foldLineId}.`,
          foldLineIds: [command.foldLineId],
        })
      }
    }
  }

  return diagnostics
}

/**
 * Fold-sequence rank per fold line id (1 = folded first), from step order.
 * A fold line keeps the rank of the first step that commands it.
 */
export function foldOrderRankFromTimeline(timeline: CompiledFoldTimelineStep[]) {
  const rank = new Map<string, number>()
  for (const step of timeline) {
    for (const command of step.commands) {
      if (!rank.has(command.foldLineId)) {
        rank.set(command.foldLineId, rank.size + 1)
      }
    }
  }
  return rank
}

export function foldLinesAtTimelineProgress(
  foldLines: FoldLine[],
  timeline: CompiledFoldTimelineStep[],
  progress: number,
) {
  const resolvedProgress = clamp01(progress)
  const baseAngles = new Map(foldLines.map((foldLine) => [foldLine.id, 0]))
  const targetAngles = new Map(foldLines.map((foldLine) => [foldLine.id, foldLine.angleDeg]))

  for (const step of timeline) {
    const stepSpan = Math.max(step.end - step.start, 1e-6)
    const localProgress = clamp01((resolvedProgress - step.start) / stepSpan)
    if (resolvedProgress < step.start) {
      continue
    }

    for (const command of step.commands) {
      if (!baseAngles.has(command.foldLineId)) {
        continue
      }
      const current = baseAngles.get(command.foldLineId) ?? 0
      const target = command.targetAngleDeg ?? targetAngles.get(command.foldLineId) ?? 0
      baseAngles.set(command.foldLineId, current + (target - current) * localProgress)
    }

    if (resolvedProgress < step.end) {
      break
    }
  }

  return foldLines.map((foldLine) => ({
    ...foldLine,
    angleDeg: baseAngles.get(foldLine.id) ?? 0,
  }))
}

/** The command that leaves a fold where it ends, when the timeline fixes that angle. */
function lastTargetFor(instructions: FoldInstructionNode[], foldLineId: string): FoldStepCommand | null {
  const commands = instructions.flatMap(collectInstructionSteps).flatMap((step) => step.commands)
  const last = commands.filter((command) => command.foldLineId === foldLineId).pop()
  return last?.targetAngleDeg === undefined ? null : last
}

/** The angle a fold finishes at: the timeline's, where it sets one, else the fold's own. */
export function finishedFoldAngleDeg(foldLine: FoldLine, instructions: FoldInstructionNode[] = []) {
  return lastTargetFor(instructions, foldLine.id)?.targetAngleDeg ?? foldLine.angleDeg
}

/**
 * The timeline with one fold finishing at a new angle.
 *
 * A step can carry a target of its own, which outranks the fold's angle. Setting
 * the angle alone would then change nothing that is drawn. Angles a fold only
 * passes through on the way are left as they were authored.
 */
export function retargetFoldTimeline(
  instructions: FoldInstructionNode[] | undefined,
  foldLineId: string,
  angleDeg: number,
): FoldInstructionNode[] | undefined {
  const last = instructions ? lastTargetFor(instructions, foldLineId) : null
  if (!instructions || !last || last.targetAngleDeg === angleDeg) {
    return instructions
  }
  const retarget = (node: FoldInstructionNode): FoldInstructionNode => ({
    ...node,
    ...(node.commands
      ? { commands: node.commands.map((command) => (command === last ? { ...command, targetAngleDeg: angleDeg } : command)) }
      : {}),
    ...(node.children ? { children: node.children.map(retarget) } : {}),
  })
  return instructions.map(retarget)
}

export function buildFoldTimelinePreview({
  foldLines,
  instructions,
  progress,
}: FoldTimelineCompileInput & { progress: number }) {
  const timeline = compileFoldTimeline({ foldLines, instructions })
  return {
    timeline,
    diagnostics: validateFoldTimeline(timeline, foldLines),
    foldLines: foldLinesAtTimelineProgress(foldLines, timeline, progress),
  }
}
