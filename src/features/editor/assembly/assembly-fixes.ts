import type { FoldLine, HardwareMarker, Layer, PatternPiece, SeamConnection } from '../cad/cad-types'
import type { AssemblyDiagnostic } from './assembly-diagnostics'

export type AssemblyFixAction = NonNullable<AssemblyDiagnostic['suggestedFixes']>[number]['action']

type Update<T> = (previous: T[]) => T[]

/** The one part of the document a fix changes, and how. */
export type AssemblyFixEdit =
  | { target: 'seams'; update: Update<SeamConnection> }
  | { target: 'folds'; update: Update<FoldLine> }
  | { target: 'pieces'; update: Update<PatternPiece> }
  | { target: 'layers'; update: Update<Layer> }
  | { target: 'hardware'; update: Update<HardwareMarker> }

/** What applying a suggested fix does, or null for one that needs the maker's own hand. */
export function assemblyFixEdit(diagnostic: AssemblyDiagnostic, action: AssemblyFixAction): AssemblyFixEdit | null {
  const idsOf = (kind: AssemblyDiagnostic['entityRefs'][number]['kind']) =>
    diagnostic.entityRefs.filter((entry) => entry.kind === kind).map((entry) => entry.id)
  const change = <T extends { id: string }>(ids: string[], patch: Partial<T>): Update<T> => (previous) =>
    previous.map((entry) => (ids.includes(entry.id) ? { ...entry, ...patch } : entry))

  switch (action) {
    case 'reverse-seam':
      return { target: 'seams', update: change<SeamConnection>(idsOf('seam'), { reversed: true }) }
    case 'delete-duplicate-seam': {
      const seamIds = idsOf('seam')
      // Of several seams on one edge the first stays. A stale seam is alone, and goes.
      const dropped = seamIds.length > 1 ? seamIds.slice(1) : seamIds
      return { target: 'seams', update: (previous) => previous.filter((seam) => !dropped.includes(seam.id)) }
    }
    case 'increase-fold-radius': {
      const radiusMm = diagnostic.metrics?.minRadiusMm
      return typeof radiusMm === 'number'
        ? { target: 'folds', update: change<FoldLine>(idsOf('fold'), { radiusMm }) }
        : null
    }
    case 'mark-on-fold':
      return { target: 'pieces', update: change<PatternPiece>(idsOf('piece'), { onFold: true }) }
    case 'match-hole-size': {
      const holeDiameterMm = diagnostic.metrics?.holeDiameterMm
      return typeof holeDiameterMm === 'number'
        ? { target: 'hardware', update: change<HardwareMarker>(idsOf('hardware'), { holeDiameterMm }) }
        : null
    }
    case 'assign-layer-order':
      return { target: 'layers', update: numberedLayers }
    default:
      return null
  }
}

/** Every layer on a level of its own, in the order they already stack, ties by the layer list. */
const numberedLayers: Update<Layer> = (layers) => {
  const order = layers
    .map((layer, index) => ({ id: layer.id, index, level: layer.stackLevel ?? index }))
    .sort((left, right) => left.level - right.level || left.index - right.index)
    .map((entry) => entry.id)
  return layers.map((layer) => ({ ...layer, stackLevel: order.indexOf(layer.id) }))
}
