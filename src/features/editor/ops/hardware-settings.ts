import { useSyncExternalStore } from 'react'
import { HARDWARE_PART_DEFAULTS, type HardwarePartSettings, type PartKind } from './hardware-parts'

/** Size and turn of the next clasp, magnet or trim that is placed. For this visit only. */
let current: Record<PartKind, HardwarePartSettings> = HARDWARE_PART_DEFAULTS
const listeners = new Set<() => void>()

export const getHardwareSettings = () => current

export function setHardwareSettings(kind: PartKind, patch: Partial<HardwarePartSettings>) {
  current = { ...current, [kind]: { ...current[kind], ...patch } }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useHardwareSettings = () => useSyncExternalStore(subscribe, getHardwareSettings)
