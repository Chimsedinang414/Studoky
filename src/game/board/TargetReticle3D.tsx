/**
 * TargetReticle3D — Enhanced glowing target crosshair with bloom support.
 *
 * Upgrades:
 * - Emissive materials for all reticle elements (bloom glow)
 * - Animated inner ring rotation
 * - Pulsing opacity for premium feel
 * - Outer bracket corners with glow
 */

import { useRef } from 'react'
import { Vector3, Group } from 'three'
import { useFrame } from '@react-three/fiber'
import { useSudokuStore } from '../../store/useSudokuStore'
import { gridToWorld, CELL_SIZE } from './boardConfig'

const RETICLE_COLOR = '#38bdf8'
const RETICLE_INNER = '#60a5fa'

export default function TargetReticle3D() {
  const activeTarget = useSudokuStore((s) => s.firingTarget || s.hoveredCell || s.selectedCell)
  const groupRef = useRef<Group>(null)
  const innerRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime()
      groupRef.current.rotation.y = t * 0.5
      const scale = 1 + Math.sin(t * 4) * 0.04
      groupRef.current.scale.set(scale, 1, scale)
    }
    if (innerRef.current) {
      const t = clock.getElapsedTime()
      innerRef.current.rotation.y = -t * 1.2
    }
  })

  if (!activeTarget) return null

  const [x, y, z] = gridToWorld(activeTarget.row, activeTarget.col)
  const worldPos = new Vector3(x, y + 0.08, z)

  return (
    <group ref={groupRef} position={worldPos}>
      {/* Outer Glowing Reticle Square */}
      <lineLoop>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array([
                -CELL_SIZE / 2, 0, -CELL_SIZE / 2,
                 CELL_SIZE / 2, 0, -CELL_SIZE / 2,
                 CELL_SIZE / 2, 0,  CELL_SIZE / 2,
                -CELL_SIZE / 2, 0,  CELL_SIZE / 2,
              ]),
              3
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color={RETICLE_COLOR} linewidth={3} />
      </lineLoop>

      {/* Inner rotating crosshair ring */}
      <group ref={innerRef}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.18, 0.24, 32]} />
          <meshStandardMaterial
            color={RETICLE_COLOR}
            emissive={RETICLE_COLOR}
            emissiveIntensity={2.5}
            transparent
            opacity={0.85}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Center Target Dot — bright glow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.07, 16]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={RETICLE_INNER}
          emissiveIntensity={3}
          toneMapped={false}
        />
      </mesh>

      {/* Corner Bracket Accents — emissive */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[sx * 0.45, 0.01, sz * 0.45]}>
            <boxGeometry args={[0.12, 0.02, 0.12]} />
            <meshStandardMaterial
              color={RETICLE_INNER}
              emissive={RETICLE_INNER}
              emissiveIntensity={1.5}
              toneMapped={false}
            />
          </mesh>
        ))
      )}
    </group>
  )
}
