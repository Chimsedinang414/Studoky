/**
 * NaturalFlora3D — Reusable High-Craft Organic 3D Botanical Components for Diorama Maps.
 *
 * Replaces rigid geometric primitives (spheres on bamboo poles, flat box palm fronds,
 * static flower discs) with graceful, gently swaying botanical geometry:
 * - `LayeredBambooClump3D`: Segmented arching bamboo culms with delicate layered leaf fans
 * - `AnimatedLotusPond3D`: Bobbing notched lily pads, multi-tier sculpted lotus & expanding ripple
 * - `StylizedGrassAndWildflowers3D`: Curved ground-hugging grass tufts & blossoms for tree bases
 * - `LushPrehistoricPalm3D`: Curved ringed trunk with gracefully drooping arched palm fronds
 * - `SwayingSeaKelp3D`: Undulating tapered multi-segment underwater kelp ribbons
 */

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Shape, ShapeGeometry, type Group, type Mesh } from 'three'
import { getFoliageTexture } from '../textures/stylizedTextures'

let cachedLeafBladeGeom: ShapeGeometry | null = null
function getSlenderLeafBladeGeometry(): ShapeGeometry {
  if (cachedLeafBladeGeom) return cachedLeafBladeGeom
  const s = new Shape()
  s.moveTo(0, 0)
  s.quadraticCurveTo(0.11, 0.24, 0, 0.62)
  s.quadraticCurveTo(-0.11, 0.24, 0, 0)
  s.closePath()
  cachedLeafBladeGeom = new ShapeGeometry(s, 6)
  return cachedLeafBladeGeom
}

let cachedPalmFrondGeom: ShapeGeometry | null = null
function getPalmFrondGeometry(): ShapeGeometry {
  if (cachedPalmFrondGeom) return cachedPalmFrondGeom
  const s = new Shape()
  s.moveTo(0, 0)
  s.bezierCurveTo(0.26, 0.28, 0.34, 0.85, 0.0, 1.48)
  s.bezierCurveTo(-0.34, 0.85, -0.26, 0.28, 0, 0)
  s.closePath()
  cachedPalmFrondGeom = new ShapeGeometry(s, 8)
  return cachedPalmFrondGeom
}

/** Graceful Vietnamese Bamboo Grove with arched jointed culms & tiered leaf fans */
export function LayeredBambooClump3D({
  position,
  scale = 1,
  seed = 1,
}: {
  position: readonly [number, number, number]
  scale?: number
  seed?: number
}) {
  const groupRef = useRef<Group>(null)
  const leafGeom = useMemo(() => getSlenderLeafBladeGeometry(), [])
  const leafTex = useMemo(() => getFoliageTexture('#bef264', '#5ea641', '#2c5c20'), [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()
    groupRef.current.rotation.z = Math.sin(t * 1.1 + seed) * 0.036
    groupRef.current.rotation.x = Math.cos(t * 0.85 + seed) * 0.022
  })

  const stalks = [
    { x: -0.38, z: -0.22, h: 2.75, tiltX: 0.09, tiltZ: 0.1 },
    { x: 0.0, z: 0.0, h: 3.3, tiltX: -0.05, tiltZ: -0.04 },
    { x: 0.4, z: 0.16, h: 2.5, tiltX: 0.11, tiltZ: -0.09 },
    { x: -0.16, z: 0.36, h: 2.9, tiltX: -0.08, tiltZ: 0.07 },
    { x: 0.26, z: -0.34, h: 2.65, tiltX: 0.06, tiltZ: -0.08 },
    { x: -0.45, z: 0.18, h: 2.2, tiltX: 0.13, tiltZ: 0.12 },
  ] as const

  return (
    <group ref={groupRef} position={[position[0], position[1], position[2]]} scale={scale}>
      {stalks.map((s, idx) => (
        <group key={`culm-${idx}`} position={[s.x, 0, s.z]} rotation={[s.tiltX, idx * 0.9, s.tiltZ]}>
          {/* Lower culm segment */}
          <mesh position={[0, s.h * 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.056, 0.072, s.h * 0.56, 8]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#5ea342' : '#74b84d'} roughness={0.68} />
          </mesh>
          {/* Upper gently curved culm segment */}
          <group position={[0, s.h * 0.54, 0]} rotation={[0.08, 0, 0.07]}>
            <mesh position={[0, s.h * 0.24, 0]} castShadow>
              <cylinderGeometry args={[0.036, 0.055, s.h * 0.48, 8]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#6eb84b' : '#82c857'} roughness={0.68} />
            </mesh>
            {/* Bamboo node rings */}
            {[0.0, 0.22, 0.42].map((off, jIdx) => (
              <mesh key={`u-joint-${jIdx}`} position={[0, s.h * off, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.052 - jIdx * 0.006, 0.013, 6, 10]} />
                <meshStandardMaterial color="#d9f99d" roughness={0.72} />
              </mesh>
            ))}

            {/* Tiered delicate fanned bamboo leaf sprays (2 heights along upper stalk) */}
            {[0.28, 0.48].map((hFrac, tierIdx) => (
              <group key={`spray-${tierIdx}`} position={[0, s.h * hFrac, 0]}>
                {[0, 1, 2, 3, 4].map((bIdx) => {
                  const yaw = (bIdx / 5) * Math.PI * 2 + tierIdx * 0.7 + idx
                  const pitch = 0.65 + (bIdx % 2) * 0.26
                  const leafScale = tierIdx === 1 ? 1.08 : 0.88
                  return (
                    <mesh
                      key={`leaf-${bIdx}`}
                      geometry={leafGeom}
                      rotation={[pitch, yaw, 0]}
                      scale={[leafScale, leafScale, leafScale]}
                      castShadow
                    >
                      <meshStandardMaterial
                        map={leafTex}
                        color={bIdx % 2 === 0 ? '#ffffff' : '#dcfce7'}
                        roughness={0.82}
                        side={DoubleSide}
                      />
                    </mesh>
                  )
                })}
              </group>
            ))}
          </group>
          {/* Lower node ring */}
          <mesh position={[0, s.h * 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.066, 0.014, 6, 10]} />
            <meshStandardMaterial color="#cde794" roughness={0.72} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Gently bobbing Lotus & Lily Pads with expanding subtle water ripple ring */
export function AnimatedLotusPond3D({
  position,
  seed = 1,
}: {
  position: readonly [number, number, number]
  seed?: number
}) {
  const clusterRef = useRef<Group>(null)
  const rippleRef = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (clusterRef.current) {
      clusterRef.current.position.y = position[1] + Math.sin(t * 1.7 + seed) * 0.018
      clusterRef.current.rotation.y = Math.sin(t * 0.55 + seed) * 0.06
    }
    if (rippleRef.current) {
      const cycle = (t * 0.36 + seed * 0.3) % 1
      const s = 0.65 + cycle * 1.15
      rippleRef.current.scale.set(s, s, 1)
      const mat = rippleRef.current.material as { opacity?: number }
      if (typeof mat.opacity === 'number') {
        mat.opacity = Math.sin(cycle * Math.PI) * 0.36
      }
    }
  })

  return (
    <group>
      {/* Subtle concentric expanding water ripple on the stream surface */}
      <mesh
        ref={rippleRef}
        position={[position[0], position[1] - 0.01, position[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.38, 0.44, 24]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.25} depthWrite={false} />
      </mesh>

      <group ref={clusterRef} position={[position[0], position[1], position[2]]}>
        {/* Notched layered emerald lily pads */}
        {(
          [
            [0, 0, 0.36, 0.2],
            [0.46, 0.22, 0.3, 1.8],
            [-0.4, 0.26, 0.27, 3.4],
            [-0.14, -0.34, 0.24, 5.1],
          ] as const
        ).map(([x, z, r, rot], idx) => (
          <mesh key={`pad-${idx}`} position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, rot]}>
            <circleGeometry args={[r, 16, 0, Math.PI * 1.86]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#3f9142' : '#52ab48'}
              roughness={0.78}
            />
          </mesh>
        ))}

        {/* Two-tier blooming Vietnamese pink lotus */}
        <group position={[0.04, 0.07, 0.02]}>
          {/* Outer open petals */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const ang = (i / 7) * Math.PI * 2
            return (
              <mesh
                key={`outer-petal-${i}`}
                position={[Math.cos(ang) * 0.12, 0.04, Math.sin(ang) * 0.12]}
                rotation={[Math.sin(ang) * 0.72, ang, -Math.cos(ang) * 0.72]}
              >
                <coneGeometry args={[0.068, 0.2, 6]} />
                <meshStandardMaterial
                  color="#f472b6"
                  emissive="#f472b6"
                  emissiveIntensity={0.2}
                  roughness={0.62}
                />
              </mesh>
            )
          })}
          {/* Inner cupped glowing petals */}
          {[0, 1, 2, 3, 4].map((i) => {
            const ang = (i / 5) * Math.PI * 2 + 0.3
            return (
              <mesh
                key={`inner-petal-${i}`}
                position={[Math.cos(ang) * 0.065, 0.075, Math.sin(ang) * 0.065]}
                rotation={[Math.sin(ang) * 0.35, ang, -Math.cos(ang) * 0.35]}
              >
                <coneGeometry args={[0.052, 0.17, 6]} />
                <meshStandardMaterial
                  color="#fbcfe8"
                  emissive="#f9a8d4"
                  emissiveIntensity={0.28}
                  roughness={0.58}
                />
              </mesh>
            )
          })}
          {/* Warm golden stamen heart */}
          <mesh position={[0, 0.095, 0]}>
            <sphereGeometry args={[0.058, 10, 10]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#facc15"
              emissiveIntensity={0.65}
            />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Ground-hugging curved grass tufts & optional wildflowers swaying gently beside trees & streams */
export function StylizedGrassAndWildflowers3D({
  position,
  scale = 1,
  grassColor = '#58a846',
  tipColor = '#a3e635',
  flowerColor,
  seed = 1,
}: {
  position: readonly [number, number, number]
  scale?: number
  grassColor?: string
  tipColor?: string
  flowerColor?: string
  seed?: number
}) {
  const tuftRef = useRef<Group>(null)
  const bladeGeom = useMemo(() => getSlenderLeafBladeGeometry(), [])

  useFrame(({ clock }) => {
    if (!tuftRef.current) return
    const t = clock.getElapsedTime()
    tuftRef.current.rotation.z = Math.sin(t * 1.55 + seed) * 0.055
    tuftRef.current.rotation.x = Math.cos(t * 1.2 + seed) * 0.035
  })

  return (
    <group ref={tuftRef} position={[position[0], position[1], position[2]]} scale={scale}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const ang = (i / 7) * Math.PI * 2 + seed * 0.4
        const rad = 0.08 + (i % 3) * 0.08
        const hScale = 0.72 + (i % 3) * 0.24
        return (
          <mesh
            key={`blade-${i}`}
            geometry={bladeGeom}
            position={[Math.cos(ang) * rad, 0, Math.sin(ang) * rad]}
            rotation={[0.28 + (i % 2) * 0.16, ang, 0]}
            scale={[0.85, hScale, 0.85]}
          >
            <meshStandardMaterial
              color={i % 2 === 0 ? grassColor : tipColor}
              roughness={0.86}
              side={DoubleSide}
            />
          </mesh>
        )
      })}

      {flowerColor &&
        [0, 1, 2].map((fIdx) => {
          const ang = fIdx * 2.1 + seed
          return (
            <group
              key={`flw-${fIdx}`}
              position={[Math.cos(ang) * 0.18, 0.34 + fIdx * 0.05, Math.sin(ang) * 0.18]}
            >
              <mesh>
                <sphereGeometry args={[0.055, 8, 8]} />
                <meshStandardMaterial
                  color={flowerColor}
                  emissive={flowerColor}
                  emissiveIntensity={0.22}
                  roughness={0.7}
                />
              </mesh>
              <mesh position={[0, 0.035, 0]}>
                <sphereGeometry args={[0.025, 6, 6]} />
                <meshStandardMaterial color="#fef08a" roughness={0.6} />
              </mesh>
            </group>
          )
        })}
    </group>
  )
}

/** Arched Prehistoric Palm Tree with ringed curved trunk & tapered sweeping palm fronds */
export function LushPrehistoricPalm3D({
  position,
  scale = 1,
  seed = 1,
}: {
  position: readonly [number, number, number]
  scale?: number
  seed?: number
}) {
  const crownRef = useRef<Group>(null)
  const frondGeom = useMemo(() => getPalmFrondGeometry(), [])
  const frondTex = useMemo(() => getFoliageTexture('#84cc16', '#3f8a36', '#1e4d20'), [])

  useFrame(({ clock }) => {
    if (!crownRef.current) return
    const t = clock.getElapsedTime()
    crownRef.current.rotation.z = Math.sin(t * 1.2 + seed) * 0.045
    crownRef.current.rotation.x = Math.cos(t * 0.95 + seed) * 0.03
  })

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      {/* Segmented gently curving palm trunk */}
      {[0, 1, 2, 3, 4].map((seg) => {
        const y = 0.24 + seg * 0.44
        const bendX = seg * seg * 0.022
        const rBot = 0.22 - seg * 0.022
        const rTop = 0.19 - seg * 0.022
        return (
          <mesh
            key={`trunk-seg-${seg}`}
            position={[bendX, y, 0]}
            rotation={[0, 0, -seg * 0.045]}
            castShadow
          >
            <cylinderGeometry args={[rTop, rBot, 0.48, 8]} />
            <meshStandardMaterial
              color={seg % 2 === 0 ? '#784e30' : '#633e24'}
              roughness={0.92}
            />
          </mesh>
        )
      })}

      {/* Swaying palm crown with 8 arched tapered fronds + coconuts */}
      <group ref={crownRef} position={[0.36, 2.28, 0]}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const ang = (i / 8) * Math.PI * 2
          const droop = i % 2 === 0 ? 1.18 : 0.88
          return (
            <mesh
              key={`frond-${i}`}
              geometry={frondGeom}
              rotation={[droop, ang, 0]}
              scale={[1.05, 1.05, 1.05]}
              castShadow
            >
              <meshStandardMaterial
                map={frondTex}
                color={i % 2 === 0 ? '#ffffff' : '#d9f99d'}
                roughness={0.82}
                side={DoubleSide}
              />
            </mesh>
          )
        })}
        {[0, 1, 2].map((cIdx) => {
          const ang = (cIdx / 3) * Math.PI * 2
          return (
            <mesh key={`nut-${cIdx}`} position={[Math.cos(ang) * 0.15, -0.1, Math.sin(ang) * 0.15]}>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshStandardMaterial color="#5c381c" roughness={0.88} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

/** Undulating tapered underwater seaweed kelp ribbons for Ocean Depths 3D */
export function SwayingSeaKelp3D({
  position,
  seed = 1,
}: {
  position: readonly [number, number, number]
  seed?: number
}) {
  const ref = useRef<Group>(null)
  const frondGeom = useMemo(() => getSlenderLeafBladeGeometry(), [])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    ref.current.children.forEach((child, idx) => {
      child.rotation.z = Math.sin(t * 1.45 + seed + idx * 0.85) * 0.16
      child.rotation.x = Math.cos(t * 1.15 + seed + idx * 0.6) * 0.1
    })
  })

  return (
    <group ref={ref} position={[position[0], position[1], position[2]]}>
      {(
        [
          [-0.22, 0.0, 2.4, '#1f7a64'],
          [0.05, 0.12, 2.9, '#2ea37d'],
          [0.24, -0.08, 2.1, '#186655'],
          [-0.08, -0.2, 2.55, '#34b38a'],
        ] as const
      ).map(([x, z, h, col], idx) => (
        <mesh
          key={`kelp-blade-${idx}`}
          geometry={frondGeom}
          position={[x, 0, z]}
          rotation={[0, idx * 1.1, 0]}
          scale={[1.45, h, 1.45]}
        >
          <meshStandardMaterial
            color={col}
            emissive={col}
            emissiveIntensity={0.14}
            roughness={0.78}
            side={DoubleSide}
          />
        </mesh>
      ))}
    </group>
  )
}
