/**
 * How a pattern is made, step by step, read off the drawing: what is done to each piece
 * while it lies flat, in which order the pieces go on each other, and what comes last.
 *
 * Two rules decide the order. An edge that is out of reach once its piece is glued on is
 * finished before that, and a row of stitches is sewn before anything covers it. Every
 * step also says what of the drawing it is about and what it changes on the model, so
 * that the page, the 3D view and the drawing all follow the same list.
 */

import { distance } from '../cad/cad-geometry'
import type { HardwareKind, HardwareMarker, MakingPlan, PatternPiece, Point, Shape } from '../cad/cad-types'
import { distanceToPolyline } from '../fit/pockets'
import { contains } from '../three/face-join-placement'
import { edgeKey } from './edge-finish'
import { stampedTexts } from './stamped-text'
import { CLOTHS } from './piece-cloth'
import { edgeSaid, holeSaid, pieceUnder, say, tidy, type CuttingListDocument, type FinishedEdge, type PatternStudy, type Said, type SewnRow, type Spot } from './cutting-list'

export type MakingStage = 'cut' | 'flat' | 'join' | 'finish'
export const STAGES: Record<MakingStage, string> = { cut: 'Cut and prepare', flat: 'While the pieces are flat', join: 'Put it together', finish: 'Finish' }

/** A line on a piece, as the piece is drawn. */
export type PieceLine = { pieceId: string; points: Point[] }
/** What the step is about. */
export type StepParts = { pieceIds: string[]; lines: PieceLine[]; holeIds: string[]; markerIds: string[]; foldIds: string[] }
/** What is there after it that was not before. */
export type StepEffect = { joins?: string[]; punches?: string[]; sews?: string[]; sets?: string[]; turns?: string[]; cuts?: boolean; closes?: boolean }

export type Detail = Said & { count?: number }

export type MakingStep = {
  id: string
  stage: MakingStage
  said: Said
  details: Detail[]
  parts: StepParts
  does: StepEffect
  /** Steps that have to come before it. */
  needs: string[]
  /** For these the glue goes on the second piece and on the first one. */
  glue?: { lyingId: string; pieceId: string; ontoPieceId: string }
  isOwn?: boolean
  isHidden?: boolean
  isDone?: boolean
  note?: string
  /** The one it needs that comes only after it, when it was moved by hand. */
  tooEarlyFor?: string
}

const [ONE_EDGE_MM, STEP_MM] = [1, 1]
/** Shorter bits of edge than this are only where two outlines cross. */
const SHORTEST_EDGE_MM = 4
/** Larger curves than this are part of the shape, and not the corner of anything. */
const LARGEST_CORNER_MM = 40
/** A row further in than this does not follow the edge. */
const FURTHEST_INSET_MM = 8
export const THREAD_ENDS: Record<NonNullable<MakingPlan['threadEnds']>, string> = { melted: 'Cut the thread and melt its ends', glued: 'Cut the thread and glue its ends', inside: 'Bring the ends out between the layers and cut them there' }

type Params = { document: CuttingListDocument; study: PatternStudy; sewing: SewnRow[]; spots: Spot[]; edges: FinishedEdge[] }

export function makingSteps(params: Params): MakingStep[] {
  return arranged(derivedSteps(params), params.document.making)
}

function derivedSteps({ document, study, sewing, spots, edges }: Params): MakingStep[] {
  const { patternPieces, foldLines, stitchHoles, hardwareMarkers, making } = document
  const { outlines, contents, placed, lying, meshById } = study
  const nameOf = (id: string) => patternPieces.find((piece) => piece.id === id)?.name || 'Piece'
  const isHelper = (id: string) => patternPieces.some((piece) => piece.id === id && piece.goesWith)
  const pieces = outlines.map(({ piece }) => piece).sort((a, b) => patternPieces.indexOf(a) - patternPieces.indexOf(b))
  const shapeById = new Map(document.objects.map((shape) => [shape.id, shape]))
  const holeById = new Map(stitchHoles.map((hole) => [hole.id, hole]))
  const holesGlued = making?.holes === 'glued'
  const isSewnOn = new Set(lying.flatMap(({ pieceId, ontoPieceId }) => [pieceId, ontoPieceId]))

  // The same for as long as no other row through the same pieces is added before it.
  const rowKeys = new Map(sewing.map((row, index) => { const key = [...row.pieceIds].sort().join('|'); return [row, `${key}#${sewing.slice(0, index).filter((other) => [...other.pieceIds].sort().join('|') === key).length}`] }))
  const rowKey = (row: SewnRow) => rowKeys.get(row)!

  const steps: MakingStep[] = []
  const add = (stage: MakingStage, id: string, said: Said, more: { details?: Detail[]; needs?: string[]; does?: StepEffect; glue?: MakingStep['glue'] } & Partial<StepParts> = {}) => {
    const { details = [], needs = [], does = {}, glue, pieceIds = [], lines = [], holeIds = [], markerIds = [], foldIds = [] } = more
    steps.push({ id, stage, said, details, needs, does, ...(glue ? { glue } : {}), parts: { pieceIds: [...new Set(pieceIds)], lines, holeIds, markerIds, foldIds } })
    return id
  }
  const grouped = <T, >(items: readonly T[], keyOf: (item: T) => string) => {
    const groups = new Map<string, T[]>()
    for (const item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item])
    return [...groups]
  }
  const namesOf = (ids: readonly string[]) => [...new Set(ids)].map(nameOf)

  // Cut and prepare.
  for (const [cloth, lined] of grouped(pieces.filter(({ cloth }) => cloth), ({ cloth }) => cloth!.kind)) {
    add('cut', `line:${cloth}`, say('Glue to the leather for {pieces}: {cloth}', { cloth: CLOTHS[lined[0].cloth!.kind].label, pieces: lined.map(({ name }) => name) }), { pieceIds: lined.map(({ id }) => id), details: [say('Smooth it out from the middle, and cut the piece only when the glue has dried')] })
  }
  const corners = pieces.flatMap((piece) => cornersOf(piece, study, shapeById))
  const cornersGlued = making?.corners === 'glued'
  const trimmedLater = cornersGlued ? corners.filter(({ pieceId }) => isSewnOn.has(pieceId)) : []
  const roundings = grouped(corners.filter((corner) => !trimmedLater.includes(corner)), ({ radiusMm }) => tidy(radiusMm))
  const notched = pieces.filter((piece) => insideCorners(piece.id, study).length > 0)
  const openings = pieces.flatMap((piece) => (contents.get(piece.id)?.cutOuts ?? []).map(({ chain }) => ({ pieceId: piece.id, points: chain.polygon, diameterMm: roundAcross(chain.polygon) })))
  add('cut', 'cut', say('Cut out the pieces'), {
    pieceIds: pieces.map(({ id }) => id), lines: pieces.map((piece) => ({ pieceId: piece.id, points: ringOf(piece.id, study) })), does: { cuts: true },
    details: [
      say('Mark the outlines on the good side with an awl, along the printed pattern or a card template'),
      ...roundings.map(([size, found]) => say('Round the corners of {pieces} to {size} mm', { size, pieces: namesOf(found.map(({ pieceId }) => pieceId)) })),
      ...(trimmedLater.length > 0 ? [say('Leave the corners of {pieces} square for now', { pieces: namesOf(trimmedLater.map(({ pieceId }) => pieceId)) })] : []),
      ...(notched.length > 0 ? [say('Punch a small hole in each inside corner of {pieces} first, so that the cut stops there and does not tear', { pieces: notched.map(({ name }) => name) })] : []),
    ],
  })
  for (const [size, found] of grouped(openings.filter(({ diameterMm }) => diameterMm !== null), ({ diameterMm }) => tidy(diameterMm!))) {
    add('cut', `window:${size}`, say('Punch the round openings in {pieces}, {size} mm', { size, pieces: namesOf(found.map(({ pieceId }) => pieceId)) }), { needs: ['cut'], pieceIds: found.map(({ pieceId }) => pieceId), lines: found.map(({ pieceId, points }) => ({ pieceId, points: [...points, points[0]] })) })
  }
  const holesFor = (markers: readonly HardwareMarker[]) => grouped(markers, ({ label, holeDiameterMm }) => `${label}|${holeDiameterMm}`)
  const holed = hardwareMarkers.filter((marker) => HOLED.includes(marker.kind) && pieceUnder(marker, contents))
  if (holed.length > 0) {
    add('cut', 'fitting-holes', say('Punch the holes for the fittings'), {
      needs: ['cut'], pieceIds: holed.map((marker) => pieceUnder(marker, contents)!), markerIds: holed.map(({ id }) => id),
      details: holesFor(holed).map(([, set]) => say('{size} mm for {fitting}, in {pieces}', { size: tidy(set[0].holeDiameterMm), fitting: set[0].label, pieces: namesOf(set.map((marker) => pieceUnder(marker, contents)!)) })),
    })
  }
  // Try holes in this piece's rows first. Unassigned holes can still belong
  // to the piece, so keep the geometric check for every other candidate.
  const stitched = holesGlued ? [] : pieces.filter(({ id }) => {
    const { holds } = contents.get(id)!
    return sewing.some((row) => row.pieceIds.includes(id) && row.holeIds.some((holeId) => holds(holeById.get(holeId)!.point))) ||
      stitchHoles.some((hole) => holds(hole.point))
  })
  if (stitched.length > 0) {
    add('cut', 'stitch-holes', say('Punch the stitch holes in {pieces}', { pieces: stitched.map(({ name }) => name) }), {
      needs: ['cut'], pieceIds: stitched.map(({ id }) => id), holeIds: stitchHoles.map(({ id }) => id), does: { punches: stitchHoles.map(({ id }) => id) },
      details: grouped(stitchHoles, (hole) => { const { text, values } = holeSaid(hole); return text + JSON.stringify(values) }).map(([, holes]) => ({ ...holeSaid(holes[0]), count: holes.length })),
    })
  }
  for (const piece of pieces) {
    if (!piece.skive) continue
    const { toMm, widthMm } = piece.skive
    add('cut', `skive:${piece.id}`, say('Skive the edges of {piece} to {thickness} mm', { piece: piece.name, thickness: tidy(toMm) }), {
      needs: ['cut'], pieceIds: [piece.id], lines: sewnEdgesOf(piece.id, study, true), details: [say('On the back, over the last {width} mm of the edges that are sewn', { width: tidy(widthMm) })],
    })
  }

  // While the pieces are flat.
  if (foldLines.length > 0) {
    add('flat', 'crease', foldLines.length === 1 ? say('Crease the fold') : say('Crease the {count} folds', { count: String(foldLines.length) }), {
      needs: ['cut'], foldIds: foldLines.map(({ id }) => id), pieceIds: pieces.filter(({ id }) => foldLines.some((fold) => (fold.pieceId ? fold.pieceId === id : contents.get(id)!.holds(middleOf(fold))))).map(({ id }) => id),
      details: [say('Damp the leather a little and draw the line with a creaser or a bone folder')],
    })
  }
  const pressed = stampedTexts(document.objects, document.lineTypes)
  const stamps = pieces.flatMap((piece) => contents.get(piece.id)!.shapes.flatMap((shape) => pressed.flatMap((text) => (text.id === shape.id ? [{ piece, shape: text }] : []))))
  for (const { piece, shape } of stamps) {
    add('flat', `stamp:${shape.id}`, say('Stamp “{text}” on {piece}', { text: shape.text.trim().replace(/\s+/g, ' '), piece: piece.name }), { needs: ['cut'], pieceIds: [piece.id], lines: [{ pieceId: piece.id, points: [shape.start, shape.end] }] })
  }
  const runs = pieces.filter(({ id }) => !isHelper(id)).flatMap((piece) => edgeRuns(piece, study))
  const early = runs.filter(({ isEarly }) => isEarly)
  const finishOf = (id: string) => patternPieces.find((piece) => piece.id === id)?.edgeFinish
  for (const [key, set] of grouped(early, ({ pieceId }) => edgeKey(finishOf(pieceId)))) {
    const finish = finishOf(set[0].pieceId)
    add('flat', `early-edges:${key}`, say('Finish the edges of {pieces} that are out of reach later', { pieces: namesOf(set.map(({ pieceId }) => pieceId)) }), {
      needs: ['cut'], pieceIds: set.map(({ pieceId }) => pieceId), lines: set.map(({ pieceId, points }) => ({ pieceId, points })),
      details: [say('Take the sharp corner off both sides with an edge beveller, and sand the edge smooth'), ...(finish?.enabled ? [edgeSaid(finish)] : [])],
    })
  }
  const fitted = (through: boolean) => grouped(spots.filter((spot) => spot.kind !== 'plate' && spot.pieceIds.length > 1 === through && !coveredMagnet(spot, patternPieces)), (spot) => (through ? `${spot.label}|${spot.pieceIds.join('|')}` : spot.label))
  const setting = (stage: MakingStage, through: boolean, needs: string[]) => {
    for (const [key, set] of fitted(through)) {
      const ids = [...new Set(set.flatMap(({ pieceIds }) => pieceIds))]
      const values = { fitting: set[0].label, pieces: ids.map(nameOf) }
      const markerIds = set.flatMap((spot) => spot.markerIds)
      add(stage, `set:${key}`, ids.length === 0 ? say('Set: {fitting}', values) : say(through ? 'Set through {pieces}: {fitting}' : 'Set on {pieces}: {fitting}', values), { needs, pieceIds: ids, markerIds, does: { sets: markerIds }, details: magnetDetails(hardwareMarkers.filter(({ id }) => markerIds.includes(id))) })
    }
  }
  setting('flat', false, holed.length > 0 ? ['fitting-holes'] : ['cut'])
  // Wrapped first, and then let into its filler or glued behind its opening.
  for (const as of ['wrapper', 'filler', 'cover'] as const) {
    for (const piece of pieces.filter(({ goesWith }) => goesWith?.as === as)) {
      const round = spots.filter(({ markerIds }) => markerIds.some((id) => piece.goesWith!.markerIds.includes(id)))
      if (round.length === 0) continue
      const values = { piece: piece.name, fitting: [...new Set(round.map(({ label }) => label))] }
      const markerIds = round.flatMap((spot) => spot.markerIds)
      const on = [...new Set(round.flatMap(({ pieceIds }) => pieceIds))].filter((id) => id !== piece.id)
      if (as !== 'cover') add('flat', `${as}:${piece.id}`, say(as === 'wrapper' ? 'Fold {piece} round it and glue it shut: {fitting}' : 'Glue {piece} round it, so that no edge shows: {fitting}', values), { needs: ['cut'], pieceIds: [piece.id, ...on], markerIds })
      else {
        const dressed = add('flat', `cover:${piece.id}`, say('Glue it between two of {piece}: {fitting}', values), { needs: ['cut'], pieceIds: [piece.id], markerIds, details: [say('Skive the discs thin first, and press the leather down round it with a bone folder')] })
        add('flat', `behind:${piece.id}`, say('Glue it from behind into the opening of {pieces}: {fitting}', { fitting: values.fitting, pieces: on.map(nameOf) }), {
          needs: [dressed], pieceIds: on, markerIds, does: { sets: markerIds }, details: [say('Check first which side of each magnet pulls and which one pushes'), say('Roughen the leather round the opening on the back, and glue only there')],
        })
      }
    }
  }
  for (const [label, set] of grouped(spots.filter((spot) => spot.kind === 'plate'), (spot) => spot.label)) {
    const ids = [...new Set(set.flatMap(({ pieceIds }) => pieceIds))]
    const markerIds = set.flatMap((spot) => spot.markerIds)
    add('flat', `plate:${label}`, say('Glue under what is sewn over it, on {pieces}: {fitting}', { fitting: label, pieces: ids.map(nameOf) }), { needs: ['cut'], pieceIds: ids, markerIds, does: { sets: markerIds } })
  }

  // Put it together.
  const waiting = [...sewing]
  const glued = new Map<string, string[]>()
  let prior = ['cut']
  const allGlued: string[] = []
  let [isTrimmed, isTried] = [trimmedLater.length === 0, false]
  const sew = (rows: SewnRow[]) => {
    if (rows.length === 0) return
    rows.forEach((row) => waiting.splice(waiting.indexOf(row), 1))
    const pierced = new Map<SewnRow, string>()
    if (holesGlued) {
      for (const row of rows) {
        const values = { inset: tidy(row.insetMm), pitch: tidy(row.pitchMm), pieces: row.pieceNames, layers: String(row.layers), count: String((row.stitches + 1) * Math.max(1, row.rows)) }
        pierced.set(row, add('join', `pierce:${rowKey(row)}`, say('Pierce the stitch holes through {pieces}', values), {
          needs: glueFor(row), pieceIds: row.pieceIds, holeIds: row.holeIds, lines: row.isDrawn ? [] : linesOf(row), does: { punches: row.holeIds },
          details: [row.insetMm <= FURTHEST_INSET_MM ? say('Mark the line {inset} mm from the edge with a divider', values) : say('Mark the line where the pattern shows it'), say(row.isDrawn ? '{count} holes, {pitch} mm apart' : 'About {count} holes, {pitch} mm apart', values)],
        }))
      }
    }
    for (const row of rows) {
      const { pieceNames, rows: many, stitches, isDrawn } = row
      const values = { pieces: pieceNames, stitches: String(stitches), rows: String(many) }
      const often = many > 1 ? '{rows} rows of {stitches} stitches' : '{stitches} stitches'
      const said = !isDrawn ? say('Sew {pieces} together (about {stitches} stitches)', values) : say(pieceNames.length === 1 ? `Sew {pieces} (${often})` : `Sew {pieces} together (${often})`, values)
      add('join', `sew:${rowKey(row)}`, said, {
        needs: [...glueFor(row), ...(pierced.has(row) ? [pierced.get(row)!] : !holesGlued && row.holeIds.length > 0 ? ['stitch-holes'] : [])], pieceIds: row.pieceIds, holeIds: row.holeIds, lines: row.isDrawn ? [] : linesOf(row), does: { sews: row.holeIds },
        details: [
          { ...say('Saddle stitch with {thread} of thread and two needles, and go back over the first and the last two holes'), lengths: { thread: row.threadMm / Math.max(1, many) } },
          say(THREAD_ENDS[making?.threadEnds ?? 'melted']), say('Tap the row flat with a smooth hammer'),
        ],
      })
    }
  }
  /** Where a row runs that has no holes yet: along the edges it holds. */
  const linesOf = (row: SewnRow) => lying.filter(({ pieceId, ontoPieceId }) => row.pieceIds.includes(pieceId) && row.pieceIds.includes(ontoPieceId)).flatMap(({ pieceId, ontoPieceId }) => sewnEdgesOf(pieceId, study, false, ontoPieceId))
  const glueFor = (row: SewnRow) => [...new Set(row.pieceIds.flatMap((id) => (glued.get(id) ?? []).filter((step) => row.pieceIds.some((other) => other !== id && glued.get(other)?.includes(step)))))]

  const links = new Map<string, { other: string; entry: (typeof lying)[number] }[]>()
  const linked = grouped(lying, ({ pieceId, ontoPieceId }) => [pieceId, ontoPieceId].sort().join('|')).map(([, set]) => set[0])
  for (const entry of linked) {
    links.set(entry.pieceId, [...(links.get(entry.pieceId) ?? []), { other: entry.ontoPieceId, entry }])
    links.set(entry.ontoPieceId, [...(links.get(entry.ontoPieceId) ?? []), { other: entry.pieceId, entry }])
  }
  const seen = new Set<string>()
  /** What hangs on a piece on the far side of the one it is joined to. Pieces may join in a ring, so none is taken twice. */
  const beyond = (id: string, from: string): string[] => {
    const found = new Set([from, id])
    for (const piece of found) if (piece !== from) for (const { other } of links.get(piece) ?? []) found.add(other)
    found.delete(from)
    return [...found]
  }
  // The pending rows change as pieces are joined. Their hole positions and the
  // outlines in the finished assembly stay fixed while we order the steps.
  const rowPoints = new Map<SewnRow, Point[]>()
  const placedHoles = (row: SewnRow) => {
    let points = rowPoints.get(row)
    if (!points) {
      points = row.holeIds.flatMap((holeId) => {
        const { point } = holeById.get(holeId)!
        const on = row.pieceIds.find((piece) => contents.get(piece)?.holds(point))
        const at = on === undefined ? undefined : placed.get(on)
        return at ? [at.placing(point)] : []
      })
      rowPoints.set(row, points)
    }
    return points
  }
  const placedEdges = new Map<string, Point[]>()
  const placedOutline = (piece: string) => {
    let outer = placedEdges.get(piece)
    if (!outer) {
      outer = meshById.get(piece)!.outer.map(placed.get(piece)!.placing)
      placedEdges.set(piece, outer)
    }
    return outer
  }
  /** Everything that goes on a piece, before the piece itself goes on anything. Gives back what now hangs together. */
  const build = (id: string, isBottom: boolean): string[] => {
    seen.add(id)
    const together = [id]
    const ownRows = () => waiting.filter((row) => row.pieceIds.every((other) => together.includes(other)))
    sew(ownRows().filter(({ pieceIds }) => pieceIds.length === 1))
    if (meshById.get(id)?.turned) {
      add('join', `turn:${id}`, say('Fold the edge of {pieces} under, before it is sewn', { pieces: [nameOf(id)] }), { needs: ['cut'], pieceIds: [id], does: { turns: [id] }, foldIds: meshById.get(id)!.turned!.edges.map(({ foldId }) => foldId) })
    }
    const open = (links.get(id) ?? []).filter(({ other }) => !seen.has(other))
    /** Rows that would go through one piece too many, or out of sight, once this one is on. */
    const coveredBy = (under: readonly string[]) => waiting.filter((row) =>
      !row.pieceIds.some((piece) => under.includes(piece)) &&
      placedHoles(row).some((point) => under.some((piece) => contains(placedOutline(piece), point))))
    while (open.length > 0) {
      // First of all what has to be sewn on before the others cover it.
      const next = open.findIndex(({ other }) => !coveredBy(beyond(other, id)).some((row) => open.some((sibling) => sibling.other !== other && beyond(sibling.other, id).some((piece) => row.pieceIds.includes(piece)))))
      const [{ other, entry }] = open.splice(Math.max(0, next), 1)
      if (seen.has(other)) continue
      const under = build(other, false)
      const covered = coveredBy(under)
      sew(ownRows().filter((row) => covered.includes(row)))
      if (!isTried) {
        isTried = true
        prior = [...prior, add('join', 'dry-fit', say('Lay the pieces on each other without glue, and check that they line up'), { needs: prior, pieceIds: pieces.filter(({ id: piece }) => !isHelper(piece)).map((piece) => piece.id) })]
      }
      const step = `glue:${entry.pieceId}|${entry.ontoPieceId}`
      const strips = sewnEdgesOf(entry.pieceId, study, false, entry.ontoPieceId)
      const isTurnedOver = document.faceJoins.find(({ id: join }) => join === entry.id)?.faceDown === true
      add('join', step, say('Glue {piece} onto {onto}', { piece: nameOf(entry.pieceId), onto: nameOf(entry.ontoPieceId) }), {
        needs: prior, pieceIds: [entry.pieceId, entry.ontoPieceId], lines: strips, holeIds: strips.length > 0 ? [] : sewing.filter(({ pieceIds }) => pieceIds.includes(entry.pieceId) && pieceIds.includes(entry.ontoPieceId)).flatMap((row) => row.holeIds), glue: { lyingId: entry.id, pieceId: entry.pieceId, ontoPieceId: entry.ontoPieceId },
        does: { joins: lying.filter((one) => [one.pieceId, one.ontoPieceId].sort().join('|') === [entry.pieceId, entry.ontoPieceId].sort().join('|')).map((one) => one.id) },
        details: [
          say(entry.side === 'back' ? 'It goes on the back of {onto}' : 'It goes on the good side of {onto}', { onto: nameOf(entry.ontoPieceId) }),
          ...(isTurnedOver ? [say('Lay it with its good side down')] : []),
          // The back is rough as it is; glue only peels off the smooth side.
          ...(entry.side === 'front' || isTurnedOver ? [say('Roughen the good side where the glue goes, a strip {width} mm wide along the edges that are sewn', { width: tidy(Math.max(5, (entry.walls[0]?.insetMm ?? 3) + 2)) })] : []),
          ...(!holesGlued && stitched.some((piece) => piece.id === entry.pieceId) ? [say('Line up the stitch holes with a needle at each end')] : []),
          say('Press it down, clamp it, and let the glue dry'),
        ],
      })
      allGlued.push(step)
      for (const piece of [...together, ...under]) glued.set(piece, [...(glued.get(piece) ?? []), step])
      together.push(...under)
    }
    // Once this is glued to the next piece a needle would go through that one too.
    if (!isBottom) sew(ownRows())
    return together
  }
  const trees = [...outlines].map(({ piece }) => piece.id).filter((id) => !isHelper(id)).sort((a, b) => areaOf(b, study) - areaOf(a, study))
  for (const id of trees) {
    if (seen.has(id)) continue
    const together = build(id, true)
    const trimmed = trimmedLater.filter(({ pieceId }) => together.includes(pieceId))
    if (!isTrimmed && trimmed.length > 0) {
      isTrimmed = trimmedLater.every(({ pieceId }) => seen.has(pieceId))
      const sizes = [...new Set(trimmed.map(({ radiusMm }) => tidy(radiusMm)))]
      add('join', `trim:${id}`, say('Trim the corners to {size} mm through all the layers', { size: sizes.join(' / ') }), { needs: allGlued, pieceIds: trimmed.map(({ pieceId }) => pieceId), lines: trimmed.map(({ pieceId, points }) => ({ pieceId, points })), details: [say('Sand the joined edges level at the same time')] })
    }
    sew(waiting.filter((row) => row.pieceIds.every((piece) => together.includes(piece))))
  }
  sew([...waiting])
  setting('join', true, allGlued)

  // Finish.
  const late = runs.filter(({ isEarly }) => !isEarly)
  if (edges.length === 0) add('finish', 'edges', say('Finish the edges'), { needs: allGlued, pieceIds: late.map(({ pieceId }) => pieceId), lines: late, details: [say('Sand the layers level, take the sharp corners off, and sand again with finer paper')] })
  for (const { key, finish } of edges) {
    const set = late.filter(({ pieceId }) => edgeKey(finishOf(pieceId)) === key)
    if (set.length === 0) continue
    add('finish', `edges:${key}`, edgeSaid(finish), { needs: allGlued, pieceIds: set.map(({ pieceId }) => pieceId), lines: set.map(({ pieceId, points }) => ({ pieceId, points })), details: [say('Sand the layers level, take the sharp corners off, and sand again with finer paper')] })
  }
  if (lying.length > 0) add('finish', 'open-pockets', say('Open the pockets with a bone folder'), { needs: allGlued, pieceIds: lying.map(({ pieceId }) => pieceId) })
  if (foldLines.length > 0) add('finish', 'fold', say('Fold it shut and press the folds'), { pieceIds: pieces.filter(({ id }) => !isHelper(id)).map(({ id }) => id), does: { closes: true }, details: [say('Leave it under a weight overnight')] })
  return steps
}

const HOLED: HardwareKind[] = ['snap', 'rivet', 'buckle', 'custom']
const middleOf = ({ start, end }: { start: Point; end: Point }) => ({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 })
/** What goes wrong with magnets, said before it does. */
function magnetDetails(markers: readonly HardwareMarker[]): Detail[] {
  const magnets = markers.filter(({ kind }) => kind === 'magnet')
  if (magnets.length === 0) return []
  const prongs = magnets.find((marker) => marker.prongs)?.prongs
  return [
    ...(prongs ? [
      say('Press the prongs into the leather to mark them, and cut a slit at each mark, about {apart} mm apart', { apart: tidy(prongs.apartMm) }),
      say('Put the washer and a scrap of firm leather behind, and fold the prongs down flat over them'),
    ] : [
      say('Let the two halves find each other first, and mark the sides that pull'),
      magnets.some(({ sleeve }) => sleeve) ? say('Sew round the sleeve, and keep the needle clear of the magnet') : say('Roughen the leather and the magnet where they are glued, and keep steel tools away until the glue holds'),
    ]),
  ]
}

const coveredMagnet = ({ markerIds }: Spot, pieces: readonly PatternPiece[]) => pieces.some(({ goesWith }) => goesWith?.as === 'cover' && goesWith.markerIds.some((id) => markerIds.includes(id)))
const outlineOf = (id: string, { outlines }: PatternStudy) => outlines.find(({ piece }) => piece.id === id)
const areaOf = (id: string, study: PatternStudy) => Math.abs(outlineOf(id, study)?.chain.area ?? 0)
export const ringOf = (id: string, study: PatternStudy): Point[] => { const polygon = outlineOf(id, study)?.chain.polygon ?? []; return polygon.length > 0 ? [...polygon, polygon[0]] : [] }

/** How wide an opening is when it is round, or null. */
function roundAcross(points: readonly Point[]): number | null {
  if (points.length < 10) return null
  const center = { x: 0, y: 0 }
  const [x, y] = [points.map((point) => point.x), points.map((point) => point.y)]
  center.x = (Math.min(...x) + Math.max(...x)) / 2
  center.y = (Math.min(...y) + Math.max(...y)) / 2
  const radii = points.map((point) => distance(point, center))
  const [low, high] = [Math.min(...radii), Math.max(...radii)]
  return high > 0 && (high - low) / high < 0.03 ? Math.round((low + high) * 10) / 10 : null
}

type Corner = { pieceId: string; radiusMm: number; points: Point[] }
function cornersOf({ id }: PatternPiece, study: PatternStudy, shapeById: ReadonlyMap<string, Shape>): Corner[] {
  const chain = outlineOf(id, study)?.chain
  if (!chain) return []
  return chain.shapeIds.flatMap((shapeId) => {
    const shape = shapeById.get(shapeId)
    const segment = chain.segments.find((entry) => entry.shapeId === shapeId)
    const arc = !shape || !segment ? null : shape.type === 'arc' ? circleThrough(shape.start, shape.mid, shape.end)
      : shape.type === 'ellipse' && Math.abs(shape.radiusX - shape.radiusY) < 0.01 && Math.abs(shape.sweepDeg) < 200 ? { radius: shape.radiusX, center: shape.center }
      : shape.type === 'cubic' ? roundCurve(shape) : null
    if (!arc || !segment || arc.radius > LARGEST_CORNER_MM) return []
    const count = (segment.endIndex - segment.startIndex + chain.polygon.length) % chain.polygon.length
    const points = Array.from({ length: count + 1 }, (_, step) => chain.polygon[(segment.startIndex + step) % chain.polygon.length])
    // Round outwards only: into the piece it is a notch.
    return contains(chain.polygon, middleOf({ start: points[0], end: points[points.length - 1] })) ? [{ pieceId: id, radiusMm: arc.radius, points }] : []
  })
}

/** Drawing programs and PDFs write a round corner as a curve that is almost an arc. */
function roundCurve({ start, control1, control2, end }: Extract<Shape, { type: 'cubic' }>) {
  const at = (t: number) => {
    const of = (key: 'x' | 'y') => (1 - t) ** 3 * start[key] + 3 * (1 - t) ** 2 * t * control1[key] + 3 * (1 - t) * t * t * control2[key] + t ** 3 * end[key]
    return { x: of('x'), y: of('y') }
  }
  const circle = circleThrough(start, at(0.5), end)
  if (!circle || [0.15, 0.3, 0.7, 0.85].some((t) => Math.abs(distance(circle.center, at(t)) - circle.radius) > circle.radius * 0.01)) return null
  // They are never written quite to the round millimetre they were drawn with.
  return { ...circle, radius: Math.abs(circle.radius - Math.round(circle.radius * 2) / 2) < 0.1 ? Math.round(circle.radius * 2) / 2 : circle.radius }
}

function circleThrough(a: Point, b: Point, c: Point) {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < 1e-9) return null
  const [a2, b2, c2] = [a, b, c].map(({ x, y }) => x * x + y * y)
  const center = { x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d, y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d }
  return { center, radius: distance(center, a) }
}

/** Sharp corners that go into the piece, where leather tears on. */
function insideCorners(id: string, study: PatternStudy): Point[] {
  const chain = outlineOf(id, study)?.chain
  if (!chain) return []
  const { polygon } = chain
  const area = polygon.reduce((sum, point, index) => { const next = polygon[(index + 1) % polygon.length]; return sum + point.x * next.y - next.x * point.y }, 0)
  return polygon.filter((point, index) => {
    const [before, after] = [polygon[(index + polygon.length - 1) % polygon.length], polygon[(index + 1) % polygon.length]]
    const [ax, ay, bx, by] = [point.x - before.x, point.y - before.y, after.x - point.x, after.y - point.y]
    const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * Math.sign(area)
    return turn < -Math.PI / 6 && Math.min(Math.hypot(ax, ay), Math.hypot(bx, by)) > 1
  })
}

/** The edges a piece is sewn along, as it is drawn: those lying in the walls of a pocket. */
function sewnEdgesOf(id: string, study: PatternStudy, alsoUnder: boolean, ontoPieceId?: string): PieceLine[] {
  const placing = study.placed.get(id)?.placing
  if (!placing) return []
  const walls = study.lying.filter((entry) => (entry.pieceId === id || (alsoUnder && entry.ontoPieceId === id)) && (!ontoPieceId || entry.ontoPieceId === ontoPieceId)).flatMap((entry) => {
    const onRoot = study.placed.get(entry.ontoPieceId)?.placing
    return onRoot ? entry.walls.map(({ points }) => points.map(onRoot)) : []
  })
  return alongRing(id, study, (at) => walls.some((wall) => distanceToPolyline(placing(at), wall) <= 1.5 + 3)).filter(({ is }) => is).map(({ points }) => ({ pieceId: id, points }))
}

type EdgeRun = PieceLine & { isEarly: boolean }
/** The edges of a piece: those that meet another edge or stay in reach, and those that have to be finished before it is sewn on. */
function edgeRuns({ id }: PatternPiece, study: PatternStudy): EdgeRun[] {
  const spot = study.placed.get(id)
  const others = !spot ? [] : [...study.placed].filter(([other, { root }]) => other !== id && root === spot.root && outlineOf(other, study)?.piece.goesWith === undefined)
    .map(([other, { placing }]) => ringOf(other, study).map(placing))
  const isEarly = (at: Point) => spot !== undefined && spot.root !== id && !others.some((ring) => distanceToPolyline(spot.placing(at), ring) <= ONE_EDGE_MM)
  return [
    ...alongRing(id, study, isEarly).map(({ is, points }) => ({ pieceId: id, points, isEarly: is })),
    ...(study.contents.get(id)?.cutOuts ?? []).map(({ chain: { polygon } }) => ({ pieceId: id, points: [...polygon, polygon[0]], isEarly: true })),
  ]
}

/** The outline of a piece in runs for which something is so, and is not so. */
function alongRing(id: string, study: PatternStudy, test: (at: Point) => boolean): Array<{ is: boolean; points: Point[] }> {
  const ring = ringOf(id, study)
  const runs: Array<{ is: boolean; points: Point[] }> = []
  for (let index = 1; index < ring.length; index += 1) {
    const [from, to] = [ring[index - 1], ring[index]]
    const length = distance(from, to)
    if (length < 1e-6) continue
    const count = Math.max(1, Math.round(length / STEP_MM))
    const at = (share: number) => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share })
    for (let step = 0; step < count; step += 1) {
      const is = test(at((step + 0.5) / count))
      const last = runs[runs.length - 1]
      const end = at((step + 1) / count)
      if (last?.is !== is) runs.push({ is, points: [at(step / count), end] })
      else if (step === 0) last.points.push(end)
      else last.points[last.points.length - 1] = end
    }
  }
  // Round the ring the first and the last are one.
  if (runs.length > 1 && runs[0].is === runs[runs.length - 1].is) {
    const last = runs.pop()!
    runs[0] = { is: runs[0].is, points: [...last.points, ...runs[0].points.slice(1)] }
  }
  return runs.filter(({ points }) => runs.length === 1 || points.slice(1).reduce((sum, point, index) => sum + distance(point, points[index]), 0) >= SHORTEST_EDGE_MM)
}

/** The steps the way they were put, with what was written about them. */
function arranged(steps: MakingStep[], plan: MakingPlan | undefined): MakingStep[] {
  const own = (plan?.own ?? []).map(({ id, text }): MakingStep => ({ id, stage: 'join', said: say('{text}', { text }), details: [], parts: { pieceIds: [], lines: [], holeIds: [], markerIds: [], foldIds: [] }, does: {}, needs: [], isOwn: true }))
  const known = new Map([...steps, ...own].map((step) => [step.id, step]))
  const order = (plan?.order ?? []).filter((id) => known.has(id))
  const listed = new Set(order)
  // What the drawing gained since comes after the step it follows in the usual order.
  let before: string | null = null
  for (const { id } of steps) {
    if (order.length > 0 && !listed.has(id)) order.splice(before === null ? 0 : order.indexOf(before) + 1, 0, id)
    before = id
  }
  const ids = order.length > 0 ? [...order, ...own.map(({ id }) => id).filter((id) => !listed.has(id))] : [...known.keys()]
  const place = new Map(ids.map((id, index) => [id, index]))
  return ids.map((id, index) => {
    const step = known.get(id)!
    const late = step.needs.find((need) => (place.get(need) ?? -1) > index && !plan?.changes?.[need]?.isHidden)
    // A step of one's own belongs to whatever it stands behind.
    const stage = step.isOwn ? ids.slice(0, index).reverse().map((other) => known.get(other)!).find(({ isOwn }) => !isOwn)?.stage ?? 'cut' : step.stage
    return { ...step, stage, ...plan?.changes?.[id], ...(late ? { tooEarlyFor: late } : {}) }
  })
}

/** What stands after a number of steps: which pieces hold together, what is punched, sewn and set. */
export function standingAfter(steps: readonly MakingStep[], count: number) {
  const done = steps.slice(0, count).filter(({ isHidden }) => !isHidden)
  const all = (part: 'joins' | 'punches' | 'sews' | 'sets' | 'turns') => new Set(done.flatMap(({ does }) => does[part] ?? []))
  return { joins: all('joins'), punches: all('punches'), sews: all('sews'), sets: all('sets'), turns: all('turns'), isCut: done.some(({ does }) => does.cuts), isShut: done[done.length - 1]?.does.closes === true }
}
export type Standing = ReturnType<typeof standingAfter>

/** Pieces that hang together once these steps are done. */
export function bodiesAfter(steps: readonly MakingStep[], pieceIds: readonly string[]) {
  const top = new Map(pieceIds.map((id) => [id, id]))
  const find = (id: string): string => { const above = top.get(id) ?? id; return above === id ? id : find(above) }
  for (const { glue, does, parts } of steps) {
    const joined = glue ? [glue.pieceId, glue.ontoPieceId] : does.sews ? parts.pieceIds : []
    joined.slice(1).forEach((id) => top.set(find(id), find(joined[0])))
  }
  return (ids: readonly string[]) => { const roots = new Set(ids.map(find)); return pieceIds.filter((id) => roots.has(find(id))) }
}
