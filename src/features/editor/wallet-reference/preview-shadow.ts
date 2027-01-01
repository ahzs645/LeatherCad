import { DataTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type Box3 } from 'three'

/** Soft contact with the bench. The key light only casts the sharper shadows between parts. */
export function benchShadow() {
  const side = 192
  const pixels = new Uint8Array(side * side * 4)
  for (let i = 0; i < side * side; i++) {
    const x = Math.max(0, Math.abs((i % side + 0.5) / side - 0.5) - 0.29)
    const y = Math.max(0, Math.abs((Math.floor(i / side) + 0.5) / side - 0.5) - 0.30)
    const d = Math.max(0, Math.hypot(x, y) - 0.08)
    const opacity = 0.6 * Math.exp(-((d / 0.033) ** 2)) + 0.4 * Math.exp(-((d / 0.089) ** 2))
    const edge = Math.min(1, (0.21 - x) * 22, (0.20 - y) * 22)
    pixels.set([255, 255, 255, Math.round(255 * opacity * edge)], 4 * i)
  }
  const texture = new DataTexture(pixels, side, side)
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  const material = new MeshBasicMaterial({
    color: '#322219', transparent: true, map: texture, depthWrite: false, toneMapped: false,
  })
  const mesh = new Mesh(new PlaneGeometry(1, 1), material)
  mesh.rotation.x = -Math.PI / 2
  return {
    mesh,
    place(bounds: Box3) {
      const size = bounds.getSize(new Vector3())
      const mid = bounds.getCenter(new Vector3())
      mesh.scale.set(size.x * 1.28, size.z * 1.28, 1)
      mesh.position.set(mid.x + 1, bounds.min.y - 0.3, mid.z + 2)
      material.opacity = Math.max(0.11, 0.28 - size.y * 0.0015)
    },
    dispose() {
      texture.dispose()
      material.dispose()
      mesh.geometry.dispose()
    },
  }
}
