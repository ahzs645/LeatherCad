import { Box3, Vector3 } from 'three'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import type { DocFile } from '../cad/cad-types'
import { noteId, pocketItem, POCKET_ITEMS } from '../fit/pocket-items'
import { fitItem } from '../fit/pockets'
import { whatFits } from '../fit/what-fits'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { buildFinishedMeshes, joinedShapes } from '../three/turned-mesh'
import { studies } from './evidence'
import { boxFit, walletDimensions } from './pattern-layout'
import { createWalletModel } from './preview-model'
import type { WalletSpec } from './spec'

const round = (value: number) => Math.round(value * 100) / 100

/** Measure the exported pose in mm, with the same axis order as the studio. */
function closedBounds(doc: DocFile, spec: WalletSpec) {
  const model = createWalletModel(doc, spec, false)
  try {
    model.pose({ open: 0 })
    const size = new Box3().setFromObject(model.group, true).getSize(new Vector3())
    return [size.x, size.z, size.y].map(round)
  } finally {
    model.dispose()
  }
}

/** Match the editor's What fits tool. A single-item test is not a loaded capacity. */
export function walletReport(doc: DocFile, spec: WalletSpec) {
  const pieces = doc.patternPieces ?? []
  const faceJoins = doc.faceJoins ?? []
  const { byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
  const pieceMeshes = buildFinishedMeshes(pieces, byShapeId, doc.foldLines)
  const resolvedJoins = resolveFaceJoins(faceJoins, {
    patternPieces: pieces, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers ?? [], ...joinedShapes(pieceMeshes),
  })
  const fits = whatFits({
    patternPieces: pieces, pieceMeshes, shapes: doc.objects, stitchHoles: doc.stitchHoles ?? [],
    foldLines: doc.foldLines, piecePlacements3d: doc.piecePlacements3d ?? [], seamConnections: doc.seamConnections ?? [],
    faceJoins, resolvedJoins, thicknessMm: spec.thicknessMm, contents: [],
  })
  const sewn = resolvedJoins.filter((join) => join.kind === 'sewn')
  const connected = new Set(['shell'])
  for (let i = 0; i < pieces.length; i++) {
    for (const { pieceId, ontoPieceId } of sewn) {
      if (connected.has(pieceId) || connected.has(ontoPieceId)) connected.add(pieceId).add(ontoPieceId)
    }
  }
  const errors: string[] = []
  if (!pieces.length || pieceMeshes.length !== pieces.length) errors.push('A piece does not have a closed outline.')
  if (faceJoins.length !== resolvedJoins.length) errors.push('An attachment did not resolve to the drawing.')
  const detached = pieces.filter(({ id }) => !connected.has(id))
  if (detached.length) errors.push('No sewn path to the shell for ' + detached.map(({ name }) => name).join(', ') + '.')
  const fastenings = resolvedJoins.filter((join) => join.opens)
  if (fastenings.length !== 2 || doc.hardwareMarkers?.length !== 4) errors.push('Check the two snap pairs.')
  const sizes = walletDimensions(spec)
  const items = [
    ...POCKET_ITEMS.filter(({ id }) => ['card', 'business-card-jp', 'jpy-10000', 'jpy-coin-500'].includes(id)),
    pocketItem(noteId('₩50,000', 154, 68))!,
  ]
  // A facing sewn on three sides can resemble a pocket to a generic solver.
  // Only inspect the openings designed to hold items.
  const intended = ['bill-seam', 'card-seam', 'transit-seam', 'id-seam', 'band-seam']
  const pockets = fits.pockets.filter(({ id }) => intended.includes(id)).map((pocket) => ({
    id: pocket.id, pieceId: pocket.pieceId, label: pocket.id === 'id-seam'
      ? 'Hidden ID slot'
      : pieces.find(({ id }) => id === pocket.pieceId)?.name ?? pocket.name,
    widthMm: round(pocket.widthMm),
    items: items.map((item) => {
      const fit = fitItem(pocket, item)
      return {
        item: item.id, label: item.label, fits: fit.fits, layers: fit.layers, longMm: item.longMm, shortSideMm: item.shortMm,
        visibleMm: round(fit.showsMm), overhangMm: round(fit.pastLeatherMm), blockedBy: fit.blockedBy,
        shortMm: fit.overMm === undefined ? undefined : round(fit.overMm),
      }
    }),
  }))
  // The box has a return at its floor. The flat pocket solver includes that
  // return in the holding depth. Use the clear rails and mouth-to-floor span.
  const box = boxFit(spec)
  const boxTest = { ...box, widthMm: round(box.widthMm), heightMm: round(box.heightMm) }
  const warnings: string[] = []
  if (!boxTest.clears) warnings.push('Check pouch clearance at the side folds and base. Try a wider or taller wrap.')
  for (const id of (spec.design === 'book' ? ['band-seam', 'id-seam'] : ['card-seam', 'transit-seam'])) {
    const pocket = pockets.find((entry) => entry.id === id)
    const card = pocket?.items.find(({ item }) => item === 'card')
    if (!card?.fits || card.overhangMm > 0) {
      warnings.push((pocket?.label ?? id) + ' needs a card test. Check the seam width, depth and nearby folds.')
    }
  }
  const note = pockets.find(({ pieceId }) => pieceId === 'bill-liner')?.items.find(({ item }) =>
    spec.design === 'book' ? item === 'jpy-10000' : item.startsWith('note:154x68:'))
  if (!note?.fits || note.layers !== 1 || note.overhangMm > 0) {
    warnings.push('The long note may need folding or more room behind the liner. Test with paper before sewing.')
  }
  if (fits.closing.verdict !== 'flat') {
    warnings.push('The editor predicts ' + (fits.closing.verdict === 'open' ? 'an obstruction' : 'bulging') + ' when empty. Check both spines before cutting.')
  }
  if (spec.design === 'trifold' && Math.abs(sizes.openMm - 200) > 0.5) {
    warnings.push('The open wrap differs from the maker’s 200 mm. Changing leather or fold room also changes length.')
  }
  return {
    design: spec.design, makerSource: studies[spec.design].source,
    dimensions: {
      closedTargetMm: [spec.widthMm, spec.heightMm], openLengthMm: round(sizes.openMm),
      emptyClosedPreviewMm: errors.length ? null : closedBounds(doc, spec),
      innerSpineMm: round(sizes.innerSpineMm), outerSpineMm: round(sizes.outerSpineMm),
    },
    counts: {
      pieces: pieces.length, meshes: pieceMeshes.length, connectedPieces: pieces.length - detached.length,
      sewnJoins: sewn.length, snapPairs: fastenings.length, folds: doc.foldLines.length, stitchHoles: doc.stitchHoles?.length ?? 0,
    },
    emptyClosure: { verdict: fits.closing.verdict, overMm: round(fits.closing.overMm) },
    pockets, boxTest, errors, warnings,
    scope: 'Individual test items in detected pockets. Paper can fold once. Check hidden seams, gussets, hardware and loaded closure on a full-scale mock-up.',
  }
}

export type WalletReport = ReturnType<typeof walletReport>
