import { useSyncExternalStore } from 'react'
import type { AssemblyDiagnostic } from '../assembly/assembly-diagnostics'

/**
 * The assembly's current problems, for whichever view wants to point at them.
 *
 * Whoever builds the assembly reports them here. They are derived from the
 * document and are never written to it, so they sit beside editor state, the
 * way the shared pointer does.
 */
const NONE: readonly AssemblyDiagnostic[] = []
let current = NONE
const listeners = new Set<() => void>()

export function setAssemblyIssues(issues: readonly AssemblyDiagnostic[]) {
  const next = issues.length === 0 ? NONE : issues
  if (next === current) {
    return
  }
  current = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useAssemblyIssues(): readonly AssemblyDiagnostic[] {
  return useSyncExternalStore(subscribe, () => current)
}
