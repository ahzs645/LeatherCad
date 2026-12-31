import {
  DoubleSide,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from 'three'
import type { Shape, TextureSource } from '../cad/cad-types'
import { LeatherSkins } from './leather-skins'
import { LeatherStamps } from './leather-stamps'
import { LEATHER_PRESETS } from './material-presets'
import { loadTexture } from './bridge/texture-utils'
import { SharedMaterials } from './shared-materials'

const DEFAULT_STITCH_THREAD_COLOR = '#fb923c'

export class ThreeMaterialManager {
  readonly leftMaterial = new MeshStandardMaterial({
    color: '#8a6742',
    roughness: 0.88,
    metalness: 0.05,
    side: DoubleSide,
  })

  readonly rightMaterial = new MeshStandardMaterial({
    color: '#8a6742',
    roughness: 0.88,
    metalness: 0.05,
    side: DoubleSide,
  })

  readonly leftTextureMaterial = new MeshStandardMaterial({
    color: '#8a6742',
    roughness: 0.88,
    metalness: 0.05,
    side: DoubleSide,
  })

  readonly rightTextureMaterial = new MeshStandardMaterial({
    color: '#8a6742',
    roughness: 0.88,
    metalness: 0.05,
    side: DoubleSide,
  })

  readonly assembledFrontMaterial = new MeshStandardMaterial({
    color: '#8a6742',
    roughness: 0.88,
    metalness: 0.05,
    side: DoubleSide,
  })

  readonly assembledBackMaterial = new MeshStandardMaterial({
    color: '#5b4227',
    roughness: 0.92,
    metalness: 0.02,
    side: DoubleSide,
  })

  readonly assembledSideMaterial = new MeshStandardMaterial({
    color: '#6f5030',
    roughness: 0.9,
    metalness: 0.03,
    side: DoubleSide,
  })

  readonly preservedMaterials = new Set([
    this.leftMaterial,
    this.rightMaterial,
    this.leftTextureMaterial,
    this.rightTextureMaterial,
    this.assembledFrontMaterial,
    this.assembledBackMaterial,
    this.assembledSideMaterial,
  ])

  /**
   * Materials the builders would otherwise rebuild every pass. Kept here
   * because they belong to the same preserved set: a rebuild disposes what it
   * drew with, and a disposed material takes its compiled shader program with
   * it.
   */
  readonly shared = new SharedMaterials(this.preservedMaterials)

  /** Leather laid on the pattern. */
  readonly leather = new LeatherSkins(this.preservedMaterials, () => this.onLeatherReady())
  /** Letters pressed into it. */
  readonly stamps = new LeatherStamps(this.preservedMaterials, () => this.onLeatherReady())
  /** Called when a leather's picture or a font has loaded and the model can show it. */
  onLeatherReady: () => void = () => {}

  readonly textureLoader = new TextureLoader()
  currentAlbedo: Texture | null = null
  currentNormal: Texture | null = null
  currentRoughness: Texture | null = null
  texturedShapeIdSet = new Set<string>()
  threadColor = DEFAULT_STITCH_THREAD_COLOR
  textureRotationRad = 0

  constructor() {
    this.textureLoader.crossOrigin = 'anonymous'
  }

  private applyTextureRotation(texture: Texture | null) {
    if (!texture) return
    texture.center.set(0.5, 0.5)
    texture.rotation = this.textureRotationRad
    texture.needsUpdate = true
  }

  setTextureRotationDeg(angleDeg: number) {
    const next = (((angleDeg % 360) + 360) % 360) * (Math.PI / 180)
    if (Math.abs(next - this.textureRotationRad) < 1e-6) {
      return
    }
    this.textureRotationRad = next
    this.applyTextureRotation(this.currentAlbedo)
    this.applyTextureRotation(this.currentNormal)
    this.applyTextureRotation(this.currentRoughness)
  }

  applyTextureMaps(albedo: Texture | null, normal: Texture | null, roughness: Texture | null) {
    if (this.currentAlbedo && this.currentAlbedo !== albedo) {
      this.currentAlbedo.dispose()
    }
    if (this.currentNormal && this.currentNormal !== normal) {
      this.currentNormal.dispose()
    }
    if (this.currentRoughness && this.currentRoughness !== roughness) {
      this.currentRoughness.dispose()
    }

    this.currentAlbedo = albedo
    this.currentNormal = normal
    this.currentRoughness = roughness
    this.applyTextureRotation(albedo)
    this.applyTextureRotation(normal)
    this.applyTextureRotation(roughness)

    // Only the leather the texture was put on is drawn with these two.
    for (const material of [this.leftTextureMaterial, this.rightTextureMaterial]) {
      material.map = albedo
      material.normalMap = normal
      material.roughnessMap = roughness
      material.needsUpdate = true
    }
  }

  async setTexture(texture: TextureSource) {
    const albedo = await loadTexture(this.textureLoader, texture.albedoUrl)
    albedo.colorSpace = SRGBColorSpace
    albedo.wrapS = RepeatWrapping
    albedo.wrapT = RepeatWrapping

    let normal: Texture | null = null
    let roughness: Texture | null = null

    if (texture.normalUrl && texture.normalUrl.trim().length > 0) {
      normal = await loadTexture(this.textureLoader, texture.normalUrl)
      normal.wrapS = RepeatWrapping
      normal.wrapT = RepeatWrapping
    }

    if (texture.roughnessUrl && texture.roughnessUrl.trim().length > 0) {
      roughness = await loadTexture(this.textureLoader, texture.roughnessUrl)
      roughness.wrapS = RepeatWrapping
      roughness.wrapT = RepeatWrapping
    }

    this.applyTextureMaps(albedo, normal, roughness)
  }

  useDefaultTexture() {
    this.texturedShapeIdSet.clear()
    this.applyTextureMaps(null, null, null)
  }

  setTextureAssignments(shapeIds: string[], shapes: Shape[]) {
    const shapeIdSet = new Set(shapes.map((shape) => shape.id))
    this.texturedShapeIdSet = new Set(shapeIds.filter((shapeId) => shapeIdSet.has(shapeId)))
  }

  applyLeatherPreset(presetId: string) {
    const preset = LEATHER_PRESETS[presetId]
    if (!preset) return

    for (const mat of [
      this.leftMaterial,
      this.rightMaterial,
      this.leftTextureMaterial,
      this.rightTextureMaterial,
      this.assembledFrontMaterial,
      this.assembledBackMaterial,
      this.assembledSideMaterial,
    ]) {
      mat.color.set(preset.color)
      mat.roughness = preset.roughness
      mat.metalness = preset.metalness
      if (mat.normalMap) {
        mat.normalScale.set(preset.normalScale, preset.normalScale)
      }
      mat.envMapIntensity = preset.envMapIntensity
      mat.needsUpdate = true
    }
  }

  setLeatherColor(color: string) {
    if (typeof color !== 'string' || color.trim().length === 0) return

    for (const mat of [
      this.leftMaterial,
      this.rightMaterial,
      this.leftTextureMaterial,
      this.rightTextureMaterial,
      this.assembledFrontMaterial,
      this.assembledBackMaterial,
      this.assembledSideMaterial,
    ]) {
      mat.color.set(color)
      mat.needsUpdate = true
    }
  }

  dispose() {
    this.shared.dispose()
    this.leather.dispose()
    this.stamps.dispose()
    this.applyTextureMaps(null, null, null)
    this.leftMaterial.dispose()
    this.rightMaterial.dispose()
    this.leftTextureMaterial.dispose()
    this.rightTextureMaterial.dispose()
    this.assembledFrontMaterial.dispose()
    this.assembledBackMaterial.dispose()
    this.assembledSideMaterial.dispose()
  }
}
