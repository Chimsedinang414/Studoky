/**
 * ImpactVFX — Enhanced explosion/shockwave effect on projectile impact.
 *
 * Phase 4 upgrades:
 * - Multiple expanding shockwave rings (inner + outer)
 * - More particles with varied sizes and trajectories
 * - Flash sphere for initial burst brightness
 * - All emissive materials for bloom glow
 * - Upward spark columns
 */

import { useRef, useEffect, useState } from 'react'
import { Vector3, Mesh } from 'three'
import { useFrame } from '@react-three/fiber'
import { useSudokuStore } from '../../store/useSudokuStore'
import { gridToWorld } from '../board/boardConfig'

export default function ImpactVFX() {
  const firingTarget = useSudokuStore((s) => s.firingTarget)

  const [activeImpacts, setActiveImpacts] = useState<{ id: number; pos: Vector3; progress: number }[]>([])
  const prevTargetRef = useRef(firingTarget)

  useEffect(() => {
    if (prevTargetRef.current && !firingTarget) {
      const [x, y, z] = gridToWorld(prevTargetRef.current.row, prevTargetRef.current.col)
      const impactPos = new Vector3(x, y + 0.1, z)
      setActiveImpacts((prev) => [...prev, { id: Date.now(), pos: impactPos, progress: 0 }])
    }
    prevTargetRef.current = firingTarget
  }, [firingTarget])

  useFrame((_, delta) => {
    if (activeImpacts.length === 0) return

    setActiveImpacts((prev) =>
      prev
        .map((impact) => ({ ...impact, progress: impact.progress + delta * 1.8 }))
        .filter((impact) => impact.progress < 1)
    )
  })

  if (activeImpacts.length === 0) return null

  return (
    <>
      {activeImpacts.map((impact) => (
        <SingleImpact key={impact.id} position={impact.pos} progress={impact.progress} />
      ))}
    </>
  )
}

function SingleImpact({ position, progress }: { position: Vector3; progress: number }) {
  const flashRef = useRef<Mesh>(null)

  // Easing function — fast start, slow end
  const ease = 1 - Math.pow(1 - progress, 3)
  const opacity = Math.max(0, 1 - progress * 1.2)

  return (
    <group position={position}>
      {/* Initial bright flash sphere */}
      {progress < 0.3 && (
        <mesh ref={flashRef} scale={0.3 + progress * 4}>
          <sphereGeometry args={[0.5, 16, 16]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#7cb8ff"
            emissiveIntensity={8 * (1 - progress / 0.3)}
            transparent
            opacity={(1 - progress / 0.3) * 0.8}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Outer shockwave ring */}
      <mesh scale={[0.3 + ease * 3.0, 1, 0.3 + ease * 3.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.35, 0.5, 32]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={3}
          transparent
          opacity={opacity * 0.7}
          toneMapped={false}
        />
      </mesh>

      {/* Inner shockwave ring — slightly delayed */}
      <mesh
        scale={[0.2 + ease * 2.0, 1, 0.2 + ease * 2.0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.2, 0.35, 32]} />
        <meshStandardMaterial
          color="#818cf8"
          emissive="#818cf8"
          emissiveIntensity={4}
          transparent
          opacity={opacity * 0.5}
          toneMapped={false}
        />
      </mesh>

      {/* Ground flash disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <circleGeometry args={[ease * 1.5 + 0.2, 24]} />
        <meshStandardMaterial
          color="#6366f1"
          emissive="#6366f1"
          emissiveIntensity={2}
          transparent
          opacity={opacity * 0.3}
          toneMapped={false}
        />
      </mesh>

      {/* Impact Light Flash — brighter, wider */}
      <pointLight
        color="#818cf8"
        intensity={opacity * 25}
        distance={5}
        decay={2}
      />

      {/* Burst spark particles — radial spread */}
      {[...Array(16)].map((_, i) => {
        const angle = (i * Math.PI * 2) / 16
        const r = ease * 1.5
        const px = Math.cos(angle) * r
        const pz = Math.sin(angle) * r
        // Varied height: some go up, some stay low
        const py = Math.sin(progress * Math.PI) * (0.3 + (i % 3) * 0.3)
        const sparkSize = 0.06 * Math.max(0, 1 - progress * 1.5)

        return (
          <mesh key={`spark-${i}`} position={[px, py, pz]}>
            <sphereGeometry args={[sparkSize, 6, 6]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#38bdf8' : '#a78bfa'}
              emissive={i % 2 === 0 ? '#38bdf8' : '#a78bfa'}
              emissiveIntensity={4}
              transparent
              opacity={opacity}
              toneMapped={false}
            />
          </mesh>
        )
      })}

      {/* Upward spark columns (3 bright streaks) */}
      {[0, 1, 2].map((i) => {
        const angle = (i / 3) * Math.PI * 2 + 0.5
        const spread = 0.3
        const height = Math.sin(progress * Math.PI) * (1.0 + i * 0.3)

        return (
          <mesh
            key={`column-${i}`}
            position={[Math.cos(angle) * spread, height, Math.sin(angle) * spread]}
          >
            <sphereGeometry args={[0.04 * Math.max(0, 1 - progress), 6, 6]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#fbbf24"
              emissiveIntensity={5}
              transparent
              opacity={opacity * 0.8}
              toneMapped={false}
            />
          </mesh>
        )
      })}
    </group>
  )
}
