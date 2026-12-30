/**
 * The tools a pattern takes, worked out from its steps, in the sizes it is drawn in. A
 * step that is left out takes its tools with it. Nothing is listed that no step uses.
 */

import { useSyncExternalStore } from 'react'
import { say, tidy, type CuttingList, type CuttingListDocument, type Said } from './cutting-list'
import { edgeColor } from './edge-finish'
import { safeLocalStorageGet, safeLocalStorageSet } from './safe-storage'
import { needleFor } from './thread-size'

/** `key` stays the same for the same tool in the same size, whatever the pattern. */
export type Tool = { key: string; said: Said; /** It is used up. */ isSupply?: boolean; /** Goes easier with it, and can be done without. */ isExtra?: boolean }

const sizesOf = (values: readonly number[]) => [...new Set(values.map(tidy))].sort((a, b) => Number(a) - Number(b))
/** What two layers are pierced, stitched and hammered with goes by the distance between the holes. */
const SLITS = 'slit'

export function toolsFor({ steps, study, sewing, thread }: Pick<CuttingList, 'steps' | 'study' | 'sewing' | 'thread'>, { stitchHoles, hardwareMarkers, patternPieces, making }: CuttingListDocument): Tool[] {
  const doing = steps.filter(({ isHidden }) => !isHidden)
  const kinds = new Set(doing.map(({ id }) => id.split(':')[0]))
  const uses = (...any: string[]) => any.some((kind) => kinds.has(kind))
  const tools: Tool[] = []
  const add = (text: string, values: Record<string, string> = {}, as: Pick<Tool, 'isExtra' | 'isSupply'> = {}) => {
    const key = text.replace(/\{(\w+)\}/g, (_, name: string) => values[name])
    if (!tools.some((tool) => tool.key === key)) tools.push({ key, said: say(text, values), ...as })
  }
  const supply = (text: string) => add(text, {}, { isSupply: true })
  const saidIn = (kind: string) => doing.filter(({ id }) => id.startsWith(`${kind}:`)).map(({ said }) => said.values)

  if (uses('cut')) {
    add('Sharp knife')
    add('Steel ruler')
    add('Cutting mat')
    add('Awl')
    const radii = doing.flatMap(({ details }) => details.filter(({ text }) => text.startsWith('Round the corners')).map(({ values }) => Number(values.size)))
      .concat(saidIn('trim').flatMap(({ size }) => String(size).split(' / ').map(Number)))
    for (const size of sizesOf(radii.filter(Number.isFinite))) add('Corner template or punch, {size} mm radius', { size })
  }
  const punches = [...saidIn('window').map(({ size }) => Number(size)), ...(uses('fitting-holes') ? hardwareMarkers.filter(({ id }) => doing.some((step) => step.id === 'fitting-holes' && step.parts.markerIds.includes(id))).map(({ holeDiameterMm }) => holeDiameterMm) : [])]
  for (const size of sizesOf(punches)) add('Round punch, {size} mm', { size })
  if (uses('stitch-holes', 'pierce')) {
    const isSlit = stitchHoles.length > 0 && stitchHoles.filter(({ holeType }) => holeType === SLITS).length > stitchHoles.length / 2
    for (const size of sizesOf(sewing.map(({ pitchMm }) => Math.round(pitchMm * 2) / 2))) add(isSlit ? 'Pricking irons, {size} mm apart' : 'Round stitching punches, {size} mm apart', { size })
  }
  if (punches.length > 0 || uses('stitch-holes', 'pierce', 'stamp', 'set')) {
    add('Mallet')
    add('Punching board')
  }
  if (uses('pierce')) add('Divider for the stitch line')
  if (uses('skive', 'cover')) add('Skiving knife')
  if (uses('crease', 'open-pockets', 'cover', 'fold')) add('Bone folder')
  if (uses('stamp')) add('Letter stamps')
  for (const { fitting } of saidIn('set')) for (const label of [fitting].flat()) {
    const kind = hardwareMarkers.find((marker) => label.startsWith(marker.label))?.kind
    if (kind === 'snap' || kind === 'rivet') add('Setter for: {fitting}', { fitting: label })
    if (kind === 'clasp') add('Small pliers to bend the prongs')
    if (hardwareMarkers.some((marker) => marker.prongs && label.includes(marker.label))) add('Small pliers to bend the prongs')
    if (kind === 'magnet' || hardwareMarkers.some((marker) => marker.kind === 'magnet' && !marker.prongs && label.includes(marker.label))) supply('Contact glue for magnets')
  }
  if (uses('glue', 'wrapper', 'filler', 'cover', 'plate', 'line')) {
    supply('Leather glue')
    add('Clamps or binder clips')
    if (doing.some(({ details }) => details.some(({ text }) => text.startsWith('Roughen')))) supply('Coarse sandpaper to roughen the leather')
  }
  if (uses('sew')) {
    add('Two blunt needles, John James {size}', { size: needleFor(thread?.sizeMm ?? 0.6) })
    add('Thread scissors')
    if ((making?.threadEnds ?? 'melted') === 'melted') add('Lighter')
    add('Smooth hammer')
    add('Stitching clamp', {}, { isExtra: true })
  }
  if (uses('edges', 'early-edges')) {
    add('Edge beveller')
    supply('Fine sandpaper')
    const finishes = patternPieces.filter(({ id, edgeFinish }) => edgeFinish?.enabled && study.outlines.some(({ piece }) => piece.id === id)).map(({ edgeFinish }) => edgeFinish!)
    if (finishes.some(({ style }) => style === 'paint')) supply('Edge paint')
    if (finishes.length === 0 || finishes.some(({ style }) => style !== 'paint')) add('Wooden edge burnisher')
    if (finishes.some(({ style }) => style !== 'paint') || finishes.length === 0) supply('Water or burnishing gum')
    if (finishes.some((finish) => finish.style !== 'paint' && edgeColor(finish))) supply('Edge dye')
    if (finishes.some(({ sealer }) => sealer === 'wax')) supply('Wax for the edges')
    if (finishes.some(({ sealer }) => sealer === 'acrylic')) supply('Clear acrylic finish')
  }
  return tools
}

// Which of them there are already. Kept on this computer, for every pattern alike.
const KEPT_AS = 'leathercad-own-tools'
const MOST = 500
const listeners = new Set<() => void>()
let owned: ReadonlySet<string> | null = null

function read(): ReadonlySet<string> {
  try {
    const kept: unknown = JSON.parse(safeLocalStorageGet(KEPT_AS) ?? '[]')
    return new Set((Array.isArray(kept) ? kept : []).filter((key): key is string => typeof key === 'string').slice(0, MOST))
  } catch {
    return new Set()
  }
}
export const ownTools = () => (owned ??= read())

export function setOwnTool(key: string, isThere: boolean) {
  const next = new Set(ownTools())
  if (isThere) next.add(key)
  else next.delete(key)
  owned = next
  safeLocalStorageSet(KEPT_AS, JSON.stringify([...next]))
  for (const listener of listeners) listener()
}

export const useOwnTools = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener) } }, ownTools)
