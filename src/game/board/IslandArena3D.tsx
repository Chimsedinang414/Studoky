/**
 * IslandArena3D — Enhanced Floating Island Arena with premium materials.
 *
 * Upgrades from Phase 2-3:
 * - MeshPhysicalMaterial for metallic surfaces (gold trims, torch bowls)
 * - Emissive torch flames with animated glow
 * - Layered rock formation with color variation
 * - Vegetation (grass patches, bushes) for organic feel
 * - Enhanced cannon pedestal with rune glow ring
 * - Distant floating islands with depth fog
 */

import { useRef, useMemo } from 'react'
import { PointLight, Mesh, MeshStandardMaterial } from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'

const COLORS = {
  island: '#1a2744',
  islandDark: '#111c33',
  stone: '#2b3550',
  stoneTrim: '#3d4a66',
  gold: '#d4a543',
  goldDark: '#a07828',
  grass: '#4a8c3a',
  grassDark: '#2f6628',
  torch: '#fb923c',
  torchGlow: '#f97316',
  rock: '#4a4050',
  rockDark: '#2e2832',
  cannon: '#c08a3a',
  runeGlow: '#5fd8ff',
} as const

export default function IslandArena3D() {
  const torchLights = [
    useRef<PointLight>(null),
    useRef<PointLight>(null),
    useRef<PointLight>(null),
    useRef<PointLight>(null),
  ]
  const flameRefs = [
    useRef<Mesh>(null),
    useRef<Mesh>(null),
    useRef<Mesh>(null),
    useRef<Mesh>(null),
  ]
  const runeRingRef = useRef<Mesh>(null)

  // Animate torch flickering + rune ring pulse
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const flicker1 = 5 + Math.sin(t * 10) * 1.0 + Math.cos(t * 23) * 0.5
    const flicker2 = 5 + Math.cos(t * 12) * 1.0 + Math.sin(t * 19) * 0.5

    const intensities = [flicker1, flicker2, flicker1 * 0.9, flicker2 * 0.9]
    torchLights.forEach((ref, i) => {
      if (ref.current) ref.current.intensity = intensities[i]
    })

    // Flame scale animation
    flameRefs.forEach((ref, i) => {
      if (ref.current) {
        const s = 1 + Math.sin(t * 8 + i * 2) * 0.15
        ref.current.scale.set(s, 1 + Math.sin(t * 6 + i) * 0.2, s)
      }
    })

    // Rune ring pulse
    if (runeRingRef.current) {
      const mat = runeRingRef.current.material as MeshStandardMaterial
      mat.emissiveIntensity = 2.0 + Math.sin(t * 2.5) * 0.8
    }
  })

  // Corner pedestal coordinates
  const cornerPositions: [number, number, number][] = [
    [-5.8, 0, -5.8],
    [5.8, 0, -5.8],
    [-5.8, 0, 5.8],
    [5.8, 0, 5.8],
  ]

  // Grass tuft positions around island edge
  const grassTufts = useMemo(() => {
    const tufts: { pos: [number, number, number]; scale: number; rot: number }[] = []
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2
      const r = 7.0 + (i % 3) * 0.5
      const x = Math.cos(angle) * r
      const z = Math.sin(angle) * r
      // Avoid cannon pedestal area (z > 6, x near 0)
      if (z > 5.5 && Math.abs(x) < 3.5) continue
      tufts.push({
        pos: [x, -0.15, z],
        scale: 0.3 + (i % 4) * 0.15,
        rot: angle + (i % 3) * 0.5,
      })
    }
    return tufts
  }, [])

  return (
    <group position={[0, -0.2, 0]}>
      {/* ── Main Floating Island Body ── */}

      {/* Top grass layer */}
      <mesh position={[0, -0.55, 0]} receiveShadow>
        <cylinderGeometry args={[8.2, 7.6, 0.3, 12]} />
        <meshStandardMaterial color={COLORS.grass} roughness={0.95} flatShading />
      </mesh>

      {/* Stone body */}
      <mesh position={[0, -0.75, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[7.8, 6.5, 1.0, 8]} />
        <meshPhysicalMaterial
          color={COLORS.island}
          roughness={0.85}
          metalness={0.15}
          flatShading
        />
      </mesh>

      {/* Under-rock stalactite formation */}
      <mesh position={[0, -2.5, 0]} castShadow>
        <cylinderGeometry args={[6.5, 3.0, 3.0, 8]} />
        <meshStandardMaterial color={COLORS.rock} roughness={1} flatShading />
      </mesh>
      <mesh position={[1.5, -4.5, -0.8]} castShadow>
        <coneGeometry args={[2.0, 3.5, 6]} />
        <meshStandardMaterial color={COLORS.rockDark} roughness={1} flatShading />
      </mesh>
      <mesh position={[-2.0, -3.8, 1.2]} rotation={[0.15, 0, -0.1]} castShadow>
        <coneGeometry args={[1.5, 2.5, 5]} />
        <meshStandardMaterial color={COLORS.rockDark} roughness={1} flatShading />
      </mesh>

      {/* ── Island Stone Trim / Border ── */}
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[11.5, 0.25, 11.5]} />
        <meshPhysicalMaterial
          color={COLORS.stoneTrim}
          roughness={0.55}
          metalness={0.4}
          clearcoat={0.2}
          clearcoatRoughness={0.6}
        />
      </mesh>

      {/* Gold Decorative Corner Trim */}
      <RoundedBox args={[11.7, 0.1, 11.7]} radius={0.05} position={[0, -0.02, 0]}>
        <meshPhysicalMaterial
          color={COLORS.gold}
          roughness={0.25}
          metalness={0.9}
          clearcoat={0.4}
          clearcoatRoughness={0.3}
        />
      </RoundedBox>

      {/* ── Grass Tufts around edges ── */}
      {grassTufts.map((tuft, i) => (
        <group key={`grass-${i}`} position={tuft.pos} rotation={[0, tuft.rot, 0]}>
          {/* Small grass blade cluster */}
          <mesh position={[0, tuft.scale * 0.4, 0]} castShadow>
            <coneGeometry args={[tuft.scale * 0.3, tuft.scale * 1.0, 4]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? COLORS.grass : COLORS.grassDark}
              roughness={0.9}
              flatShading
            />
          </mesh>
          <mesh position={[tuft.scale * 0.15, tuft.scale * 0.3, tuft.scale * 0.1]} rotation={[0, 0.8, 0.15]} castShadow>
            <coneGeometry args={[tuft.scale * 0.2, tuft.scale * 0.7, 4]} />
            <meshStandardMaterial color={COLORS.grassDark} roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}

      {/* ── 4 Corner Stone Pedestals with Fire Torches ── */}
      {cornerPositions.map(([cx, cy, cz], index) => (
        <group key={`pedestal-${index}`} position={[cx, cy, cz]}>
          {/* Pedestal Base — layered stone */}
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.95, 0.6, 0.95]} />
            <meshPhysicalMaterial
              color={COLORS.stone}
              roughness={0.7}
              metalness={0.35}
              clearcoat={0.1}
            />
          </mesh>
          <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.3, 0.8]} />
            <meshPhysicalMaterial
              color={COLORS.island}
              roughness={0.65}
              metalness={0.4}
            />
          </mesh>

          {/* Gold Trim Ring */}
          <mesh position={[0, 0.78, 0]}>
            <boxGeometry args={[0.9, 0.08, 0.9]} />
            <meshPhysicalMaterial
              color={COLORS.gold}
              roughness={0.2}
              metalness={0.95}
              clearcoat={0.5}
              clearcoatRoughness={0.2}
            />
          </mesh>

          {/* Torch Pillar */}
          <mesh position={[0, 1.0, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.14, 0.5, 8]} />
            <meshStandardMaterial color={COLORS.stone} roughness={0.8} metalness={0.3} />
          </mesh>

          {/* Torch Bowl — metallic */}
          <mesh position={[0, 1.3, 0]}>
            <cylinderGeometry args={[0.35, 0.18, 0.3, 16]} />
            <meshPhysicalMaterial
              color="#0f172a"
              roughness={0.3}
              metalness={0.8}
              clearcoat={0.3}
            />
          </mesh>

          {/* Animated Flame — multi-layer for volume feel */}
          <group position={[0, 1.45, 0]}>
            {/* Outer flame glow */}
            <mesh ref={flameRefs[index]} castShadow>
              <coneGeometry args={[0.25, 0.55, 12]} />
              <meshStandardMaterial
                color="#ffcc44"
                emissive={COLORS.torchGlow}
                emissiveIntensity={3}
                roughness={0.2}
                transparent
                opacity={0.9}
                toneMapped={false}
              />
            </mesh>
            {/* Inner flame core (brighter) */}
            <mesh position={[0, 0.05, 0]} scale={[0.5, 0.7, 0.5]}>
              <coneGeometry args={[0.2, 0.4, 8]} />
              <meshStandardMaterial
                color="#fffbe6"
                emissive="#ffe066"
                emissiveIntensity={4}
                roughness={0.1}
                transparent
                opacity={0.85}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Point Light Source */}
          <pointLight
            ref={torchLights[index]}
            position={[0, 1.7, 0]}
            color="#ff8a00"
            distance={10}
            decay={2}
            intensity={5}
          />
        </group>
      ))}

      {/* ── Raised Cannon Stone Platform Pedestal ── */}
      <group position={[0, 1.5, 8.5]}>
        {/* Main cylinder body */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.0, 2.4, 3.0, 32]} />
          <meshPhysicalMaterial
            color={COLORS.island}
            roughness={0.6}
            metalness={0.35}
            clearcoat={0.15}
          />
        </mesh>
        {/* Top gold ring */}
        <mesh position={[0, 1.45, 0]}>
          <cylinderGeometry args={[2.2, 2.2, 0.15, 32]} />
          <meshPhysicalMaterial
            color={COLORS.cannon}
            metalness={0.92}
            roughness={0.2}
            clearcoat={0.5}
          />
        </mesh>

        {/* Glowing Rune Ring on cannon pedestal */}
        <mesh
          ref={runeRingRef}
          position={[0, 1.54, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[1.5, 1.65, 48]} />
          <meshStandardMaterial
            color={COLORS.runeGlow}
            emissive={COLORS.runeGlow}
            emissiveIntensity={2}
            toneMapped={false}
            transparent
            opacity={0.8}
          />
        </mesh>

        {/* Rune tick marks */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2
          return (
            <mesh
              key={`rune-${i}`}
              position={[Math.cos(a) * 1.85, 1.55, Math.sin(a) * 1.85]}
              rotation={[-Math.PI / 2, 0, -a]}
            >
              <planeGeometry args={[0.2, 0.04]} />
              <meshBasicMaterial color={COLORS.runeGlow} toneMapped={false} />
            </mesh>
          )
        })}

        <pointLight
          position={[0, 1.7, 0]}
          color={COLORS.runeGlow}
          intensity={2}
          distance={5}
        />
      </group>

      {/* ── Distant Floating Islands (Atmosphere) ── */}
      <DistantIsland position={[-28, -4, -22]} scale={1.3} seed={0} />
      <DistantIsland position={[24, -2, -28]} scale={1.0} seed={1} />
      <DistantIsland position={[0, -10, -38]} scale={2.2} seed={2} />
      <DistantIsland position={[-35, 3, 5]} scale={0.8} seed={3} />
      <DistantIsland position={[38, -6, -5]} scale={0.9} seed={4} />
    </group>
  )
}

/** Small distant floating island for background atmosphere */
function DistantIsland({
  position,
  scale = 1,
  seed = 0,
}: {
  position: [number, number, number]
  scale?: number
  seed?: number
}) {
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.4 + seed * 3) * 0.6
    }
  })

  return (
    <group scale={scale}>
      {/* Rock body */}
      <mesh ref={ref} position={position} castShadow>
        <dodecahedronGeometry args={[4]} />
        <meshStandardMaterial
          color={seed % 2 === 0 ? '#1a2540' : '#14203a'}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Small green top cap */}
      <mesh position={[position[0], position[1] + 3.2, position[2]]}>
        <cylinderGeometry args={[2.5, 3.0, 0.5, 6]} />
        <meshStandardMaterial color="#3a7a2e" roughness={1} flatShading />
      </mesh>
    </group>
  )
}
