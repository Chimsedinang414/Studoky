/**
 * DioramaBase3D — Shared 3D Isometric Floating Island Architecture
 *
 * Implements the 9 foundational architectural landmarks shared across all 3 maps
 * (Winter Aurora, Spring Sanctuary, Autumn Amber):
 * 1. Square Multi-Strata Floating Cliff Base ([-9.2, 9.2]^2) + under-island stalactites + glowing cliff Crystal Clusters
 * 2. Recessed U-Shaped Stream & Twin Cascading Waterfalls (z=+9.25,x=-4.3 & x=+9.25,z=+2.3) with churning foam mist
 * 3. Two Curved Wooden Bridges ([-6.85, 0.08, -1.6] and [+6.85, 0.08, +1.1])
 * 4. Segmented Carved Stone Arena Frame (4.88 to 5.68)
 * 5. Front-Left Stone Staircase & 9 Glowing Rune Medallion Circles (z=+6.15, numbers 1..9)
 * 6. Four Corner Runic Stone Braziers ([±5.32, 0, ±5.32]) with seasonal flame colors
 * 7. Top-Left Ruined Stone Archway ([-7.75, 0, -1.6], facing +X into the left bridge)
 * 8. Top-Right Swirling Magic Portal ([+2.1, 0, -7.75], facing +Z) with dais, arch, 4 obelisks & PortalShaderMaterial
 * 9. Front-Bottom Cannon Turret Stone Pad ([6.55, 0, 6.55]) with inlaid glowing runic ring
 */

import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  Color,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  ShaderMaterial,
  type Sprite,
} from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import {
  ISLAND_HALF,
  SEASONAL_PALETTES,
  type DioramaBaseProps,
  type SeasonalDioramaPalette,
} from '../mapTypes'
import {
  createFlameShaderMaterial,
  createPortalShaderMaterial,
  createWaterShaderMaterial,
  updateShaderTime,
} from '../shaders/mapShaders'
import { getNatureSpriteTexture } from '../layers/NatureVFX25D'
import {
  getCliffRockTextures,
  getMasonryTextures,
  getTurfTextures,
  getWoodTextures,
} from '../textures/stylizedTextures'
import { getSculptedRockGeometry } from '../geometry/organicGeometries'

const CORNER_BRAZIER_COORDS: readonly [number, number, number][] = [
  [-5.32, 0, -5.32], // 0: Top (North-West)
  [5.32, 0, -5.32],  // 1: Right (North-East — cyan soul fire in Spring!)
  [-5.32, 0, 5.32],  // 2: Left (South-West)
  [5.32, 0, 5.32],   // 3: Front-Bottom (South-East)
]

function pseudoRand(seed: number): number {
  const s = Math.sin(seed * 91.345 + 17.13) * 43758.5453
  return s - Math.floor(s)
}

export default function DioramaBase3D({
  mapId,
  activeNumber,
  completedNumbers,
  isWon,
}: DioramaBaseProps) {
  const palette = SEASONAL_PALETTES[mapId]

  return (
    <group>
      {/* 1. Multi-Strata Square Floating Cliff Base, Turf Zones, Under-Rocks & Cliff Crystals */}
      <FloatingCliffStrata palette={palette} />

      {/* 2. Recessed U-Shaped Stream & Twin Cascading Waterfalls with Foam Mist */}
      <StreamAndTwinWaterfalls palette={palette} />

      {/* 3. Two Arched Wooden Bridges */}
      <CurvedWoodenBridge position={[-6.85, 0.08, -1.6]} />
      <CurvedWoodenBridge position={[6.85, 0.08, 1.1]} />

      {/* 4. Segmented Carved Stone Arena Frame (4.88 .. 5.68) */}
      <SegmentedStoneArenaFrame palette={palette} />

      {/* 5. Front-Left Stone Staircase & 9 Glowing Rune Medallion Circles (1..9) */}
      <RuneMedallionTerraceAndStairs
        palette={palette}
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
      />

      {/* 6. Four Corner Runic Stone Braziers */}
      <CornerRunicBraziers palette={palette} />

      {/* 7. Top-Left Ruined Stone Archway facing +X toward the left wooden bridge */}
      <RuinedStoneArchway palette={palette} />

      {/* 8. Top-Right Swirling Magic Portal & 4 Runic Obelisks */}
      <SwirlingMagicPortal ShrinePalette={palette} isWon={isWon} />

      {/* 9. Front-Bottom Cannon Turret Stone Pad at [6.55, 0, 6.55] */}
      <CannonTurretPad palette={palette} />
    </group>
  )
}

/**
 * 1. Square Multi-Strata Floating Cliff Base ([-9.2, 9.2] × [-9.2, 9.2])
 * Partitioned around the recessed U-shaped stream bed so water sits genuinely inside the island.
 */
function FloatingCliffStrata({ palette }: { palette: SeasonalDioramaPalette }) {
  const floatingPebblesRef = useRef<Group>(null)

  // Partitioned turf zones leaving exact recessed channels for the U-stream & 2 waterfall notches
  const turfZones = useMemo<
    readonly { pos: [number, number, number]; size: [number, number, number] }[]
  >(
    () => [
      // Central Sanctuary Island inside stream
      { pos: [0, -0.13, 0], size: [12.44, 0.26, 12.44] },
      // Front-Bottom Plaza & Staircase Ground (between Left Waterfall x=-3.65 and Right edge x=+9.2)
      { pos: [1.285, -0.13, 7.71], size: [12.87, 0.26, 2.98] },
      // Right-Front Plaza connecting Cannon corner up to Right Waterfall (z=+2.95..+6.22, x=+6.22..+9.2)
      { pos: [7.71, -0.13, 4.585], size: [2.98, 0.26, 3.27] },
      // Outer Top-Left Bank (behind Ruined Archway & Left Grove, x=-9.2..-7.48)
      { pos: [-8.34, -0.13, 0], size: [1.72, 0.26, 18.4] },
      // Outer Front-Left Pocket (Snowman / Fence corner to the left of Left Waterfall)
      { pos: [-6.215, -0.13, 8.34], size: [2.53, 0.26, 1.72] },
      // Outer Top-Right Bank (behind Portal & Northern Pines, z=-9.2..-7.48)
      { pos: [0.86, -0.13, -8.34], size: [16.68, 0.26, 1.72] },
      // Outer Right Bank (to the right of Right Stream before Right Waterfall, x=+7.48..+9.2)
      { pos: [8.34, -0.13, -2.915], size: [1.72, 0.26, 9.13] },
    ],
    [],
  )

  // Chunky beveled rock strata blocks ringing all 4 cliff faces (skipping waterfall chutes)
  const cliffBlocks = useMemo(() => {
    const blocks: {
      pos: [number, number, number]
      size: [number, number, number]
      rotY: number
      tone: 'upper' | 'accent' | 'lower'
    }[] = []

    const tiers: { y: number; h: number; inset: number; tone: 'upper' | 'accent' | 'lower' }[] = [
      { y: -0.78, h: 0.92, inset: 0.08, tone: 'upper' },
      { y: -1.72, h: 0.96, inset: 0.22, tone: 'accent' },
      { y: -2.68, h: 0.94, inset: 0.48, tone: 'lower' },
    ]

    tiers.forEach((tier, tIdx) => {
      const steps = 9
      const span = ISLAND_HALF * 2 - tier.inset * 2
      const segLen = span / steps

      for (let i = 0; i < steps; i++) {
        const c = -span / 2 + segLen * (i + 0.5)
        const seedBase = tIdx * 100 + i * 7
        const depthJitter = 0.72 + pseudoRand(seedBase + 1) * 0.34
        const hJitter = tier.h * (0.9 + pseudoRand(seedBase + 2) * 0.22)
        const edgeCoord = ISLAND_HALF - tier.inset - 0.28

        // Bottom-Left cliff face (+Z): leave chute open at x ≈ -4.3
        if (Math.abs(c - -4.3) > 1.05) {
          blocks.push({
            pos: [c, tier.y + (pseudoRand(seedBase + 3) - 0.5) * 0.1, edgeCoord],
            size: [segLen * 0.96, hJitter, depthJitter],
            rotY: (pseudoRand(seedBase + 4) - 0.5) * 0.06,
            tone: tier.tone,
          })
        }

        // Bottom-Right cliff face (+X): leave chute open at z ≈ +2.3
        if (Math.abs(c - 2.3) > 1.05) {
          blocks.push({
            pos: [edgeCoord, tier.y + (pseudoRand(seedBase + 5) - 0.5) * 0.1, c],
            size: [depthJitter, hJitter, segLen * 0.96],
            rotY: (pseudoRand(seedBase + 6) - 0.5) * 0.06,
            tone: tier.tone,
          })
        }

        // Top-Left back cliff face (-X)
        blocks.push({
          pos: [-edgeCoord, tier.y, c],
          size: [depthJitter * 0.9, hJitter, segLen * 0.96],
          rotY: 0,
          tone: tier.tone,
        })

        // Top-Right back cliff face (-Z)
        blocks.push({
          pos: [c, tier.y, -edgeCoord],
          size: [segLen * 0.96, hJitter, depthJitter * 0.9],
          rotY: 0,
          tone: tier.tone,
        })
      }
    })

    return blocks
  }, [])

  // Detached floating rock pebbles bobbing beneath the island
  const floatingPebbles = useMemo(
    () => [
      { pos: [-5.8, -4.6, 5.9] as [number, number, number], scale: 0.44, phase: 0.3 },
      { pos: [4.9, -4.85, 6.2] as [number, number, number], scale: 0.38, phase: 1.4 },
      { pos: [6.8, -4.45, -3.4] as [number, number, number], scale: 0.42, phase: 2.2 },
      { pos: [-2.4, -5.35, 3.8] as [number, number, number], scale: 0.34, phase: 3.1 },
      { pos: [2.6, -5.5, 2.2] as [number, number, number], scale: 0.36, phase: 4.0 },
      { pos: [0.2, -5.95, 0.4] as [number, number, number], scale: 0.48, phase: 5.1 },
      { pos: [-6.6, -4.3, -4.8] as [number, number, number], scale: 0.39, phase: 2.7 },
      { pos: [5.7, -5.1, 5.5] as [number, number, number], scale: 0.31, phase: 0.9 },
    ],
    [],
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (floatingPebblesRef.current) {
      const children = floatingPebblesRef.current.children
      for (let i = 0; i < children.length; i++) {
        const pebble = floatingPebbles[i]
        if (!pebble) continue
        children[i].position.y = pebble.pos[1] + Math.sin(t * 1.15 + pebble.phase) * 0.22
        children[i].rotation.y = t * 0.35 + pebble.phase
      }
    }
  })

  const cliffTex = useMemo(() => getCliffRockTextures(palette.id), [palette.id])
  const turfTex = useMemo(() => getTurfTextures(palette.id), [palette.id])
  const rockGeomA = useMemo(() => getSculptedRockGeometry(1.15, 0.72, 0.9, 1), [])
  const rockGeomB = useMemo(() => getSculptedRockGeometry(0.95, 0.65, 1.05, 2), [])

  const getCliffTint = (tone: 'upper' | 'accent' | 'lower') => {
    if (tone === 'upper') return '#ffffff'
    if (tone === 'accent') return '#e6e2da'
    return '#c9c2b8'
  }

  return (
    <group>
      {/* Solid recessed stream-bed stone floor across entire island footprint */}
      <mesh position={[0, -0.34, 0]} receiveShadow>
        <boxGeometry args={[ISLAND_HALF * 2 - 0.12, 0.24, ISLAND_HALF * 2 - 0.12]} />
        <meshStandardMaterial
          map={cliffTex.map}
          bumpMap={cliffTex.bumpMap}
          bumpScale={0.05}
          color="#a8a29e"
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* Top Turf Zones with soft hand-painted albedo + bump texture */}
      {turfZones.map((zone, idx) => (
        <group key={`turf-${idx}`} position={zone.pos}>
          <RoundedBox
            args={zone.size}
            radius={0.12}
            smoothness={3}
            receiveShadow
          >
            <meshStandardMaterial
              map={turfTex.map}
              bumpMap={turfTex.bumpMap}
              bumpScale={0.04}
              color="#ffffff"
              roughness={0.92}
              metalness={0}
            />
          </RoundedBox>
          {/* Subtle lower turf trim lip */}
          <mesh position={[0, -zone.size[1] * 0.38, 0]}>
            <boxGeometry args={[zone.size[0] + 0.04, 0.07, zone.size[2] + 0.04]} />
            <meshStandardMaterial color={palette.topTurfEdge} roughness={0.94} metalness={0} />
          </mesh>
        </group>
      ))}

      {/* Core inner cliff strata volumes with hand-painted rock texture & bump relief */}
      <mesh position={[0, -0.95, 0]} receiveShadow>
        <boxGeometry args={[17.7, 1.15, 17.7]} />
        <meshStandardMaterial
          map={cliffTex.map}
          bumpMap={cliffTex.bumpMap}
          bumpScale={0.08}
          color="#ffffff"
          roughness={0.94}
          metalness={0}
        />
      </mesh>
      <mesh position={[0, -1.95, 0]} receiveShadow>
        <boxGeometry args={[16.9, 1.05, 16.9]} />
        <meshStandardMaterial
          map={cliffTex.map}
          bumpMap={cliffTex.bumpMap}
          bumpScale={0.09}
          color="#dfd9d0"
          roughness={0.95}
          metalness={0}
        />
      </mesh>
      <mesh position={[0, -2.85, 0]}>
        <boxGeometry args={[15.7, 0.95, 15.7]} />
        <meshStandardMaterial
          map={cliffTex.map}
          bumpMap={cliffTex.bumpMap}
          bumpScale={0.09}
          color="#c4bbb0"
          roughness={0.96}
          metalness={0}
        />
      </mesh>

      {/* Sculpted organic cliff rock outcrops replacing rigid boxes */}
      {cliffBlocks.map((b, idx) => (
        <mesh
          key={`cliff-blk-${idx}`}
          geometry={idx % 2 === 0 ? rockGeomA : rockGeomB}
          position={b.pos}
          rotation={[0, b.rotY, 0]}
          scale={[b.size[0] * 0.56, b.size[1] * 0.85, b.size[2] * 0.62]}
          receiveShadow
        >
          <meshStandardMaterial
            map={cliffTex.map}
            bumpMap={cliffTex.bumpMap}
            bumpScale={0.09}
            color={getCliffTint(b.tone)}
            roughness={0.94}
            metalness={0}
          />
        </mesh>
      ))}

      {/* Tapered Under-Island Rocky Pyramid & Stalactite Roots down to y = -5.5 */}
      <mesh position={[0, -3.75, 0]} rotation={[0, Math.PI / 4, 0]}>
        <cylinderGeometry args={[11.2, 6.8, 1.35, 8]} />
        <meshStandardMaterial
          map={cliffTex.map}
          bumpMap={cliffTex.bumpMap}
          bumpScale={0.08}
          color="#b8afa4"
          roughness={0.96}
          metalness={0}
        />
      </mesh>
      <mesh position={[0, -4.75, 0]} rotation={[0, Math.PI / 4, Math.PI]}>
        <coneGeometry args={[6.8, 1.75, 8]} />
        <meshStandardMaterial
          map={cliffTex.map}
          bumpMap={cliffTex.bumpMap}
          bumpScale={0.08}
          color="#9e958b"
          roughness={0.97}
          metalness={0}
        />
      </mesh>
      {/* Auxiliary craggy under-stalactites */}
      <mesh
        geometry={rockGeomA}
        position={[-3.2, -4.4, 3.6]}
        scale={[1.4, 1.8, 1.4]}
        rotation={[0.08, 0.4, 0.1]}
      >
        <meshStandardMaterial map={cliffTex.map} bumpMap={cliffTex.bumpMap} bumpScale={0.08} color="#c9c2b8" roughness={0.95} metalness={0} />
      </mesh>
      <mesh
        geometry={rockGeomB}
        position={[3.8, -4.35, 2.9]}
        scale={[1.3, 1.7, 1.3]}
        rotation={[-0.06, 0.9, -0.08]}
      >
        <meshStandardMaterial map={cliffTex.map} bumpMap={cliffTex.bumpMap} bumpScale={0.08} color="#dfd9d0" roughness={0.95} metalness={0} />
      </mesh>
      <mesh position={[2.4, -4.6, -3.5]} rotation={[0.05, 0.2, Math.PI]}>
        <coneGeometry args={[2.2, 1.9, 5]} />
        <meshStandardMaterial color={palette.cliffLower} roughness={0.95} flatShading />
      </mesh>

      {/* Floating Under-Island Rock Pebbles */}
      <group ref={floatingPebblesRef}>
        {floatingPebbles.map((peb, idx) => (
          <mesh key={`peb-${idx}`} position={peb.pos} scale={peb.scale}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={palette.cliffUpper} roughness={0.9} flatShading />
          </mesh>
        ))}
      </group>

      {/* Glowing Faceted Crystal Clusters jutting out of Bottom-Left (z=+9.15) & Bottom-Right (x=+9.15) cliffs */}
      <CliffCrystalCluster
        position={[-7.15, -1.28, 9.15]}
        rotation={[0.42, 0.1, -0.15]}
        primary={palette.crystalPrimary}
        secondary={palette.crystalSecondary}
        scale={0.92}
      />
      <CliffCrystalCluster
        position={[-0.85, -2.12, 9.15]}
        rotation={[0.48, -0.12, 0.08]}
        primary={palette.crystalPrimary}
        secondary={palette.crystalSecondary}
        scale={1.18}
      />
      <CliffCrystalCluster
        position={[4.85, -2.18, 9.15]}
        rotation={[0.46, 0.18, 0.12]}
        primary={palette.crystalPrimary}
        secondary={palette.crystalSecondary}
        scale={1.12}
      />
      <CliffCrystalCluster
        position={[9.15, -2.08, 5.45]}
        rotation={[0.12, 0.15, -0.48]}
        primary={palette.crystalPrimary}
        secondary={palette.crystalSecondary}
        scale={1.15}
      />
      <CliffCrystalCluster
        position={[9.15, -1.35, -5.15]}
        rotation={[-0.1, -0.15, -0.44]}
        primary={palette.crystalPrimary}
        secondary={palette.crystalSecondary}
        scale={0.95}
      />
    </group>
  )
}

/** Multi-shard glowing faceted crystal cluster embedded in cliff strata */
function CliffCrystalCluster({
  position,
  rotation,
  primary,
  secondary,
  scale = 1,
}: {
  position: [number, number, number]
  rotation: [number, number, number]
  primary: string
  secondary: string
  scale?: number
}) {
  const shards: readonly {
    offset: [number, number, number]
    rot: [number, number, number]
    radius: number
    height: number
    useSecondary?: boolean
  }[] = [
    { offset: [0, 0.36, 0], rot: [0.05, 0.2, 0], radius: 0.24, height: 0.92 },
    { offset: [-0.26, 0.24, 0.08], rot: [0.18, 0.5, 0.36], radius: 0.17, height: 0.68, useSecondary: true },
    { offset: [0.25, 0.22, -0.06], rot: [-0.14, 0.9, -0.34], radius: 0.18, height: 0.72 },
    { offset: [0.06, 0.18, 0.22], rot: [0.35, 0.1, -0.12], radius: 0.14, height: 0.54, useSecondary: true },
    { offset: [-0.14, 0.15, -0.18], rot: [-0.28, 0.4, 0.24], radius: 0.13, height: 0.48 },
  ]

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {shards.map((sh, i) => {
        const col = sh.useSecondary ? secondary : primary
        return (
          <group key={`shard-${i}`} position={sh.offset} rotation={sh.rot}>
            <mesh>
              <cylinderGeometry args={[sh.radius * 0.82, sh.radius, sh.height, 6]} />
              <meshStandardMaterial
                color={col}
                emissive={col}
                emissiveIntensity={1.55}
                roughness={0.18}
                metalness={0.1}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, sh.height * 0.5 + sh.radius * 0.55, 0]}>
              <coneGeometry args={[sh.radius * 0.82, sh.radius * 1.15, 6]} />
              <meshStandardMaterial
                color={secondary}
                emissive={col}
                emissiveIntensity={1.85}
                roughness={0.15}
                toneMapped={false}
              />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

/**
 * 2. Recessed U-Shaped Stream & Twin Cascading Waterfalls
 * Left Waterfall at (x = -4.3, z = +9.25) and Right Waterfall at (x = +9.25, z = +2.3),
 * dropping down to y = -5.8 with churning animated foam puffs & mist sprites.
 */
function StreamAndTwinWaterfalls({ palette }: { palette: SeasonalDioramaPalette }) {
  const streamMat = useMemo(
    () =>
      createWaterShaderMaterial(
        palette.waterDeep,
        palette.waterShallow,
        palette.waterFoam,
        0.85,
        { foamAmount: 0.42, opacity: 0.92 },
      ),
    [palette.waterDeep, palette.waterShallow, palette.waterFoam],
  )

  const waterfallMat = useMemo(
    () =>
      createWaterShaderMaterial(
        palette.waterDeep,
        palette.waterShallow,
        palette.waterFoam,
        1.95,
        { foamAmount: 0.74, opacity: 0.95 },
      ),
    [palette.waterDeep, palette.waterShallow, palette.waterFoam],
  )

  useEffect(() => {
    return () => {
      streamMat.dispose()
      waterfallMat.dispose()
    }
  }, [streamMat, waterfallMat])

  const leftFoamGroupRef = useRef<Group>(null)
  const rightFoamGroupRef = useRef<Group>(null)
  const splashInstancedRef = useRef<InstancedMesh>(null)
  const splashDummy = useMemo(() => new Object3D(), [])
  const mistTex = useMemo(() => getNatureSpriteTexture('mistPuff'), [])
  const dropTex = useMemo(() => getNatureSpriteTexture('emberGlow'), [])

  const foamPuffDefs = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        offsetX: (i - 4.5) * 0.24,
        offsetY: (i % 3) * 0.24,
        offsetZ: ((i % 2) - 0.5) * 0.34,
        baseScale: 0.95 + (i % 3) * 0.38,
        speed: 0.72 + (i % 4) * 0.22,
        phase: i * 0.75,
      })),
    [],
  )

  const splashDropDefs = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const isLeft = i < 12
        const k = i % 12
        return {
          isLeft,
          lateral: (pseudoRand(k * 3.7 + 1) - 0.5) * 1.15,
          outward: 0.35 + pseudoRand(k * 5.1 + 2) * 0.85,
          arcH: 0.55 + pseudoRand(k * 6.9 + 3) * 0.75,
          speed: 0.85 + pseudoRand(k * 4.3 + 4) * 0.65,
          phase: pseudoRand(k * 9.1 + 5),
          size: 0.14 + pseudoRand(k * 2.3 + 6) * 0.14,
        }
      }),
    [],
  )

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime()
    updateShaderTime(streamMat, t)
    updateShaderTime(waterfallMat, t)

    const animateFoamGroup = (grp: Group | null, phaseShift: number) => {
      if (!grp) return
      for (let i = 0; i < grp.children.length; i++) {
        const def = foamPuffDefs[i]
        if (!def) continue
        const cycle = (t * def.speed + def.phase + phaseShift) % 1
        const pulse = 0.68 + Math.sin(cycle * Math.PI) * 0.65
        grp.children[i].scale.set(def.baseScale * pulse * 1.15, def.baseScale * pulse * 0.88, 1)
        grp.children[i].position.y = def.offsetY + cycle * 1.05
      }
    }

    animateFoamGroup(leftFoamGroupRef.current, 0)
    animateFoamGroup(rightFoamGroupRef.current, 0.45)

    if (splashInstancedRef.current) {
      for (let i = 0; i < splashDropDefs.length; i++) {
        const d = splashDropDefs[i]
        const cycle = (t * d.speed + d.phase) % 1
        const arc = 4 * cycle * (1 - cycle)
        if (d.isLeft) {
          splashDummy.position.set(
            -4.3 + d.lateral,
            -5.55 + arc * d.arcH,
            9.35 + cycle * d.outward,
          )
        } else {
          splashDummy.position.set(
            9.35 + cycle * d.outward,
            -5.55 + arc * d.arcH,
            2.3 + d.lateral,
          )
        }
        splashDummy.quaternion.copy(camera.quaternion)
        splashDummy.scale.setScalar(d.size * (0.45 + arc * 0.85))
        splashDummy.updateMatrix()
        splashInstancedRef.current.setMatrixAt(i, splashDummy.matrix)
      }
      splashInstancedRef.current.instanceMatrix.needsUpdate = true
    }
  })

  // Decorative smooth river stones framing the two waterfall notches
  const notchRocks: readonly [number, number, number, number][] = [
    [-5.08, -0.02, 8.95, 0.32],
    [-3.52, -0.02, 8.95, 0.34],
    [-5.18, -0.04, 8.35, 0.24],
    [8.95, -0.02, 1.52, 0.33],
    [8.95, -0.02, 3.08, 0.31],
    [8.35, -0.04, 1.42, 0.24],
  ]

  return (
    <group>
      {/* ── Recessed Horizontal U-Shaped Stream Segments (y = -0.06) ── */}
      {/* Left main stream channel (x = -6.85, z = -7.45 .. +7.45) */}
      <mesh
        position={[-6.85, -0.06, 0]}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        material={streamMat}
      >
        <planeGeometry args={[1.32, 14.96, 8, 32]} />
      </mesh>
      {/* Left stream bend connecting x = -6.85 to Left Waterfall chute x = -4.3 along z = +6.85 */}
      <mesh
        position={[-5.56, -0.058, 6.85]}
        rotation={[-Math.PI / 2, 0, -Math.PI / 2]}
        material={streamMat}
      >
        <planeGeometry args={[1.3, 3.85, 6, 12]} />
      </mesh>
      {/* Left waterfall exit channel (x = -4.3, z = +6.85 .. +9.24) */}
      <mesh
        position={[-4.3, -0.056, 8.05]}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        material={streamMat}
      >
        <planeGeometry args={[1.34, 2.45, 6, 10]} />
      </mesh>

      {/* Top-Right northern stream channel (z = -6.85, x = -7.45 .. +7.45) */}
      <mesh
        position={[0, -0.06, -6.85]}
        rotation={[-Math.PI / 2, 0, -Math.PI / 2]}
        material={streamMat}
      >
        <planeGeometry args={[1.32, 14.96, 8, 32]} />
      </mesh>

      {/* Right stream channel (x = +6.85, z = -7.45 .. +2.92) */}
      <mesh
        position={[6.85, -0.058, -2.26]}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        material={streamMat}
      >
        <planeGeometry args={[1.32, 10.42, 8, 24]} />
      </mesh>
      {/* Right waterfall exit channel (z = +2.3, x = +6.85 .. +9.24) */}
      <mesh
        position={[8.05, -0.056, 2.3]}
        rotation={[-Math.PI / 2, 0, -Math.PI / 2]}
        material={streamMat}
      >
        <planeGeometry args={[1.34, 2.45, 6, 10]} />
      </mesh>

      {/* River notch boulders flanking waterfall lips */}
      {notchRocks.map(([rx, ry, rz, rs], idx) => (
        <mesh key={`notch-rock-${idx}`} position={[rx, ry, rz]} scale={[rs, rs * 0.72, rs]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={palette.frameStone} roughness={0.85} flatShading />
        </mesh>
      ))}

      {/* ── Left Vertical Waterfall (Bottom-Left Cliff: x = -4.3, z = +9.25, dropping to y = -5.8) ── */}
      <group position={[-4.3, 0, 9.25]}>
        {/* Curved top crest spill lip */}
        <mesh position={[0, -0.16, -0.04]} rotation={[0, 0, Math.PI / 2]} material={waterfallMat}>
          <cylinderGeometry args={[0.14, 0.14, 1.32, 12, 1, false, 0, Math.PI]} />
        </mesh>
        {/* Main vertical cascading water sheet */}
        <mesh position={[0, -2.96, 0.03]} material={waterfallMat}>
          <planeGeometry args={[1.32, 5.75, 10, 28]} />
        </mesh>
        {/* Secondary layered mist veil */}
        <mesh position={[0, -3.05, 0.11]} material={waterfallMat}>
          <planeGeometry args={[1.05, 5.55, 6, 18]} />
        </mesh>
        {/* Billowing painterly mist clouds at bottom plunge (y ≈ -5.6) */}
        <group ref={leftFoamGroupRef} position={[0, -5.62, 0.22]}>
          {foamPuffDefs.map((p, idx) => (
            <sprite key={`lfoam-${idx}`} position={[p.offsetX, p.offsetY, p.offsetZ]}>
              <spriteMaterial
                map={mistTex}
                color={palette.waterFoam}
                transparent
                opacity={0.58}
                blending={AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </sprite>
          ))}
        </group>
      </group>

      {/* ── Right Vertical Waterfall (Bottom-Right Cliff: x = +9.25, z = +2.3, dropping to y = -5.8) ── */}
      <group position={[9.25, 0, 2.3]} rotation={[0, Math.PI / 2, 0]}>
        {/* Curved top crest spill lip */}
        <mesh position={[0, -0.16, -0.04]} rotation={[0, 0, Math.PI / 2]} material={waterfallMat}>
          <cylinderGeometry args={[0.14, 0.14, 1.32, 12, 1, false, 0, Math.PI]} />
        </mesh>
        {/* Main vertical cascading water sheet */}
        <mesh position={[0, -2.96, 0.03]} material={waterfallMat}>
          <planeGeometry args={[1.32, 5.75, 10, 28]} />
        </mesh>
        {/* Secondary layered mist veil */}
        <mesh position={[0, -3.05, 0.11]} material={waterfallMat}>
          <planeGeometry args={[1.05, 5.55, 6, 18]} />
        </mesh>
        {/* Billowing painterly mist clouds at bottom plunge (y ≈ -5.6) */}
        <group ref={rightFoamGroupRef} position={[0, -5.62, 0.22]}>
          {foamPuffDefs.map((p, idx) => (
            <sprite key={`rfoam-${idx}`} position={[p.offsetX, p.offsetY, p.offsetZ]}>
              <spriteMaterial
                map={mistTex}
                color={palette.waterFoam}
                transparent
                opacity={0.58}
                blending={AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </sprite>
          ))}
        </group>
      </group>

      {/* Leaping glistening water spray droplets at both waterfall plunge bases */}
      <instancedMesh
        ref={splashInstancedRef}
        args={[undefined, undefined, splashDropDefs.length]}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={dropTex}
          color={palette.waterFoam}
          transparent
          opacity={0.78}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  )
}

/**
 * 3. Curved Wooden Bridge with arched plank deck & rustic posts/railings
 * Spans across an X-aligned stream channel (length ~1.85 along X, width ~1.35 along Z).
 */
function CurvedWoodenBridge({ position }: { position: [number, number, number] }) {
  const plankCount = 7
  const bridgeSpan = 1.76
  const bridgeWidth = 1.28
  const woodTex = useMemo(() => getWoodTextures('plank'), [])

  const planks = useMemo(
    () =>
      Array.from({ length: plankCount }, (_, i) => {
        const u = (i / (plankCount - 1)) * 2 - 1 // -1 .. +1
        const x = u * (bridgeSpan * 0.46)
        const archY = (1 - u * u) * 0.16
        const tiltZ = -u * 0.18
        return { x, archY, tiltZ }
      }),
    [],
  )

  return (
    <group position={position}>
      {/* Arched hand-painted wooden deck planks */}
      {planks.map((pl, idx) => (
        <RoundedBox
          key={`plank-${idx}`}
          args={[0.22, 0.06, bridgeWidth]}
          position={[pl.x, pl.archY, 0]}
          rotation={[0, 0, pl.tiltZ]}
          radius={0.015}
          smoothness={2}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={woodTex.map}
            bumpMap={woodTex.bumpMap}
            bumpScale={0.04}
            color="#d8b896"
            roughness={0.9}
            metalness={0}
          />
        </RoundedBox>
      ))}

      {/* Side beams, rustic corner & center posts, and arched handrails */}
      {[-bridgeWidth * 0.46, bridgeWidth * 0.46].map((zSide, sIdx) => (
        <group key={`rail-side-${sIdx}`} position={[0, 0, zSide]}>
          {/* Curved support stringer beam */}
          <mesh position={[0, 0.06, 0]} castShadow>
            <boxGeometry args={[bridgeSpan, 0.08, 0.08]} />
            <meshStandardMaterial color="#5c3a1e" roughness={0.88} />
          </mesh>

          {/* 3 vertical rustic posts per side */}
          {[-0.78, 0, 0.78].map((px, pIdx) => {
            const baseArch = pIdx === 1 ? 0.15 : 0.0
            return (
              <group key={`post-${pIdx}`} position={[px, baseArch + 0.24, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[0.09, 0.48, 0.09]} />
                  <meshStandardMaterial color="#5c3a1e" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.26, 0]}>
                  <boxGeometry args={[0.11, 0.05, 0.11]} />
                  <meshStandardMaterial color="#caa052" metalness={0.6} roughness={0.35} />
                </mesh>
              </group>
            )
          })}

          {/* Arched two-segment top & mid handrails */}
          {[-1, 1].map((half) => (
            <group key={`hrail-${half}`}>
              <mesh
                position={[half * 0.39, 0.43, 0]}
                rotation={[0, 0, -half * 0.17]}
                castShadow
              >
                <boxGeometry args={[0.82, 0.055, 0.06]} />
                <meshStandardMaterial color="#734822" roughness={0.82} />
              </mesh>
              <mesh
                position={[half * 0.39, 0.26, 0]}
                rotation={[0, 0, -half * 0.17]}
              >
                <boxGeometry args={[0.82, 0.04, 0.045]} />
                <meshStandardMaterial color="#734822" roughness={0.85} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  )
}

/**
 * 4. Segmented Carved Stone Arena Frame (4.88 to 5.68) surrounding the central 9×9 Sudoku board
 */
function SegmentedStoneArenaFrame({ palette }: { palette: SeasonalDioramaPalette }) {
  const masonryTex = useMemo(() => getMasonryTextures(palette.id), [palette.id])
  const segmentsPerSide = 7
  const inner = 4.88
  const outer = 5.68
  const frameThickness = outer - inner // 0.80
  const midCoord = (inner + outer) / 2 // 5.28
  const sideSpan = inner * 2 // 9.76
  const segLen = sideSpan / segmentsPerSide

  const slabs = useMemo(() => {
    const items: {
      pos: [number, number, number]
      size: [number, number, number]
      useTrim: boolean
    }[] = []

    for (let i = 0; i < segmentsPerSide; i++) {
      const offset = -inner + segLen * (i + 0.5)
      const useTrim = i % 2 === 1
      // North (-Z) & South (+Z) edges
      items.push({
        pos: [offset, 0.1, -midCoord],
        size: [segLen - 0.04, 0.2, frameThickness],
        useTrim,
      })
      items.push({
        pos: [offset, 0.1, midCoord],
        size: [segLen - 0.04, 0.2, frameThickness],
        useTrim: !useTrim,
      })
      // West (-X) & East (+X) edges
      items.push({
        pos: [-midCoord, 0.1, offset],
        size: [frameThickness, 0.2, segLen - 0.04],
        useTrim: !useTrim,
      })
      items.push({
        pos: [midCoord, 0.1, offset],
        size: [frameThickness, 0.2, segLen - 0.04],
        useTrim,
      })
    }
    return items
  }, [frameThickness, inner, midCoord, segLen])

  return (
    <group>
      {/* Continuous dark stone foundation plinth under the segmented slabs */}
      <mesh position={[0, 0.03, -midCoord]} receiveShadow>
        <boxGeometry args={[outer * 2, 0.06, frameThickness + 0.06]} />
        <meshStandardMaterial color={palette.cliffLower} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.03, midCoord]} receiveShadow>
        <boxGeometry args={[outer * 2, 0.06, frameThickness + 0.06]} />
        <meshStandardMaterial color={palette.cliffLower} roughness={0.9} />
      </mesh>
      <mesh position={[-midCoord, 0.03, 0]} receiveShadow>
        <boxGeometry args={[frameThickness + 0.06, 0.06, inner * 2]} />
        <meshStandardMaterial color={palette.cliffLower} roughness={0.9} />
      </mesh>
      <mesh position={[midCoord, 0.03, 0]} receiveShadow>
        <boxGeometry args={[frameThickness + 0.06, 0.06, inner * 2]} />
        <meshStandardMaterial color={palette.cliffLower} roughness={0.9} />
      </mesh>

      {/* Individual beveled hand-chiseled stone border slabs */}
      {slabs.map((slab, idx) => (
        <RoundedBox
          key={`frame-slab-${idx}`}
          args={slab.size}
          position={slab.pos}
          radius={0.045}
          smoothness={2}
          receiveShadow
        >
          <meshStandardMaterial
            map={masonryTex.map}
            bumpMap={masonryTex.bumpMap}
            bumpScale={0.06}
            color={slab.useTrim ? '#ffffff' : '#e4e2dc'}
            roughness={0.88}
            metalness={0.02}
          />
        </RoundedBox>
      ))}
    </group>
  )
}

/**
 * 5. Front-Left Stone Staircase & 9 Glowing Rune Medallion Circles along z = +6.15
 * (x from -3.6 to +3.6 for digits 1..9, central descending staircase at z = +6.95)
 */
function RuneMedallionTerraceAndStairs({
  palette,
  activeNumber,
  completedNumbers,
}: {
  palette: SeasonalDioramaPalette
  activeNumber: number | null
  completedNumbers: readonly number[]
}) {
  const ringRefs = useRef<(Mesh | null)[]>([])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    for (let i = 0; i < 9; i++) {
      const n = i + 1
      const mesh = ringRefs.current[i]
      if (!mesh) continue
      const mat = mesh.material as MeshStandardMaterial
      const isActive = activeNumber === n
      const isDone = completedNumbers.includes(n)
      if (isActive) {
        mat.emissiveIntensity = 2.8 + Math.sin(t * 5.0) * 0.75
      } else if (isDone) {
        mat.emissiveIntensity = 2.1 + Math.sin(t * 2.2 + i) * 0.25
      } else {
        mat.emissiveIntensity = 0.85 + Math.sin(t * 1.6 + i * 0.7) * 0.15
      }
    }
  })

  const cobbleOffsets: readonly [number, number, number][] = [
    [-0.7, 7.65, 0.36],
    [0.05, 7.72, 0.42],
    [0.75, 7.62, 0.34],
    [-0.42, 8.22, 0.38],
    [0.38, 8.28, 0.36],
    [-1.25, 8.05, 0.3],
    [1.18, 8.1, 0.31],
  ]

  return (
    <group>
      {/* Raised Rune Terrace Ledge along z = +6.15 */}
      <RoundedBox
        args={[8.35, 0.17, 0.96]}
        position={[0, 0.085, 6.16]}
        radius={0.04}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={palette.frameStone} roughness={0.78} />
      </RoundedBox>

      {/* 9 Circular Stone Medallion Pads inlaid with Glowing Runes for numbers 1..9 */}
      {Array.from({ length: 9 }, (_, idx) => {
        const n = idx + 1
        const x = -3.6 + idx * 0.9
        const isActive = activeNumber === n
        const isDone = completedNumbers.includes(n)
        const runeSides = 3 + (n % 5) // Varied geometric inner sigil polygon per medallion

        return (
          <group key={`medallion-${n}`} position={[x, 0.175, 6.16]}>
            {/* Chiseled round stone bezel */}
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.37, 0.4, 0.05, 24]} />
              <meshStandardMaterial
                color={isActive ? palette.frameTrim : palette.frameStone}
                roughness={0.68}
              />
            </mesh>
            {/* Engraved inner dark stone disc */}
            <mesh position={[0, 0.028, 0]}>
              <cylinderGeometry args={[0.29, 0.29, 0.012, 24]} />
              <meshStandardMaterial color={palette.cliffLower} roughness={0.82} />
            </mesh>
            {/* Glowing outer rune ring */}
            <mesh
              ref={(el) => {
                ringRefs.current[idx] = el
              }}
              position={[0, 0.038, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.22, 0.285, 28]} />
              <meshStandardMaterial
                color={palette.tileRuneGlow}
                emissive={palette.tileRuneGlow}
                emissiveIntensity={isActive ? 3.0 : isDone ? 2.1 : 0.85}
                toneMapped={false}
              />
            </mesh>
            {/* Inner geometric ancient rune glyph */}
            <mesh
              position={[0, 0.039, 0]}
              rotation={[-Math.PI / 2, 0, (n * Math.PI) / 7]}
            >
              <ringGeometry args={[0.08, 0.13, runeSides]} />
              <meshStandardMaterial
                color={palette.tileRuneGlow}
                emissive={palette.tileRuneGlow}
                emissiveIntensity={isActive ? 3.2 : isDone ? 2.2 : 0.9}
                toneMapped={false}
              />
            </mesh>
            {/* Center rune dot */}
            {(isActive || isDone || n % 2 === 1) && (
              <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.038, 12]} />
                <meshBasicMaterial color={palette.tileRuneGlow} toneMapped={false} />
              </mesh>
            )}
          </group>
        )
      })}

      {/* Central Carved Stone Staircase descending at z = +6.95 */}
      <group position={[0, 0, 6.64]}>
        {[0, 1, 2].map((step) => (
          <RoundedBox
            key={`front-step-${step}`}
            args={[2.35, 0.06, 0.28]}
            position={[0, 0.145 - step * 0.05, 0.14 + step * 0.25]}
            radius={0.02}
            smoothness={2}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={step % 2 === 0 ? palette.frameTrim : palette.frameStone}
              roughness={0.75}
            />
          </RoundedBox>
        ))}
        {/* Staircase cheek-wall curbs */}
        {[-1.28, 1.28].map((sx, idx) => (
          <RoundedBox
            key={`cheek-${idx}`}
            args={[0.2, 0.2, 0.82]}
            position={[sx, 0.1, 0.38]}
            radius={0.03}
            smoothness={2}
            castShadow
          >
            <meshStandardMaterial color={palette.frameStone} roughness={0.78} />
          </RoundedBox>
        ))}
      </group>

      {/* Cobble stepping stones at foot of front-left staircase */}
      {cobbleOffsets.map(([cx, cz, r], idx) => (
        <mesh
          key={`stair-cobble-${idx}`}
          position={[cx, 0.014, cz]}
          scale={[1, 0.18, 0.82]}
          receiveShadow
        >
          <cylinderGeometry args={[r, r * 1.04, 0.14, 8]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? palette.frameStone : palette.frameTrim}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* Secondary small East-side arena steps (+X side at z = +3.55, leading toward Front Plaza) */}
      <group position={[5.82, 0, 3.55]}>
        <RoundedBox args={[0.32, 0.13, 1.65]} position={[0, 0.065, 0]} radius={0.025} smoothness={2} receiveShadow>
          <meshStandardMaterial color={palette.frameTrim} roughness={0.76} />
        </RoundedBox>
        <RoundedBox args={[0.3, 0.07, 1.55]} position={[0.28, 0.035, 0]} radius={0.02} smoothness={2} receiveShadow>
          <meshStandardMaterial color={palette.frameStone} roughness={0.78} />
        </RoundedBox>
      </group>
    </group>
  )
}

/**
 * 6. Four Corner Runic Stone Braziers at [±5.32, 0, ±5.32]
 * Tapered stone pedestals with glowing rune slits, dark metal fire bowls,
 * multi-layered animated swaying GLSL flames colored by palette.brazierColors, and flickering pointLights.
 */
function CornerRunicBraziers({ palette }: { palette: SeasonalDioramaPalette }) {
  const haloRefs = useRef<(Sprite | null)[]>([])
  const emberMeshRef = useRef<InstancedMesh>(null)
  const emberDummy = useMemo(() => new Object3D(), [])
  const emberTex = useMemo(() => getNatureSpriteTexture('emberGlow'), [])

  const flameMaterials = useMemo(
    () =>
      palette.brazierColors.map((col, idx) =>
        createFlameShaderMaterial(col, idx * 1.7),
      ),
    [palette.brazierColors],
  )

  const emberSeeds = useMemo(() => {
    const perBrazier = 6
    const list: {
      baseX: number
      baseZ: number
      radius: number
      height: number
      speed: number
      phase: number
      size: number
      color: Color
    }[] = []

    CORNER_BRAZIER_COORDS.forEach(([bx, , bz], bIdx) => {
      const col = new Color(palette.brazierColors[bIdx]).lerp(new Color('#fef9c3'), 0.4)
      for (let j = 0; j < perBrazier; j++) {
        const idx = bIdx * perBrazier + j
        list.push({
          baseX: bx,
          baseZ: bz,
          radius: 0.14 + pseudoRand(idx * 3.1 + 1) * 0.28,
          height: 1.15 + pseudoRand(idx * 4.7 + 2) * 1.05,
          speed: 0.45 + pseudoRand(idx * 6.3 + 3) * 0.45,
          phase: pseudoRand(idx * 8.9 + 4),
          size: 0.1 + pseudoRand(idx * 10.1 + 5) * 0.1,
          color: col,
        })
      }
    })
    return list
  }, [palette.brazierColors])

  useEffect(() => {
    if (!emberMeshRef.current) return
    emberSeeds.forEach((e, i) => {
      emberMeshRef.current?.setColorAt(i, e.color)
    })
    if (emberMeshRef.current.instanceColor) {
      emberMeshRef.current.instanceColor.needsUpdate = true
    }
  }, [emberSeeds])

  useEffect(() => {
    return () => {
      flameMaterials.forEach((m) => m.dispose())
    }
  }, [flameMaterials])

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime()
    flameMaterials.forEach((mat) => updateShaderTime(mat, t))

    for (let i = 0; i < 4; i++) {
      const halo = haloRefs.current[i]
      if (!halo) continue
      const pulse = 1.65 + Math.sin(t * 8.8 + i * 2.1) * 0.16 + Math.cos(t * 15.0 + i) * 0.08
      halo.scale.set(pulse, pulse, 1)
    }

    if (emberMeshRef.current) {
      for (let i = 0; i < emberSeeds.length; i++) {
        const e = emberSeeds[i]
        const cycle = (t * e.speed + e.phase) % 1
        const env = Math.sin(cycle * Math.PI)
        const angle = t * 2.4 + e.phase * 12.5
        emberDummy.position.set(
          e.baseX + Math.cos(angle) * e.radius * (0.4 + cycle * 0.9),
          1.05 + cycle * e.height,
          e.baseZ + Math.sin(angle) * e.radius * (0.4 + cycle * 0.9),
        )
        emberDummy.quaternion.copy(camera.quaternion)
        emberDummy.scale.setScalar(e.size * (0.35 + env * 0.9))
        emberDummy.updateMatrix()
        emberMeshRef.current.setMatrixAt(i, emberDummy.matrix)
      }
      emberMeshRef.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      {CORNER_BRAZIER_COORDS.map(([bx, by, bz], idx) => {
        const flameCol = palette.brazierColors[idx]
        const flameMat = flameMaterials[idx]

        return (
          <group key={`brazier-${idx}`} position={[bx, by, bz]}>
            {/* Stepped square base plinth */}
            <RoundedBox
              args={[1.04, 0.16, 1.04]}
              position={[0, 0.08, 0]}
              radius={0.03}
              smoothness={2}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color={palette.frameStone} roughness={0.8} />
            </RoundedBox>

            {/* Tapered carved stone pedestal body */}
            <mesh position={[0, 0.38, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.46, 0.6, 0.48, 4]} />
              <meshStandardMaterial color={palette.frameStone} roughness={0.76} flatShading />
            </mesh>

            {/* Glowing carved rune slits on all 4 pedestal faces */}
            {[0, 1, 2, 3].map((side) => {
              const angle = (side * Math.PI) / 2
              return (
                <group key={`slit-${side}`} rotation={[0, angle, 0]}>
                  <mesh position={[0, 0.38, 0.39]} rotation={[-0.18, 0, Math.PI / 4]}>
                    <ringGeometry args={[0.07, 0.115, 4]} />
                    <meshBasicMaterial color={palette.tileRuneGlow} toneMapped={false} />
                  </mesh>
                </group>
              )
            })}

            {/* Upper stone cap */}
            <RoundedBox
              args={[0.82, 0.1, 0.82]}
              position={[0, 0.65, 0]}
              radius={0.025}
              smoothness={2}
              castShadow
            >
              <meshStandardMaterial color={palette.frameTrim} roughness={0.7} />
            </RoundedBox>

            {/* Dark wrought-iron fire bowl */}
            <mesh position={[0, 0.79, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.24, 0.22, 16]} />
              <meshStandardMaterial color="#1e2430" metalness={0.78} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.42, 0.035, 10, 24]} />
              <meshStandardMaterial color="#374151" metalness={0.82} roughness={0.3} />
            </mesh>
            {/* Glowing ember bed */}
            <mesh position={[0, 0.89, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.37, 16]} />
              <meshStandardMaterial
                color={flameCol}
                emissive={flameCol}
                emissiveIntensity={2.2}
                toneMapped={false}
              />
            </mesh>

            {/* Multi-layered swaying GLSL flames + soft additive warm light halo */}
            <group position={[0, 0.89, 0]}>
              <sprite
                ref={(el) => {
                  haloRefs.current[idx] = el
                }}
                position={[0, 0.36, 0]}
                scale={[1.65, 1.65, 1]}
              >
                <spriteMaterial
                  map={emberTex}
                  color={flameCol}
                  transparent
                  opacity={0.44}
                  blending={AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </sprite>
              <mesh position={[0, 0.38, 0]} material={flameMat}>
                <coneGeometry args={[0.3, 0.82, 16, 10, true]} />
              </mesh>
              <mesh
                position={[0.04, 0.31, 0.03]}
                rotation={[0, 1.1, 0]}
                scale={[0.74, 0.84, 0.74]}
                material={flameMat}
              >
                <coneGeometry args={[0.25, 0.72, 14, 8, true]} />
              </mesh>
              {/* Bright inner core tongue */}
              <mesh position={[0, 0.2, 0]}>
                <coneGeometry args={[0.12, 0.42, 10]} />
                <meshBasicMaterial color="#fffbeb" toneMapped={false} />
              </mesh>
            </group>
          </group>
        )
      })}

      {/* Rising glowing ember sparks curling upward from all 4 corner braziers */}
      <instancedMesh
        ref={emberMeshRef}
        args={[undefined, undefined, emberSeeds.length]}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={emberTex}
          transparent
          opacity={0.92}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  )
}

/**
 * 7. Top-Left Ruined Stone Archway at [-7.75, 0, -1.6]
 * Rotated around Y by +PI/2 so its portal opening faces +X directly across the Left Bridge!
 */
function RuinedStoneArchway({ palette }: { palette: SeasonalDioramaPalette }) {
  const archSegments = 7
  const archRadius = 1.05
  const pillarHeight = 2.15

  const voussoirs = useMemo(
    () =>
      Array.from({ length: archSegments }, (_, i) => {
        const angle = (Math.PI * (i + 0.5)) / archSegments // 0 .. PI
        const x = Math.cos(angle) * archRadius
        const y = pillarHeight + Math.sin(angle) * archRadius
        const isKeystone = i === Math.floor(archSegments / 2)
        return { x, y, rotZ: angle - Math.PI / 2, isKeystone }
      }),
    [],
  )

  return (
    <group position={[-7.75, 0, -1.6]} rotation={[0, Math.PI / 2, 0]}>
      {/* Cobble stepping stones leading through the archway into the Left Bridge */}
      {[-0.65, -0.15, 0.35, 0.85].map((cz, idx) => (
        <mesh
          key={`arch-cobble-${idx}`}
          position={[(idx % 2 === 0 ? -0.15 : 0.18), 0.015, cz]}
          scale={[1.1, 0.2, 0.85]}
          receiveShadow
        >
          <cylinderGeometry args={[0.38, 0.42, 0.14, 8]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? palette.frameStone : palette.frameTrim}
            roughness={0.86}
          />
        </mesh>
      ))}

      {/* Left & Right Weathered Masonry Pillars */}
      {[-archRadius, archRadius].map((px, pIdx) => (
        <group key={`arch-pillar-${pIdx}`} position={[px, 0, 0]}>
          {/* Plinth base */}
          <RoundedBox args={[0.68, 0.26, 0.68]} position={[0, 0.13, 0]} radius={0.03} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial color={palette.frameTrim} roughness={0.78} />
          </RoundedBox>
          {/* Main stone shaft */}
          <RoundedBox args={[0.54, pillarHeight - 0.3, 0.56]} position={[0, 0.24 + (pillarHeight - 0.3) / 2, 0]} radius={0.03} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial color={palette.frameStone} roughness={0.82} />
          </RoundedBox>
          {/* Protruding ashlar masonry blocks for hand-crafted silhouette */}
          {[0.58, 1.12, 1.66].map((by, bIdx) => (
            <RoundedBox
              key={`ashlar-${bIdx}`}
              args={[0.6, 0.24, 0.6]}
              position={[(bIdx % 2 === 0 ? 0.03 : -0.03), by, 0]}
              radius={0.025}
              smoothness={2}
              castShadow
            >
              <meshStandardMaterial
                color={bIdx % 2 === 0 ? palette.frameTrim : palette.frameStone}
                roughness={0.8}
              />
            </RoundedBox>
          ))}
          {/* Pillar capital */}
          <RoundedBox args={[0.66, 0.2, 0.66]} position={[0, pillarHeight, 0]} radius={0.03} smoothness={2} castShadow>
            <meshStandardMaterial color={palette.frameTrim} roughness={0.75} />
          </RoundedBox>
          {/* Glowing carved vertical ancient rune marks facing +Z (+X in world) */}
          <mesh position={[0, 1.28, 0.305]}>
            <planeGeometry args={[0.08, 0.42]} />
            <meshBasicMaterial color={palette.tileRuneGlow} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.82, 0.305]} rotation={[0, 0, Math.PI / 4]}>
            <ringGeometry args={[0.055, 0.095, 4]} />
            <meshBasicMaterial color={palette.tileRuneGlow} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Semicircular Segmented Stone Arch Voussoirs + Prominent Keystone */}
      {voussoirs.map((v, idx) => (
        <RoundedBox
          key={`voussoir-${idx}`}
          args={v.isKeystone ? [0.5, 0.54, 0.64] : [0.44, 0.42, 0.56]}
          position={[v.x, v.y, 0]}
          rotation={[0, 0, v.rotZ]}
          radius={0.035}
          smoothness={2}
          castShadow
        >
          <meshStandardMaterial
            color={v.isKeystone ? palette.frameTrim : palette.frameStone}
            roughness={0.78}
          />
        </RoundedBox>
      ))}

      {/* Broken Stepped Side Ruin Wall Extension (extending toward front-left along -X local / +Z world) */}
      <group position={[-archRadius - 0.62, 0, 0]}>
        <RoundedBox args={[0.78, 0.95, 0.48]} position={[0, 0.475, 0]} radius={0.03} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color={palette.frameStone} roughness={0.84} />
        </RoundedBox>
        <RoundedBox args={[0.46, 0.45, 0.44]} position={[0.14, 1.15, 0]} radius={0.03} smoothness={2} castShadow>
          <meshStandardMaterial color={palette.frameTrim} roughness={0.82} />
        </RoundedBox>
        <RoundedBox args={[0.52, 0.52, 0.46]} position={[-0.58, 0.26, 0.04]} radius={0.03} smoothness={2} castShadow>
          <meshStandardMaterial color={palette.frameStone} roughness={0.86} />
        </RoundedBox>
      </group>
    </group>
  )
}

/**
 * 8. Top-Right Swirling Magic Portal at [+2.1, 0, -7.75] (facing +Z toward the arena)
 * Features 2-step circular stone dais, stone causeway across the stream, runic stone arch ring,
 * 4 angled runic obelisks, animated PortalShaderMaterial vortex disc (surges when isWon!), and pointLight.
 */
function SwirlingMagicPortal({
  ShrinePalette: palette,
  isWon,
}: {
  ShrinePalette: SeasonalDioramaPalette
  isWon: boolean
}) {
  const portalMat = useMemo(
    () => createPortalShaderMaterial(palette.portalPrimary, palette.portalSecondary),
    [palette.portalPrimary, palette.portalSecondary],
  )

  useEffect(() => {
    return () => {
      portalMat.dispose()
    }
  }, [portalMat])

  const discRef = useRef<Mesh>(null)
  const portalLightRef = useRef<PointLight>(null)
  const obelisksGroupRef = useRef<Group>(null)

  const archBlocks = useMemo(() => {
    const count = 11
    const r = 1.38
    return Array.from({ length: count }, (_, i) => {
      const a = -0.22 + (i / (count - 1)) * (Math.PI + 0.44)
      return {
        x: Math.cos(a) * r,
        y: 1.66 + Math.sin(a) * r,
        rotZ: a - Math.PI / 2,
        isKeystone: i === Math.floor(count / 2),
      }
    })
  }, [])

  const obelisks: readonly {
    pos: [number, number, number]
    tiltZ: number
    height: number
    floats: boolean
  }[] = [
    { pos: [-1.92, 0.85, 0.25], tiltZ: -0.08, height: 1.72, floats: false },
    { pos: [1.92, 0.85, 0.25], tiltZ: 0.08, height: 1.72, floats: false },
    { pos: [-1.62, 2.55, -0.05], tiltZ: -0.26, height: 0.78, floats: true },
    { pos: [1.62, 2.55, -0.05], tiltZ: 0.26, height: 0.78, floats: true },
  ]

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime()
    updateShaderTime(portalMat, t * (isWon ? 1.85 : 1.0))

    const targetIntensity = isWon ? 2.45 : 1.45
    portalMat.uniforms.uIntensity.value = MathUtils.damp(
      portalMat.uniforms.uIntensity.value as number,
      targetIntensity,
      4,
      delta,
    )

    if (discRef.current) {
      const baseScale = isWon ? 1.14 + Math.sin(t * 4.5) * 0.05 : 1.0 + Math.sin(t * 2.0) * 0.02
      discRef.current.scale.setScalar(baseScale)
    }

    if (portalLightRef.current) {
      const targetLight = isWon ? 9.5 + Math.sin(t * 6) * 2.0 : 4.2 + Math.sin(t * 2.5) * 0.6
      portalLightRef.current.intensity = targetLight
    }

    if (obelisksGroupRef.current) {
      obelisks.forEach((ob, idx) => {
        if (!ob.floats) return
        const child = obelisksGroupRef.current?.children[idx]
        if (child) {
          child.position.y = ob.pos[1] + Math.sin(t * 1.8 + idx * 1.5) * 0.12
        }
      })
    }
  })

  return (
    <group position={[2.1, 0, -7.75]}>
      {/* Stone causeway slabs bridging the z = -6.85 stream toward the arena frame */}
      {[0.65, 1.12, 1.58].map((dz, idx) => (
        <RoundedBox
          key={`causeway-${idx}`}
          args={[1.65 - idx * 0.1, 0.14, 0.4]}
          position={[0, 0.04, dz]}
          radius={0.03}
          smoothness={2}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={idx % 2 === 0 ? palette.frameTrim : palette.frameStone}
            roughness={0.78}
          />
        </RoundedBox>
      ))}

      {/* 2-Step Circular Carved Stone Dais */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.82, 1.96, 0.16, 28]} />
        <meshStandardMaterial color={palette.frameStone} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.45, 1.58, 0.14, 28]} />
        <meshStandardMaterial color={palette.frameTrim} roughness={0.74} />
      </mesh>
      {/* Glowing dais runic ring */}
      <mesh position={[0, 0.296, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.18, 1.28, 32]} />
        <meshBasicMaterial color={palette.portalPrimary} toneMapped={false} />
      </mesh>

      {/* Portal Arch Pedestal Bases */}
      {[-1.36, 1.36].map((px, idx) => (
        <RoundedBox
          key={`portal-foot-${idx}`}
          args={[0.56, 0.95, 0.56]}
          position={[px, 0.72, 0]}
          radius={0.04}
          smoothness={2}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={palette.frameStone} roughness={0.78} />
        </RoundedBox>
      ))}

      {/* Segmented Runic Stone Portal Ring Frame */}
      {archBlocks.map((blk, idx) => (
        <group
          key={`parch-${idx}`}
          position={[blk.x, blk.y, 0]}
          rotation={[0, 0, blk.rotZ]}
        >
          <RoundedBox
            args={blk.isKeystone ? [0.46, 0.52, 0.52] : [0.38, 0.36, 0.44]}
            radius={0.035}
            smoothness={2}
            castShadow
          >
            <meshStandardMaterial
              color={blk.isKeystone ? palette.frameTrim : palette.frameStone}
              roughness={0.76}
            />
          </RoundedBox>
          {/* Glowing runic inlay on alternating arch stones */}
          {idx % 2 === 0 && (
            <mesh position={[0, 0, 0.23]}>
              <planeGeometry args={[0.1, 0.14]} />
              <meshBasicMaterial color={palette.portalPrimary} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}

      {/* 4 Angled Standing & Floating Runic Obelisks flanking the portal */}
      <group ref={obelisksGroupRef}>
        {obelisks.map((ob, idx) => (
          <group
            key={`obelisk-${idx}`}
            position={ob.pos}
            rotation={[0, idx % 2 === 0 ? 0.18 : -0.18, ob.tiltZ]}
          >
            <RoundedBox
              args={[0.42, ob.height, 0.38]}
              radius={0.03}
              smoothness={2}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color={palette.frameStone} roughness={0.8} />
            </RoundedBox>
            {/* Chiseled pyramid cap */}
            <mesh position={[0, ob.height * 0.5 + 0.14, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[0.29, 0.28, 4]} />
              <meshStandardMaterial color={palette.frameTrim} roughness={0.75} flatShading />
            </mesh>
            {/* Glowing carved rune glyph on obelisk front face (+Z) */}
            <mesh position={[0, 0.08, 0.198]} rotation={[0, 0, Math.PI / 4]}>
              <ringGeometry args={[0.065, 0.11, 4]} />
              <meshBasicMaterial color={palette.portalPrimary} toneMapped={false} />
            </mesh>
            {!ob.floats && (
              <mesh position={[0, -0.32, 0.198]}>
                <planeGeometry args={[0.06, 0.28]} />
                <meshBasicMaterial color={palette.portalSecondary} toneMapped={false} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Hypnotic Animated PortalShaderMaterial Vortex Disc */}
      <mesh ref={discRef} position={[0, 1.66, 0.02]} material={portalMat}>
        <circleGeometry args={[1.28, 48]} />
      </mesh>

      {/* Dedicated Portal PointLight */}
      <pointLight
        ref={portalLightRef}
        position={[0, 1.68, 0.65]}
        color={palette.portalPrimary}
        intensity={4.2}
        distance={9}
        decay={2}
      />
    </group>
  )
}

/**
 * 9. Front-Bottom Cannon Turret Stone Pad at [6.55, 0, 6.55]
 * Sits flush at y = 0.305 beneath Cannon3D (CANNON_MOUNT_POS = [6.55, 0.52, 6.55], scale = 0.8).
 */
function CannonTurretPad({ palette }: { palette: SeasonalDioramaPalette }) {
  const ringRef = useRef<ShaderMaterial | MeshStandardMaterial | null>(null)

  useFrame(({ clock }) => {
    if (ringRef.current && 'emissiveIntensity' in ringRef.current) {
      ringRef.current.emissiveIntensity = 1.9 + Math.sin(clock.getElapsedTime() * 2.6) * 0.45
    }
  })

  return (
    <group position={[6.55, 0, 6.55]}>
      {/* Stepping cobbles linking Front Brazier [5.32, 0, 5.32] to Turret Pad */}
      <mesh position={[-0.95, 0.015, -0.85]} scale={[1.1, 0.2, 0.9]} receiveShadow>
        <cylinderGeometry args={[0.32, 0.35, 0.14, 8]} />
        <meshStandardMaterial color={palette.frameStone} roughness={0.84} />
      </mesh>

      {/* Lower octagonal stone plinth */}
      <mesh position={[0, 0.085, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.46, 1.58, 0.17, 12]} />
        <meshStandardMaterial color={palette.frameStone} roughness={0.78} />
      </mesh>

      {/* Upper carved stone turret mount (top surface at y = 0.305) */}
      <mesh position={[0, 0.238, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.18, 1.28, 0.134, 16]} />
        <meshStandardMaterial color={palette.frameTrim} roughness={0.72} />
      </mesh>

      {/* Inlaid glowing runic turret ring */}
      <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.98, 1.1, 36]} />
        <meshStandardMaterial
          ref={(el) => {
            ringRef.current = el
          }}
          color={palette.cannonGem}
          emissive={palette.cannonGem}
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>

      {/* 8 cardinal runic tick inlays around the turret pad */}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return (
          <mesh
            key={`turret-tick-${i}`}
            position={[Math.cos(a) * 1.14, 0.311, Math.sin(a) * 1.14]}
            rotation={[-Math.PI / 2, 0, -a]}
          >
            <planeGeometry args={[0.12, 0.04]} />
            <meshBasicMaterial color={palette.cannonGem} toneMapped={false} />
          </mesh>
        )
      })}
    </group>
  )
}
