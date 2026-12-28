/**
 * WinterAuroraMap3D — "Đảo Tuyết Cực Quang" (Winter Aurora Sanctuary)
 *
 * Matches `public/maps/winter-aurora.jpg`:
 * - Shared floating island diorama (`DioramaBase3D`) & aurora/snowfall sky (`SeasonalWeather3D`)
 * - Puffy snow drifts along cliff lips, archway & portal crests + hanging translucent icicles
 * - Grand Hero Christmas Tree with spiraled golden ribbon, glowing baubles, 3D star topper & gifts
 * - 12 snow-laden pine trees & 4 festive snow bushes decorated with twinkling fairy bulbs
 * - Holiday pine wreaths & garlands with red bows, wooden lamp posts & warm draping string lights
 * - Cute Snowman, striped Candy Canes, rustic Wooden Fences, Glowing Ice Crystal Shrine & Chest
 * - Animated `WinterYetiMascot` & `BabyIceDragonMascot` (with 6-snowball pyramid)
 */

import { useMemo, useRef } from 'react'
import { CatmullRomCurve3, Shape, Vector3 } from 'three'
import type { Group } from 'three'
import { useFrame } from '@react-three/fiber'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'
import { BabyIceDragonMascot, WinterYetiMascot } from './shared/ChibiMascots3D'
import {
  getOrganicCanopyGeometry,
  getOrganicPineTierGeometry,
} from './geometry/organicGeometries'
import { getFoliageTexture, getWoodTextures } from './textures/stylizedTextures'

export interface SeasonalMapProps {
  activeNumber?: number | null
  completedNumbers?: readonly number[]
  isWon?: boolean
}

const EMPTY_NUMBERS: readonly number[] = []

const BAUBLE_COLORS = ['#ef4444', '#fbbf24', '#38bdf8', '#f472b6', '#4ade80'] as const

const GIFT_PALETTES: readonly { box: string; ribbon: string }[] = [
  { box: '#dc2626', ribbon: '#fbbf24' },
  { box: '#16a34a', ribbon: '#ef4444' },
  { box: '#2563eb', ribbon: '#fde047' },
  { box: '#d97706', ribbon: '#fef08a' },
  { box: '#9333ea', ribbon: '#67e8f9' },
]

/** Builds a 5-pointed star 2D Shape for the Grand Christmas Tree topper */
function createFivePointStarShape(outerRadius: number, innerRadius: number): Shape {
  const shape = new Shape()
  const points = 5
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return shape
}

/** Wrapped Christmas Gift Box with crossed ribbons & 3D bow loops */
function GiftBox3D({
  position,
  rotationY = 0,
  size = [0.38, 0.34, 0.38],
  paletteIndex = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
  size?: readonly [number, number, number]
  paletteIndex?: number
}) {
  const { box, ribbon } = GIFT_PALETTES[paletteIndex % GIFT_PALETTES.length]
  const [w, h, d] = size

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {/* Main gift box */}
      <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={box} roughness={0.55} />
      </mesh>
      {/* Lid lip */}
      <mesh position={[0, h * 0.88, 0]} castShadow>
        <boxGeometry args={[w * 1.05, h * 0.24, d * 1.05]} />
        <meshStandardMaterial color={box} roughness={0.5} />
      </mesh>
      {/* Cross ribbons */}
      <mesh position={[0, h * 0.51, 0]}>
        <boxGeometry args={[w * 1.07, h * 1.03, d * 0.2]} />
        <meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, h * 0.51, 0]}>
        <boxGeometry args={[w * 0.2, h * 1.03, d * 1.07]} />
        <meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} />
      </mesh>
      {/* Top ribbon bow loops */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={side}
          position={[side * w * 0.16, h + 0.045, 0]}
          rotation={[0, 0, -side * 0.45]}
        >
          <torusGeometry args={[w * 0.13, w * 0.038, 8, 14]} />
          <meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

/** Grand Hero Christmas Tree with spiraled golden ribbon, glowing baubles, star topper & gifts */
function GrandChristmasTree({ position }: { position: readonly [number, number, number] }) {
  const swayRef = useRef<Group>(null)
  const barkTex = useMemo(() => getWoodTextures('bark'), [])
  const heroPineTex = useMemo(
    () => getFoliageTexture('#2d7a4a', '#14532d', '#0a2918', true),
    [],
  )

  const starShape = useMemo(() => createFivePointStarShape(0.28, 0.12), [])
  const starExtrude = useMemo(
    () => ({ depth: 0.09, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 }),
    [],
  )

  const spiralCurve = useMemo(() => {
    const pts: Vector3[] = []
    const turns = 3.4
    const steps = 44
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const angle = u * turns * Math.PI * 2
      const y = 0.62 + u * 3.15
      const r = (1 - u * 0.78) * 1.26
      pts.push(new Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r))
    }
    return new CatmullRomCurve3(pts)
  }, [])

  const ornaments = useMemo(() => {
    const items: { pos: [number, number, number]; color: string; isLight: boolean }[] = []
    const count = 28
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count
      const angle = i * 2.39996 // golden angle distribution
      const y = 0.68 + u * 3.05
      const r = (1 - u * 0.77) * 1.22
      items.push({
        pos: [Math.cos(angle) * r, y, Math.sin(angle) * r],
        color: BAUBLE_COLORS[i % BAUBLE_COLORS.length],
        isLight: i % 2 === 1,
      })
    }
    return items
  }, [])

  useFrame(({ clock }) => {
    if (swayRef.current) {
      const t = clock.getElapsedTime()
      swayRef.current.rotation.z = Math.sin(t * 0.9) * 0.014
      swayRef.current.rotation.x = Math.cos(t * 0.7) * 0.01
    }
  })

  const tiers: readonly { y: number; r: number; h: number }[] = [
    { y: 1.05, r: 1.38, h: 1.18 },
    { y: 1.75, r: 1.14, h: 1.08 },
    { y: 2.4, r: 0.92, h: 0.98 },
    { y: 3.02, r: 0.7, h: 0.88 },
    { y: 3.58, r: 0.46, h: 0.76 },
  ]

  const tierGeoms = useMemo(
    () => tiers.map((tier, idx) => getOrganicPineTierGeometry(tier.r, tier.h, 8, idx + 11)),
    [],
  )

  return (
    <group position={[position[0], position[1], position[2]]}>
      <group ref={swayRef}>
        {/* Hand-painted bark tree trunk */}
        <mesh position={[0, 0.35, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.34, 0.78, 10]} />
          <meshStandardMaterial
            map={barkTex.map}
            bumpMap={barkTex.bumpMap}
            bumpScale={0.05}
            color="#a68970"
            roughness={0.94}
            metalness={0}
          />
        </mesh>

        {/* 5 sculpted drooping scalloped pine-bough tiers with snow-dusted foliage */}
        {tiers.map((tier, idx) => (
          <group key={idx} position={[0, tier.y, 0]} rotation={[0, idx * 0.55, 0]}>
            <mesh geometry={tierGeoms[idx]} castShadow receiveShadow>
              <meshStandardMaterial
                map={heroPineTex}
                color={idx % 2 === 0 ? '#ffffff' : '#eef5f0'}
                roughness={0.9}
                metalness={0}
              />
            </mesh>
          </group>
        ))}

        {/* Spiraled golden ribbon garland */}
        <mesh>
          <tubeGeometry args={[spiralCurve, 64, 0.042, 8, false]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.85}
            roughness={0.34}
            metalness={0.65}
          />
        </mesh>

        {/* Baubles & glowing fairy lights */}
        {ornaments.map((orn, idx) => (
          <mesh key={idx} position={orn.pos}>
            <sphereGeometry args={[orn.isLight ? 0.048 : 0.078, 10, 10]} />
            <meshStandardMaterial
              color={orn.color}
              emissive={orn.color}
              emissiveIntensity={orn.isLight ? 2.4 : 0.45}
              toneMapped={!orn.isLight}
              roughness={0.25}
              metalness={orn.isLight ? 0.1 : 0.55}
            />
          </mesh>
        ))}

        {/* Bright 3D Golden Star Topper */}
        <group position={[0, 4.18, 0]} rotation={[0, Math.PI / 4, 0]}>
          <mesh position={[0, 0, -0.045]}>
            <extrudeGeometry args={[starShape, starExtrude]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#fde047"
              emissiveIntensity={2.8}
              toneMapped={false}
              roughness={0.2}
              metalness={0.5}
            />
          </mesh>
        </group>
      </group>

      {/* Surrounding Christmas Gift Boxes */}
      <GiftBox3D position={[0.88, 0, 0.62]} rotationY={0.35} size={[0.42, 0.36, 0.42]} paletteIndex={0} />
      <GiftBox3D position={[0.42, 0, 1.02]} rotationY={-0.25} size={[0.36, 0.32, 0.36]} paletteIndex={1} />
      <GiftBox3D position={[-0.35, 0, 1.08]} rotationY={0.5} size={[0.44, 0.38, 0.38]} paletteIndex={2} />
      <GiftBox3D position={[1.08, 0, 0.05]} rotationY={0.8} size={[0.34, 0.3, 0.34]} paletteIndex={3} />
      <GiftBox3D position={[0.72, 0, -0.72]} rotationY={-0.4} size={[0.38, 0.33, 0.38]} paletteIndex={4} />
      <GiftBox3D position={[-0.85, 0, 0.72]} rotationY={0.2} size={[0.35, 0.3, 0.35]} paletteIndex={0} />
    </group>
  )
}

/** Layered snow-covered pine tree decorated with tiny colorful fairy bulbs */
function SnowyPineTree({
  position,
  scale = 1,
  seed = 0,
}: {
  position: readonly [number, number, number]
  scale?: number
  seed?: number
}) {
  const swayRef = useRef<Group>(null)
  const barkTex = useMemo(() => getWoodTextures('bark'), [])
  const snowPineTex = useMemo(
    () => getFoliageTexture('#f0f9ff', '#2a6f4b', '#133a27', true),
    [],
  )

  const tiers: readonly { y: number; r: number; h: number }[] = [
    { y: 0.82, r: 0.86, h: 0.88 },
    { y: 1.38, r: 0.71, h: 0.82 },
    { y: 1.9, r: 0.54, h: 0.74 },
    { y: 2.38, r: 0.36, h: 0.64 },
  ]

  const tierGeoms = useMemo(
    () => tiers.map((t, idx) => getOrganicPineTierGeometry(t.r, t.h, 7, (seed % 3) + idx + 1)),
    [seed],
  )

  useFrame(({ clock }) => {
    if (swayRef.current) {
      swayRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 1.1 + seed) * 0.018
    }
  })

  const bulbs = useMemo(() => {
    const list: { pos: [number, number, number]; color: string }[] = []
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.4) / 10
      const angle = i * 2.1 + seed
      const y = 0.62 + u * 1.8
      const r = (1 - u * 0.7) * 0.74
      list.push({
        pos: [Math.cos(angle) * r, y, Math.sin(angle) * r],
        color: BAUBLE_COLORS[(i + seed) % BAUBLE_COLORS.length],
      })
    }
    return list
  }, [seed])

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <group ref={swayRef}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.22, 0.6, 8]} />
          <meshStandardMaterial
            map={barkTex.map}
            bumpMap={barkTex.bumpMap}
            bumpScale={0.04}
            color="#9e8268"
            roughness={0.94}
            metalness={0}
          />
        </mesh>
        {tiers.map((t, idx) => (
          <mesh
            key={idx}
            geometry={tierGeoms[idx]}
            position={[0, t.y, 0]}
            rotation={[0, idx * 0.8 + seed, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={snowPineTex}
              color="#ffffff"
              roughness={0.9}
              metalness={0}
            />
          </mesh>
        ))}
        {bulbs.map((bulb, idx) => (
          <mesh key={idx} position={bulb.pos}>
            <sphereGeometry args={[0.044, 8, 8]} />
            <meshStandardMaterial
              color={bulb.color}
              emissive={bulb.color}
              emissiveIntensity={2.0}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Festive organic snow-topped evergreen bush with colorful berries */
function SnowyHolidayBush({
  position,
  scale = 1,
}: {
  position: readonly [number, number, number]
  scale?: number
}) {
  const bushTex = useMemo(() => getFoliageTexture('#f0f9ff', '#1b5e3a', '#0c2b1b', true), [])
  const bushGeom = useMemo(() => getOrganicCanopyGeometry(0.42, 91, 0.18), [])

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <mesh geometry={bushGeom} position={[0, 0.22, 0]} scale={[1.25, 0.84, 1.15]} receiveShadow>
        <meshStandardMaterial map={bushTex} color="#ffffff" roughness={0.92} metalness={0} />
      </mesh>
      {[0, 1, 2, 3, 4].map((idx) => {
        const a = (idx / 5) * Math.PI * 2
        return (
          <mesh key={idx} position={[Math.cos(a) * 0.42, 0.22, Math.sin(a) * 0.39]}>
            <sphereGeometry args={[0.042, 8, 8]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#ef4444' : '#fbbf24'}
              emissive={idx % 2 === 0 ? '#ef4444' : '#fbbf24'}
              emissiveIntensity={1.4}
              toneMapped={false}
            />
          </mesh>
        )
      })}
    </group>
  )
}

/** Circular pine Holiday Wreath with a festive Red Ribbon Bow */
function HolidayWreath({
  position,
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position: readonly [number, number, number]
  rotation?: readonly [number, number, number]
  scale?: number
}) {
  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scale}
    >
      <mesh castShadow>
        <torusGeometry args={[0.34, 0.1, 10, 20]} />
        <meshStandardMaterial color="#15803d" roughness={0.82} />
      </mesh>
      {/* Red bow at top */}
      <group position={[0, 0.33, 0.07]}>
        <mesh>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#dc2626" roughness={0.5} />
        </mesh>
        {([-1, 1] as const).map((side) => (
          <group key={side}>
            <mesh position={[side * 0.1, 0.02, 0]} rotation={[0, 0, -side * 0.3]}>
              <boxGeometry args={[0.14, 0.09, 0.04]} />
              <meshStandardMaterial color="#ef4444" roughness={0.55} />
            </mesh>
            <mesh position={[side * 0.06, -0.12, 0]} rotation={[0, 0, side * 0.25]}>
              <boxGeometry args={[0.055, 0.18, 0.03]} />
              <meshStandardMaterial color="#dc2626" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Tiny gold & red berries */}
      {[1, 2, 3, 4].map((i) => {
        const angle = (i / 5) * Math.PI * 2 + 0.6
        return (
          <mesh key={i} position={[Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, 0.08]}>
            <sphereGeometry args={[0.038, 8, 8]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#fbbf24' : '#ef4444'}
              emissive={i % 2 === 0 ? '#f59e0b' : '#dc2626'}
              emissiveIntensity={1.2}
            />
          </mesh>
        )
      })}
    </group>
  )
}

/** Pine garland with red ribbon bow for the outer low arena walls */
function WallGarland({
  position,
  rotationY = 0,
  length = 2.2,
}: {
  position: readonly [number, number, number]
  rotationY?: number
  length?: number
}) {
  const curve = useMemo(
    () =>
      new CatmullRomCurve3([
        new Vector3(-length * 0.5, 0.08, 0),
        new Vector3(-length * 0.22, -0.04, 0.03),
        new Vector3(0, 0.07, 0.01),
        new Vector3(length * 0.22, -0.04, 0.03),
        new Vector3(length * 0.5, 0.08, 0),
      ]),
    [length],
  )

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <tubeGeometry args={[curve, 24, 0.075, 8, false]} />
        <meshStandardMaterial color="#166534" roughness={0.85} />
      </mesh>
      {/* Center red bow */}
      <group position={[0, 0.09, 0.07]}>
        {([-1, 1] as const).map((side) => (
          <mesh key={side} position={[side * 0.07, 0, 0]} rotation={[0, 0, -side * 0.25]}>
            <boxGeometry args={[0.11, 0.075, 0.035]} />
            <meshStandardMaterial color="#ef4444" roughness={0.55} />
          </mesh>
        ))}
      </group>
      {/* Tiny warm lights */}
      {[-0.35, -0.16, 0.16, 0.35].map((u, idx) => (
        <mesh key={idx} position={[u * length, 0.02, 0.09]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#fbbf24"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

/** Draping warm yellow fairy string light between two 3D anchor points */
function StringLightSpan({
  start,
  end,
  sag = 0.42,
  bulbCount = 7,
}: {
  start: readonly [number, number, number]
  end: readonly [number, number, number]
  sag?: number
  bulbCount?: number
}) {
  const { curve, bulbPositions } = useMemo(() => {
    const p0 = new Vector3(start[0], start[1], start[2])
    const p2 = new Vector3(end[0], end[1], end[2])
    const mid = p0.clone().add(p2).multiplyScalar(0.5)
    mid.y -= sag
    const c = new CatmullRomCurve3([p0, mid, p2])
    const bulbs: Vector3[] = []
    for (let i = 1; i <= bulbCount; i++) {
      bulbs.push(c.getPoint(i / (bulbCount + 1)))
    }
    return { curve: c, bulbPositions: bulbs }
  }, [start, end, sag, bulbCount])

  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 24, 0.014, 6, false]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
      {bulbPositions.map((pos, idx) => (
        <mesh key={idx} position={[pos.x, pos.y - 0.04, pos.z]}>
          <sphereGeometry args={[0.048, 8, 8]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#fbbf24"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

/** Rustic wooden lamp post with hanging warm lantern */
function WoodenLampPost({
  position,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.085, 1.9, 8]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.88} />
      </mesh>
      {/* Cross arm */}
      <mesh position={[0.2, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.52, 8]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.88} />
      </mesh>
      {/* Snow cap on arm */}
      <mesh position={[0.18, 1.88, 0]} scale={[1.8, 0.45, 0.7]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#f4f9ff" roughness={0.88} />
      </mesh>
      {/* Hanging warm lantern */}
      <group position={[0.38, 1.56, 0]}>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.18, 6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.1, 0.08, 0.22, 6]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#f59e0b"
            emissiveIntensity={2.5}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <coneGeometry args={[0.13, 0.1, 6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.6} />
        </mesh>
      </group>
    </group>
  )
}

/** Cute 3-sphere Snowman with carrot nose, coal buttons & twig arms */
function Snowman3D({
  position,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {/* Base & middle snowballs */}
      <mesh position={[0, 0.26, 0]} scale={[1.08, 0.92, 1.08]} castShadow receiveShadow>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial color="#f8fbff" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.64, 0]} scale={[1.04, 0.95, 1.04]} castShadow>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color="#f8fbff" roughness={0.82} />
      </mesh>
      {/* Head snowball */}
      <mesh position={[0, 0.96, 0]} castShadow>
        <sphereGeometry args={[0.165, 16, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.8} />
      </mesh>
      {/* Carrot nose */}
      <mesh position={[0, 0.96, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.032, 0.14, 8]} />
        <meshStandardMaterial color="#f97316" roughness={0.6} />
      </mesh>
      {/* Coal eyes & coal belly buttons */}
      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[side * 0.058, 1.0, 0.148]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
      ))}
      {[0.72, 0.62, 0.52].map((by, idx) => (
        <mesh key={idx} position={[0, by, 0.215]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
      ))}
      {/* Twig arms */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={side}
          position={[side * 0.28, 0.7, 0]}
          rotation={[0, 0, -side * 1.15]}
          castShadow
        >
          <cylinderGeometry args={[0.015, 0.022, 0.34, 6]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

/** Striped Red-and-White Candy Cane */
function CandyCane3D({
  position,
  rotationY = 0,
  scale = 1,
}: {
  position: readonly [number, number, number]
  rotationY?: number
  scale?: number
}) {
  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      scale={scale}
    >
      {/* Alternating vertical red & white shaft stripes */}
      {[0, 1, 2, 3, 4, 5].map((seg) => (
        <mesh key={seg} position={[0, 0.07 + seg * 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.044, 0.044, 0.102, 10]} />
          <meshStandardMaterial
            color={seg % 2 === 0 ? '#ef4444' : '#ffffff'}
            roughness={0.35}
          />
        </mesh>
      ))}
      {/* Curved top hook */}
      <mesh position={[0.11, 0.62, 0]} castShadow>
        <torusGeometry args={[0.11, 0.043, 10, 16, Math.PI]} />
        <meshStandardMaterial color="#ef4444" roughness={0.35} />
      </mesh>
      <mesh position={[0.11, 0.73, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 0.07, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} />
      </mesh>
    </group>
  )
}

/** Rustic wooden post-and-rail fence topped with snow */
function SnowyWoodenFence({
  position,
  rotationY = 0,
  spanCount = 2,
}: {
  position: readonly [number, number, number]
  rotationY?: number
  spanCount?: number
}) {
  const spanWidth = 0.85
  const totalWidth = spanCount * spanWidth

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      {Array.from({ length: spanCount + 1 }, (_, i) => {
        const x = -totalWidth * 0.5 + i * spanWidth
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <boxGeometry args={[0.11, 0.68, 0.11]} />
              <meshStandardMaterial color="#6b4423" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.7, 0]} scale={[1.1, 0.55, 1.1]}>
              <sphereGeometry args={[0.075, 8, 8]} />
              <meshStandardMaterial color="#f4f9ff" roughness={0.86} />
            </mesh>
          </group>
        )
      })}
      {[0.24, 0.5].map((ry, idx) => (
        <mesh key={idx} position={[0, ry, 0]} castShadow>
          <boxGeometry args={[totalWidth, 0.08, 0.055]} />
          <meshStandardMaterial color="#7c4f2b" roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, 0.555, 0]}>
        <boxGeometry args={[totalWidth * 0.96, 0.045, 0.07]} />
        <meshStandardMaterial color="#f4f9ff" roughness={0.86} />
      </mesh>
    </group>
  )
}

/** Banded Wooden Treasure Chest */
function TreasureChest3D({
  position,
  rotationY = 0,
}: {
  position: readonly [number, number, number]
  rotationY?: number
}) {
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.54, 0.34, 0.38]} />
        <meshStandardMaterial color="#784421" roughness={0.78} />
      </mesh>
      {/* Domed lid */}
      <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.54, 12, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#8b5229" roughness={0.75} />
      </mesh>
      {/* Golden metal straps & clasp */}
      {[-0.18, 0.18].map((bx, idx) => (
        <mesh key={idx} position={[bx, 0.24, 0]}>
          <boxGeometry args={[0.055, 0.46, 0.4]} />
          <meshStandardMaterial color="#d4a543" roughness={0.32} metalness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.31, 0.2]}>
        <boxGeometry args={[0.09, 0.11, 0.04]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.25} metalness={0.9} />
      </mesh>
    </group>
  )
}

/** Glowing Ice Crystal Shrine Pedestal matching the front-bottom shrine in winter-aurora.jpg */
function IceCrystalShrine({ position }: { position: readonly [number, number, number] }) {
  const shards: readonly {
    pos: [number, number, number]
    rot: [number, number, number]
    r: number
    h: number
  }[] = [
    { pos: [0, 0.92, 0], rot: [0.05, 0.2, -0.04], r: 0.16, h: 0.72 },
    { pos: [-0.14, 0.78, 0.08], rot: [0.18, 0.4, 0.28], r: 0.11, h: 0.48 },
    { pos: [0.15, 0.8, -0.06], rot: [-0.15, -0.3, -0.26], r: 0.12, h: 0.52 },
    { pos: [0.04, 0.74, 0.15], rot: [0.28, 0.1, -0.12], r: 0.095, h: 0.4 },
    { pos: [-0.08, 0.73, -0.13], rot: [-0.24, 0.5, 0.18], r: 0.09, h: 0.38 },
  ]

  return (
    <group position={[position[0], position[1], position[2]]}>
      {/* Carved stone pedestal */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.24, 0.82]} />
        <meshStandardMaterial color="#64748b" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.64, 0.36, 0.64]} />
        <meshStandardMaterial color="#475569" roughness={0.78} />
      </mesh>
      {/* Glowing runic trim band */}
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[0.67, 0.07, 0.67]} />
        <meshStandardMaterial
          color="#67e8f9"
          emissive="#38bdf8"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>
      {/* Snow cushion around crystal base */}
      <mesh position={[0, 0.58, 0]} scale={[1.15, 0.45, 1.15]}>
        <sphereGeometry args={[0.32, 12, 12]} />
        <meshStandardMaterial color="#f0f9ff" roughness={0.85} />
      </mesh>
      {/* Faceted glowing ice crystals */}
      {shards.map((s, idx) => (
        <mesh key={idx} position={s.pos} rotation={s.rot} castShadow>
          <cylinderGeometry args={[0.02, s.r, s.h, 6]} />
          <meshPhysicalMaterial
            color="#bae6fd"
            emissive="#38bdf8"
            emissiveIntensity={1.55}
            roughness={0.15}
            metalness={0.1}
            clearcoat={0.6}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

/** Puffy cliff-lip snow drifts & hanging translucent icicle curtains around the ±9.2 island rim */
function SnowDriftsAndIcicles() {
  const icicles = useMemo(() => {
    const list: { pos: [number, number, number]; r: number; h: number }[] = []
    const edgeCoords = [-8.7, -8.1, -7.4, -6.5, -5.6, -2.9, -2.1, -1.2, -0.3, 0.8, 1.9, 3.2, 4.4, 5.6, 6.7, 7.7, 8.5, 9.05]

    edgeCoords.forEach((coord, idx) => {
      const h1 = 0.55 + ((idx * 7) % 5) * 0.2
      const r1 = 0.08 + (idx % 3) * 0.028
      // Bottom-left cliff (z = +9.2) — skip left waterfall around x = -4.3
      if (Math.abs(coord - -4.3) > 0.95) {
        list.push({ pos: [coord, -h1 * 0.5 + 0.02, 9.21], r: r1, h: h1 })
        list.push({ pos: [coord + 0.22, -h1 * 0.34 + 0.02, 9.21], r: r1 * 0.72, h: h1 * 0.68 })
      }
      // Bottom-right cliff (x = +9.2) — skip right waterfall around z = +2.3
      if (Math.abs(coord - 2.3) > 0.95) {
        const h2 = 0.52 + ((idx * 5 + 2) % 5) * 0.2
        list.push({ pos: [9.21, -h2 * 0.5 + 0.02, coord], r: r1, h: h2 })
        list.push({ pos: [9.21, -h2 * 0.33 + 0.02, coord - 0.22], r: r1 * 0.7, h: h2 * 0.66 })
      }
      // Top-left & Top-right outer cliffs
      if (idx % 2 === 0) {
        list.push({ pos: [-9.21, -h1 * 0.45, coord], r: r1, h: h1 * 0.9 })
        list.push({ pos: [coord, -h1 * 0.45, -9.21], r: r1, h: h1 * 0.9 })
      }
    })
    // Dramatic front-bottom corner icicle cluster
    list.push({ pos: [9.18, -0.72, 9.18], r: 0.14, h: 1.48 })
    list.push({ pos: [8.88, -0.52, 9.21], r: 0.1, h: 1.08 })
    list.push({ pos: [9.21, -0.54, 8.88], r: 0.1, h: 1.12 })
    return list
  }, [])

  const snowPuffs: readonly {
    pos: [number, number, number]
    scale: [number, number, number]
  }[] = [
    // Cliff lip snow cushions
    { pos: [-7.4, 0.05, 8.95], scale: [1.7, 0.26, 0.52] },
    { pos: [-1.8, 0.05, 8.95], scale: [1.8, 0.25, 0.5] },
    { pos: [2.4, 0.05, 8.95], scale: [2.1, 0.26, 0.52] },
    { pos: [6.2, 0.05, 8.95], scale: [1.7, 0.24, 0.48] },
    { pos: [8.95, 0.05, 6.4], scale: [0.48, 0.24, 1.8] },
    { pos: [8.95, 0.05, -0.6], scale: [0.5, 0.26, 1.7] },
    { pos: [8.95, 0.05, -5.8], scale: [0.52, 0.28, 2.2] },
    { pos: [-8.95, 0.05, 5.2], scale: [0.52, 0.28, 2.4] },
    { pos: [-8.95, 0.05, -5.4], scale: [0.52, 0.28, 2.2] },
    // Subtle low snow trims (<= 0.14 high) along outer arena frame
    { pos: [-2.8, 0.08, 5.45], scale: [1.1, 0.12, 0.24] },
    { pos: [2.9, 0.08, 5.45], scale: [1.0, 0.12, 0.24] },
    { pos: [5.45, 0.08, -2.5], scale: [0.24, 0.12, 1.2] },
    { pos: [-5.45, 0.08, 2.4], scale: [0.24, 0.12, 1.1] },
    { pos: [0.4, 0.08, -5.45], scale: [1.3, 0.12, 0.24] },
    // Snow caps crowning the Top-Left Ruined Archway & Top-Right Swirling Portal
    { pos: [-7.75, 2.75, -1.6], scale: [0.42, 0.22, 1.15] },
    { pos: [2.1, 3.12, -7.75], scale: [1.22, 0.22, 0.42] },
  ]

  return (
    <group>
      {/* Rounded snow drift cushions */}
      {snowPuffs.map((puff, idx) => (
        <mesh key={`puff-${idx}`} position={puff.pos} scale={puff.scale} receiveShadow>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color="#f2f8ff" roughness={0.85} />
        </mesh>
      ))}

      {/* Translucent hanging icicles */}
      {icicles.map((ic, idx) => (
        <mesh key={`ic-${idx}`} position={ic.pos} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[ic.r, ic.h, 7]} />
          <meshPhysicalMaterial
            color="#dff4ff"
            emissive="#38bdf8"
            emissiveIntensity={0.22}
            roughness={0.16}
            transparent
            opacity={0.88}
            clearcoat={0.7}
          />
        </mesh>
      ))}
    </group>
  )
}

export default function WinterAuroraMap3D({
  activeNumber = null,
  completedNumbers = EMPTY_NUMBERS,
  isWon = false,
}: SeasonalMapProps) {
  return (
    <group name="winter-aurora-map">
      {/* Shared Isometric Floating Diorama & Winter Aurora Sky/Snowfall */}
      <DioramaBase3D
        mapId="winter"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />
      <SeasonalWeather3D mapId="winter" />

      {/* Cliff-edge Snow Drifts, Arch/Portal Snow Caps & Hanging Icicles */}
      <SnowDriftsAndIcicles />

      {/* Grand Hero Christmas Tree & Wrapped Gift Pile near Left Corner */}
      <GrandChristmasTree position={[-7.6, 0, 3.6]} />

      {/* Snowy Pine Forest (12 layered pines with fairy bulbs) */}
      <SnowyPineTree position={[-8.38, 0, 6.25]} scale={0.95} seed={1} />
      <SnowyPineTree position={[-8.48, 0, 4.95]} scale={1.06} seed={2} />
      <SnowyPineTree position={[-8.12, 0, 0.62]} scale={0.9} seed={3} />
      <SnowyPineTree position={[-7.95, 0, -4.15]} scale={0.98} seed={4} />
      <SnowyPineTree position={[-7.8, 0, -7.2]} scale={1.24} seed={5} />
      <SnowyPineTree position={[-5.55, 0, -8.08]} scale={1.18} seed={6} />
      <SnowyPineTree position={[-3.25, 0, -8.12]} scale={0.98} seed={7} />
      <SnowyPineTree position={[-1.15, 0, -7.88]} scale={0.88} seed={8} />
      <SnowyPineTree position={[5.68, 0, -8.02]} scale={0.96} seed={9} />
      <SnowyPineTree position={[7.68, 0, -7.15]} scale={1.18} seed={10} />
      <SnowyPineTree position={[8.12, 0, -4.85]} scale={1.1} seed={11} />
      <SnowyPineTree position={[8.38, 0, -2.95]} scale={0.88} seed={12} />

      {/* Festive Snow-Topped Evergreen Bushes */}
      <SnowyHolidayBush position={[-6.05, 0, 4.82]} scale={0.92} />
      <SnowyHolidayBush position={[-0.35, 0, -7.38]} scale={0.95} />
      <SnowyHolidayBush position={[6.48, 0, -5.85]} scale={0.92} />
      <SnowyHolidayBush position={[3.32, 0, 8.35]} scale={0.95} />

      {/* Holiday Wreaths on Archway & Portal + Garlands on Arena Outer Walls */}
      <HolidayWreath position={[-7.46, 2.28, -1.6]} rotation={[0, Math.PI / 2, 0]} scale={0.95} />
      <HolidayWreath position={[2.1, 2.72, -7.45]} rotation={[0, 0, 0]} scale={1.0} />
      <WallGarland position={[-5.69, 0.16, 1.85]} rotationY={-Math.PI / 2} length={2.2} />
      <WallGarland position={[5.69, 0.16, -1.85]} rotationY={Math.PI / 2} length={2.2} />
      <WallGarland position={[3.15, 0.16, 5.69]} rotationY={0} length={1.9} />
      <WallGarland position={[-2.15, 0.16, -5.69]} rotationY={Math.PI} length={2.2} />

      {/* Rustic Wooden Lamp Posts & Warm Draping String Lights */}
      <WoodenLampPost position={[-6.35, 0, 5.95]} rotationY={-0.6} />
      <WoodenLampPost position={[-7.35, 0, 1.55]} rotationY={0.2} />
      <WoodenLampPost position={[7.85, 0, -1.05]} rotationY={-2.3} />

      <StringLightSpan start={[-8.35, 1.05, 7.6]} end={[-6.05, 1.62, 5.95]} sag={0.32} bulbCount={6} />
      <StringLightSpan start={[-7.05, 1.68, 1.55]} end={[-7.55, 2.05, -0.75]} sag={0.38} bulbCount={7} />
      <StringLightSpan start={[-7.55, 2.05, -2.45]} end={[-5.45, 1.85, -7.65]} sag={0.48} bulbCount={8} />
      <StringLightSpan start={[-5.45, 1.85, -7.65]} end={[-1.15, 1.68, -7.65]} sag={0.38} bulbCount={7} />
      <StringLightSpan start={[6.85, 0.88, 1.68]} end={[7.55, 1.62, -1.05]} sag={0.36} bulbCount={7} />

      {/* Cute Snowman & Rustic Wooden Fences */}
      <Snowman3D position={[-7.85, 0, 7.22]} rotationY={0.65} />
      <SnowyWoodenFence position={[-8.55, 0, 7.45]} rotationY={Math.PI / 2} spanCount={2} />
      <SnowyWoodenFence position={[-7.55, 0, 8.58]} rotationY={0} spanCount={2} />
      <SnowyWoodenFence position={[8.55, 0, -1.75]} rotationY={Math.PI / 2} spanCount={2} />
      <SnowyWoodenFence position={[7.55, 0, 3.35]} rotationY={0} spanCount={1} />

      {/* Striped Candy Canes */}
      <CandyCane3D position={[0.58, 0, 7.82]} rotationY={0.5} scale={0.95} />
      <CandyCane3D position={[3.95, 0, 8.38]} rotationY={-0.6} scale={0.88} />
      <CandyCane3D position={[6.18, 0, -2.55]} rotationY={2.2} scale={0.95} />

      {/* Front-Left Glowing Ice Crystal Shrine Pedestal, Gift Boxes & Treasure Chest */}
      <IceCrystalShrine position={[1.45, 0, 7.62]} />
      <TreasureChest3D position={[2.22, 0, 8.08]} rotationY={-0.35} />
      <GiftBox3D position={[0.78, 0, 7.62]} rotationY={0.3} size={[0.38, 0.34, 0.38]} paletteIndex={1} />
      <GiftBox3D position={[0.98, 0, 8.18]} rotationY={-0.2} size={[0.34, 0.3, 0.34]} paletteIndex={0} />
      <GiftBox3D position={[2.18, 0, 7.35]} rotationY={0.45} size={[0.36, 0.32, 0.36]} paletteIndex={3} />
      <GiftBox3D position={[-7.08, 0, -0.58]} rotationY={0.6} size={[0.34, 0.3, 0.34]} paletteIndex={0} />
      <GiftBox3D position={[-0.85, 0, -7.25]} rotationY={-0.3} size={[0.35, 0.31, 0.35]} paletteIndex={1} />
      <GiftBox3D position={[3.92, 0, -7.18]} rotationY={0.25} size={[0.38, 0.34, 0.38]} paletteIndex={0} />

      {/* Animated Chibi Winter Mascots flanking the Front Plaza */}
      <WinterYetiMascot
        position={[4.45, 0, 7.65]}
        rotation={[0, 0.52, 0]}
        scale={0.96}
      />
      <BabyIceDragonMascot
        position={[7.65, 0, 4.45]}
        rotation={[0, -0.62, 0]}
        scale={0.96}
        withSnowballPile
        snowballOffset={[-0.52, 0, 0.28]}
      />
    </group>
  )
}
