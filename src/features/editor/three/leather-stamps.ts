import { CanvasTexture, Float32BufferAttribute, Mesh, MeshStandardMaterial, SRGBColorSpace, BufferGeometry, type Material } from 'three'
import { pointInPolygon } from '@atelier/geometry'
import type { LineType, Point, Shape, TextShape } from '../cad/cad-types'
import { stampedTexts } from '../ops/stamped-text'
import { normalizeTextShape, sampleTextShapePoints, textLinePitchMm, textRuns, withGenericFontFallback } from '../ops/text-shape-ops'
import { fitSkin, polygonSize, type LeatherBody, type LeatherSkin } from './leather-skins'

/** Letters pressed into one piece, as a picture to lay on its front. */
export type LeatherStamp = { material: MeshStandardMaterial; box: LeatherSkin['box'] }

export const STAMP_MESH_NAME = 'leather-stamp'

const MAX_TEXTURE_PX = 2048
const MAX_PX_PER_MM = 24
/** How deep the letters look: the width of the shade and the light on their rims, against the height of the letters. */
const RIM = 0.04

const middleOf = (points: Point[]) => {
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)]
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
}

/** Which letters are in which body: those of a pocket are not in the panel behind it. */
export function textsByBody(texts: readonly TextShape[], bodies: readonly LeatherBody[]): Map<string, TextShape[]> {
  const smallestFirst = [...bodies].sort((a, b) => polygonSize(a.polygon) - polygonSize(b.polygon))
  const result = new Map<string, TextShape[]>()
  for (const text of texts) {
    const at = middleOf(sampleTextShapePoints(text))
    const body = smallestFirst.find(({ polygon }) => pointInPolygon(at, polygon))
    if (body) result.set(body.key, [...(result.get(body.key) ?? []), text])
  }
  return result
}

function boxOf(texts: readonly TextShape[]): LeatherStamp['box'] {
  const points = texts.flatMap((text) => {
    const { fontSizeMm, transform } = normalizeTextShape(text)
    // Letters are measured by eye; none may be cut off.
    const lines = transform === 'none' ? text.text.split(/\r?\n/) : ['']
    const room = fontSizeMm * (1 + Math.max(...lines.map(({ length }) => length)) * 0.4) + Math.abs(text.trackingMm ?? 0) * Math.max(...lines.map(({ length }) => length))
      + (lines.length - 1) * textLinePitchMm(text, fontSizeMm)
    return sampleTextShapePoints(text).flatMap(({ x, y }) => [{ x: x - room, y: y - room }, { x: x + room, y: y + room }])
  })
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)]
  const [minX, minY] = [Math.min(...xs), Math.min(...ys)]
  return { minX, minY, width: Math.max(...xs) - minX, height: Math.max(...ys) - minY }
}

const fontOf = (family: string, size: number) => `${size}px ${withGenericFontFallback(family)}`

function writeTexts(texts: readonly TextShape[], box: LeatherStamp['box']) {
  const pxPerMm = Math.min(MAX_PX_PER_MM, MAX_TEXTURE_PX / Math.max(box.width, box.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(box.width * pxPerMm))
  canvas.height = Math.max(1, Math.round(box.height * pxPerMm))
  const context = canvas.getContext('2d')
  if (!context) return null
  const write = (color: string, rim: number) => {
    context.fillStyle = color
    for (const text of texts) {
      const { fontFamily, fontSizeMm, transform, trackingMm = 0 } = normalizeTextShape(text)
      const size = fontSizeMm * pxPerMm
      context.font = fontOf(fontFamily, size)
      if ('letterSpacing' in context) context.letterSpacing = `${trackingMm * pxPerMm}px`
      context.textAlign = transform === 'none' ? 'left' : 'center'
      context.textBaseline = transform === 'none' ? 'alphabetic' : 'middle'
      for (const run of textRuns(text)) {
        context.save()
        // The rim is lit from one side of the drawing, however the letters are turned.
        context.translate((run.x - box.minX) * pxPerMm + rim * size, (run.y - box.minY) * pxPerMm + rim * size)
        context.rotate((run.rotationDeg * Math.PI) / 180)
        run.text.split(/\r?\n/).forEach((line, index) => context.fillText(line, 0, index * textLinePitchMm(text, fontSizeMm) * pxPerMm))
        context.restore()
      }
    }
  }
  write('rgba(255, 240, 220, 0.26)', RIM)
  write('rgba(0, 0, 0, 0.55)', -RIM * 0.6)
  // What is pressed down is one even shade, whatever of the rim lies under it.
  context.globalCompositeOperation = 'destination-out'
  write('#000', 0)
  context.globalCompositeOperation = 'source-over'
  write('rgba(20, 10, 2, 0.62)', 0)
  return canvas
}

/** Letters stamped into the leather, drawn as the drawing has them on the pieces of the model. */
export class LeatherStamps {
  private readonly preserved: Set<Material>
  private readonly onReady: () => void
  private assigned = new Map<string, TextShape[]>()
  private readonly made = new Map<string, { signature: string; stamp: LeatherStamp }>()
  private readonly fonts = new Set<string>()
  private disposed = false

  constructor(preserved: Set<Material>, onReady: () => void) {
    this.preserved = preserved
    this.onReady = onReady
  }

  /** Call before drawing: which pieces there are, and all that is drawn. */
  place(bodies: readonly LeatherBody[], shapes: readonly Shape[], lineTypes: readonly LineType[]) {
    const texts = stampedTexts(shapes, lineTypes)
    this.assigned = texts.length > 0 ? textsByBody(texts, bodies) : new Map<string, TextShape[]>()
    for (const [key, { stamp }] of this.made) {
      if (this.assigned.has(key)) continue
      this.drop(stamp)
      this.made.delete(key)
    }
    for (const { fontFamily } of texts) this.load(fontFamily)
  }

  /** A font that is still on its way is drawn as soon as it is there. */
  private load(family: string) {
    const fonts = typeof document === 'undefined' ? undefined : document.fonts
    const font = fontOf(family, 16)
    if (!fonts || this.fonts.has(font) || fonts.check(font)) return
    this.fonts.add(font)
    void fonts.load(font).then((found) => {
      if (this.disposed || found.length === 0) return
      for (const { stamp } of this.made.values()) this.drop(stamp)
      this.made.clear()
      this.onReady()
    }, () => {})
  }

  stampFor(key: string): LeatherStamp | null {
    const texts = this.assigned.get(key)
    if (!texts) return null
    const signature = JSON.stringify(texts)
    const cached = this.made.get(key)
    if (cached?.signature === signature) return cached.stamp
    const box = boxOf(texts)
    const canvas = writeTexts(texts, box)
    if (!canvas) return null
    if (cached) this.drop(cached.stamp)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8
    const material = new MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    this.preserved.add(material)
    const stamp = { material, box }
    this.made.set(key, { signature, stamp })
    return stamp
  }

  private drop({ material }: LeatherStamp) {
    this.preserved.delete(material)
    material.map?.dispose()
    material.dispose()
  }

  dispose() {
    this.disposed = true
    for (const { stamp } of this.made.values()) this.drop(stamp)
    this.made.clear()
  }
}

/**
 * The letters as a mesh on leather that is drawn already: its own triangles, where
 * there is something on them. `leather` has the place on the pattern as `uv1`, which
 * also tells its front from its back: only from the front does the pattern read right.
 */
export function stampMesh(leather: BufferGeometry, { material, box }: LeatherStamp): Mesh | null {
  const [position, normal, flat] = ['position', 'normal', 'uv1'].map((name) => leather.getAttribute(name))
  const total = leather.index?.count ?? position.count
  const [positions, normals, places]: number[][] = [[], [], []]
  for (let at = 0; at + 2 < total; at += 3) {
    const corners = [at, at + 1, at + 2].map((corner) => leather.index?.getX(corner) ?? corner)
    const [xs, ys] = [corners.map((corner) => flat.getX(corner)), corners.map((corner) => flat.getY(corner))]
    if (Math.max(...xs) < box.minX || Math.min(...xs) > box.minX + box.width || Math.max(...ys) < box.minY || Math.min(...ys) > box.minY + box.height) continue
    // The pattern has y going down, so what turns left there has less than nothing in it.
    if ((xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0]) >= -1e-9) continue
    for (const corner of corners) {
      positions.push(position.getX(corner), position.getY(corner), position.getZ(corner))
      if (normal) normals.push(normal.getX(corner), normal.getY(corner), normal.getZ(corner))
      places.push(flat.getX(corner), flat.getY(corner))
    }
  }
  if (positions.length === 0) return null
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  if (normal) geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  else geometry.computeVertexNormals()
  geometry.setAttribute('uv1', new Float32BufferAttribute(places, 2))
  fitSkin(geometry, { box })
  const mesh = new Mesh(geometry, material)
  mesh.name = STAMP_MESH_NAME
  // It is pointed at as the leather under it.
  mesh.raycast = () => {}
  return mesh
}
