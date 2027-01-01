import { watchSurface, watchVisibility } from '@atelier/core'
import { useEffect, useRef, useState } from 'react'
import type { StlMesh } from '../io/stl-mesh'

type StlMeshPreviewProps = {
  mesh: StlMesh
  label: string
  unavailableMessage: string
  color?: string
  materialPreset?: 'leather' | 'acrylic' | 'metal' | 'matte'
}

/** Loads the renderer only when an STL dialog has a validated mesh to show. */
export default function StlMeshPreview({ mesh, label, unavailableMessage, color = '#c79558', materialPreset = 'leather' }: StlMeshPreviewProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [unavailable, setUnavailable] = useState(false)

  const appearance = useRef({ color, materialPreset, label })
  const refresh = useRef<(() => void) | null>(null)
  useEffect(() => {
    appearance.current = { color, materialPreset, label }
    refresh.current?.()
  }, [color, materialPreset, label])

  useEffect(() => {
    let cancelled = false
    const releases: Array<() => void> = []
    function dispose() {
      for (const release of releases.splice(0).reverse()) {
        try { release() } catch (error) { console.error(error, { resource: 'stl-preview', operation: 'dispose' }) }
      }
    }
    function fail() {
      if (cancelled) return
      dispose()
      refresh.current = start
      setUnavailable(true)
    }
    function start() {
      refresh.current = null
      void Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js')]).then(([three, { OrbitControls }]) => {
        const host = hostRef.current
        if (cancelled || !host) return
        const scene = new three.Scene()
        scene.background = new three.Color(0x1c2028)
        const geometry = new three.BufferGeometry()
        releases.push(() => geometry.dispose())
        geometry.setAttribute('position', new three.Float32BufferAttribute(mesh.vertices.flatMap((point) => [point.x, point.y, point.z]), 3))
        geometry.setIndex(mesh.triangles.flat())
        geometry.computeVertexNormals()
        geometry.computeBoundingBox()
        const bounds = geometry.boundingBox!
        const center = bounds.getCenter(new three.Vector3())
        const size = bounds.getSize(new three.Vector3())
        geometry.translate(-center.x, -center.y, -center.z)
        const material = new three.MeshStandardMaterial({ flatShading: true })
        releases.push(() => material.dispose())
        scene.add(new three.Mesh(geometry, material))
        scene.add(new three.HemisphereLight(0xffffff, 0x343947, 2.2))
        const light = new three.DirectionalLight(0xffffff, 2.5)
        light.position.set(1, -2, 4)
        scene.add(light)
        const camera = new three.PerspectiveCamera(38, 1, 0.01, Math.max(size.length() * 30, 100))
        camera.up.set(0, 0, 1)
        const radius = Math.max(size.length(), 1)
        camera.position.set(radius * 0.8, -radius * 1.1, radius * 0.9)
        camera.lookAt(0, 0, 0)
        const renderer = new three.WebGLRenderer({ antialias: true })
        releases.push(() => renderer.dispose(), () => renderer.domElement.remove())
        renderer.domElement.setAttribute('role', 'img')
        host.appendChild(renderer.domElement)
        let firstDraw = true
        let width = 0, height = 0
        const frames = watchSurface([host], (_, resized) => {
          try {
            if (resized) { width = host.clientWidth; height = host.clientHeight }
            if (!width || !height) return
            if (resized) {
              renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
              renderer.setSize(width, height)
              camera.aspect = width / height
              camera.updateProjectionMatrix()
            }
            renderer.render(scene, camera)
            if (firstDraw) { firstDraw = false; setUnavailable(false) }
          } catch { fail() }
        })
        releases.push(() => frames.dispose())
        const visibility = watchVisibility({ target: host, onChange: ({ active }) => frames.setActive(active) })
        releases.push(() => visibility.dispose())
        frames.setActive(visibility.active)
        const controls = new OrbitControls(camera, renderer.domElement)
        releases.push(() => controls.dispose(), () => controls.removeEventListener('change', frames.invalidate))
        controls.addEventListener('change', frames.invalidate)

        // Keep the user's orbit and GPU geometry while editing appearance.
        refresh.current = () => {
          const { color, materialPreset, label } = appearance.current
          renderer.domElement.setAttribute('aria-label', label)
          material.color.set(color)
          material.roughness = materialPreset === 'acrylic' ? 0.12 : materialPreset === 'metal' ? 0.3 : materialPreset === 'matte' ? 1 : 0.8
          material.metalness = materialPreset === 'metal' ? 0.8 : 0.05
          frames.invalidate()
        }
        refresh.current()
      }).catch(fail)
    }
    start()
    return () => { cancelled = true; refresh.current = null; dispose() }
  }, [mesh])

  return <div ref={hostRef} className="stl-preview">
    {unavailable && <p role="status">{unavailableMessage}</p>}
  </div>
}
