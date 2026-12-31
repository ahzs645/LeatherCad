import { CanvasTexture, Color, Float32BufferAttribute, MeshStandardMaterial, SRGBColorSpace, type BufferGeometry, type Material } from 'three'
import { pointInPolygon } from '@atelier/geometry'
import type { LeatherImageFill, Point } from '../cad/cad-types'
import type { LeatherCover } from '../ops/leather-cover'

/** A piece of leather in the model, flat on the pattern. Bodies with one key share one skin. */
export type LeatherBody = { key: string; polygon: Point[]; shapeIds: string[] }

type Box = { minX: number; minY: number; width: number; height: number }

export type LeatherSkin = {
  /** The leather, as it lies on the pattern. */
  front: MeshStandardMaterial
  /** The same leather seen from behind: a little darker, so that the sides can be told apart. */
  back: MeshStandardMaterial
  /** Its cut edge. */
  edge: MeshStandardMaterial
  box: Box
}

const MARGIN_MM = 1
const MAX_TEXTURE_PX = 2048
const MAX_PX_PER_MM = 10
/** Leather is painted this far past its cut line, so that the edge does not show what is under it. */
const BLEED_MM = 1
const EDGE_DARKEN = 0.6
const BACK_DARKEN = 0.7

export const polygonSize = (polygon: Point[]) => {
  const xs = polygon.map((point) => point.x)
  const ys = polygon.map((point) => point.y)
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))
}

/**
 * Which covers lie on which body. An outline's leather goes on the piece cut
 * along it. Anything else goes on the smallest piece around it, so that covering
 * part of a pocket leaves the panel behind it alone.
 */
export function coversByBody(covers: readonly LeatherCover[], bodies: readonly LeatherBody[]): Map<string, LeatherCover[]> {
  const result = new Map<string, LeatherCover[]>()
  for (const cover of covers) {
    const own = cover.whole ? bodies.filter((body) => body.shapeIds.some((id) => cover.area.shapeIds.includes(id))) : []
    const around = bodies
      .filter((body) => pointInPolygon(cover.area.at, body.polygon))
      .sort((left, right) => polygonSize(left.polygon) - polygonSize(right.polygon))
      .slice(0, 1)
    for (const key of new Set((own.length > 0 ? own : around).map((body) => body.key))) {
      const list = result.get(key)
      if (list) list.push(cover)
      else result.set(key, [cover])
    }
  }
  return result
}

function boxAround(polygons: Point[][]): Box {
  const xs = polygons.flat().map((point) => point.x)
  const ys = polygons.flat().map((point) => point.y)
  const minX = Math.min(...xs) - MARGIN_MM
  const minY = Math.min(...ys) - MARGIN_MM
  return { minX, minY, width: Math.max(...xs) + MARGIN_MM - minX, height: Math.max(...ys) + MARGIN_MM - minY }
}

/** Places a skin on a mesh, from the pattern coordinates in its second uv channel. */
export function fitSkin(geometry: BufferGeometry, skin: Pick<LeatherSkin, 'box'>) {
  const flat = geometry.getAttribute('uv1')
  const uv = new Float32Array(flat.count * 2)
  for (let index = 0; index < flat.count; index += 1) {
    uv[index * 2] = (flat.getX(index) - skin.box.minX) / skin.box.width
    uv[index * 2 + 1] = 1 - (flat.getY(index) - skin.box.minY) / skin.box.height
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
}

/** The picture's crop at the resolution it is painted at, so that a large photo does not shimmer. */
function tileOf(fill: LeatherImageFill, image: HTMLImageElement, pxPerMm: number) {
  const tile = document.createElement('canvas')
  const { crop } = fill
  // What the browser decoded may not be the size the crop was measured in.
  const sx = image.naturalWidth / fill.bitmapWidth
  const sy = image.naturalHeight / fill.bitmapHeight
  tile.width = Math.max(1, Math.min(MAX_TEXTURE_PX, Math.round(Math.min(crop.width * sx, fill.widthMm * pxPerMm))))
  tile.height = Math.max(1, Math.min(MAX_TEXTURE_PX, Math.round(Math.min(crop.height * sy, fill.heightMm * pxPerMm))))
  const context = tile.getContext('2d')
  if (!context) return null
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, crop.x * sx, crop.y * sy, crop.width * sx, crop.height * sy, 0, 0, tile.width, tile.height)
  return tile
}

function paintOf(context: CanvasRenderingContext2D, fill: LeatherImageFill, image: HTMLImageElement | undefined, pxPerMm: number) {
  if (fill.color) return fill.color
  const tile = image ? tileOf(fill, image, pxPerMm) : null
  const pattern = tile ? context.createPattern(tile, 'repeat') : null
  if (!tile || !pattern) return null
  // The same steps as the pattern the drawing uses.
  pattern.setTransform(
    new DOMMatrix()
      .translate(fill.x + fill.widthMm / 2, fill.y + fill.heightMm / 2)
      .rotate(fill.rotationDeg)
      .scale(fill.flipX ? -1 : 1, fill.flipY ? -1 : 1)
      .translate(-fill.widthMm / 2, -fill.heightMm / 2)
      .scale(fill.widthMm / tile.width, fill.heightMm / tile.height),
  )
  return pattern
}

function paintSkin(covers: LeatherCover[], box: Box, base: string, imageFor: (fill: LeatherImageFill) => HTMLImageElement | undefined) {
  const pxPerMm = Math.min(MAX_PX_PER_MM, MAX_TEXTURE_PX / Math.max(box.width, box.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(box.width * pxPerMm))
  canvas.height = Math.max(1, Math.round(box.height * pxPerMm))
  const context = canvas.getContext('2d')
  if (!context) return null
  context.fillStyle = base
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.scale(canvas.width / box.width, canvas.height / box.height)
  context.translate(-box.minX, -box.minY)
  context.lineWidth = BLEED_MM * 2
  context.lineJoin = 'round'
  for (const { fill, area, whole } of covers) {
    const paint = paintOf(context, fill, imageFor(fill), pxPerMm)
    if (!paint) continue
    context.beginPath()
    area.polygon.forEach((point, index) => (index === 0 ? context.moveTo(point.x, point.y) : context.lineTo(point.x, point.y)))
    context.closePath()
    context.fillStyle = paint
    context.fill()
    if (whole) {
      context.strokeStyle = paint
      context.stroke()
    }
  }
  return canvas
}

function averageColor(canvas: HTMLCanvasElement) {
  const dot = document.createElement('canvas')
  dot.width = 1
  dot.height = 1
  const context = dot.getContext('2d')
  if (!context) return null
  context.imageSmoothingQuality = 'high'
  context.drawImage(canvas, 0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace)
}

const numbers = (polygon: Point[]) => polygon.map((point) => `${point.x.toFixed(3)},${point.y.toFixed(3)}`).join(' ')

/**
 * The leather laid on the pattern, as materials for the pieces of the model.
 *
 * Each covered piece gets one picture of itself, painted as the drawing paints
 * it. That way a piece in two leathers, a turned or repeated picture and a
 * colour all look the same in both views.
 */
export class LeatherSkins {
  private readonly preserved: Set<Material>
  private readonly onReady: () => void
  private covers: readonly LeatherCover[] = []
  private assigned = new Map<string, LeatherCover[]>()
  private bodies: readonly LeatherBody[] = []
  private readonly skins = new Map<string, { signature: string; skin: LeatherSkin }>()
  private readonly images = new Map<string, HTMLImageElement>()
  private disposed = false

  constructor(preserved: Set<Material>, onReady: () => void) {
    this.preserved = preserved
    this.onReady = onReady
  }

  /** True when this changes what the model should show. */
  setCovers(covers: readonly LeatherCover[]) {
    if (covers === this.covers || (covers.length === 0 && this.covers.length === 0)) return false
    this.covers = covers
    const wanted = new Set(covers.flatMap(({ fill }) => (fill.color ? [] : [fill.imageDataUrl])))
    for (const url of this.images.keys()) if (!wanted.has(url)) this.images.delete(url)
    for (const url of wanted) {
      if (this.images.has(url)) continue
      const image = new Image()
      this.images.set(url, image)
      image.onload = () => {
        if (!this.disposed && this.images.get(url) === image) this.onReady()
      }
      image.src = url
    }
    return true
  }

  /** Call before drawing: which pieces there are to put leather on. */
  place(bodies: readonly LeatherBody[]) {
    this.bodies = bodies
    this.assigned = this.covers.length > 0 ? coversByBody(this.covers, bodies) : new Map<string, LeatherCover[]>()
    for (const [key, { skin }] of this.skins) {
      if (this.assigned.has(key)) continue
      this.drop(skin)
      this.skins.delete(key)
    }
  }

  /** The skin of one piece, or null when no leather was laid on it. `source` gives the finish and the colour of the bare parts. */
  skinFor(key: string, source: MeshStandardMaterial): LeatherSkin | null {
    const ready = (fill: LeatherImageFill) => {
      const image = fill.color ? undefined : this.images.get(fill.imageDataUrl)
      return image?.complete && image.naturalWidth > 0 ? image : undefined
    }
    const covers = (this.assigned.get(key) ?? []).filter(({ fill }) => fill.color || ready(fill))
    if (covers.length === 0) return null
    const base = `#${source.color.getHexString()}`
    const box = boxAround(this.bodies.filter((body) => body.key === key).map((body) => body.polygon))
    const signature = JSON.stringify([
      base, source.roughness, source.metalness, source.envMapIntensity, box,
      ...covers.map(({ fill, area, whole }) => [
        fill.color ?? ready(fill)?.src.length, fill.id, fill.x, fill.y, fill.widthMm, fill.heightMm, fill.rotationDeg, fill.flipX, fill.flipY, fill.crop, whole, numbers(area.polygon),
      ]),
    ])
    const cached = this.skins.get(key)
    if (cached?.signature === signature) return cached.skin
    const canvas = paintSkin(covers, box, base, ready)
    if (!canvas) return null
    if (cached) this.drop(cached.skin)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8
    const front = source.clone()
    front.color.set('#ffffff')
    front.map = map
    front.normalMap = null
    front.roughnessMap = null
    const back = front.clone()
    back.color.multiplyScalar(BACK_DARKEN)
    const edge = source.clone()
    edge.map = null
    edge.color.copy(averageColor(canvas) ?? source.color).multiplyScalar(EDGE_DARKEN)
    front.userData.edgeColor = edge.color.getHex()
    const skin = { front, back, edge, box }
    for (const material of [front, back, edge]) this.preserved.add(material)
    this.skins.set(key, { signature, skin })
    return skin
  }

  private drop(skin: LeatherSkin) {
    skin.front.map?.dispose()
    for (const material of [skin.front, skin.back, skin.edge]) {
      this.preserved.delete(material)
      material.dispose()
    }
  }

  dispose() {
    this.disposed = true
    for (const { skin } of this.skins.values()) this.drop(skin)
    this.skins.clear()
    this.images.clear()
  }
}
