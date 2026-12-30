import type { FaceJoin, FoldLine, HardwareMarker, Layer, PatternPiece, SeamConnection } from '../cad/cad-types'
import { uid } from '../cad/cad-geometry'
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
  | { target: 'faceJoins'; update: Update<FaceJoin> }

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
    case 'turn-post': {
      const { rotationDeg, markerId } = diagnostic.metrics ?? {}
      return typeof rotationDeg === 'number' && typeof markerId === 'string'
        ? { target: 'hardware', update: change<HardwareMarker>([markerId], { rotationDeg }) }
        : null
    }
    case 'move-mate': {
      const { x, y, markerId } = diagnostic.metrics ?? {}
      return typeof x === 'number' && typeof y === 'number' && typeof markerId === 'string'
        ? { target: 'hardware', update: change<HardwareMarker>([markerId], { point: { x, y } }) }
        : null
    }
    case 'swap-join-faces': {
      const { side, faceDown } = diagnostic.metrics ?? {}
      return side === 'front' || side === 'back'
        ? { target: 'faceJoins', update: change<FaceJoin>(idsOf('faceJoin'), { side, faceDown: faceDown === 'yes' }) }
        : null
    }
    case 'cut-lining-window': {
      const { x, y, rotationDeg, markerId, layerId } = diagnostic.metrics ?? {}
      if (typeof x !== 'number' || typeof y !== 'number' || typeof rotationDeg !== 'number' || typeof layerId !== 'string') return null
      return {
        target: 'hardware',
        update: (previous) => {
          const plate = previous.find(({ id }) => id === markerId)
          return plate ? [...previous, { ...plate, id: uid(), layerId, groupId: undefined, point: { x, y }, rotationDeg, half: 'lining' }] : previous
        },
      }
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
