/**
 * AutumnAmberMap3D — "Đảo Thu Hoàng Kim" (Golden Amber Isle)
 *
 * Matches `public/maps/autumn-amber.jpg`:
 * - Shared floating island diorama (`DioramaBase3D`) & falling 3D maple leaves (`SeasonalWeather3D`)
 * - Lush round-canopy golden, burnt-orange & ruby-red Maple/Oak trees with sculpted roots
 * - White-bark Birch trees with dark bark markings & golden-bronze autumn conifers
 * - Trailing red-orange autumn vines over the Top-Left Stone Archway, wooden fences & wrought-iron lanterns
 * - Plump ribbed orange Pumpkins, Red Toadstool Mushrooms with white dots, Giant Acorns,
 *   2 Crimson Leaf-Crest Banners, Twin Treasure Chests, Glowing Amber Crystal Cluster & fallen leaf piles
 * - Animated `AutumnScarfedRam` & `BabyAmberDragon` flanking the front plaza
 */

import { useMemo, useRef } from 'react'
import { CatmullRomCurve3, Vector3 } from 'three'
import type { Group } from 'three'
import { useFrame } from '@react-three/fiber'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'
import { StylizedGrassAndWildflowers3D } from './shared/NaturalFlora3D'
import { AutumnScarfedRam, BabyAmberDragon } from './shared/ChibiMascots3D'
import type { SeasonalMapProps } from './WinterAuroraMap3D'
import {
  getOrganicCanopyGeometry,
  getOrganicPineTierGeometry,
} from './geometry/organicGeometries'
import { getFoliageTexture, getWoodTextures } from './textures/stylizedTextures'

const EMPTY_NUMBERS: readonly number[] = []

type MapleVariant = 'gold' | 'amber' | 'crimson'

const MAPLE_PALETTES: Record<MapleVariant, readonly [string, string, string]> = {
  gold: ['#fbbf24', '#f59e0b', '#fde047'],
  amber: ['#f97316', '#ea580c', '#fbbf24'],
  crimson: ['#dc2626', '#b91c1c', '#ea580c'],
}

/** Lush cloud-canopy Autumn Maple/Oak Tree with hand-painted bark, dappled leaves & wind sway */
function AutumnMapleTree({
  position,
  variant = 'gold',
  scale = 1,
}: {
  position: readonly [number, number, number]
  variant?: MapleVariant
  scale?: number
}) {
  const swayRef = useRef<Group>(null)
  const palette = MAPLE_PALETTES[variant]
  const barkTex = useMemo(() => getWoodTextures('bark'), [])
  const crownTex = useMemo(
    () =>
      variant === 'gold'
        ? getFoliageTexture('#fef08a', '#f59e0b', '#92400e')
        : variant === 'amber'
          ? getFoliageTexture('#fcd34d', '#ea580c', '#7c2d12')
          : getFoliageTexture('#fb923c', '#dc2626', '#7f1d1d'),
    [variant],
  )

  const crownPuffs: readonly { pos: [number, number, number]; r: number; c: number }[] = [
    { pos: [0, 2.22, 0], r: 0.88, c: 0 },
    { pos: [-0.58, 1.92, 0.3], r: 0.66, c: 1 },
    { pos: [0.6, 1.95, -0.24], r: 0.68, c: 1 },
    { pos: [0.28, 1.88, 0.56], r: 0.6, c: 2 },
    { pos: [-0.34, 1.9, -0.54], r: 0.64, c: 0 },
    { pos: [-0.45, 2.42, -0.15], r: 0.58, c: 2 },
    { pos: [0.42, 2.45, 0.18], r: 0.56, c: 2 },
    { pos: [0, 2.72, 0], r: 0.6, c: 0 },
  ]

  const puffGeoms = useMemo(
    () => crownPuffs.map((p, idx) => getOrganicCanopyGeometry(p.r, idx + 50, 0.18)),
    [],
  )

  const phase = position[0] * 0.35 + position[2] * 0.4
  useFrame(({ clock }) => {
    if (swayRef.current) {
      swayRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 1.1 + phase) * 0.018
    }
  })

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <group ref={swayRef}>
        {/* Flared buttress roots */}
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + 0.4
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.22, 0.14, Math.sin(a) * 0.22]}
              rotation={[Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45]}
            >
              <coneGeometry args={[0.11, 0.42, 6]} />
              <meshStandardMaterial map={barkTex.map} color="#8a6c54" roughness={0.95} metalness={0} />
            </mesh>
          )
        })}
        {/* Dark painted wood trunk & fork branches */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.3, 1.55, 9]} />
          <meshStandardMaterial map={barkTex.map} bumpMap={barkTex.bumpMap} bumpScale={0.05} color="#96755b" roughness={0.94} metalness={0} />
        </mesh>
        <mesh position={[-0.26, 1.48, 0.1]} rotation={[0.18, 0, 0.48]}>
          <cylinderGeometry args={[0.09, 0.14, 0.72, 7]} />
          <meshStandardMaterial map={barkTex.map} color="#96755b" roughness={0.94} metalness={0} />
        </mesh>
        <mesh position={[0.28, 1.5, -0.1]} rotation={[-0.18, 0, -0.46]}>
          <cylinderGeometry args={[0.09, 0.14, 0.72, 7]} />
          <meshStandardMaterial map={barkTex.map} color="#96755b" roughness={0.94} metalness={0} />
        </mesh>

        {/* Sculpted cloud-like autumn foliage crown */}
        {crownPuffs.map((p, idx) => (
          <mesh
            key={idx}
            geometry={puffGeoms[idx]}
            position={p.pos}
            scale={[1.1, 0.88, 1.08]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={crownTex}
              color={p.c === 2 ? '#fff4d6' : p.c === 1 ? '#f5e0c8' : palette[0]}
              roughness={0.92}
              metalness={0}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** White-bark Birch Tree with hand-painted birch bark texture & sculpted golden foliage */
function WhiteBirchTree({
  position,
  scale = 1,
}: {
  position: readonly [number, number, number]
  scale?: number
}) {
  const swayRef = useRef<Group>(null)
  const birchTex = useMemo(() => getWoodTextures('birch'), [])
  const birchLeavesTex = useMemo(() => getFoliageTexture('#fef9c3', '#facc15', '#b45309'), [])

  const puffs: readonly { pos: [number, number, number]; r: number }[] = [
    { pos: [0, 2.35, 0], r: 0.65 },
    { pos: [-0.42, 2.02, 0.22], r: 0.5 },
    { pos: [0.44, 2.08, -0.18], r: 0.52 },
    { pos: [0.15, 1.82, 0.36], r: 0.46 },
    { pos: [-0.22, 2.68, -0.1], r: 0.48 },
  ]

  const puffGeoms = useMemo(
    () => puffs.map((p, idx) => getOrganicCanopyGeometry(p.r, idx + 70, 0.16)),
    [],
  )

  const phase = position[0] * 0.5 + position[2] * 0.25
  useFrame(({ clock }) => {
    if (swayRef.current) {
      swayRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 1.25 + phase) * 0.02
    }
  })

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <group ref={swayRef}>
        <mesh position={[0, 0.95, 0]} rotation={[0.03, 0, -0.04]} castShadow>
          <cylinderGeometry args={[0.11, 0.17, 1.9, 9]} />
          <meshStandardMaterial
            map={birchTex.map}
            bumpMap={birchTex.bumpMap}
            bumpScale={0.04}
            color="#ffffff"
            roughness={0.88}
            metalness={0}
          />
        </mesh>
        <mesh position={[0.2, 1.55, -0.06]} rotation={[-0.12, 0, -0.45]}>
          <cylinderGeometry args={[0.055, 0.08, 0.65, 7]} />
          <meshStandardMaterial map={birchTex.map} color="#f5f5f4" roughness={0.88} metalness={0} />
        </mesh>
        {puffs.map((p, idx) => (
          <mesh
            key={idx}
            geometry={puffGeoms[idx]}
            position={p.pos}
            scale={[1.06, 0.92, 1.06]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={birchLeavesTex} color="#ffffff" roughness={0.92} metalness={0} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Golden-bronze organic autumn conifer tree */
function GoldenConiferTree({
  position,
  scale = 1,
}: {
  position: readonly [number, number, number]
  scale?: number
}) {
  const swayRef = useRef<Group>(null)
  const barkTex = useMemo(() => getWoodTextures('bark'), [])
  const coniferTex = useMemo(() => getFoliageTexture('#facc15', '#b46914', '#693409'), [])
  const tiers: readonly { y: number; r: number; h: number }[] = [
    { y: 0.82, r: 0.84, h: 0.9 },
    { y: 1.38, r: 0.69, h: 0.84 },
    { y: 1.9, r: 0.52, h: 0.76 },
    { y: 2.36, r: 0.35, h: 0.65 },
  ]
  const tierGeoms = useMemo(
    () => tiers.map((t, idx) => getOrganicPineTierGeometry(t.r, t.h, 7, idx + 80)),
    [],
  )

  const phase = position[0] * 0.3 + position[2] * 0.45
  useFrame(({ clock }) => {
    if (swayRef.current) {
      swayRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 1.1 + phase) * 0.018
    }
  })

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <group ref={swayRef}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.22, 0.6, 8]} />
          <meshStandardMaterial map={barkTex.map} color="#96755b" roughness={0.94} metalness={0} />
        </mesh>
        {tiers.map((t, idx) => (
          <mesh
            key={idx}
            geometry={tierGeoms[idx]}
            position={[0, t.y, 0]}
            rotation={[0, idx * 0.7, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={coniferTex} color="#ffffff" roughness={0.9} metalness={0} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Cozy autumn foliage shrub */
function AutumnShrub({
  position,
  color = '#d97706',
  accentColor = '#dc2626',
  scale = 1,
}: {
  position: readonly [number, number, number]
  color?: string
  accentColor?: string
  scale?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <mesh position={[0, 0.22, 0]} scale={[1.25, 0.85, 1.15]} castShadow receiveShadow>
        <sphereGeometry args={[0.38, 12, 12]} />
        <meshStandardMaterial color={color} roughness={0.86} />
      </mesh>
      <mesh position={[0.2, 0.2, 0.14]} castShadow>
        <sphereGeometry args={[0.25, 10, 10]} />
        <meshStandardMaterial color={accentColor} roughness={0.86} />
      </mesh>
      <mesh position={[-0.18, 0.26, -0.1]} castShadow>
        <sphereGeometry args={[0.22, 10, 10]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.84} />
      </mesh>
    </group>
  )
}

/** Plump Ribbed Orange Pumpkin with curly green-brown stem */
function Pumpkin3D({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  scale?: number
  rotationY?: number
}) {
  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      scale={scale}
    >
      {/* 6 radially arranged ellipses creating natural pumpkin ribs */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * Math.PI
        return (
          <mesh
            key={i}
            position={[0, 0.19, 0]}
            rotation={[0, angle, 0]}
            scale={[1.28, 0.88, 0.72]}
            castShadow
            receiveShadow
          >
            <sphereGeometry args={[0.22, 12, 12]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#ea580c' : '#f97316'}
              roughness={0.62}
            />
          </mesh>
        )
      })}
      {/* Curly stem */}
      <mesh position={[0, 0.39, 0]} rotation={[0.15, 0, -0.22]} castShadow>
        <cylinderGeometry args={[0.025, 0.045, 0.12, 7]} />
        <meshStandardMaterial color="#3f6212" roughness={0.85} />
      </mesh>
    </group>
  )
}

/** Pair of cute Red Toadstool Mushrooms with white dots */
function ToadstoolCluster({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  scale?: number
  rotationY?: number
}) {
  const mushrooms: readonly { x: number; z: number; s: number; tilt: number }[] = [
    { x: 0, z: 0, s: 1.0, tilt: 0.08 },
    { x: 0.16, z: 0.11, s: 0.68, tilt: -0.14 },
  ]

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      scale={scale}
    >
      {mushrooms.map((m, idx) => (
        <group key={idx} position={[m.x, 0, m.z]} rotation={[0, 0, m.tilt]} scale={m.s}>
          {/* Cream stalk */}
          <mesh position={[0, 0.09, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.056, 0.18, 10]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.8} />
          </mesh>
          {/* Red domed cap */}
          <mesh position={[0, 0.18, 0]} scale={[1.1, 0.75, 1.1]} castShadow>
            <sphereGeometry args={[0.13, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#dc2626" roughness={0.55} />
          </mesh>
          {/* White polka dots on cap */}
          {[0, 1, 2, 3, 4].map((d) => {
            const a = (d / 5) * Math.PI * 2
            return (
              <mesh
                key={d}
                position={[Math.cos(a) * 0.085, 0.24, Math.sin(a) * 0.085]}
              >
                <sphereGeometry args={[0.022, 6, 6]} />
                <meshStandardMaterial color="#ffffff" roughness={0.5} />
              </mesh>
            )
          })}
        </group>
      ))}
    </group>
  )
}

/** Trio of Giant Acorns on the front-left autumn promenade */
function GiantAcornTrio({ position }: { position: readonly [number, number, number] }) {
  const acorns: readonly {
    pos: [number, number, number]
    rot: [number, number, number]
    scale: number
  }[] = [
    { pos: [0, 0.13, 0], rot: [0.35, 0.4, 0.85], scale: 1.0 },
    { pos: [-0.28, 0.11, 0.14], rot: [-0.2, 1.1, 1.15], scale: 0.88 },
    { pos: [0.22, 0.1, 0.22], rot: [0.4, -0.6, 1.05], scale: 0.82 },
  ]

  return (
    <group position={[position[0], position[1], position[2]]}>
      {acorns.map((ac, idx) => (
        <group key={idx} position={ac.pos} rotation={ac.rot} scale={ac.scale}>
          {/* Glossy warm-chestnut nut body */}
          <mesh position={[0, -0.04, 0]} scale={[0.92, 1.25, 0.92]} castShadow>
            <sphereGeometry args={[0.12, 12, 12]} />
            <meshStandardMaterial color="#b45309" roughness={0.38} metalness={0.1} />
          </mesh>
          {/* Dark textured acorn cap */}
          <mesh position={[0, 0.06, 0]} scale={[1.06, 0.65, 1.06]} castShadow>
            <sphereGeometry args={[0.125, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            <meshStandardMaterial color="#451a03" roughness={0.88} />
          </mesh>
          {/* Tiny stem */}
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.015, 0.02, 0.07, 6]} />
            <meshStandardMaterial color="#3f2305" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Wrought-Iron Lantern Post casting warm golden-amber light */
function WroughtIronLanternPost({
  position,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {/* Stone base plinth */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[0.28, 0.24, 0.28]} />
        <meshStandardMaterial color="#57534e" roughness={0.85} />
      </mesh>
      {/* Iron column */}
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.052, 0.072, 1.75, 8]} />
        <meshStandardMaterial color="#27272a" roughness={0.45} metalness={0.75} />
      </mesh>
      {/* Horizontal bracket & scroll brace */}
      <mesh position={[0.24, 1.84, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.036, 0.036, 0.56, 8]} />
        <meshStandardMaterial color="#27272a" roughness={0.45} metalness={0.75} />
      </mesh>
      <mesh position={[0.14, 1.68, 0]} rotation={[0, 0, Math.PI / 4]}>
        <torusGeometry args={[0.14, 0.02, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#27272a" roughness={0.45} metalness={0.75} />
      </mesh>
      {/* Hanging hexagonal amber lantern */}
      <group position={[0.46, 1.56, 0]}>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.18, 6]} />
          <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.4} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.11, 0.085, 0.24, 6]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#f59e0b"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <coneGeometry args={[0.14, 0.11, 6]} />
          <meshStandardMaterial color="#27272a" roughness={0.5} metalness={0.75} />
        </mesh>
      </group>
    </group>
  )
}

/** Crimson Leaf-Crest Banner flanking the front rune steps */
function CrimsonLeafBanner({
  position,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.052, 1.56, 8]} />
        <meshStandardMaterial color="#4a2c18" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <octahedronGeometry args={[0.08, 0]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh position={[0, 1.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.034, 0.034, 0.68, 8]} />
        <meshStandardMaterial color="#78350f" roughness={0.8} />
      </mesh>
      {/* Crimson cloth & gold border */}
      <mesh position={[0, 0.98, 0.025]} castShadow>
        <boxGeometry args={[0.5, 0.84, 0.03]} />
        <meshStandardMaterial color="#991b1b" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.98, 0.029]}>
        <boxGeometry args={[0.42, 0.74, 0.031]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.98, 0.033]}>
        <boxGeometry args={[0.36, 0.68, 0.033]} />
        <meshStandardMaterial color="#991b1b" roughness={0.78} />
      </mesh>
      {/* Golden 3-lobe autumn leaf emblem */}
      <group position={[0, 0.99, 0.055]}>
        <mesh scale={[0.6, 1.3, 0.3]}>
          <octahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#f59e0b"
            emissiveIntensity={0.65}
            roughness={0.35}
          />
        </mesh>
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            position={[side * 0.065, -0.02, 0]}
            rotation={[0, 0, -side * 0.65]}
            scale={[0.48, 1.0, 0.3]}
          >
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#f59e0b"
              emissiveIntensity={0.65}
              roughness={0.35}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Banded dark-oak & brass Treasure Chest */
function AutumnTreasureChest({
  position,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.58, 0.36, 0.42]} />
        <meshStandardMaterial color="#5c3419" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.58, 12, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#70401f" roughness={0.76} />
      </mesh>
      {[-0.2, 0.2].map((bx, idx) => (
        <mesh key={idx} position={[bx, 0.25, 0]}>
          <boxGeometry args={[0.055, 0.48, 0.44]} />
          <meshStandardMaterial color="#eab308" roughness={0.3} metalness={0.86} />
        </mesh>
      ))}
      <mesh position={[0, 0.33, 0.22]}>
        <boxGeometry args={[0.095, 0.115, 0.04]} />
        <meshStandardMaterial color="#fde047" roughness={0.25} metalness={0.9} />
      </mesh>
    </group>
  )
}

/** Glowing Golden-Amber Crystal Cluster */
function AmberCrystalCluster({
  position,
  scale = 1,
}: {
  position: readonly [number, number, number]
  scale?: number
}) {
  const shards: readonly {
    pos: [number, number, number]
    rot: [number, number, number]
    r: number
    h: number
  }[] = [
    { pos: [0, 0.42, 0], rot: [0.04, 0.3, -0.05], r: 0.18, h: 0.78 },
    { pos: [-0.16, 0.3, 0.09], rot: [0.22, 0.5, 0.32], r: 0.13, h: 0.52 },
    { pos: [0.17, 0.32, -0.07], rot: [-0.2, -0.4, -0.3], r: 0.14, h: 0.56 },
    { pos: [0.05, 0.24, 0.16], rot: [0.32, 0.1, -0.14], r: 0.11, h: 0.42 },
    { pos: [-0.09, 0.23, -0.15], rot: [-0.28, 0.4, 0.22], r: 0.1, h: 0.38 },
  ]

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      {shards.map((s, idx) => (
        <mesh key={idx} position={s.pos} rotation={s.rot} castShadow>
          <cylinderGeometry args={[0.02, s.r, s.h, 6]} />
          <meshPhysicalMaterial
            color="#fde68a"
            emissive="#f59e0b"
            emissiveIntensity={1.85}
            roughness={0.16}
            clearcoat={0.65}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

/** Rustic wooden post-and-rail fence */
function AutumnWoodenFence({
  position,
  rotationY = 0,
  spanCount = 2,
}: {
  position: readonly [number, number, number]
  rotationY?: number
  spanCount?: number
}) {
  const spanWidth = 0.84
  const totalWidth = spanCount * spanWidth

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {Array.from({ length: spanCount + 1 }, (_, idx) => (
        <mesh
          key={idx}
          position={[-totalWidth * 0.5 + idx * spanWidth, 0.34, 0]}
          castShadow
        >
          <boxGeometry args={[0.11, 0.68, 0.11]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.9} />
        </mesh>
      ))}
      {[0.24, 0.5].map((ry, idx) => (
        <mesh key={idx} position={[0, ry, 0]} castShadow>
          <boxGeometry args={[totalWidth, 0.08, 0.055]} />
          <meshStandardMaterial color="#734828" roughness={0.88} />
        </mesh>
      ))}
    </group>
  )
}

/** Trailing Red-Orange Autumn Vines over the Top-Left Stone Archway & Cliff Roots/Amber Outcrops */
function ArchwayVinesAndCliffAmber() {
  const vineCurves = useMemo(
    () => [
      // Left pillar ascending vine -> arch crest -> right pillar descending vine
      new CatmullRomCurve3([
        new Vector3(-7.58, 0.35, -0.62),
        new Vector3(-7.52, 1.45, -0.72),
        new Vector3(-7.55, 2.55, -1.25),
        new Vector3(-7.55, 2.68, -1.75),
        new Vector3(-7.52, 2.15, -2.42),
        new Vector3(-7.56, 0.85, -2.56),
      ]),
      // Back side draping vine
      new CatmullRomCurve3([
        new Vector3(-7.96, 0.6, -0.68),
        new Vector3(-7.95, 2.42, -1.15),
        new Vector3(-7.95, 2.65, -1.95),
        new Vector3(-7.94, 1.2, -2.52),
      ]),
    ],
    [],
  )

  const vineLeafClusters = useMemo(() => {
    const colors = ['#dc2626', '#ea580c', '#f59e0b', '#b91c1c'] as const
    const list: { pos: Vector3; color: string; r: number }[] = []
    vineCurves.forEach((curve, cIdx) => {
      for (let i = 0; i <= 14; i++) {
        const pt = curve.getPoint(i / 14)
        list.push({
          pos: pt,
          color: colors[(i + cIdx) % colors.length],
          r: 0.12 + (i % 3) * 0.035,
        })
      }
    })
    return list
  }, [vineCurves])

  const cliffRoots = useMemo(() => {
    const makeRoot = (pts: [number, number, number][]) =>
      new CatmullRomCurve3(pts.map(([x, y, z]) => new Vector3(x, y, z)))
    return [
      makeRoot([
        [3.6, 0.04, 8.95],
        [3.75, -0.45, 9.24],
        [3.5, -1.35, 9.26],
        [3.8, -2.15, 9.21],
      ]),
      makeRoot([
        [4.05, 0.04, 8.95],
        [4.15, -0.55, 9.24],
        [4.35, -1.5, 9.25],
      ]),
      makeRoot([
        [8.95, 0.04, 5.75],
        [9.24, -0.5, 5.6],
        [9.26, -1.45, 5.85],
        [9.21, -2.2, 5.55],
      ]),
      makeRoot([
        [8.95, 0.04, -2.2],
        [9.24, -0.55, -2.35],
        [9.25, -1.45, -2.05],
      ]),
    ]
  }, [])

  return (
    <group>
      {/* Archway woody vine stems & red-orange leaf clusters */}
      {vineCurves.map((curve, idx) => (
        <mesh key={`vine-${idx}`} castShadow>
          <tubeGeometry args={[curve, 28, 0.036, 6, false]} />
          <meshStandardMaterial color="#4a2c18" roughness={0.9} />
        </mesh>
      ))}
      {vineLeafClusters.map((leaf, idx) => (
        <mesh
          key={`vleaf-${idx}`}
          position={[leaf.pos.x, leaf.pos.y, leaf.pos.z]}
          scale={[1.15, 0.75, 1.15]}
          castShadow
        >
          <sphereGeometry args={[leaf.r, 8, 8]} />
          <meshStandardMaterial color={leaf.color} roughness={0.82} />
        </mesh>
      ))}

      {/* Hanging brown cliff roots */}
      {cliffRoots.map((curve, idx) => (
        <mesh key={`croot-${idx}`} castShadow>
          <tubeGeometry args={[curve, 16, 0.048, 6, false]} />
          <meshStandardMaterial color="#4a2c18" roughness={0.92} />
        </mesh>
      ))}

      {/* Embedded Glowing Amber Crystals along the Front Cliff Strata */}
      <mesh position={[-1.4, -1.75, 9.2]} rotation={[0.45, 0.2, -0.2]}>
        <octahedronGeometry args={[0.52, 0]} />
        <meshStandardMaterial
          color="#fcd34d"
          emissive="#f59e0b"
          emissiveIntensity={1.7}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[6.1, -2.45, 9.2]} rotation={[0.35, -0.3, 0.25]}>
        <octahedronGeometry args={[0.48, 0]} />
        <meshStandardMaterial
          color="#fcd34d"
          emissive="#f59e0b"
          emissiveIntensity={1.7}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[9.2, -1.85, -3.2]} rotation={[-0.25, 0.3, -0.45]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial
          color="#fcd34d"
          emissive="#f59e0b"
          emissiveIntensity={1.7}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>
    </group>
  )
}

/** Scattered colorful fallen autumn leaf piles on pathways, meadow & stone borders */
function FallenLeafScatter() {
  const leafClusters: readonly { x: number; z: number; seed: number }[] = [
    { x: -6.9, z: 4.5, seed: 1 },
    { x: -6.1, z: 6.8, seed: 2 },
    { x: -2.3, z: 8.2, seed: 3 },
    { x: -0.4, z: 7.4, seed: 4 },
    { x: 1.1, z: 8.4, seed: 5 },
    { x: 3.7, z: 8.3, seed: 6 },
    { x: 5.5, z: 8.3, seed: 7 },
    { x: 8.2, z: 5.5, seed: 8 },
    { x: 7.8, z: 3.1, seed: 9 },
    { x: 7.3, z: -0.3, seed: 10 },
    { x: 6.1, z: -2.8, seed: 11 },
    { x: -5.6, z: -3.2, seed: 12 },
    { x: -3.4, z: -7.1, seed: 13 },
    { x: 0.4, z: -7.2, seed: 14 },
    // Subtle edge leaves on outer arena frame (<= 0.04 high, outside [-5.25, 5.25])
    { x: -2.6, z: 5.42, seed: 15 },
    { x: 2.5, z: 5.42, seed: 16 },
    { x: 5.42, z: -2.1, seed: 17 },
    { x: -5.42, z: 1.9, seed: 18 },
  ]

  const leafColors = ['#dc2626', '#ea580c', '#f59e0b', '#fbbf24'] as const

  return (
    <group>
      {leafClusters.map((cl, cIdx) => (
        <group key={cIdx} position={[cl.x, 0.03, cl.z]}>
          {[0, 1, 2, 3, 4].map((i) => {
            const angle = i * 1.35 + cl.seed
            const dist = 0.1 + (i % 3) * 0.12
            return (
              <mesh
                key={i}
                position={[Math.cos(angle) * dist, i * 0.003, Math.sin(angle) * dist]}
                rotation={[-Math.PI / 2, 0, angle * 1.7]}
                scale={[1.35, 0.85, 1]}
              >
                <circleGeometry args={[0.085, 5]} />
                <meshStandardMaterial
                  color={leafColors[(i + cl.seed) % leafColors.length]}
                  roughness={0.78}
                />
              </mesh>
            )
          })}
        </group>
      ))}
    </group>
  )
}

export default function AutumnAmberMap3D({
  activeNumber = null,
  completedNumbers = EMPTY_NUMBERS,
  isWon = false,
}: SeasonalMapProps) {
  return (
    <group name="autumn-amber-map">
      {/* Shared Isometric Floating Diorama & Tumbling 3D Autumn Leaves Sky */}
      <DioramaBase3D
        mapId="autumn"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />
      <SeasonalWeather3D mapId="autumn" />

      {/* Trailing Red-Orange Archway Vines, Cliff Roots & Cliff Amber Outcrops */}
      <ArchwayVinesAndCliffAmber />

      {/* Lush Round-Canopy Golden, Amber & Crimson Maple/Oak Trees */}
      <AutumnMapleTree position={[-8.05, 0, 5.45]} variant="gold" scale={1.14} />
      <AutumnMapleTree position={[-8.15, 0, 0.65]} variant="amber" scale={0.94} />
      <AutumnMapleTree position={[-6.45, 0, -7.95]} variant="amber" scale={1.22} />
      <AutumnMapleTree position={[-1.55, 0, -8.05]} variant="crimson" scale={1.08} />
      <AutumnMapleTree position={[8.08, 0, -2.45]} variant="crimson" scale={1.14} />

      {/* White-Bark Birch Trees with Dark Bark Spots */}
      <WhiteBirchTree position={[-7.65, 0, -5.85]} scale={1.08} />
      <WhiteBirchTree position={[6.45, 0, -7.85]} scale={1.06} />

      {/* Golden-Bronze Conifers */}
      <GoldenConiferTree position={[-8.25, 0, 3.05]} scale={1.06} />
      <GoldenConiferTree position={[-8.02, 0, -3.75]} scale={1.0} />
      <GoldenConiferTree position={[-3.95, 0, -8.12]} scale={1.14} />
      <GoldenConiferTree position={[8.15, 0, -5.45]} scale={1.06} />

      {/* Cozy Crimson & Golden Autumn Bushes */}
      <AutumnShrub position={[3.95, 0, 8.18]} color="#d97706" accentColor="#dc2626" scale={0.95} />
      <AutumnShrub position={[8.18, 0, 3.95]} color="#b91c1c" accentColor="#f59e0b" scale={0.95} />
      <AutumnShrub position={[6.08, 0, -1.75]} color="#ea580c" accentColor="#fbbf24" scale={0.86} />
      <AutumnShrub position={[-5.85, 0, -4.55]} color="#d97706" accentColor="#b91c1c" scale={0.88} />

      {/* Rustic Wooden Corner Fences & Wrought-Iron Warm Lantern Posts */}
      <AutumnWoodenFence position={[-7.65, 0, 8.55]} rotationY={0} spanCount={2} />
      <AutumnWoodenFence position={[-8.55, 0, 7.55]} rotationY={Math.PI / 2} spanCount={2} />
      <AutumnWoodenFence position={[-7.35, 0, -4.75]} rotationY={Math.PI / 2} spanCount={1} />
      <AutumnWoodenFence position={[-5.75, 0, -7.25]} rotationY={0} spanCount={2} />
      <AutumnWoodenFence position={[8.55, 0, -0.55]} rotationY={Math.PI / 2} spanCount={2} />
      <AutumnWoodenFence position={[7.65, 0, -4.25]} rotationY={0} spanCount={1} />

      <WroughtIronLanternPost position={[-7.05, 0, 1.25]} rotationY={0.25} />
      <WroughtIronLanternPost position={[7.18, 0, 3.55]} rotationY={-2.2} />

      {/* Harvest Props: Plump Ribbed Pumpkins, Red Toadstools & Giant Acorns */}
      <Pumpkin3D position={[-7.35, 0, 6.35]} scale={1.08} rotationY={0.3} />
      <Pumpkin3D position={[7.45, 0, -1.15]} scale={1.0} rotationY={-0.4} />
      <Pumpkin3D position={[7.88, 0, -1.72]} scale={0.78} rotationY={0.6} />

      <ToadstoolCluster position={[-8.28, 0, 6.42]} scale={1.0} rotationY={0.4} />
      <ToadstoolCluster position={[-7.28, 0, 2.25]} scale={0.92} rotationY={-0.5} />
      <ToadstoolCluster position={[-2.95, 0, -7.38]} scale={0.9} rotationY={0.8} />
      <ToadstoolCluster position={[-0.85, 0, -7.28]} scale={0.88} rotationY={-0.3} />
      <ToadstoolCluster position={[6.82, 0, -4.88]} scale={0.95} rotationY={1.1} />
      <ToadstoolCluster position={[7.62, 0, -0.55]} scale={0.95} rotationY={-0.8} />
      <ToadstoolCluster position={[8.42, 0, -1.52]} scale={0.9} rotationY={0.2} />

      <GiantAcornTrio position={[0.45, 0, 7.82]} />

      {/* 2 Crimson Leaf-Crest Banners, Twin Treasure Chests & Glowing Amber Crystal Cluster */}
      <CrimsonLeafBanner position={[-2.85, 0, 7.35]} rotationY={0.25} />
      <CrimsonLeafBanner position={[3.35, 0, 7.35]} rotationY={0.35} />

      <AutumnTreasureChest position={[1.75, 0, 7.55]} rotationY={-0.28} />
      <AutumnTreasureChest position={[2.18, 0, 8.25]} rotationY={-0.35} />

      <AmberCrystalCluster position={[-1.5, 0, 7.6]} scale={1.05} />

      {/* Scattered Colorful Fallen Autumn Leaf Clusters & Swaying Golden Meadow Grass */}
      <FallenLeafScatter />
      <StylizedGrassAndWildflowers3D position={[-7.7, 0.02, 4.1]} scale={1.02} grassColor="#b45309" tipColor="#fbbf24" flowerColor="#f97316" seed={1} />
      <StylizedGrassAndWildflowers3D position={[7.6, 0.02, -2.9]} scale={0.96} grassColor="#a16207" tipColor="#facc15" flowerColor="#ef4444" seed={2} />
      <StylizedGrassAndWildflowers3D position={[-1.9, 0.02, -7.8]} scale={1.0} grassColor="#b45309" tipColor="#fde047" seed={3} />
      <StylizedGrassAndWildflowers3D position={[3.2, 0.02, 8.2]} scale={0.94} grassColor="#92400e" tipColor="#f59e0b" flowerColor="#fbbf24" seed={4} />

      {/* Animated Chibi Autumn Mascots flanking the Front Plaza */}
      <AutumnScarfedRam
        position={[4.52, 0, 7.68]}
        rotation={[0, 0.48, 0]}
        scale={0.96}
      />
      <BabyAmberDragon
        position={[7.68, 0, 4.52]}
        rotation={[0, -0.58, 0]}
        scale={0.96}
      />
    </group>
  )
}
