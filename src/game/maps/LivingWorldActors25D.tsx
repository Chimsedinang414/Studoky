/**
 * LivingWorldActors25D — Lifelike Articulated Animal Animations per Map.
 *
 * Keeps the island scenery 100% calm and rock-steady while giving each map's signature
 * animals natural, lifelike idle & locomotion animations (breathing, grazing, ear twitches,
 * tail swishes, waddling duck steps, rowing turtle flippers, pulsing octopus tentacles,
 * calmly gliding fish, and flapping baby dragon wings).
 */

import { useMemo, useRef } from 'react'
import { DoubleSide, Group } from 'three'
import { useFrame } from '@react-three/fiber'
import type { MapId } from '../../types/gameFlow'
import { useSudokuStore } from '../../store/useSudokuStore'
import { getPlushGradientTexture } from './textures/stylizedTextures'

/** Lifelike Water Buffalo: breathing torso, periodic head grazing, twitching ears & swishing tail */
function LifelikeWaterBuffalo({
  position,
  rotationY = -0.65,
}: {
  position: [number, number, number]
  rotationY?: number
}) {
  const torsoRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const leftEarRef = useRef<Group>(null)
  const rightEarRef = useRef<Group>(null)
  const tailRef = useRef<Group>(null)
  const hideTex = useMemo(() => getPlushGradientTexture('#78665c', '#4a3d37'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    // Gentle ribcage breathing
    if (torsoRef.current) {
      const breath = 1 + Math.sin(t * 2.1) * 0.025
      torsoRef.current.scale.set(1.22, 0.92 * breath, 0.88 * breath)
    }
    // Natural grazing cycle: lowers head slowly to nibble grass, pauses, lifts & looks around
    if (headRef.current) {
      const grazeCycle = Math.sin(t * 0.55)
      const grazePitch = grazeCycle > 0.2 ? (grazeCycle - 0.2) * 0.62 : 0
      headRef.current.rotation.z = -grazePitch + Math.sin(t * 1.4) * 0.04
      headRef.current.rotation.y = Math.sin(t * 0.42) * 0.22
    }
    // Periodic independent ear flicks
    if (leftEarRef.current) {
      const flick = Math.pow(Math.max(0, Math.sin(t * 1.9)), 10)
      leftEarRef.current.rotation.x = 0.25 + flick * 0.42
    }
    if (rightEarRef.current) {
      const flick = Math.pow(Math.max(0, Math.sin(t * 1.9 + 2.4)), 10)
      rightEarRef.current.rotation.x = -0.25 - flick * 0.42
    }
    // Tail swishing smoothly to shoo flies
    if (tailRef.current) {
      tailRef.current.rotation.x = Math.sin(t * 3.4) * 0.48
      tailRef.current.rotation.z = 0.35 + Math.cos(t * 1.7) * 0.14
    }
  })

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={0.92}>
      {/* Soft ground shadow */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.55, 16]} />
        <meshBasicMaterial color="#1e1814" transparent opacity={0.32} depthWrite={false} />
      </mesh>

      {/* Breathing Body */}
      <group ref={torsoRef} position={[0, 0.38, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.34, 16, 16]} />
          <meshStandardMaterial map={hideTex} roughness={0.94} metalness={0} />
        </mesh>
      </group>

      {/* Articulated Neck & Head */}
      <group ref={headRef} position={[0.32, 0.46, 0]}>
        <mesh position={[0.1, 0.04, 0]} castShadow>
          <sphereGeometry args={[0.21, 14, 14]} />
          <meshStandardMaterial map={hideTex} roughness={0.94} metalness={0} />
        </mesh>
        {/* Snout */}
        <mesh position={[0.27, -0.02, 0]} scale={[0.85, 0.72, 0.9]}>
          <sphereGeometry args={[0.13, 12, 12]} />
          <meshStandardMaterial color="#3c312c" roughness={0.9} />
        </mesh>
        {/* Eyes */}
        {([-0.12, 0.12] as const).map((z, idx) => (
          <mesh key={`b-eye-${idx}`} position={[0.21, 0.09, z]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#181210" roughness={0.25} />
          </mesh>
        ))}
        {/* Curved Buffalo Horns */}
        {([-0.15, 0.15] as const).map((z, idx) => (
          <mesh
            key={`b-horn-${idx}`}
            position={[0.06, 0.22, z]}
            rotation={[z > 0 ? -0.82 : 0.82, 0, -0.35]}
          >
            <coneGeometry args={[0.046, 0.27, 8]} />
            <meshStandardMaterial color="#dfd1b8" roughness={0.78} />
          </mesh>
        ))}
        {/* Articulated Ears */}
        <group ref={leftEarRef} position={[0.04, 0.12, 0.19]}>
          <mesh scale={[0.5, 0.3, 1.0]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial color="#5c4c44" roughness={0.94} />
          </mesh>
        </group>
        <group ref={rightEarRef} position={[0.04, 0.12, -0.19]}>
          <mesh scale={[0.5, 0.3, 1.0]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial color="#5c4c44" roughness={0.94} />
          </mesh>
        </group>
      </group>

      {/* Swishing Tail */}
      <group ref={tailRef} position={[-0.38, 0.42, 0]}>
        <mesh position={[-0.1, -0.14, 0]} rotation={[0, 0, -0.45]}>
          <cylinderGeometry args={[0.02, 0.025, 0.34, 6]} />
          <meshStandardMaterial color="#4a3d37" roughness={0.95} />
        </mesh>
        <mesh position={[-0.18, -0.3, 0]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#2e2521" roughness={0.95} />
        </mesh>
      </group>

      {/* 4 Legs */}
      {(
        [
          [-0.18, -0.14],
          [0.18, -0.14],
          [-0.18, 0.14],
          [0.18, 0.14],
        ] as const
      ).map(([x, z], idx) => (
        <mesh key={`b-leg-${idx}`} position={[x, 0.14, z]} castShadow>
          <cylinderGeometry args={[0.062, 0.056, 0.28, 8]} />
          <meshStandardMaterial color="#3c312c" roughness={0.94} />
        </mesh>
      ))}
    </group>
  )
}

/** Lifelike Waddling White Duck: stepping feet, side-to-side waddle, head peck & wing flutter */
function LifelikeDuck({
  center,
  radiusX,
  radiusZ,
  speed,
  phase,
}: {
  center: readonly [number, number, number]
  radiusX: number
  radiusZ: number
  speed: number
  phase: number
}) {
  const rootRef = useRef<Group>(null)
  const bodyRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const leftWingRef = useRef<Group>(null)
  const rightWingRef = useRef<Group>(null)
  const leftFootRef = useRef<Group>(null)
  const rightFootRef = useRef<Group>(null)
  const featherTex = useMemo(() => getPlushGradientTexture('#fffdf8', '#e8e2d5'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const ang = t * speed + phase
    const nextAng = ang + 0.05

    const x = center[0] + Math.cos(ang) * radiusX
    const z = center[2] + Math.sin(ang) * radiusZ
    const nx = center[0] + Math.cos(nextAng) * radiusX
    const nz = center[2] + Math.sin(nextAng) * radiusZ

    if (rootRef.current) {
      rootRef.current.position.set(x, center[1], z)
      rootRef.current.rotation.y = Math.atan2(nx - x, nz - z)
    }
    // Authentic side-to-side duck waddle
    const stepWave = Math.sin(t * 5.2 + phase * 3)
    if (bodyRef.current) {
      bodyRef.current.rotation.z = stepWave * 0.14
      bodyRef.current.position.y = Math.abs(stepWave) * 0.025
    }
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 2.4 + phase) * 0.18
    }
    // Occasional wing stretch flutter
    const flutter = Math.pow(Math.max(0, Math.sin(t * 1.1 + phase)), 14) * Math.sin(t * 24)
    if (leftWingRef.current) leftWingRef.current.rotation.z = -0.15 - Math.abs(flutter) * 0.65
    if (rightWingRef.current) rightWingRef.current.rotation.z = 0.15 + Math.abs(flutter) * 0.65
    // Alternating orange webbed steps
    if (leftFootRef.current) leftFootRef.current.rotation.x = stepWave * 0.45
    if (rightFootRef.current) rightFootRef.current.rotation.x = -stepWave * 0.45
  })

  return (
    <group ref={rootRef} scale={0.95}>
      <group ref={bodyRef}>
        <mesh position={[0, 0.14, 0]} scale={[0.92, 0.88, 1.28]} castShadow>
          <sphereGeometry args={[0.13, 12, 12]} />
          <meshStandardMaterial map={featherTex} roughness={0.92} />
        </mesh>
        {/* Articulated Head & Orange Beak */}
        <group ref={headRef} position={[0, 0.26, 0.12]}>
          <mesh castShadow>
            <sphereGeometry args={[0.088, 12, 12]} />
            <meshStandardMaterial map={featherTex} roughness={0.92} />
          </mesh>
          <mesh position={[0, -0.01, 0.095]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.038, 0.095, 6]} />
            <meshStandardMaterial color="#f97316" roughness={0.75} />
          </mesh>
          {([-0.055, 0.055] as const).map((ex, i) => (
            <mesh key={`d-eye-${i}`} position={[ex, 0.02, 0.055]}>
              <sphereGeometry args={[0.016, 6, 6]} />
              <meshStandardMaterial color="#181210" roughness={0.2} />
            </mesh>
          ))}
        </group>
        {/* Flapping Wings */}
        <group ref={leftWingRef} position={[-0.12, 0.16, -0.01]}>
          <mesh scale={[0.32, 0.62, 1.05]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color="#f3eee4" roughness={0.92} />
          </mesh>
        </group>
        <group ref={rightWingRef} position={[0.12, 0.16, -0.01]}>
          <mesh scale={[0.32, 0.62, 1.05]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color="#f3eee4" roughness={0.92} />
          </mesh>
        </group>
      </group>
      {/* Stepping Webbed Feet */}
      <group ref={leftFootRef} position={[-0.055, 0.05, 0]}>
        <mesh position={[0, -0.03, 0.03]}>
          <boxGeometry args={[0.045, 0.02, 0.09]} />
          <meshStandardMaterial color="#ea580c" roughness={0.8} />
        </mesh>
      </group>
      <group ref={rightFootRef} position={[0.055, 0.05, 0]}>
        <mesh position={[0, -0.03, 0.03]}>
          <boxGeometry args={[0.045, 0.02, 0.09]} />
          <meshStandardMaterial color="#ea580c" roughness={0.8} />
        </mesh>
      </group>
    </group>
  )
}

/** Lifelike Sea Turtle with smooth figure-8 rowing flippers */
function LifelikeSeaTurtle({ position }: { position: [number, number, number] }) {
  const rootRef = useRef<Group>(null)
  const leftFlipperRef = useRef<Group>(null)
  const rightFlipperRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const shellTex = useMemo(() => getPlushGradientTexture('#38a169', '#1e5638'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (rootRef.current) {
      rootRef.current.position.set(
        position[0] + Math.sin(t * 0.55) * 0.65,
        position[1] + Math.sin(t * 1.4) * 0.12,
        position[2] + Math.cos(t * 0.55) * 0.45,
      )
      rootRef.current.rotation.y = Math.cos(t * 0.55) * 0.45 + 0.5
      rootRef.current.rotation.x = Math.sin(t * 1.4) * 0.08
    }
    // Realistic sea-turtle rowing stroke (up/forward -> down/back)
    const stroke = Math.sin(t * 2.4)
    const pitch = Math.cos(t * 2.4)
    if (leftFlipperRef.current) {
      leftFlipperRef.current.rotation.z = stroke * 0.55
      leftFlipperRef.current.rotation.y = pitch * 0.28
    }
    if (rightFlipperRef.current) {
      rightFlipperRef.current.rotation.z = -stroke * 0.55
      rightFlipperRef.current.rotation.y = -pitch * 0.28
    }
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 1.8) * 0.12
    }
  })

  return (
    <group ref={rootRef} position={position} scale={0.95}>
      <mesh position={[0, 0.18, 0]} scale={[1.0, 0.62, 1.22]} castShadow>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial map={shellTex} roughness={0.86} />
      </mesh>
      <group ref={headRef} position={[0, 0.2, 0.36]}>
        <mesh castShadow>
          <sphereGeometry args={[0.145, 12, 12]} />
          <meshStandardMaterial color="#68d391" roughness={0.88} />
        </mesh>
        {([-0.08, 0.08] as const).map((ex, i) => (
          <mesh key={`t-eye-${i}`} position={[ex, 0.04, 0.09]}>
            <sphereGeometry args={[0.024, 8, 8]} />
            <meshStandardMaterial color="#181210" roughness={0.2} />
          </mesh>
        ))}
      </group>
      {/* Articulated Rowing Front Flippers */}
      <group ref={leftFlipperRef} position={[-0.28, 0.14, 0.14]}>
        <mesh position={[-0.18, 0, 0]} scale={[1.6, 0.26, 0.72]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial color="#48bb78" roughness={0.88} />
        </mesh>
      </group>
      <group ref={rightFlipperRef} position={[0.28, 0.14, 0.14]}>
        <mesh position={[0.18, 0, 0]} scale={[1.6, 0.26, 0.72]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial color="#48bb78" roughness={0.88} />
        </mesh>
      </group>
      {/* Rear steering flippers */}
      {([-0.2, 0.2] as const).map((x, idx) => (
        <mesh key={`rf-${idx}`} position={[x, 0.12, -0.3]} scale={[0.7, 0.22, 1.0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#48bb78" roughness={0.88} />
        </mesh>
      ))}
    </group>
  )
}

/** Lifelike Pulsing Octopus with 6 undulating articulated tentacles */
function LifelikeOctopus({ position }: { position: [number, number, number] }) {
  const rootRef = useRef<Group>(null)
  const mantleRef = useRef<Group>(null)
  const tentaclesRef = useRef<Group>(null)
  const octoTex = useMemo(() => getPlushGradientTexture('#c084fc', '#7e22ce'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const pulse = Math.sin(t * 2.2)
    if (rootRef.current) {
      rootRef.current.position.set(
        position[0] + Math.cos(t * 0.6) * 0.25,
        position[1] + 0.25 + pulse * 0.16,
        position[2] + Math.sin(t * 0.6) * 0.25,
      )
      rootRef.current.rotation.y = Math.sin(t * 0.5) * 0.35
    }
    if (mantleRef.current) {
      const stretch = 1 + pulse * 0.08
      mantleRef.current.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch))
    }
    if (tentaclesRef.current) {
      tentaclesRef.current.children.forEach((child, idx) => {
        const ang = (idx / 6) * Math.PI * 2
        const wave = Math.sin(t * 2.6 + idx * 0.85) * 0.32
        child.rotation.set(Math.sin(ang) * (0.45 + wave), ang, -Math.cos(ang) * (0.45 + wave))
      })
    }
  })

  return (
    <group ref={rootRef} position={position} scale={0.9}>
      <group ref={mantleRef} position={[0, 0.26, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.25, 16, 16]} />
          <meshStandardMaterial map={octoTex} roughness={0.88} />
        </mesh>
        {([-0.1, 0.1] as const).map((x, i) => (
          <mesh key={`o-eye-${i}`} position={[x, -0.02, 0.21]}>
            <sphereGeometry args={[0.042, 8, 8]} />
            <meshStandardMaterial color="#181210" roughness={0.2} />
          </mesh>
        ))}
      </group>
      <group ref={tentaclesRef}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2
          return (
            <group key={`tent-${i}`} position={[Math.cos(ang) * 0.16, 0.08, Math.sin(ang) * 0.16]}>
              <mesh position={[0, -0.12, 0]}>
                <capsuleGeometry args={[0.052, 0.22, 4, 8]} />
                <meshStandardMaterial color="#a855f7" roughness={0.88} />
              </mesh>
            </group>
          )
        })}
      </group>
    </group>
  )
}

/** Calm Gliding Tropical Reef Fish with smooth tail wag */
function CalmReefFishSchool() {
  const groupRef = useRef<Group>(null)
  const fishDefs = useMemo(
    () => [
      { r: 7.4, speed: 0.28, phase: 0.0, y: 0.6, color: '#fb923c', fin: '#fef08a', s: 0.65 },
      { r: 7.85, speed: 0.28, phase: 0.24, y: 0.78, color: '#f97316', fin: '#ffffff', s: 0.54 },
      { r: 7.5, speed: -0.25, phase: 2.3, y: 0.85, color: '#38bdf8', fin: '#fde047', s: 0.62 },
      { r: 7.95, speed: -0.25, phase: 2.55, y: 0.62, color: '#06b6d4', fin: '#a5f3fc', s: 0.52 },
      { r: 8.2, speed: 0.22, phase: 4.5, y: 0.15, color: '#f472b6', fin: '#fbcfe8', s: 0.58 },
    ],
    [],
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (!groupRef.current) return
    const children = groupRef.current.children
    for (let i = 0; i < children.length; i++) {
      const f = fishDefs[i]
      if (!f) continue
      const ang = t * f.speed + f.phase
      const nextAng = ang + Math.sign(f.speed) * 0.06
      const x = Math.cos(ang) * f.r
      const z = Math.sin(ang) * f.r
      const y = f.y + Math.sin(t * 1.4 + f.phase * 2) * 0.16
      children[i].position.set(x, y, z)
      children[i].rotation.y = Math.atan2(Math.cos(nextAng) * f.r - x, Math.sin(nextAng) * f.r - z)
      const tail = children[i].children[1]
      if (tail) tail.rotation.y = Math.sin(t * 7.5 + f.phase * 4) * 0.36
    }
  })

  return (
    <group ref={groupRef}>
      {fishDefs.map((f, idx) => (
        <group key={`reef-fish-${idx}`} scale={f.s}>
          <mesh scale={[0.48, 0.72, 1.25]}>
            <sphereGeometry args={[0.24, 10, 10]} />
            <meshStandardMaterial color={f.color} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.16, 0.24, 4]} />
            <meshStandardMaterial color={f.fin} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Lifelike Flapping Baby Dragon (Winter Ice / Spring Emerald / Autumn Amber) */
function LifelikeBabyDragon({
  position,
  bodyColor,
  bellyColor,
  wingColor,
  isWon,
}: {
  position: [number, number, number]
  bodyColor: string
  bellyColor: string
  wingColor: string
  isWon: boolean
}) {
  const rootRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const leftWingRef = useRef<Group>(null)
  const rightWingRef = useRef<Group>(null)
  const tailRef = useRef<Group>(null)
  const bodyTex = useMemo(() => getPlushGradientTexture(bodyColor, bellyColor), [bodyColor, bellyColor])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const flapSpeed = isWon ? 8.5 : 4.2
    const flap = Math.sin(t * flapSpeed)
    if (rootRef.current) {
      rootRef.current.position.set(
        position[0],
        position[1] + 0.14 + Math.sin(t * flapSpeed - 0.6) * (isWon ? 0.22 : 0.08),
        position[2],
      )
      rootRef.current.rotation.y = -0.5 + Math.sin(t * 0.65) * 0.2
    }
    if (leftWingRef.current) leftWingRef.current.rotation.z = 0.25 + flap * 0.58
    if (rightWingRef.current) rightWingRef.current.rotation.z = -0.25 - flap * 0.58
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 1.4) * 0.14
      headRef.current.rotation.y = Math.cos(t * 0.9) * 0.18
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 3.1) * 0.38
    }
  })

  return (
    <group ref={rootRef} position={position} scale={0.95}>
      <mesh position={[0, 0.28, 0]} scale={[0.92, 1.05, 1.1]} castShadow>
        <sphereGeometry args={[0.24, 14, 14]} />
        <meshStandardMaterial map={bodyTex} roughness={0.86} />
      </mesh>
      <group ref={headRef} position={[0, 0.54, 0.12]}>
        <mesh castShadow>
          <sphereGeometry args={[0.17, 14, 14]} />
          <meshStandardMaterial map={bodyTex} roughness={0.86} />
        </mesh>
        {([-0.08, 0.08] as const).map((x, i) => (
          <mesh key={`dr-eye-${i}`} position={[x, 0.04, 0.13]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshStandardMaterial color="#181210" roughness={0.2} />
          </mesh>
        ))}
        {([-0.07, 0.07] as const).map((x, i) => (
          <mesh key={`dr-horn-${i}`} position={[x, 0.16, -0.02]} rotation={[-0.25, 0, x > 0 ? -0.2 : 0.2]}>
            <coneGeometry args={[0.032, 0.14, 6]} />
            <meshStandardMaterial color={bellyColor} roughness={0.75} />
          </mesh>
        ))}
      </group>
      {/* Articulated Flapping Dragon Wings */}
      <group ref={leftWingRef} position={[-0.2, 0.36, -0.05]}>
        <mesh position={[-0.22, 0.04, -0.04]} rotation={[0.15, 0, 0.1]}>
          <boxGeometry args={[0.42, 0.03, 0.28]} />
          <meshStandardMaterial color={wingColor} roughness={0.78} side={DoubleSide} />
        </mesh>
      </group>
      <group ref={rightWingRef} position={[0.2, 0.36, -0.05]}>
        <mesh position={[0.22, 0.04, -0.04]} rotation={[0.15, 0, -0.1]}>
          <boxGeometry args={[0.42, 0.03, 0.28]} />
          <meshStandardMaterial color={wingColor} roughness={0.78} side={DoubleSide} />
        </mesh>
      </group>
      {/* Wagging Dragon Tail */}
      <group ref={tailRef} position={[0, 0.2, -0.24]}>
        <mesh position={[0, -0.02, -0.18]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.08, 0.38, 7]} />
          <meshStandardMaterial color={bodyColor} roughness={0.86} />
        </mesh>
      </group>
    </group>
  )
}

/** Lifelike Grazing Fluffy Meadow Sheep / Ram */
function LifelikeGrazingSheep({
  position,
  woolColor,
  scarfColor,
  phase = 0,
}: {
  position: [number, number, number]
  woolColor: string
  scarfColor?: string
  phase?: number
}) {
  const headRef = useRef<Group>(null)
  const tailRef = useRef<Group>(null)
  const woolTex = useMemo(() => getPlushGradientTexture(woolColor, '#cfc4b2'), [woolColor])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + phase
    if (headRef.current) {
      const graze = Math.max(0, Math.sin(t * 0.65) - 0.15) * 0.6
      headRef.current.rotation.x = graze + Math.sin(t * 1.8) * 0.04
      headRef.current.rotation.y = Math.sin(t * 0.5) * 0.22
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 4.5) * 0.35
    }
  })

  return (
    <group position={position} rotation={[0, 0.65, 0]} scale={0.9}>
      <mesh position={[0, 0.26, 0]} scale={[1.0, 0.92, 1.22]} castShadow>
        <sphereGeometry args={[0.25, 14, 14]} />
        <meshStandardMaterial map={woolTex} roughness={0.96} />
      </mesh>
      {scarfColor && (
        <mesh position={[0, 0.34, 0.2]} rotation={[0.4, 0, 0]}>
          <torusGeometry args={[0.14, 0.045, 8, 14]} />
          <meshStandardMaterial color={scarfColor} roughness={0.92} />
        </mesh>
      )}
      <group ref={headRef} position={[0, 0.34, 0.26]}>
        <mesh castShadow>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial color="#f5e6d3" roughness={0.92} />
        </mesh>
        {([-0.06, 0.06] as const).map((x, i) => (
          <mesh key={`s-eye-${i}`} position={[x, 0.03, 0.11]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshStandardMaterial color="#181210" roughness={0.2} />
          </mesh>
        ))}
      </group>
      <group ref={tailRef} position={[0, 0.28, -0.28]}>
        <mesh>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshStandardMaterial color={woolColor} roughness={0.96} />
        </mesh>
      </group>
      {(
        [
          [-0.1, -0.14],
          [0.1, -0.14],
          [-0.1, 0.14],
          [0.1, 0.14],
        ] as const
      ).map(([x, z], idx) => (
        <mesh key={`s-leg-${idx}`} position={[x, 0.1, z]}>
          <cylinderGeometry args={[0.04, 0.036, 0.2, 7]} />
          <meshStandardMaterial color="#5c4c40" roughness={0.92} />
        </mesh>
      ))}
    </group>
  )
}

/** Lifelike Tiny Explorer Ant (Miniature Garden): marching legs & wiggling antennae */
function LifelikeExplorerAnt({ position }: { position: [number, number, number] }) {
  const rootRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const leftAntRef = useRef<Group>(null)
  const rightAntRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (rootRef.current) {
      rootRef.current.position.set(
        position[0] + Math.sin(t * 0.75) * 0.45,
        position[1] + Math.abs(Math.sin(t * 6.5)) * 0.035,
        position[2] + Math.cos(t * 0.75) * 0.25,
      )
      rootRef.current.rotation.y = Math.cos(t * 0.75) * 0.55 + 0.65
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 1.9) * 0.22
    }
    if (leftAntRef.current) leftAntRef.current.rotation.x = 0.35 + Math.sin(t * 7.2) * 0.24
    if (rightAntRef.current) rightAntRef.current.rotation.x = 0.35 + Math.cos(t * 7.2) * 0.24
  })

  return (
    <group ref={rootRef} position={position} scale={0.95}>
      <mesh position={[0, 0.16, -0.18]} scale={[0.9, 0.85, 1.15]} castShadow>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color="#8a4b22" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.2, 0.02]} castShadow>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#a65c2a" roughness={0.82} />
      </mesh>
      <group ref={headRef} position={[0, 0.28, 0.18]}>
        <mesh castShadow>
          <sphereGeometry args={[0.125, 12, 12]} />
          <meshStandardMaterial color="#b46932" roughness={0.8} />
        </mesh>
        {/* Leaf explorer cap */}
        <mesh position={[0, 0.11, -0.02]} rotation={[-0.2, 0, 0]} scale={[1.15, 0.45, 1.25]}>
          <sphereGeometry args={[0.12, 10, 10]} />
          <meshStandardMaterial color="#4ea346" roughness={0.88} />
        </mesh>
        <group ref={leftAntRef} position={[-0.05, 0.1, 0.08]}>
          <mesh position={[0, 0.08, 0.04]} rotation={[0.5, 0, -0.25]}>
            <cylinderGeometry args={[0.012, 0.014, 0.18, 6]} />
            <meshStandardMaterial color="#4a2610" roughness={0.8} />
          </mesh>
        </group>
        <group ref={rightAntRef} position={[0.05, 0.1, 0.08]}>
          <mesh position={[0, 0.08, 0.04]} rotation={[0.5, 0, 0.25]}>
            <cylinderGeometry args={[0.012, 0.014, 0.18, 6]} />
            <meshStandardMaterial color="#4a2610" roughness={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Lifelike Spotted Ladybug (Miniature Garden): scuttling & opening red wing shells */
function LifelikeLadybug({ position }: { position: [number, number, number] }) {
  const rootRef = useRef<Group>(null)
  const leftShellRef = useRef<Group>(null)
  const rightShellRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (rootRef.current) {
      rootRef.current.position.set(
        position[0] + Math.cos(t * 0.6) * 0.4,
        position[1] + Math.abs(Math.sin(t * 5.2)) * 0.025,
        position[2] + Math.sin(t * 0.6) * 0.35,
      )
      rootRef.current.rotation.y = -t * 0.6 + Math.PI / 2
    }
    const open = Math.pow(Math.max(0, Math.sin(t * 0.95)), 10) * 0.55
    if (leftShellRef.current) leftShellRef.current.rotation.z = open
    if (rightShellRef.current) rightShellRef.current.rotation.z = -open
  })

  return (
    <group ref={rootRef} position={position} scale={0.95}>
      <mesh position={[0, 0.14, 0.2]} castShadow>
        <sphereGeometry args={[0.11, 10, 10]} />
        <meshStandardMaterial color="#1f1a18" roughness={0.5} />
      </mesh>
      <group ref={leftShellRef} position={[-0.02, 0.16, 0]}>
        <mesh position={[-0.08, 0, 0]} scale={[0.72, 0.72, 1.15]} castShadow>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} />
        </mesh>
        <mesh position={[-0.14, 0.09, 0.05]}>
          <sphereGeometry args={[0.042, 6, 6]} />
          <meshStandardMaterial color="#181210" />
        </mesh>
      </group>
      <group ref={rightShellRef} position={[0.02, 0.16, 0]}>
        <mesh position={[0.08, 0, 0]} scale={[0.72, 0.72, 1.15]} castShadow>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshStandardMaterial color="#dc2626" roughness={0.45} />
        </mesh>
        <mesh position={[0.14, 0.09, -0.04]}>
          <sphereGeometry args={[0.042, 6, 6]} />
          <meshStandardMaterial color="#181210" />
        </mesh>
      </group>
    </group>
  )
}

/** Lifelike Gummy Bear Knight & Marshmallow Pal (Candy Kingdom) */
function CandyKingdomMascots({ isWon }: { isWon: boolean }) {
  const bearRef = useRef<Group>(null)
  const swordRef = useRef<Group>(null)
  const marshRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const bounceSpd = isWon ? 7.5 : 3.2
    if (bearRef.current) {
      const b = Math.abs(Math.sin(t * bounceSpd))
      bearRef.current.position.y = 0.22 + b * (isWon ? 0.22 : 0.07)
      bearRef.current.scale.set(1 + (1 - b) * 0.06, 1 - (1 - b) * 0.05, 1 + (1 - b) * 0.06)
    }
    if (swordRef.current) {
      swordRef.current.rotation.x = -0.35 + Math.sin(t * 2.8) * 0.35
    }
    if (marshRef.current) {
      const hop = Math.abs(Math.sin(t * (bounceSpd + 0.6) + 1.1))
      marshRef.current.position.y = 0.22 + hop * (isWon ? 0.28 : 0.12)
      marshRef.current.rotation.z = Math.sin(t * 2.5) * 0.12
    }
  })

  return (
    <group>
      {/* Gummy Bear Knight */}
      <group ref={bearRef} position={[1.35, 0.22, 6.2]} rotation={[0, -0.45, 0]}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <capsuleGeometry args={[0.16, 0.18, 6, 12]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.52, 0]} castShadow>
          <sphereGeometry args={[0.18, 14, 14]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.35} />
        </mesh>
        {([-0.13, 0.13] as const).map((x, idx) => (
          <mesh key={`bear-ear-${idx}`} position={[x, 0.67, 0]}>
            <sphereGeometry args={[0.065, 8, 8]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.38} />
          </mesh>
        ))}
        {/* Crystal Candy Sword */}
        <group ref={swordRef} position={[0.24, 0.32, 0.08]}>
          <mesh position={[0, 0.2, 0.08]} rotation={[0.4, 0, -0.2]}>
            <boxGeometry args={[0.055, 0.42, 0.04]} />
            <meshStandardMaterial
              color="#67e8f9"
              emissive="#22d3ee"
              emissiveIntensity={0.45}
              roughness={0.25}
            />
          </mesh>
        </group>
      </group>

      {/* Happy Hopping Marshmallow Pal */}
      <group ref={marshRef} position={[2.6, 0.22, 6.45]} rotation={[0, -0.55, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 0.34, 16]} />
          <meshStandardMaterial color="#fffdf9" roughness={0.88} />
        </mesh>
        {([-0.06, 0.06] as const).map((x, idx) => (
          <mesh key={`m-eye-${idx}`} position={[x, 0.25, 0.185]}>
            <sphereGeometry args={[0.022, 6, 6]} />
            <meshStandardMaterial color="#251f1c" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Toy World: Lifelike Teddy Bear & Wind-up Tin Robot with spinning brass key */
function ToyWorldMascots({ isWon }: { isWon: boolean }) {
  const teddyHeadRef = useRef<Group>(null)
  const robotKeyRef = useRef<Group>(null)
  const robotArmRef = useRef<Group>(null)
  const furTex = useMemo(() => getPlushGradientTexture('#c48954', '#8f5a30'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (teddyHeadRef.current) {
      teddyHeadRef.current.rotation.z = Math.sin(t * 1.6) * 0.14
      teddyHeadRef.current.rotation.y = Math.cos(t * 1.1) * 0.18
    }
    if (robotKeyRef.current) {
      robotKeyRef.current.rotation.x = t * (isWon ? 8 : 3.2)
    }
    if (robotArmRef.current) {
      robotArmRef.current.rotation.x = -0.35 + Math.sin(t * 3.0) * 0.4
    }
  })

  return (
    <group>
      {/* Cute Teddy Bear */}
      <group position={[-1.4, 0.22, 6.25]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <sphereGeometry args={[0.2, 12, 12]} />
          <meshStandardMaterial map={furTex} roughness={0.95} />
        </mesh>
        <group ref={teddyHeadRef} position={[0, 0.45, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.17, 12, 12]} />
            <meshStandardMaterial map={furTex} roughness={0.95} />
          </mesh>
          {([-0.13, 0.13] as const).map((x, i) => (
            <mesh key={`tb-ear-${i}`} position={[x, 0.14, 0]}>
              <sphereGeometry args={[0.06, 8, 8]} />
              <meshStandardMaterial map={furTex} roughness={0.95} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Wind-up Retro Robot */}
      <group position={[-0.2, 0.22, 6.45]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.28, 0.32, 0.22]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.56, 0]} castShadow>
          <boxGeometry args={[0.24, 0.22, 0.22]} />
          <meshStandardMaterial color="#7dd3fc" roughness={0.45} metalness={0.35} />
        </mesh>
        {/* Antenna */}
        <mesh position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.14, 6]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6} />
        </mesh>
        {/* Waving Right Arm */}
        <group ref={robotArmRef} position={[0.19, 0.36, 0]}>
          <mesh position={[0, -0.1, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.24, 8]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.45} />
          </mesh>
        </group>
        {/* Spinning Brass Wind-up Key */}
        <group ref={robotKeyRef} position={[0, 0.3, -0.18]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.09, 0.025, 6, 12]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.65} roughness={0.35} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Prehistoric Era: Baby T-Rex & Baby Triceratops around a speckled dino egg */
function PrehistoricDinos({ isWon }: { isWon: boolean }) {
  const trexRef = useRef<Group>(null)
  const trexTailRef = useRef<Group>(null)
  const trikeHeadRef = useRef<Group>(null)
  const greenTex = useMemo(() => getPlushGradientTexture('#4ade80', '#15803d'), [])
  const oliveTex = useMemo(() => getPlushGradientTexture('#a3e635', '#4d7c0f'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (trexRef.current) {
      const hop = Math.abs(Math.sin(t * (isWon ? 6.5 : 2.6)))
      trexRef.current.position.y = 0.22 + hop * (isWon ? 0.22 : 0.06)
    }
    if (trexTailRef.current) {
      trexTailRef.current.rotation.y = Math.sin(t * 3.4) * 0.42
    }
    if (trikeHeadRef.current) {
      trikeHeadRef.current.rotation.x = Math.sin(t * 1.4) * 0.18
      trikeHeadRef.current.rotation.y = Math.cos(t * 0.9) * 0.2
    }
  })

  return (
    <group>
      {/* Baby T-Rex */}
      <group ref={trexRef} position={[0.1, 0.22, 6.25]} rotation={[0, 0.45, 0]}>
        <mesh position={[0, 0.28, 0]} scale={[0.85, 1.15, 0.95]} castShadow>
          <sphereGeometry args={[0.22, 12, 12]} />
          <meshStandardMaterial map={greenTex} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.56, 0.14]} scale={[0.92, 0.85, 1.25]} castShadow>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshStandardMaterial map={greenTex} roughness={0.85} />
        </mesh>
        <group ref={trexTailRef} position={[0, 0.22, -0.22]}>
          <mesh position={[0, -0.02, -0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.09, 0.42, 7]} />
            <meshStandardMaterial color="#22c55e" roughness={0.86} />
          </mesh>
        </group>
      </group>

      {/* Speckled Dino Egg */}
      <mesh position={[1.0, 0.34, 6.45]} scale={[0.82, 1.12, 0.82]} castShadow>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.82} />
      </mesh>

      {/* Baby Triceratops */}
      <group position={[1.85, 0.22, 6.3]} rotation={[0, -0.65, 0]}>
        <mesh position={[0, 0.24, 0]} scale={[0.95, 0.88, 1.25]} castShadow>
          <sphereGeometry args={[0.22, 12, 12]} />
          <meshStandardMaterial map={oliveTex} roughness={0.88} />
        </mesh>
        <group ref={trikeHeadRef} position={[0, 0.34, 0.26]}>
          <mesh castShadow>
            <sphereGeometry args={[0.15, 12, 12]} />
            <meshStandardMaterial map={oliveTex} roughness={0.88} />
          </mesh>
          {/* Frill collar */}
          <mesh position={[0, 0.08, -0.08]} rotation={[-0.3, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.16, 0.05, 10]} />
            <meshStandardMaterial color="#84cc16" roughness={0.88} />
          </mesh>
          {([-0.07, 0.07] as const).map((x, idx) => (
            <mesh key={`tr-horn-${idx}`} position={[x, 0.12, 0.12]} rotation={[0.9, 0, 0]}>
              <coneGeometry args={[0.026, 0.13, 6]} />
              <meshStandardMaterial color="#fef3c7" roughness={0.75} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

/** Tiny Planets: Zero-G Floating Astro Fox & Twinkling Star Sprite */
function TinyPlanetsMascots({ isWon }: { isWon: boolean }) {
  const foxRef = useRef<Group>(null)
  const foxTailRef = useRef<Group>(null)
  const starRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (foxRef.current) {
      foxRef.current.position.y = 0.32 + Math.sin(t * 1.8) * 0.12
      foxRef.current.rotation.z = Math.sin(t * 1.1) * 0.08
    }
    if (foxTailRef.current) {
      foxTailRef.current.rotation.y = Math.sin(t * 3.0) * 0.42
    }
    if (starRef.current) {
      starRef.current.position.y = 0.48 + Math.cos(t * (isWon ? 5.5 : 2.4)) * 0.16
      starRef.current.rotation.y = t * 1.2
    }
  })

  return (
    <group>
      {/* Zero-G Astro Fox */}
      <group ref={foxRef} position={[-0.2, 0.32, 6.25]} rotation={[0, 0.35, 0]}>
        {/* Spacesuit torso */}
        <mesh position={[0, 0.22, 0]} castShadow>
          <capsuleGeometry args={[0.14, 0.14, 6, 10]} />
          <meshStandardMaterial color="#f97316" roughness={0.6} />
        </mesh>
        {/* Fox head inside glass helmet */}
        <mesh position={[0, 0.46, 0]}>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial color="#ea580c" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.47, 0]}>
          <sphereGeometry args={[0.21, 14, 14]} />
          <meshStandardMaterial
            color="#e0f2fe"
            transparent
            opacity={0.34}
            roughness={0.1}
            metalness={0.1}
          />
        </mesh>
        <group ref={foxTailRef} position={[0, 0.18, -0.16]}>
          <mesh position={[0, 0.04, -0.14]} rotation={[Math.PI / 2.6, 0, 0]}>
            <coneGeometry args={[0.09, 0.32, 8]} />
            <meshStandardMaterial color="#fb923c" roughness={0.9} />
          </mesh>
        </group>
      </group>

      {/* Happy Glowing Star Sprite */}
      <group ref={starRef} position={[1.45, 0.48, 6.35]}>
        <mesh>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#fbbf24"
            emissiveIntensity={0.85}
            roughness={0.3}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  )
}

/** Clockwork City: Articulated Wind-up Mechanical Owl & Clockwork Pup */
function ClockworkMascots({ isWon }: { isWon: boolean }) {
  const owlHeadRef = useRef<Group>(null)
  const owlKeyRef = useRef<Group>(null)
  const pupTailRef = useRef<Group>(null)
  const pupBodyRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (owlHeadRef.current) {
      owlHeadRef.current.rotation.y = Math.sin(t * 1.3) * 0.35
      owlHeadRef.current.rotation.z = Math.cos(t * 1.1) * 0.1
    }
    if (owlKeyRef.current) {
      owlKeyRef.current.rotation.z = t * (isWon ? 7.5 : 3.2)
    }
    if (pupTailRef.current) {
      pupTailRef.current.rotation.y = Math.sin(t * 5.8) * 0.48
    }
    if (pupBodyRef.current) {
      pupBodyRef.current.position.y = Math.abs(Math.sin(t * 3.0)) * 0.045
    }
  })

  return (
    <group>
      {/* Brass Clockwork Owl */}
      <group position={[0.1, 0.22, 6.3]} rotation={[0, 0.25, 0]}>
        <mesh position={[0, 0.24, 0]} scale={[0.92, 1.15, 0.88]} castShadow>
          <sphereGeometry args={[0.2, 12, 12]} />
          <meshStandardMaterial color="#b47b32" metalness={0.55} roughness={0.42} />
        </mesh>
        <group ref={owlHeadRef} position={[0, 0.48, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial color="#d4a04a" metalness={0.52} roughness={0.42} />
          </mesh>
          {([-0.065, 0.065] as const).map((x, i) => (
            <mesh key={`ow-eye-${i}`} position={[x, 0.03, 0.14]}>
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshStandardMaterial
                color="#67e8f9"
                emissive="#22d3ee"
                emissiveIntensity={0.85}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
        {/* Spinning Side Wind-up Key */}
        <group ref={owlKeyRef} position={[-0.24, 0.28, 0]}>
          <mesh>
            <torusGeometry args={[0.085, 0.022, 6, 12]} />
            <meshStandardMaterial color="#fde047" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* Clockwork Brass Pup */}
      <group position={[1.45, 0.22, 6.35]} rotation={[0, -0.45, 0]}>
        <group ref={pupBodyRef}>
          <mesh position={[0, 0.22, 0]} scale={[0.88, 0.85, 1.25]} castShadow>
            <sphereGeometry args={[0.19, 12, 12]} />
            <meshStandardMaterial color="#c98b3e" metalness={0.52} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.4, 0.2]} castShadow>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshStandardMaterial color="#dfa352" metalness={0.5} roughness={0.45} />
          </mesh>
          <group ref={pupTailRef} position={[0, 0.28, -0.24]}>
            <mesh position={[0, 0.08, -0.06]} rotation={[-0.6, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.032, 0.2, 6]} />
              <meshStandardMaterial color="#92400e" metalness={0.6} roughness={0.4} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

export default function LivingWorldActors25D({ mapId }: { mapId: MapId }) {
  const isWon = useSudokuStore((s) => s.isWon)

  if (mapId === 'vietnam') {
    return (
      <group>
        {/* Chú Trâu Con gặm cỏ, vẫy tai & phe phẩy đuôi bên thảm cỏ trước sân */}
        <LifelikeWaterBuffalo position={[3.2, 0.22, 6.2]} rotationY={-0.75} />
        {/* Đàn 3 chú Vịt Trắng lạch bạch bước đi, vỗ cánh quanh bờ cỏ */}
        <LifelikeDuck center={[0.8, 0.22, 6.45]} radiusX={0.85} radiusZ={0.55} speed={0.42} phase={0} />
        <LifelikeDuck center={[1.4, 0.22, 6.75]} radiusX={0.7} radiusZ={0.48} speed={0.38} phase={2.1} />
        <LifelikeDuck center={[0.2, 0.22, 6.65]} radiusX={0.62} radiusZ={0.45} speed={0.45} phase={4.3} />
      </group>
    )
  }

  if (mapId === 'ocean') {
    return (
      <group>
        {/* Bé Rùa Biển quạt vây bơi nhịp nhàng */}
        <LifelikeSeaTurtle position={[-0.6, 0.24, 6.35]} />
        {/* Bé Bạch Tuộc Tím nhún thân & uốn 6 xúc tu mềm mại */}
        <LifelikeOctopus position={[1.45, 0.24, 6.5]} />
        {/* Đàn cá san hô vẫy đuôi bơi êm dịu quanh rạn */}
        <CalmReefFishSchool />
      </group>
    )
  }

  if (mapId === 'garden') {
    return (
      <group>
        <LifelikeExplorerAnt position={[-0.9, 0.22, 6.25]} />
        <LifelikeLadybug position={[0.65, 0.22, 6.4]} />
      </group>
    )
  }

  if (mapId === 'candy') {
    return <CandyKingdomMascots isWon={isWon} />
  }

  if (mapId === 'toy') {
    return <ToyWorldMascots isWon={isWon} />
  }

  if (mapId === 'prehistoric') {
    return <PrehistoricDinos isWon={isWon} />
  }

  if (mapId === 'planets') {
    return <TinyPlanetsMascots isWon={isWon} />
  }

  if (mapId === 'clockwork') {
    return <ClockworkMascots isWon={isWon} />
  }

  if (mapId === 'winter') {
    return (
      <group>
        <LifelikeBabyDragon
          position={[2.4, 0.22, 6.3]}
          bodyColor="#60a5fa"
          bellyColor="#e0f2fe"
          wingColor="#38bdf8"
          isWon={isWon}
        />
        <LifelikeGrazingSheep position={[0.5, 0.22, 6.35]} woolColor="#f8fafc" scarfColor="#dc2626" />
      </group>
    )
  }

  if (mapId === 'spring') {
    return (
      <group>
        <LifelikeGrazingSheep position={[-1.4, 0.22, 6.1]} woolColor="#faf5ea" phase={0} />
        <LifelikeGrazingSheep position={[0.1, 0.22, 6.35]} woolColor="#f5efe2" phase={2.6} />
        <LifelikeBabyDragon
          position={[1.8, 0.22, 6.3]}
          bodyColor="#34d399"
          bellyColor="#fef9c3"
          wingColor="#5eead4"
          isWon={isWon}
        />
      </group>
    )
  }

  return (
    <group>
      <LifelikeGrazingSheep position={[-0.3, 0.22, 6.25]} woolColor="#f5ebd6" scarfColor="#ea580c" />
      <LifelikeBabyDragon
        position={[1.9, 0.22, 6.25]}
        bodyColor="#f97316"
        bellyColor="#fef08a"
        wingColor="#fbbf24"
        isWon={isWon}
      />
    </group>
  )
}
