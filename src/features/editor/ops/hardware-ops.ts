import type { FaceJoin, HardwareMarker } from '../cad/cad-types'
import { isPair, isPart, kindPatch, otherHalf, sharedSizes } from './hardware-parts'

/**
 * Change a marker. The other half of a clasp or a pair of magnets is bought with it,
 * so it takes the same kind and size, and is the half this one is not.
 */
export function updateMarker(markers: HardwareMarker[], joins: readonly FaceJoin[], id: string, patch: Partial<HardwareMarker>): HardwareMarker[] {
  const was = markers.find((marker) => marker.id === id)
  if (!was) return markers
  const { kind, ...rest } = patch
  const now: HardwareMarker = { ...was, ...(kind && kind !== was.kind ? kindPatch(kind, was) : {}), ...rest }
  const matesOf = new Set(joins.flatMap((join) => {
    if (join.kind !== 'fixing') return []
    return join.markerId === id ? [join.ontoMarkerId] : join.ontoMarkerId === id ? [join.markerId] : []
  }))
  return markers.map((marker) => {
    if (marker.id === id) return now
    if (!matesOf.has(marker.id)) return marker
    if (marker.kind !== now.kind) {
      if (!isPart(marker.kind) && !isPart(now.kind)) return marker
      const changed = { ...marker, ...kindPatch(now.kind, marker) }
      return isPair(now.kind) ? { ...changed, ...sharedSizes(now), half: otherHalf(now.half) } : changed
    }
    const shared: Partial<HardwareMarker> = !isPair(now.kind) || (marker.steel && !rest.half) ? {} : {
      ...sharedSizes(rest),
      ...(rest.half && rest.half !== 'lining' ? { half: otherHalf(rest.half) } : {}),
    }
    return Object.keys(shared).length > 0 ? { ...marker, ...shared } : marker
  })
}
