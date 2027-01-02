import { ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Shape, Vector2, Vector3 } from 'three'
import { sampleShapePoints } from '../cad/cad-geometry'
import type { DocFile } from '../cad/cad-types'
import { noteId, pocketItem } from '../fit/pocket-items'
import { backSlip, boxFit, patternLayout, walletDimensions } from './pattern-layout'
import type { walletAssembly } from './preview-assembly'
import type { WalletSpec } from './spec'

export type InsertView = 'empty' | 'wallet' | 'pouch' | 'page' | 'id'
type Example = {
  on: string; x: number; y: number; h: number; width: number; length: number; thickness: number
  kind: 'card' | 'slip' | 'coin'; color: string
}
type Seat = { x: number[]; y: number[]; lift: (x: number, y: number) => number }
export type Seats = { byPiece: Map<string, Seat>; paper?: Seat }

// The shoulder ramps back down to the stitch line on each closed side.
function seat(x: number[], y: number[], lift: number): Seat {
  function range(at: number, [a, b, c, d]: number[]) {
    return Math.max(0, Math.min(1, (at - a) / (b - a), (d - at) / (d - c)))
  }
  return { x, y, lift: (u, v) => range(u, x) * range(v, y) * lift }
}

/** Unbranded size references. Only the inspected compartment is illustrated. */
export function samplePlan(doc: DocFile, spec: WalletSpec, view: InsertView) {
  const { widthMm: width, seamInsetMm: s, thicknessMm: t } = spec
  const d = walletDimensions(spec)
  const layout = patternLayout(spec)
  // Use the actual punch runs. A change in the draft's stops must move
  // the presented items as well as the stitched part beneath them.
  function seamBounds(id: string) {
    const join = doc.faceJoins?.find((join) => join.id === id)
    if (!join || join.kind !== 'sewn') return
    const p = layout[join.pieceId]
    const ids = new Set(join.lines.map((line) => line.shapeId))
    const points = doc.objects.filter((shape) => ids.has(shape.id)).flatMap((shape) => sampleShapePoints(shape, 48))
    if (!points.length) return
    const xs = points.map(({ x }) => p.u + (p.mirrorX ? p.width - x + p.x : x - p.x))
    const ys = points.map(({ y }) => p.v + y - p.y)
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
  }
  const seats: Seats = { byPiece: new Map() }
  const examples: Example[] = []
  const { longMm: w, shortMm: h, thicknessMm: gauge } = pocketItem('card')!
  const card = { kind: 'card' as const, width: w, length: h, thickness: gauge }
  const middle = width / 2
  const right = spec.hand === 'right'

  // The wrap gives a little under the note while the turning leaves stay
  // straight. Keep the bound edge and the stop seams in their sewn positions.
  function paperSpace(thickness: number, along: number[], cards = 0) {
    const hinge = d.pageHingeX
    const across = right ? [hinge, hinge + 2.2, width + 1, width + 2] : [-2, -1, hinge - 2.2, hinge]
    const space = thickness + 0.82 + cards
    seats.paper = seat(across, along, -space)
    return (t + space) / 2
  }

  if (view === 'wallet' && spec.design === 'trifold') {
    const left = middle - w / 2
    for (const rear of [false, true]) {
      const id = rear ? 'transit' : 'card-slip'
      const stops = seamBounds(rear ? 'transit-seam' : 'card-seam')
      if (!stops || left < stops.left + 0.6 || width - left > stops.right - 0.6) continue
      // Stop the lift above the rounded corners of the stitch runs.
      const floor = stops.bottom - 1
      if (floor - h - 1 < (rear ? d.centerY : d.leafY)) continue
      const sign = rear ? -1 : 1
      examples.push({
        ...card, color: rear ? '#287d9f' : '#d7bd8d', x: middle, y: floor - 1 - h / 2,
        on: rear ? 'shell' : 'bill-liner', h: sign * (t / 2 + gauge / 2 + 0.055),
      })
      seats.byPiece.set(id, seat([stops.left, left, width - left, stops.right], [-2, -1, floor - 1, floor], sign * (gauge + 0.12)))
    }
    const note = pocketItem(noteId('Blank slip', 154, 68))!
    const end = (seamBounds('bill-base')?.bottom ?? 0) - 1
    if (end - note.longMm >= layout['bill-liner'].v) {
      examples.push({
        kind: 'slip', color: '#d5dcc8', width: note.shortMm, length: note.longMm, thickness: note.thicknessMm,
        on: 'shell', x: right ? width + 3.5 - note.shortMm / 2 : note.shortMm / 2 - 3.5,
        h: paperSpace(note.thicknessMm, [-2, -1, end, end + 1]), y: end - note.longMm / 2,
      })
    }
  } else if (view === 'page' && spec.design === 'book') {
    const note = pocketItem('jpy-10000')!
    const packed = (gauge + 0.08) * 2
    // Between the stud band on the flap and the row along the foot.
    const top = d.bandMm + 0.6
    const bottom = d.openMm - 1 - s - 0.6
    if (bottom - top >= note.longMm) {
      const start = (top + bottom - note.longMm) / 2
      examples.push({
        kind: 'slip', color: '#d9bf92', width: note.shortMm, length: note.longMm, thickness: note.thicknessMm,
        on: 'lining', x: right ? width - 4 - note.shortMm / 2 : 4 + note.shortMm / 2,
        h: paperSpace(note.thicknessMm, [top - 0.6, start, start + note.longMm, bottom + 0.6], packed), y: (top + bottom) / 2,
      })
    }
    const band = seamBounds('band-seam')
    if (!band) return { examples, seats, layout }
    const hinge = d.pageHingeX
    const side = right ? 1 : -1
    const center = (band.top + band.bottom) / 2
    const inner = hinge + side * 1.1
    if (band.bottom - band.top >= h + 1.2) {
      for (let i = 0; i < 2; i++) {
        examples.push({
          ...card, on: 'page', color: i ? '#dfd0af' : '#abc8c8', y: center,
          x: inner + side * (w / 2 + (1 - i) * 3), h: -(t / 2 + (gauge + 0.06) * (0.5 + i)),
        })
      }
      const across = right ? [hinge, inner, width + 1, width + 2] : [-2, -1, inner, hinge]
      seats.byPiece.set('page-pocket', seat(across, [band.top, center - h / 2, center + h / 2, band.bottom], -packed))
    }
    // A ticket or transit card, drawn a little way out past the tab on the back.
    const slip = backSlip(spec)
    const stop = slip.topY + slip.heightMm - s
    if (stop - slip.topY >= h + 0.6) {
      examples.push({
        ...card, on: 'back-slip', color: '#8fb0bb', y: stop - 0.6 - h / 2,
        x: (right ? width : 0) + side * (11 - w / 2), h: t / 2 + gauge / 2 + 0.05,
      })
      const opened = seat(right ? [hinge, hinge + 2, width + 20, width + 21] : [-21, -20, hinge - 2, hinge],
        [slip.topY - 6, slip.topY, stop - 0.6, stop], -(gauge + 0.1))
      seats.byPiece.set('back-slip', opened)
      seats.byPiece.set('shell', opened)
    }
  } else if (view === 'pouch' && spec.design === 'trifold') {
    const { insert, clears } = boxFit(spec)
    if (clears) examples.push({
      on: 'pouch-front', kind: 'card', x: middle, y: d.pouchMouthY + insert.heightMm / 2 - 10,
      color: '#e1d9c5', width: insert.widthMm, length: insert.heightMm, thickness: insert.thicknessMm,
      h: -(t / 2 + insert.thicknessMm / 2 + 0.08),
    })
  } else if (view === 'id' && spec.design === 'book') {
    const slot = seamBounds('id-seam')
    const left = middle - w / 2
    if (slot && left >= slot.left + 0.6 && width - left <= slot.right - 0.6 && slot.bottom - d.pouchMouthY >= h + 0.6) {
      // Keep the rear lining against its rails. Ease the face out for a
      // partially withdrawn ID and return it to the three sewn edges.
      const bottom = d.pouchMouthY + h - 12
      examples.push({
        ...card, color: '#c1d8df', on: 'id-lining', x: middle, y: bottom - h / 2,
        h: -(t / 2 + gauge / 2 + 0.06),
      })
      seats.byPiece.set('pouch-front', seat([slot.left, left, width - left, slot.right],
        [-2, -1, bottom, slot.bottom], gauge + 0.12))
    }
  } else if (view === 'pouch' && spec.design === 'book') {
    for (const [side, id] of [[-1, 'jpy-coin-100'], [1, 'jpy-coin-500']] as const) {
      const coin = pocketItem(id)!
      const y = d.pouchMouthY + 4
      const available = spec.gussetMm * (d.pouchFloorY - y - coin.longMm / 2) / (d.pouchFloorY - d.pouchMouthY)
      if (available < coin.thicknessMm + 0.2) continue
      examples.push({
        on: 'pouch-back', kind: 'coin', x: middle + side * 13.5, y, color: coin.color,
        width: coin.longMm, length: coin.shortMm, thickness: coin.thicknessMm, h: (t + coin.thicknessMm) / 2 + 0.1,
      })
    }
  }
  return { examples, seats, layout }
}

function shape({ width, length, thickness, kind }: Example) {
  const a = width / 2
  const b = length / 2
  if (kind === 'coin') {
    const rim = [[0, 0], [0.97, 0], [1, 0.08], [1, 0.89], [0.98, 1], [0.92, 1], [0.88, 0.86], [0, 0.86]]
    return new LatheGeometry(rim.map(([r, h]) => new Vector2(r * a, (h - 0.5) * thickness)), 48)
  }
  const r = kind === 'slip' ? 0.2 : 3.18
  const s = new Shape()
  s.moveTo(-a + r, -b)
  s.lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r)
  s.lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b)
  s.lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r)
  s.lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b)
  return new ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false, curveSegments: 6 })
    .translate(0, 0, -thickness / 2).rotateX(-Math.PI / 2)
}

export function walletInserts(doc: DocFile, spec: WalletSpec, view: InsertView) {
  const { seats, layout, examples } = samplePlan(doc, spec, view)
  const group = new Group()
  const pieces = examples.map((example) => {
    const { kind, color } = example
    const metal = kind === 'coin'
    const mesh = new Mesh(shape(example), new MeshStandardMaterial({
      color, roughness: metal ? 0.32 : 0.61, metalness: metal ? 0.74 : 0,
    }))
    mesh.name = 'Example ' + kind
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return { mesh, example }
  })
  return {
    seats, group,
    place(assembly: ReturnType<typeof walletAssembly>) {
      for (const { mesh, example } of pieces) {
        const { on, h } = example
        const p = layout[on]
        const x = p.x + example.x - p.u
        const y = p.y + example.y - p.v
        const { project } = assembly.part(on)
        const origin = project(x, h, y, mesh.position)
        const along = project(x + 1, h, y, new Vector3()).sub(origin).normalize()
        const up = project(x, h + 1, y, new Vector3()).sub(origin).normalize()
        mesh.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(along, up, new Vector3().crossVectors(along, up)))
      }
    },
    dispose() {
      for (const { mesh } of pieces) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    },
  }
}
