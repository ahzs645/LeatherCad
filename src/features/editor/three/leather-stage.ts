/**
 * App-owned themed stage over @atelier/viewport's LightingRig — the LeatherCad
 * equivalent of Seamer Studio's SeamerLighting. The engine owns direct-light
 * lifecycles, PMREM conversion, and environment caching; this file owns what a
 * leather bench shot needs: warm key light, room-environment reflections so
 * dyed and burnished surfaces read as leather rather than plastic, a shadow
 * floor, and the editor's dark/light theme palettes.
 */

import {
  AmbientLight,
  Color,
  Mesh,
  PlaneGeometry,
  ShadowMaterial,
  type Scene,
} from 'three'
import type { DirectionalLightSpec, Viewport } from '@atelier/viewport'
import { ResourceScope } from '@atelier/viewport'
import { GroundGrid, type GroundGridPlacement } from './ground-grid'
import { loadRoomMap } from './room-map'

export type StageThemeMode = 'dark' | 'light'

type StageTheme = {
  background: string
  ambientColor: string
  ambientIntensity: number
  environmentIntensity: number
  shadowOpacity: number
  lights: readonly DirectionalLightSpec[]
}

// Hues carried over from the previous hand-rolled runtime so the scene stays
// recognizable; intensities are retuned for the engine's ACES tone mapping
// and image-based lighting.
const THEMES: Readonly<Record<StageThemeMode, StageTheme>> = {
  dark: {
    background: '#0a1220',
    ambientColor: '#ffffff',
    ambientIntensity: 0.9,
    environmentIntensity: 0.45,
    shadowOpacity: 0.32,
    lights: [
      { position: [1.2, 2.2, 1.4], color: 0xdbeafe, intensity: 2.4, castShadow: true },
      { position: [-1.4, 1.2, -1.4], color: 0x93c5fd, intensity: 0.9 },
      { position: [0, 2.6, -2.4], color: 0xffffff, intensity: 0.7 },
    ],
  },
  light: {
    background: '#eef4ff',
    ambientColor: '#ffffff',
    ambientIntensity: 1.05,
    environmentIntensity: 0.6,
    shadowOpacity: 0.18,
    lights: [
      { position: [1.2, 2.2, 1.4], color: 0xffffff, intensity: 2.1, castShadow: true },
      { position: [-1.4, 1.2, -1.4], color: 0x93c5fd, intensity: 0.55 },
      { position: [0, 2.6, -2.4], color: 0xfff3e0, intensity: 0.7 },
    ],
  },
}

const FLOOR_Y = -0.35
const SHADOW_FLOOR_SIZE = 8.4
/** Below the grid by enough that the two never share a depth, and too little to see. */
const SHADOW_FLOOR_DROP = 0.001

export class LeatherStage {
  private readonly viewport: Viewport
  private readonly scene: Scene
  private readonly resources = new ResourceScope()
  private readonly ambient: AmbientLight
  readonly grid: GroundGrid
  private readonly shadowFloor: Mesh
  private readonly shadowMaterial: ShadowMaterial
  private themeMode: StageThemeMode = 'dark'
  private beforePlain: StageThemeMode | null = null
  private disposed = false

  private readonly preparedRoom: boolean
  private loadingRoom = false

  constructor(viewport: Viewport, preparedRoom = false) {
    this.preparedRoom = preparedRoom
    this.viewport = viewport
    this.scene = viewport.scene

    this.ambient = new AmbientLight('#ffffff', THEMES.dark.ambientIntensity)
    this.scene.add(this.ambient)

    this.grid = new GroundGrid()
    this.grid.mesh.position.y = FLOOR_Y
    this.scene.add(this.grid.mesh)

    this.shadowMaterial = this.resources.track(
      new ShadowMaterial({ color: 0x000000, opacity: THEMES.dark.shadowOpacity, transparent: true }),
    )
    this.shadowFloor = new Mesh(this.resources.track(new PlaneGeometry(SHADOW_FLOOR_SIZE, SHADOW_FLOOR_SIZE)), this.shadowMaterial)
    this.shadowFloor.rotation.x = -Math.PI / 2
    this.shadowFloor.position.y = FLOOR_Y - SHADOW_FLOOR_DROP
    this.shadowFloor.receiveShadow = true
    this.shadowFloor.renderOrder = -1
    this.scene.add(this.shadowFloor)

    this.applyTheme('dark')
  }

  setTheme(mode: StageThemeMode) {
    if (this.disposed || mode === this.themeMode) {
      return
    }
    this.applyTheme(mode)
  }

  private applyTheme(mode: StageThemeMode) {
    this.themeMode = mode
    const theme = THEMES[mode]

    this.viewport.lighting.setBackground(theme.background)
    this.viewport.lighting.setLights(theme.lights)
    // A theme change during a download needs only the new intensity.
    if (this.loadingRoom || this.scene.environment) {
      this.viewport.lighting.setEnvironmentIntensity(theme.environmentIntensity)
    } else {
      this.loadingRoom = true
      void this.viewport.lighting
        .setEnvironment('room', theme.environmentIntensity, this.preparedRoom ? loadRoomMap : undefined)
        .finally(() => { this.loadingRoom = false })
    }

    this.ambient.color = new Color(theme.ambientColor)
    this.ambient.intensity = theme.ambientIntensity
    this.shadowMaterial.opacity = theme.shadowOpacity

    this.grid.setTheme(mode, theme.background)

    this.viewport.invalidate()
  }

  /** A capture cannot wait for the network. A room without a loader is
   * generated synchronously and supersedes any download still in flight. */
  ensureCaptureLighting() {
    if (this.loadingRoom && !this.scene.environment && !this.disposed) {
      void this.viewport.lighting.setEnvironment('room', THEMES[this.themeMode].environmentIntensity)
    }
  }

  /** A plain ground in one colour with nothing ruled on it, for pictures. Null brings the workshop back. */
  setPlain(look: { mode: StageThemeMode; color: string } | null) {
    if (this.disposed) return
    if (look) {
      this.beforePlain ??= this.themeMode
      this.applyTheme(look.mode)
      this.ensureCaptureLighting()
      this.viewport.lighting.setBackground(look.color)
    } else if (this.beforePlain) {
      this.applyTheme(this.beforePlain)
      this.beforePlain = null
    }
    this.grid.mesh.visible = !look
  }

  /** Stand the model on the floor: the grid and the shadow both move under it. */
  placeGround(placement: GroundGridPlacement) {
    this.grid.place(placement)
    this.shadowFloor.position.y = placement.y - SHADOW_FLOOR_DROP
  }

  setFloor(y: number) {
    this.shadowFloor.position.y = y
  }

  dispose() {
    if (this.disposed) {
      return
    }
    this.disposed = true
    this.scene.remove(this.ambient)
    this.scene.remove(this.grid.mesh)
    this.grid.dispose()
    this.scene.remove(this.shadowFloor)
    this.resources.release()
  }
}
