/**
 * Materials that outlive a rebuild.
 *
 * three.js compiles one shader program per material *configuration* and
 * refcounts it by the materials using it. A material built fresh inside a
 * rebuild is disposed with the group it went into, and if it was the last one
 * of its configuration it takes the compiled program with it — so the next
 * rebuild links the same program again from source.
 *
 * That is invisible until something rebuilds per input event. Dragging a fold
 * angle on the wallet did: four programs deleted and relinked, eight shaders
 * compiled, every event. Once the fold solve moved off the main thread, this
 * was the largest thing left on it.
 *
 * The fix is only to keep an instance of each configuration alive, and the
 * configuration is what the program is keyed on — not the colour, which is a
 * uniform. Materials are therefore cached by their full parameters, including
 * colour, and the cache is bounded: a seam tinted by a stress score walks
 * through a new colour every frame, and without a bound that walk would be a
 * leak. Anything still in the cache is disposed with the bridge.
 */

import type { PieceCloth } from '../cad/cad-types'
import { CLOTHS } from '../ops/piece-cloth'
import type { PieceLook } from './presentation'
import {
  Color,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  LineBasicMaterial,
  LineDashedMaterial,
  Material,
  MeshStandardMaterial,
  RepeatWrapping,
  type ColorRepresentation,
} from 'three'

/**
 * How many materials stay live. Comfortably more than a rebuild uses at once
 * — eviction disposes, and disposing something the current frame still draws
 * with would cost the recompile this exists to avoid.
 */
const MAX_SHARED_MATERIALS = 64

function hexOf(color: ColorRepresentation) {
  return (color instanceof Color ? color : new Color(color)).getHexString()
}

/** Threads across one repeat of the weave, and how wide that is. */
const [WEAVE_THREADS, WEAVE_MM] = [4, 2]
const PX_PER_THREAD = 8

/** Turns of the strands in one stitch. */
const TWISTS = 3

/** Strands lying aslant round the thread, darker where they meet. */
function twistTexture() {
  const size = 32
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const strand = Math.abs(Math.sin(Math.PI * ((2 * x) / size + y / size)))
    const shade = Math.round(255 * (0.62 + 0.38 * strand ** 0.6))
    pixels.set([shade, shade, shade, 255], (y * size + x) * 4)
  }
  const texture = new DataTexture(pixels, size, size)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(1, TWISTS)
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/** Threads over and under each other: two over and two under for twill, which makes its diagonal ribs. */
function weaveTexture(weave: 'twill' | 'plain', scale: number) {
  const size = WEAVE_THREADS * PX_PER_THREAD
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const [warp, weft] = [Math.floor(x / PX_PER_THREAD), Math.floor(y / PX_PER_THREAD)]
      const isWarpUp = weave === 'twill' ? (warp + weft) % 4 < 2 : (warp + weft) % 2 === 0
      const across = ((isWarpUp ? x : y) % PX_PER_THREAD) / (PX_PER_THREAD - 1)
      const round = Math.sin(Math.PI * across)
      const shade = Math.round((isWarpUp ? 200 : 120) + 55 * round)
      pixels.set([shade, shade, shade, 255], (y * size + x) * 4)
    }
  }
  const texture = new DataTexture(pixels, size, size)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.setScalar(1 / (WEAVE_MM * scale))
  texture.generateMipmaps = true
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

export class SharedMaterials {
  private readonly preserved: Set<Material>
  /** Insertion-ordered, so the front of the map is the least recently used. */
  private readonly cache = new Map<string, Material>()

  private outlinesShown = true

  constructor(preserved: Set<Material>) {
    this.preserved = preserved
  }

  private reuse<TMaterial extends Material>(key: string, create: () => TMaterial): TMaterial {
    const existing = this.cache.get(key)
    if (existing) {
      this.cache.delete(key)
      this.cache.set(key, existing)
      return existing as TMaterial
    }
    const material = create()
    this.cache.set(key, material)
    this.preserved.add(material)
    while (this.cache.size > MAX_SHARED_MATERIALS) {
      const oldest = this.cache.keys().next()
      if (oldest.done) break
      const evicted = this.cache.get(oldest.value)
      this.cache.delete(oldest.value)
      if (evicted) {
        this.preserved.delete(evicted)
        evicted.dispose()
      }
    }
    return material
  }

  /** Piece and region outlines. */
  outline(color: ColorRepresentation) {
    return this.reuse(`outline:${hexOf(color)}`, () => new LineBasicMaterial({ color, visible: this.outlinesShown }))
  }

  /** The guide drawn between the two sides of a seam. */
  seamGuide(color: ColorRepresentation, dashed: boolean) {
    const hex = hexOf(color)
    return dashed
      ? this.reuse(
          `seam-guide-dashed:${hex}`,
          () => new LineDashedMaterial({ color, dashSize: 0.04, gapSize: 0.025 }),
        )
      : this.reuse(`seam-guide:${hex}`, () => new LineBasicMaterial({ color }))
  }

  /** The thread drawn across a seam that has not closed. */
  seamStitch(color: ColorRepresentation) {
    return this.reuse(
      `seam-stitch:${hexOf(color)}`,
      () => new LineBasicMaterial({ color, transparent: true, opacity: 0.9 }),
    )
  }

  /** The hairlines round the pieces help while drawing and get in the way of a picture. */
  showOutlines(shown: boolean) {
    this.outlinesShown = shown
    for (const [key, material] of this.cache) if (key.startsWith('outline:')) material.visible = shown
  }

  /** Fabric glued to a piece, its weave at its real size. */
  cloth({ kind, color }: PieceCloth, scale: number) {
    return this.reuse(`cloth:${kind}:${color}:${scale}`, () => {
      const { weave, roughness } = CLOTHS[kind]
      const map = weave === 'none' ? null : weaveTexture(weave, scale)
      const material = new MeshStandardMaterial({ color, roughness, metalness: 0, side: DoubleSide, map, bumpMap: map, bumpScale: 0.6 })
      if (map) material.addEventListener('dispose', () => map.dispose())
      return material
    })
  }

  /** Waxed thread, its strands twisted round each other. */
  stitchThread(color: ColorRepresentation) {
    return this.reuse(`stitch-thread:${hexOf(color)}`, () => {
      const map = twistTexture()
      const material = new MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, map, bumpMap: map, bumpScale: 0.5 })
      material.addEventListener('dispose', () => map.dispose())
      return material
    })
  }

  /** A hole with nothing in it yet. */
  punched() {
    return this.reuse('punched', () => new MeshStandardMaterial({ color: '#17120d', roughness: 1, metalness: 0 }))
  }

  /** Glue that is still wet. */
  glue() {
    return this.reuse('glue', () => new MeshStandardMaterial({ color: '#f3e3a1', roughness: 0.25, metalness: 0 }))
  }

  /** Edges that a step is about. */
  worked() {
    return this.reuse('worked', () => new MeshStandardMaterial({ color: '#f97316', emissive: '#f97316', emissiveIntensity: 0.55, roughness: 0.6, metalness: 0 }))
  }

  /** Leather in a colour of its own, so that one piece can be told from the next. */
  presented({ color, isFaint = false }: PieceLook) {
    return this.reuse(`presented:${color}:${isFaint}`, () => new MeshStandardMaterial({
      // The light on the plain ground is bright: this much darker it comes out as the colour that was asked for.
      color: new Color(color).multiplyScalar(0.42), roughness: 0.85, metalness: 0, envMapIntensity: 0.5, ...(isFaint ? { transparent: true, opacity: 0.16, depthWrite: false } : {}),
    }))
  }

  /** Rivets, snaps and the rest of what is punched through leather. */
  metal() {
    return this.reuse('metal', () => new MeshStandardMaterial({ color: '#c9a45c', roughness: 0.32, metalness: 0.75 }))
  }

  /** What magnets are plated with. */
  steel() {
    return this.reuse('steel', () => new MeshStandardMaterial({ color: '#c3c8ce', roughness: 0.28, metalness: 0.8 }))
  }

  /** A cut edge that was painted or burnished. What seals it says how much it shines. */
  finishedEdge(color: ColorRepresentation, roughness: number) {
    return this.reuse(`edge:${hexOf(color)}:${roughness}`, () => new MeshStandardMaterial({ color, roughness, metalness: 0.02 }))
  }

  /**
   * A surface material that takes its tint from the geometry's own colours.
   *
   * Vertex colours are part of a shader's configuration, not a uniform, so a
   * tinted surface is a different program from an untinted one — which is
   * exactly why it cannot be had by flipping the flag on a material every
   * other piece is drawn with. The copy is keyed on the source it was taken
   * from and re-synced from it on each use, so the leather's colour and
   * texture stay the source's to change while the program stays this cache's
   * to keep.
   */
  vertexTinted(source: Material) {
    const material = this.reuse(`vertex-tinted:${source.uuid}`, () => source.clone())
    material.copy(source)
    material.vertexColors = true
    return material
  }

  dispose() {
    for (const material of this.cache.values()) {
      this.preserved.delete(material)
      material.dispose()
    }
    this.cache.clear()
  }
}

/** A cache with no bridge behind it, for tests and one-shot renders. */
export function createSharedMaterials(preserved: Set<Material> = new Set()) {
  return new SharedMaterials(preserved)
}
