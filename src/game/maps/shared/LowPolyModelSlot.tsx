/**
 * LowPolyModelSlot — Optional drop-in `.glb` Low-Poly asset loader with
 * automatic flat-shaded stylized material normalization & shadow setup.
 *
 * Allows replacing any procedural prop (trees, arches, mascots, cannon, cliffs)
 * simply by dropping a compressed `.glb` file into `public/models/<name>.glb`.
 */

import { Suspense, useMemo, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import { Mesh, MeshStandardMaterial } from 'three'

export interface LowPolyModelProps {
  /** Public URL path, e.g. `/models/winter-pine.glb` */
  url: string
  position?: readonly [number, number, number]
  rotation?: readonly [number, number, number]
  scale?: number | readonly [number, number, number]
  /** Enforce crisp Godot-style faceted flatShading & matte roughness */
  enforceFlatShading?: boolean
  castShadow?: boolean
  receiveShadow?: boolean
}

function LoadedLowPolyModel({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  enforceFlatShading = true,
  castShadow = true,
  receiveShadow = true,
}: LowPolyModelProps) {
  const { scene } = useGLTF(url)

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = castShadow
        child.receiveShadow = receiveShadow
        if (enforceFlatShading && child.material instanceof MeshStandardMaterial) {
          const mat = child.material.clone()
          mat.flatShading = true
          mat.roughness = Math.max(mat.roughness, 0.82)
          mat.needsUpdate = true
          child.material = mat
        }
      }
    })
    return clone
  }, [scene, enforceFlatShading, castShadow, receiveShadow])

  const scaleTuple: [number, number, number] =
    typeof scale === 'number' ? [scale, scale, scale] : [scale[0], scale[1], scale[2]]

  return (
    <primitive
      object={clonedScene}
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scaleTuple}
    />
  )
}

export function LowPolyModelSlot({
  fallback = null,
  ...props
}: LowPolyModelProps & { fallback?: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <LoadedLowPolyModel {...props} />
    </Suspense>
  )
}

export default LowPolyModelSlot
