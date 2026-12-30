/**
 * The drafting grid, laid under the model.
 *
 * It is the grid of the flat canvas carried into 3D: the same tick ladder, the
 * same heavier lines and the same zero, so a flat pattern lies on it exactly as
 * it lies on the drawing. Lines are computed per pixel rather than drawn as
 * geometry. That keeps them a constant width, lets the fine ones fade out where
 * the view foreshortens them instead of turning into noise, and leaves nothing
 * to crop.
 */

import { Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector4, Color } from 'three'
import { referenceTickLadder, SURFACE_PALETTES, type TickLadder } from '../ops/reference-grid'
import type { DisplayUnit } from '../ops/unit-ops'

/** How far the grid reaches, as a multiple of the distance it is seen from. */
const REACH_PER_DISTANCE = 2.6

const VERTEX_SHADER = /* glsl */ `
varying vec2 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const FRAGMENT_SHADER = /* glsl */ `
varying vec2 vWorld;
uniform vec2 uZero;
uniform float uMmPerWorld;
uniform float uTickMm;
uniform float uSmallEvery;
uniform float uLargeEvery;
uniform vec4 uMinor;
uniform vec4 uSmall;
uniform vec4 uMajor;
uniform vec4 uAxis;
uniform vec2 uCentre;
uniform float uReach;

// Coverage of the lines every whole step of c, fading once they crowd together.
float ruled(vec2 c) {
  vec2 width = max(fwidth(c), vec2(1e-6));
  vec2 away = abs(fract(c - 0.5) - 0.5) / width;
  vec2 line = (1.0 - clamp(away, 0.0, 1.0)) * (1.0 - smoothstep(vec2(0.12), vec2(0.35), width));
  return max(line.x, line.y);
}

void main() {
  vec2 ticks = (vWorld - uZero) * uMmPerWorld / uTickMm;
  vec2 away = abs(ticks) / max(fwidth(ticks), vec2(1e-6));
  vec2 zero = 1.0 - clamp(away, 0.0, 1.0);

  // Each heavier kind replaces the lighter line under it, as on the flat canvas.
  vec4 color = vec4(uMinor.rgb, uMinor.a * ruled(ticks));
  float small = ruled(ticks / uSmallEvery);
  color = mix(color, uSmall, small);
  float major = ruled(ticks / uLargeEvery);
  color = mix(color, uMajor, major);
  color = mix(color, uAxis, max(zero.x, zero.y));

  float fade = 1.0 - smoothstep(0.45, 1.0, length(vWorld - uCentre) / uReach);
  gl_FragColor = vec4(color.rgb, color.a * fade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export type GroundGridPlacement = {
  /** Height of the floor, in world units. */
  y: number
  /** World position of the document's zero. */
  zeroX: number
  zeroZ: number
  worldPerMm: number
}

/**
 * A line colour of the flat canvas palette, as drawn over `background`.
 *
 * The browser mixes a see-through line by its displayed values and the renderer
 * mixes by light, where the same share of a pale line on a dark ground comes out
 * several times brighter. The share is restated so both look the same.
 */
export function gridLineColor(css: string, background: Color) {
  const alpha = /^rgba\((.+),\s*([\d.]+)\)$/.exec(css)
  const color = new Color(alpha ? `rgb(${alpha[1]})` : css)
  const share = alpha ? Number(alpha[2]) : 1
  const [line, ground] = [color.g, background.g]
  const shown = background.clone().convertLinearToSRGB()
  const mixed = shown.lerp(color.clone().convertLinearToSRGB(), share).convertSRGBToLinear().g
  return new Vector4(color.r, color.g, color.b, line === ground ? share : (mixed - ground) / (line - ground))
}

export class GroundGrid {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>
  private worldPerMm = 1
  private unit: DisplayUnit = 'mm'
  private ladder: TickLadder = referenceTickLadder(1, 'mm')

  constructor() {
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uZero: { value: new Vector2() },
        uMmPerWorld: { value: 1 },
        uTickMm: { value: this.ladder.tickMm },
        uSmallEvery: { value: this.ladder.smallEvery },
        uLargeEvery: { value: this.ladder.largeEvery },
        uMinor: { value: new Vector4() },
        uSmall: { value: new Vector4() },
        uMajor: { value: new Vector4() },
        uAxis: { value: new Vector4() },
        uCentre: { value: new Vector2() },
        uReach: { value: 1 },
      },
    })
    this.mesh = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), material)
    this.mesh.name = 'ground-grid'
    this.mesh.frustumCulled = false
    // Ahead of everything else that is see-through, so markings, threads and
    // tinted leather blend over the grid and never the other way round.
    this.mesh.renderOrder = -2
    this.mesh.userData.skipAo = true
  }

  setTheme(mode: 'dark' | 'light', background: string) {
    const ground = new Color(background)
    const palette = SURFACE_PALETTES[mode]
    const { uniforms } = this.mesh.material
    uniforms.uMinor.value.copy(gridLineColor(palette.minor, ground))
    uniforms.uSmall.value.copy(gridLineColor(palette.small, ground))
    uniforms.uMajor.value.copy(gridLineColor(palette.major, ground))
    uniforms.uAxis.value.copy(gridLineColor(palette.axis, ground))
  }

  setUnit(unit: DisplayUnit) {
    this.unit = unit
  }

  place({ y, zeroX, zeroZ, worldPerMm }: GroundGridPlacement) {
    this.worldPerMm = worldPerMm
    this.mesh.position.y = y
    const { uniforms } = this.mesh.material
    uniforms.uZero.value.set(zeroX, zeroZ)
    uniforms.uMmPerWorld.value = 1 / worldPerMm
  }

  /**
   * Fit the tick to the view, by the rule the flat canvas uses: the smallest
   * tick at least ten pixels wide, measured where the camera is looking.
   */
  updateView(view: {
    targetX: number
    targetZ: number
    distance: number
    /** Screen pixels a world unit covers at the point looked at. */
    pixelsPerWorld: number
  }): TickLadder {
    this.ladder = referenceTickLadder(view.pixelsPerWorld * this.worldPerMm, this.unit)
    const { uniforms } = this.mesh.material
    uniforms.uTickMm.value = this.ladder.tickMm
    uniforms.uSmallEvery.value = this.ladder.smallEvery
    uniforms.uLargeEvery.value = this.ladder.largeEvery
    const reach = view.distance * REACH_PER_DISTANCE
    uniforms.uReach.value = reach
    uniforms.uCentre.value.set(view.targetX, view.targetZ)
    this.mesh.position.x = view.targetX
    this.mesh.position.z = view.targetZ
    this.mesh.scale.set(reach, 1, reach)
    return this.ladder
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
