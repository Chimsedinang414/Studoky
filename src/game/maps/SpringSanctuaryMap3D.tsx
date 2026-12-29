/**
 * SpringSanctuaryMap3D — "Đảo Cổ Ngữ Mùa Xuân" (Verdant Runic Haven)
 *
 * Matches `public/maps/spring-sanctuary.jpg`:
 * - Shared floating island diorama (`DioramaBase3D`) & spring fireflies/clouds (`SeasonalWeather3D`)
 * - Ancient carved sandstone spiral cliff reliefs, draping organic tree roots & golden magma cracks
 * - Northern Rocky Peak & animated Source Waterfall feeding the stream, flanked by green pines,
 *   glowing purple amethyst cluster, and a pastel yellow-pink spring blossom tree
 * - Left & Right Wooden Observation Decks with railings, warm hanging lanterns & glittering gold coins
 * - Royal heraldic banners, glowing purple & cyan crystal pedestals, wooden treasure chest, wooden fence
 * - Two `SpringFluffyRam`s + `BabySpringDragon` strolling along the front-left meadow stone path
 */

import { useMemo, useRef } from 'react'
import { CatmullRomCurve3, Vector3 } from 'three'
import type { Group, Mesh } from 'three'
import { useFrame } from '@react-three/fiber'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'
import { StylizedGrassAndWildflowers3D } from './shared/NaturalFlora3D'
import { BabySpringDragon, SpringFluffyRam } from './shared/ChibiMascots3D'
import type { SeasonalMapProps } from './WinterAuroraMap3D'
import {
  getOrganicCanopyGeometry,
  getOrganicPineTierGeometry,
} from './geometry/organicGeometries'
import { getFoliageTexture, getWoodTextures } from './textures/stylizedTextures'

const EMPTY_NUMBERS: readonly number[] = []

/** Layered vibrant green organic pine tree with painted dappled foliage & wind sway */
function VerdantPineTree({
  position,
  scale = 1,
  tint = 'emerald',
}: {
  position: readonly [number, number, number]
  scale?: number
  tint?: 'emerald' | 'moss'
}) {
  const swayRef = useRef<Group>(null)
  const barkTex = useMemo(() => getWoodTextures('bark'), [])
  const foliageTex = useMemo(
    () =>
      tint === 'emerald'
        ? getFoliageTexture('#68c973', '#388049', '#1e4d2b')
        : getFoliageTexture('#84cc6c', '#4b8644', '#264d26'),
    [tint],
  )

  const tiers: readonly { y: number; r: number; h: number }[] = [
    { y: 0.8, r: 0.86, h: 0.9 },
    { y: 1.36, r: 0.7, h: 0.84 },
    { y: 1.88, r: 0.54, h: 0.76 },
    { y: 2.35, r: 0.36, h: 0.65 },
  ]

  const tierGeoms = useMemo(
    () => tiers.map((t, idx) => getOrganicPineTierGeometry(t.r, t.h, 7, idx + 3)),
    [],
  )

  const phase = position[0] * 0.4 + position[2] * 0.3
  useFrame(({ clock }) => {
    if (swayRef.current) {
      swayRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 1.15 + phase) * 0.018
    }
  })

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <group ref={swayRef}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.22, 0.6, 8]} />
          <meshStandardMaterial
            map={barkTex.map}
            bumpMap={barkTex.bumpMap}
            bumpScale={0.04}
            color="#a6866a"
            roughness={0.94}
            metalness={0}
          />
        </mesh>
        {tiers.map((t, idx) => (
          <mesh
            key={idx}
            geometry={tierGeoms[idx]}
            position={[0, t.y, 0]}
            rotation={[0, idx * 0.75, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={foliageTex} color="#ffffff" roughness={0.9} metalness={0} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Pastel yellow-pink-lavender Spring Blossom Tree with sculpted soft cloud foliage */
function PastelBlossomTree({
  position,
  scale = 1,
}: {
  position: readonly [number, number, number]
  scale?: number
}) {
  const swayRef = useRef<Group>(null)
  const barkTex = useMemo(() => getWoodTextures('bark'), [])
  const blossomGoldTex = useMemo(() => getFoliageTexture('#fef9c3', '#fde047', '#ca8a04'), [])
  const blossomPinkTex = useMemo(() => getFoliageTexture('#fce7f3', '#f9a8d4', '#be185d'), [])
  const blossomLavTex = useMemo(() => getFoliageTexture('#f3e8ff', '#d8b4fe', '#7e22ce'), [])

  const puffs: readonly { pos: [number, number, number]; r: number; texIdx: 0 | 1 | 2 }[] = [
    { pos: [0, 1.95, 0], r: 0.72, texIdx: 0 },
    { pos: [-0.46, 1.72, 0.24], r: 0.54, texIdx: 0 },
    { pos: [0.48, 1.74, -0.18], r: 0.56, texIdx: 1 },
    { pos: [0.22, 1.65, 0.46], r: 0.5, texIdx: 1 },
    { pos: [-0.32, 1.68, -0.42], r: 0.52, texIdx: 2 },
    { pos: [0.05, 2.28, -0.05], r: 0.5, texIdx: 0 },
  ]

  const puffGeoms = useMemo(
    () => puffs.map((p, idx) => getOrganicCanopyGeometry(p.r, idx + 20, 0.16)),
    [],
  )
  const textures = [blossomGoldTex, blossomPinkTex, blossomLavTex]

  useFrame(({ clock }) => {
    if (swayRef.current) {
      swayRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 1.0) * 0.016
    }
  })

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <group ref={swayRef}>
        <mesh position={[0, 0.58, 0]} rotation={[0.06, 0, -0.05]} castShadow>
          <cylinderGeometry args={[0.14, 0.24, 1.2, 8]} />
          <meshStandardMaterial map={barkTex.map} bumpMap={barkTex.bumpMap} bumpScale={0.04} color="#b08b6e" roughness={0.94} metalness={0} />
        </mesh>
        <mesh position={[-0.22, 1.25, 0.08]} rotation={[0.2, 0, 0.52]} castShadow>
          <cylinderGeometry args={[0.08, 0.12, 0.65, 7]} />
          <meshStandardMaterial map={barkTex.map} color="#b08b6e" roughness={0.94} metalness={0} />
        </mesh>
        <mesh position={[0.24, 1.28, -0.08]} rotation={[-0.18, 0, -0.48]} castShadow>
          <cylinderGeometry args={[0.08, 0.12, 0.65, 7]} />
          <meshStandardMaterial map={barkTex.map} color="#b08b6e" roughness={0.94} metalness={0} />
        </mesh>
        {puffs.map((p, idx) => (
          <mesh key={idx} geometry={puffGeoms[idx]} position={p.pos} scale={[1.12, 0.88, 1.08]} castShadow receiveShadow>
            <meshStandardMaterial map={textures[p.texIdx]} color="#ffffff" roughness={0.92} metalness={0} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Soft organic flowering spring meadow bush */
function FloweringShrub({
  position,
  scale = 1,
  flowerColor = '#f9a8d4',
}: {
  position: readonly [number, number, number]
  scale?: number
  flowerColor?: string
}) {
  const bushTex = useMemo(() => getFoliageTexture('#86efac', '#4f8f3c', '#254f22'), [])
  const geomA = useMemo(() => getOrganicCanopyGeometry(0.38, 41, 0.18), [])
  const geomB = useMemo(() => getOrganicCanopyGeometry(0.26, 42, 0.18), [])

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <mesh geometry={geomA} position={[0, 0.2, 0]} scale={[1.22, 0.86, 1.14]} receiveShadow>
        <meshStandardMaterial map={bushTex} color="#ffffff" roughness={0.92} metalness={0} />
      </mesh>
      <mesh geometry={geomB} position={[0.18, 0.18, 0.14]}>
        <meshStandardMaterial map={bushTex} color="#e8f7e4" roughness={0.92} metalness={0} />
      </mesh>
      {[0, 1, 2, 3, 4].map((idx) => {
        const a = (idx / 5) * Math.PI * 2 + 0.3
        return (
          <mesh key={idx} position={[Math.cos(a) * 0.3, 0.32, Math.sin(a) * 0.27]}>
            <sphereGeometry args={[0.048, 8, 8]} />
            <meshStandardMaterial color={flowerColor} roughness={0.85} metalness={0} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Glowing Crystal Cluster (Amethyst Purple or Turquoise Cyan), optionally on a carved stone pedestal */
function CrystalCluster3D({
  position,
  variant = 'cyan',
  withPedestal = false,
  scale = 1,
}: {
  position: readonly [number, number, number]
  variant?: 'cyan' | 'purple'
  withPedestal?: boolean
  scale?: number
}) {
  const color = variant === 'purple' ? '#d8b4fe' : '#99f6e4'
  const emissive = variant === 'purple' ? '#a855f7' : '#14b8a6'
  const baseY = withPedestal ? 0.34 : 0.02

  const shards: readonly {
    pos: [number, number, number]
    rot: [number, number, number]
    r: number
    h: number
  }[] = [
    { pos: [0, baseY + 0.32, 0], rot: [0.05, 0.3, -0.05], r: 0.13, h: 0.56 },
    { pos: [-0.11, baseY + 0.22, 0.07], rot: [0.22, 0.5, 0.3], r: 0.095, h: 0.38 },
    { pos: [0.12, baseY + 0.24, -0.05], rot: [-0.18, -0.4, -0.28], r: 0.1, h: 0.42 },
    { pos: [0.03, baseY + 0.18, 0.11], rot: [0.3, 0.1, -0.14], r: 0.08, h: 0.3 },
  ]

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      {withPedestal && (
        <group>
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.64, 0.2, 0.64]} />
            <meshStandardMaterial color="#8c8577" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.52, 0.18, 0.52]} />
            <meshStandardMaterial color="#6e685c" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <boxGeometry args={[0.55, 0.05, 0.55]} />
            <meshStandardMaterial
              color={color}
              emissive={emissive}
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
      {shards.map((s, idx) => (
        <mesh key={idx} position={s.pos} rotation={s.rot} castShadow>
          <cylinderGeometry args={[0.018, s.r, s.h, 6]} />
          <meshPhysicalMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={1.65}
            roughness={0.18}
            clearcoat={0.6}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

/** Northern Rocky Peak & Animated Source Waterfall at [-7.5, 0, -7.5] */
function NorthernPeakWaterfall({ position }: { position: readonly [number, number, number] }) {
  const foamGroupRef = useRef<Group>(null)
  const cascadeRef = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (foamGroupRef.current) {
      foamGroupRef.current.children.forEach((child, idx) => {
        const s = 0.85 + Math.sin(t * 4.5 + idx * 1.3) * 0.22
        child.scale.set(s, s * 0.7, s)
      })
    }
    if (cascadeRef.current) {
      cascadeRef.current.scale.x = 0.96 + Math.sin(t * 6.0) * 0.05
    }
  })

  return (
    <group position={[position[0], position[1], position[2]]}>
      {/* Stacked mossy crags */}
      <mesh position={[-0.35, 1.05, -0.35]} rotation={[0.1, 0.4, -0.08]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.35, 0]} />
        <meshStandardMaterial color="#857766" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[-0.55, 2.25, -0.55]} rotation={[-0.15, 0.8, 0.1]} castShadow>
        <dodecahedronGeometry args={[0.98, 0]} />
        <meshStandardMaterial color="#948673" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.65, 0.82, -0.45]} rotation={[0.2, -0.3, 0.12]} castShadow>
        <dodecahedronGeometry args={[0.95, 0]} />
        <meshStandardMaterial color="#7b6d5d" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[-0.45, 0.78, 0.65]} rotation={[-0.1, 0.5, -0.15]} castShadow>
        <dodecahedronGeometry args={[0.92, 0]} />
        <meshStandardMaterial color="#7b6d5d" roughness={0.92} flatShading />
      </mesh>

      {/* Lush green moss caps on top of the crags */}
      <mesh position={[-0.55, 3.02, -0.55]} scale={[1.15, 0.35, 1.15]} castShadow>
        <sphereGeometry args={[0.72, 10, 10]} />
        <meshStandardMaterial color="#6ea843" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.62, 1.55, -0.42]} scale={[1.1, 0.32, 1.0]}>
        <sphereGeometry args={[0.62, 10, 10]} />
        <meshStandardMaterial color="#6ea843" roughness={0.9} flatShading />
      </mesh>

      {/* Animated upper source waterfall pouring toward (+X, +Z) into the stream head */}
      <group position={[0.25, 0, 0.25]} rotation={[0, Math.PI / 4, 0]}>
        <mesh ref={cascadeRef} position={[0, 1.25, 0.38]} rotation={[-0.36, 0, 0]}>
          <boxGeometry args={[0.72, 2.35, 0.12]} />
          <meshStandardMaterial
            color="#5eead4"
            emissive="#14b8a6"
            emissiveIntensity={0.85}
            roughness={0.2}
            transparent
            opacity={0.92}
          />
        </mesh>
        {/* Bright white foam streaks on waterfall */}
        {[-0.18, 0.02, 0.2].map((fx, idx) => (
          <mesh key={idx} position={[fx, 1.28, 0.45]} rotation={[-0.36, 0, 0]}>
            <boxGeometry args={[0.08, 2.2, 0.04]} />
            <meshStandardMaterial
              color="#ecfeff"
              emissive="#99f6e4"
              emissiveIntensity={1.1}
              toneMapped={false}
            />
          </mesh>
        ))}
        {/* Splash pool & churning foam puffs */}
        <mesh position={[0, 0.06, 0.95]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.85, 18]} />
          <meshStandardMaterial
            color="#2dd4bf"
            emissive="#0d9488"
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>
        <group ref={foamGroupRef} position={[0, 0.14, 0.8]}>
          {[-0.32, -0.1, 0.12, 0.34].map((px, idx) => (
            <mesh key={idx} position={[px, 0, (idx % 2) * 0.12]}>
              <sphereGeometry args={[0.16, 10, 10]} />
              <meshStandardMaterial
                color="#f0fdfa"
                emissive="#ccfbf1"
                emissiveIntensity={0.75}
                roughness={0.5}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

/** Timber Observation Deck with railings, dual hanging warm lanterns & glittering gold coin piles */
function WoodenObservationDeck({
  position,
  rotationY = 0,
  coinOffset = [0, 0, 1.55],
}: {
  position: readonly [number, number, number]
  rotationY?: number
  coinOffset?: readonly [number, number, number]
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {/* Support pilings */}
      {(
        [
          [-0.65, -0.95],
          [0.65, -0.95],
          [-0.65, 0.95],
          [0.65, 0.95],
        ] as const
      ).map(([px, pz], idx) => (
        <mesh key={idx} position={[px, 0.12, pz]} castShadow>
          <boxGeometry args={[0.16, 0.52, 0.16]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.9} />
        </mesh>
      ))}

      {/* Wooden plank deck */}
      {[-0.78, -0.39, 0, 0.39, 0.78].map((pz, idx) => (
        <mesh key={idx} position={[0, 0.32, pz]} castShadow receiveShadow>
          <boxGeometry args={[1.48, 0.1, 0.35]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#8f5d34' : '#7d4f2a'}
            roughness={0.85}
          />
        </mesh>
      ))}

      {/* Outer wooden railing & dual hanging lantern post frame */}
      {[-0.95, 0, 0.95].map((pz, idx) => (
        <mesh key={idx} position={[-0.66, 0.68, pz]} castShadow>
          <boxGeometry args={[0.12, 0.68, 0.12]} />
          <meshStandardMaterial color="#6b4223" roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[-0.66, 0.92, 0]} castShadow>
        <boxGeometry args={[0.08, 0.08, 2.02]} />
        <meshStandardMaterial color="#7d4f2a" roughness={0.86} />
      </mesh>
      <mesh position={[-0.66, 0.64, 0]} castShadow>
        <boxGeometry args={[0.07, 0.07, 2.02]} />
        <meshStandardMaterial color="#7d4f2a" roughness={0.86} />
      </mesh>

      {/* Dual lantern gallows behind the deck */}
      <group position={[0.45, 0.34, -1.05]}>
        {[-0.45, 0.45].map((lx, idx) => (
          <mesh key={idx} position={[lx, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 1.3, 8]} />
            <meshStandardMaterial color="#5c3a21" roughness={0.88} />
          </mesh>
        ))}
        <mesh position={[0, 1.26, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.048, 0.048, 1.15, 8]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.88} />
        </mesh>
        {[-0.24, 0.24].map((lx, idx) => (
          <group key={idx} position={[lx, 1.04, 0]}>
            <mesh>
              <cylinderGeometry args={[0.075, 0.065, 0.18, 6]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive="#f59e0b"
                emissiveIntensity={2.4}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 0.11, 0]}>
              <coneGeometry args={[0.1, 0.08, 6]} />
              <meshStandardMaterial color="#292524" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Glittering piles of Gold Coins beside the deck */}
      <group position={[coinOffset[0], coinOffset[1], coinOffset[2]]}>
        {(
          [
            [0, 0.08, 0, 0.16],
            [0.2, 0.05, 0.12, 0.1],
            [-0.18, 0.06, 0.14, 0.12],
            [0.12, 0.04, -0.18, 0.08],
            [-0.24, 0.03, -0.1, 0.06],
          ] as const
        ).map(([cx, cy, cz, h], idx) => (
          <mesh key={idx} position={[cx, cy * 0.5, cz]} castShadow>
            <cylinderGeometry args={[0.095, 0.095, h, 12]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#d97706"
              emissiveIntensity={0.35}
              roughness={0.22}
              metalness={0.9}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Small Royal Heraldic Banner Standard */
function RoyalHeraldicBanner({
  position,
  rotationY = 0,
  clothColor = '#1d4ed8',
  emblemColor = '#fbbf24',
}: {
  position: readonly [number, number, number]
  rotationY?: number
  clothColor?: string
  emblemColor?: string
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {/* Pole & finial */}
      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1.36, 8]} />
        <meshStandardMaterial color="#6b4423" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <octahedronGeometry args={[0.075, 0]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.28} metalness={0.85} />
      </mesh>
      {/* Crossbar */}
      <mesh position={[0, 1.24, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 0.62, 8]} />
        <meshStandardMaterial color="#d4a543" roughness={0.35} metalness={0.8} />
      </mesh>
      {/* Hanging banner cloth & gold border */}
      <mesh position={[0, 0.86, 0.025]} castShadow>
        <boxGeometry args={[0.46, 0.72, 0.03]} />
        <meshStandardMaterial color={clothColor} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.86, 0.03]}>
        <boxGeometry args={[0.38, 0.62, 0.032]} />
        <meshStandardMaterial color={emblemColor} roughness={0.4} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.86, 0.035]}>
        <boxGeometry args={[0.32, 0.56, 0.034]} />
        <meshStandardMaterial color={clothColor} roughness={0.78} />
      </mesh>
      {/* Runic diamond crest in center */}
      <mesh position={[0, 0.88, 0.055]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.14, 0.14, 0.02]} />
        <meshStandardMaterial
          color={emblemColor}
          emissive={emblemColor}
          emissiveIntensity={0.6}
          roughness={0.3}
          metalness={0.7}
        />
      </mesh>
    </group>
  )
}

/** Rustic wooden fence & brass-banded wooden chest for Spring Sanctuary */
function SpringFence({
  position,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {[-0.75, 0, 0.75].map((px, idx) => (
        <mesh key={idx} position={[px, 0.34, 0]} castShadow>
          <boxGeometry args={[0.11, 0.68, 0.11]} />
          <meshStandardMaterial color="#6b4423" roughness={0.88} />
        </mesh>
      ))}
      {[0.24, 0.48].map((ry, idx) => (
        <mesh key={idx} position={[0, ry, 0]} castShadow>
          <boxGeometry args={[1.62, 0.08, 0.055]} />
          <meshStandardMaterial color="#7d4f2a" roughness={0.88} />
        </mesh>
      ))}
    </group>
  )
}

function SpringTreasureChest({
  position,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.34, 0.4]} />
        <meshStandardMaterial color="#784421" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.56, 12, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#8b5229" roughness={0.75} />
      </mesh>
      {[-0.19, 0.19].map((bx, idx) => (
        <mesh key={idx} position={[bx, 0.24, 0]}>
          <boxGeometry args={[0.055, 0.46, 0.42]} />
          <meshStandardMaterial color="#d4a543" roughness={0.3} metalness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.31, 0.21]}>
        <boxGeometry args={[0.09, 0.11, 0.04]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.25} metalness={0.9} />
      </mesh>
    </group>
  )
}

/** Carved Sandstone Spiral Relief Tablet mounted on upper cliff faces */
function CarvedCliffReliefBlock({
  position,
  rotationY = 0,
  withMedallion = false,
}: {
  position: readonly [number, number, number]
  rotationY?: number
  withMedallion?: boolean
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {/* Sandstone slab */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.35, 0.92, 0.16]} />
        <meshStandardMaterial color="#b39c7d" roughness={0.9} />
      </mesh>
      {/* Recessed inner tablet */}
      <mesh position={[0, 0, 0.045]}>
        <boxGeometry args={[1.15, 0.72, 0.09]} />
        <meshStandardMaterial color="#7d674d" roughness={0.94} />
      </mesh>
      {withMedallion ? (
        /* Ancient Sun/Paw Emblem Medallion */
        <group position={[0, 0, 0.095]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.28, 0.31, 0.06, 14]} />
            <meshStandardMaterial color="#c8b292" roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.05, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 0.05, 10]} />
            <meshStandardMaterial color="#dfd0b8" roughness={0.85} />
          </mesh>
          {[-0.14, 0, 0.14].map((tx, i) => (
            <mesh key={i} position={[tx, 0.13 - Math.abs(tx) * 0.25, 0.03]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#dfd0b8" roughness={0.85} />
            </mesh>
          ))}
        </group>
      ) : (
        /* Geometric Mayan/Runic Spiral Meander Bars */
        <group position={[0, 0, 0.095]}>
          {([-0.3, 0.3] as const).map((sx, idx) => (
            <group key={idx} position={[sx, 0, 0]}>
              <mesh position={[0, 0.2, 0]}>
                <boxGeometry args={[0.42, 0.075, 0.05]} />
                <meshStandardMaterial color="#c8b292" roughness={0.86} />
              </mesh>
              <mesh position={[0.17, 0, 0]}>
                <boxGeometry args={[0.075, 0.42, 0.05]} />
                <meshStandardMaterial color="#c8b292" roughness={0.86} />
              </mesh>
              <mesh position={[0, -0.2, 0]}>
                <boxGeometry args={[0.42, 0.075, 0.05]} />
                <meshStandardMaterial color="#c8b292" roughness={0.86} />
              </mesh>
              <mesh position={[-0.17, -0.05, 0]}>
                <boxGeometry args={[0.075, 0.3, 0.05]} />
                <meshStandardMaterial color="#c8b292" roughness={0.86} />
              </mesh>
              <mesh position={[-0.04, 0.05, 0]}>
                <boxGeometry args={[0.2, 0.075, 0.05]} />
                <meshStandardMaterial color="#c8b292" roughness={0.86} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  )
}

/** Organic hanging brown tree root cluster & glowing golden magma cliff cracks */
function CliffReliefsRootsAndMagma() {
  const rootClusters = useMemo(() => {
    const buildCluster = (
      origin: [number, number, number],
      outwardAxis: 'z' | 'x',
    ): CatmullRomCurve3[] => {
      const offsets = [-0.45, -0.15, 0.15, 0.45]
      return offsets.map((off, idx) => {
        const depth = 1.6 + (idx % 2) * 0.55
        const sway = (idx % 2 === 0 ? 1 : -1) * 0.22
        if (outwardAxis === 'z') {
          return new CatmullRomCurve3([
            new Vector3(origin[0] + off * 0.5, 0.04, origin[2] - 0.25),
            new Vector3(origin[0] + off + sway * 0.4, -0.35, origin[2] + 0.06),
            new Vector3(origin[0] + off - sway * 0.5, -depth * 0.58, origin[2] + 0.1),
            new Vector3(origin[0] + off + sway, -depth, origin[2] + 0.03),
          ])
        }
        return new CatmullRomCurve3([
          new Vector3(origin[0] - 0.25, 0.04, origin[2] + off * 0.5),
          new Vector3(origin[0] + 0.06, -0.35, origin[2] + off + sway * 0.4),
          new Vector3(origin[0] + 0.1, -depth * 0.58, origin[2] + off - sway * 0.5),
          new Vector3(origin[0] + 0.03, -depth, origin[2] + off + sway),
        ])
      })
    }

    return [
      ...buildCluster([3.85, 0, 9.2], 'z'),
      ...buildCluster([-7.35, 0, 9.2], 'z'),
      ...buildCluster([9.2, 0, 5.45], 'x'),
      ...buildCluster([9.2, 0, -2.25], 'x'),
    ]
  }, [])

  const magmaCracks = useMemo(() => {
    const createCrack = (pts: [number, number, number][]) =>
      new CatmullRomCurve3(pts.map(([x, y, z]) => new Vector3(x, y, z)))

    return [
      createCrack([
        [9.24, -2.25, 6.45],
        [9.25, -2.75, 5.85],
        [9.24, -3.25, 5.15],
        [9.25, -2.95, 4.45],
      ]),
      createCrack([
        [9.25, -2.75, 5.85],
        [9.25, -3.45, 6.2],
      ]),
      createCrack([
        [9.24, -1.95, -0.25],
        [9.25, -2.55, -0.85],
        [9.24, -3.05, -1.55],
      ]),
      createCrack([
        [9.25, -2.55, -0.85],
        [9.25, -2.95, -0.35],
      ]),
    ]
  }, [])

  return (
    <group>
      {/* Carved Ancient Sandstone Cliff Reliefs along Front-Left (z = +9.2) & Front-Right (x = +9.2) */}
      <CarvedCliffReliefBlock position={[-7.55, -1.12, 9.18]} rotationY={0} />
      <CarvedCliffReliefBlock position={[-6.05, -1.12, 9.18]} rotationY={0} withMedallion />
      <CarvedCliffReliefBlock position={[-1.95, -1.12, 9.18]} rotationY={0} />
      <CarvedCliffReliefBlock position={[-0.45, -1.12, 9.18]} rotationY={0} withMedallion />
      <CarvedCliffReliefBlock position={[1.05, -1.12, 9.18]} rotationY={0} />
      <CarvedCliffReliefBlock position={[2.55, -1.12, 9.18]} rotationY={0} />

      <CarvedCliffReliefBlock position={[9.18, -1.12, 6.85]} rotationY={Math.PI / 2} />
      <CarvedCliffReliefBlock position={[9.18, -1.12, 4.15]} rotationY={Math.PI / 2} withMedallion />
      <CarvedCliffReliefBlock position={[9.18, -1.12, -0.65]} rotationY={Math.PI / 2} />
      <CarvedCliffReliefBlock position={[9.18, -1.12, -3.85]} rotationY={Math.PI / 2} />
      <CarvedCliffReliefBlock position={[9.18, -1.12, -5.45]} rotationY={Math.PI / 2} />

      {/* Hanging Organic Brown Tree Roots */}
      {rootClusters.map((curve, idx) => (
        <mesh key={`root-${idx}`} castShadow>
          <tubeGeometry args={[curve, 18, 0.055 - (idx % 3) * 0.01, 7, false]} />
          <meshStandardMaterial color="#4e3019" roughness={0.92} />
        </mesh>
      ))}

      {/* Glowing Golden Magma Cracks on Lower Right Cliff */}
      {magmaCracks.map((curve, idx) => (
        <mesh key={`magma-${idx}`}>
          <tubeGeometry args={[curve, 16, 0.036, 6, false]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#f59e0b"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

export default function SpringSanctuaryMap3D({
  activeNumber = null,
  completedNumbers = EMPTY_NUMBERS,
  isWon = false,
}: SeasonalMapProps) {
  const pathStones: readonly [number, number, number, number][] = [
    [-2.5, 7.65, 0.42, 0.2],
    [-1.85, 7.45, 0.36, -0.3],
    [-1.25, 7.75, 0.4, 0.15],
    [-0.55, 7.52, 0.38, 0.4],
    [0.15, 7.72, 0.42, -0.2],
    [0.85, 7.55, 0.36, 0.3],
  ]

  return (
    <group name="spring-sanctuary-map">
      {/* Shared Isometric Floating Diorama & Spring Fireflies/Daylight Clouds */}
      <DioramaBase3D
        mapId="spring"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />
      <SeasonalWeather3D mapId="spring" />

      {/* Ancient Carved Cliff Reliefs, Hanging Tree Roots & Glowing Golden Magma Cracks */}
      <CliffReliefsRootsAndMagma />

      {/* Northern Rocky Peak & Animated Source Waterfall */}
      <NorthernPeakWaterfall position={[-7.5, 0, -7.5]} />
      <CrystalCluster3D position={[-6.55, 0.18, -7.15]} variant="purple" scale={1.1} />
      <PastelBlossomTree position={[-3.35, 0, -8.02]} scale={1.05} />

      {/* Left & Right Wooden Observation Decks with Railings, Lanterns & Gold Coins */}
      <WoodenObservationDeck
        position={[-7.95, 0.02, 3.8]}
        rotationY={0}
        coinOffset={[-0.1, 0, 1.55]}
      />
      <WoodenObservationDeck
        position={[7.95, 0.02, -3.5]}
        rotationY={Math.PI}
        coinOffset={[0.1, 0, -1.55]}
      />
      <RoyalHeraldicBanner
        position={[8.42, 0, -1.55]}
        rotationY={-Math.PI / 4}
        clothColor="#6b21a8"
        emblemColor="#fbbf24"
      />

      {/* Lush Verdant Pine Trees around Outer Perimeter */}
      <VerdantPineTree position={[-8.38, 0, -5.75]} scale={1.15} tint="emerald" />
      <VerdantPineTree position={[-8.05, 0, -7.95]} scale={1.22} tint="moss" />
      <VerdantPineTree position={[-5.55, 0, -8.15]} scale={1.1} tint="emerald" />
      <VerdantPineTree position={[-8.42, 0, 6.28]} scale={1.08} tint="emerald" />
      <VerdantPineTree position={[-8.35, 0, 1.78]} scale={0.96} tint="moss" />
      <VerdantPineTree position={[8.28, 0, -5.65]} scale={1.12} tint="emerald" />
      <VerdantPineTree position={[8.45, 0, -6.95]} scale={0.96} tint="moss" />
      <VerdantPineTree position={[7.65, 0, 3.35]} scale={0.86} tint="emerald" />

      {/* Flowering Meadow Shrubs & Blossom Bushes */}
      <FloweringShrub position={[-8.12, 0, 5.28]} scale={1.05} flowerColor="#f9a8d4" />
      <FloweringShrub position={[-5.85, 0, -4.65]} scale={0.92} flowerColor="#e9d5ff" />
      <FloweringShrub position={[-3.75, 0, 8.38]} scale={0.95} flowerColor="#fde08d" />
      <FloweringShrub position={[5.95, 0, -2.05]} scale={0.88} flowerColor="#99f6e4" />
      <FloweringShrub position={[4.55, 0, -7.85]} scale={0.92} flowerColor="#f9a8d4" />

      {/* Tiny Edge Moss Cushions along Outer Arena Frame (<= 0.14 high) */}
      {(
        [
          [-3.1, 5.48, 0.9, 0.22],
          [2.8, 5.48, 0.85, 0.22],
          [5.48, -2.7, 0.22, 0.95],
          [-5.48, 2.2, 0.22, 0.9],
          [0.5, -5.48, 1.0, 0.22],
        ] as const
      ).map(([mx, mz, sx, sz], idx) => (
        <mesh key={`moss-${idx}`} position={[mx, 0.06, mz]} scale={[sx, 0.1, sz]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#65a30d" roughness={0.92} />
        </mesh>
      ))}

      {/* Royal Heraldic Banners Flanking the Front Corner Brazier */}
      <RoyalHeraldicBanner
        position={[3.95, 0, 7.25]}
        rotationY={0.45}
        clothColor="#1e40af"
        emblemColor="#fbbf24"
      />
      <RoyalHeraldicBanner
        position={[7.25, 0, 3.95]}
        rotationY={1.1}
        clothColor="#9f1239"
        emblemColor="#fbbf24"
      />

      {/* Glowing Purple & Cyan Crystal Clusters & Stone Pedestals */}
      <CrystalCluster3D position={[1.32, 0, 8.15]} variant="purple" withPedestal scale={0.98} />
      <CrystalCluster3D position={[3.15, 0, 8.18]} variant="cyan" withPedestal scale={0.95} />
      <CrystalCluster3D position={[0.55, 0, 8.32]} variant="cyan" scale={0.85} />
      <CrystalCluster3D position={[-7.08, 0, 0.35]} variant="purple" scale={0.88} />
      <CrystalCluster3D position={[-5.78, 0, -3.55]} variant="cyan" scale={0.85} />
      <CrystalCluster3D position={[7.55, 0, 0.25]} variant="cyan" scale={0.9} />

      {/* Ornate Wooden Treasure Chest & Rustic Wooden Fence */}
      <SpringTreasureChest position={[2.2, 0, 7.8]} rotationY={-0.35} />
      <SpringFence position={[-3.25, 0, 7.92]} rotationY={0.12} />

      {/* Swaying Wildflower & Meadow Grass Tufts along Stream Banks */}
      <StylizedGrassAndWildflowers3D position={[-7.6, 0.02, 2.2]} scale={1.0} flowerColor="#f9a8d4" seed={1} />
      <StylizedGrassAndWildflowers3D position={[7.4, 0.02, -3.2]} scale={0.95} flowerColor="#fde047" seed={2} />
      <StylizedGrassAndWildflowers3D position={[-2.6, 0.02, -7.8]} scale={1.05} flowerColor="#d8b4fe" seed={3} />
      <StylizedGrassAndWildflowers3D position={[4.5, 0.02, 8.2]} scale={0.92} flowerColor="#67e8f9" seed={4} />

      {/* Stepping Stones along Front-Left Strolling Path */}
      {pathStones.map(([sx, sz, r, rot], idx) => (
        <mesh
          key={`stone-${idx}`}
          position={[sx, 0.025, sz]}
          rotation={[0, rot, 0]}
          scale={[1.2, 0.14, 0.9]}
          receiveShadow
        >
          <cylinderGeometry args={[r, r * 1.06, 0.25, 7]} />
          <meshStandardMaterial color="#a69f8e" roughness={0.9} flatShading />
        </mesh>
      ))}

      {/* Trio of Strolling Spring Chibi Mascots along Front-Left Stone Path */}
      <SpringFluffyRam
        position={[-2.2, 0, 7.52]}
        rotation={[0, 1.35, 0]}
        scale={0.96}
        phaseOffset={0}
      />
      <SpringFluffyRam
        position={[-0.95, 0, 7.68]}
        rotation={[0, 1.3, 0]}
        scale={0.86}
        phaseOffset={1.4}
      />
      <BabySpringDragon
        position={[0.38, 0, 7.58]}
        rotation={[0, 1.25, 0]}
        scale={0.94}
        phaseOffset={2.6}
      />
    </group>
  )
}
