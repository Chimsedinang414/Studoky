/**
 * VietnamVillageMap3D — "Làng Quê Việt Nam" (Lotus Bamboo Village) 3D Diorama Map.
 *
 * Faithful to `public/maps/concepts/vietnam-village.jpg`, built atop DioramaBase3D:
 * - Đình Làng (Traditional Communal Pavilion) with curved terracotta tile roof & wooden columns
 * - Lũy Tre Xanh (Swaying segmented bamboo groves) & Cây Đa (Banyan trees with aerial roots)
 * - Ao Sen Hồng (Floating lily pads & pink lotus blossoms along the U-shaped moat)
 * - Quán Chợ Phiên (Thatched village market stalls with clay jars, fruit baskets & red lanterns)
 * - Chú Trâu Con & Đàn Vịt Trắng (Plush chibi water buffalo + 4 bobbing white ducks)
 */

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'
import { getOrganicCanopyGeometry } from './geometry/organicGeometries'
import {
  getFoliageTexture,
  getMasonryTextures,
  getPlushGradientTexture,
  getWoodTextures,
} from './textures/stylizedTextures'

export interface VietnamVillageMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

/** Traditional Vietnamese Communal Pavilion (Đình Làng) with tiered red-tile roof */
function VillageCommunalHouse({
  position,
  rotationY = 0,
}: {
  position: [number, number, number]
  rotationY?: number
}) {
  const woodTex = useMemo(() => getWoodTextures('plank'), [])
  const stoneTex = useMemo(() => getMasonryTextures('vietnam'), [])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Raised chiseled stone plinth + front steps */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.32, 2.25]} />
        <meshStandardMaterial
          map={stoneTex.map}
          bumpMap={stoneTex.bumpMap}
          bumpScale={0.04}
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, 0.08, 1.28]} receiveShadow>
        <boxGeometry args={[1.35, 0.16, 0.38]} />
        <meshStandardMaterial map={stoneTex.map} roughness={0.88} />
      </mesh>

      {/* Main lacquered timber sanctuary core */}
      <mesh position={[0, 0.92, -0.08]} castShadow receiveShadow>
        <boxGeometry args={[2.75, 1.24, 1.55]} />
        <meshStandardMaterial
          map={woodTex.map}
          color="#7c4324"
          roughness={0.82}
          metalness={0.04}
        />
      </mesh>

      {/* 4 Front veranda hardwood pillars */}
      {([-1.25, -0.45, 0.45, 1.25] as const).map((x, idx) => (
        <mesh key={`pillar-${idx}`} position={[x, 0.95, 0.88]} castShadow>
          <cylinderGeometry args={[0.09, 0.105, 1.32, 10]} />
          <meshStandardMaterial color="#6a341a" roughness={0.78} />
        </mesh>
      ))}

      {/* Lower Sweeping Terracotta Tile Roof */}
      <mesh position={[0, 1.72, 0.08]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[2.75, 0.92, 4]} />
        <meshStandardMaterial color="#c24e2d" roughness={0.78} metalness={0.04} />
      </mesh>

      {/* Upper Tiered Ridge Roof + Golden Dragon Finials */}
      <mesh position={[0, 2.18, 0.04]} castShadow>
        <boxGeometry args={[2.25, 0.22, 0.32]} />
        <meshStandardMaterial color="#9e351c" roughness={0.76} />
      </mesh>
      <mesh position={[0, 2.34, 0.04]}>
        <boxGeometry args={[2.35, 0.1, 0.14]} />
        <meshStandardMaterial color="#e0a93b" roughness={0.48} metalness={0.28} />
      </mesh>
      {([-1.2, 1.2] as const).map((x, idx) => (
        <mesh key={`finial-${idx}`} position={[x, 2.44, 0.04]} rotation={[0, 0, x > 0 ? -0.35 : 0.35]}>
          <coneGeometry args={[0.1, 0.34, 5]} />
          <meshStandardMaterial color="#e0a93b" roughness={0.45} metalness={0.3} />
        </mesh>
      ))}

      {/* Warm glowing sanctuary paper-window interior light */}
      <mesh position={[0, 0.88, 0.72]}>
        <planeGeometry args={[1.15, 0.65]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#f59e0b"
          emissiveIntensity={1.15}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

/** Swaying Vietnamese Green Bamboo Cluster (Lũy Tre Xanh) */
function BambooGrove({
  position,
  scale = 1,
  seed = 1,
}: {
  position: [number, number, number]
  scale?: number
  seed?: number
}) {
  const groupRef = useRef<Group>(null)
  const leafTex = useMemo(() => getFoliageTexture('#9ce065', '#5ea641', '#346624'), [])
  const leafGeom = useMemo(() => getOrganicCanopyGeometry(0.42, seed * 7, 0.18), [seed])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()
    groupRef.current.rotation.z = Math.sin(t * 1.15 + seed) * 0.04
    groupRef.current.rotation.x = Math.cos(t * 0.9 + seed) * 0.025
  })

  const stalks = [
    { x: -0.35, z: -0.2, h: 2.6, tilt: 0.08 },
    { x: 0.0, z: 0.0, h: 3.1, tilt: -0.06 },
    { x: 0.38, z: 0.16, h: 2.35, tilt: 0.1 },
    { x: -0.14, z: 0.34, h: 2.75, tilt: -0.09 },
    { x: 0.25, z: -0.32, h: 2.5, tilt: 0.05 },
  ] as const

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {stalks.map((s, idx) => (
        <group key={`stalk-${idx}`} position={[s.x, 0, s.z]} rotation={[s.tilt, idx, s.tilt * 0.7]}>
          <mesh position={[0, s.h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.068, s.h, 7]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#5ea342' : '#74b84d'} roughness={0.72} />
          </mesh>
          {/* Bamboo joint rings */}
          {[0.3, 0.58, 0.84].map((frac, jIdx) => (
            <mesh key={`joint-${jIdx}`} position={[0, s.h * frac, 0]}>
              <torusGeometry args={[0.062, 0.014, 6, 10]} />
              <meshStandardMaterial color="#b4d97c" roughness={0.75} />
            </mesh>
          ))}
          {/* Soft bamboo leaf crown */}
          <mesh
            position={[0.1, s.h, 0]}
            geometry={leafGeom}
            scale={[1.15, 0.62, 0.95]}
            castShadow
          >
            <meshStandardMaterial map={leafTex} roughness={0.88} metalness={0} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Village Banyan Tree (Cây Đa) with sculpted trunk & layered organic foliage */
function VillageBanyanTree({
  position,
  scale = 1,
  seed = 10,
}: {
  position: [number, number, number]
  scale?: number
  seed?: number
}) {
  const crownRef = useRef<Group>(null)
  const barkTex = useMemo(() => getWoodTextures('bark'), [])
  const leafTex = useMemo(() => getFoliageTexture('#98d45a', '#4f8f38', '#2a5620'), [])
  const geoms = useMemo(
    () => [
      getOrganicCanopyGeometry(0.95, seed + 1, 0.16),
      getOrganicCanopyGeometry(0.75, seed + 2, 0.16),
      getOrganicCanopyGeometry(0.72, seed + 3, 0.16),
      getOrganicCanopyGeometry(0.65, seed + 4, 0.16),
    ],
    [seed],
  )

  useFrame(({ clock }) => {
    if (!crownRef.current) return
    const t = clock.getElapsedTime()
    crownRef.current.rotation.z = Math.sin(t * 0.95 + seed) * 0.03
  })

  return (
    <group position={position} scale={scale}>
      {/* Wide gnarled banyan trunk */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.44, 1.75, 10]} />
        <meshStandardMaterial
          map={barkTex.map}
          bumpMap={barkTex.bumpMap}
          bumpScale={0.05}
          color="#6e4f37"
          roughness={0.92}
        />
      </mesh>
      {/* Hanging aerial roots */}
      {([-0.55, 0.48] as const).map((x, i) => (
        <mesh key={`root-${i}`} position={[x, 0.82, i === 0 ? 0.25 : -0.22]}>
          <cylinderGeometry args={[0.028, 0.02, 1.45, 6]} />
          <meshStandardMaterial color="#7b5a3e" roughness={0.92} />
        </mesh>
      ))}
      <group ref={crownRef} position={[0, 1.85, 0]}>
        <mesh geometry={geoms[0]} position={[0, 0.35, 0]} castShadow>
          <meshStandardMaterial map={leafTex} roughness={0.88} />
        </mesh>
        <mesh geometry={geoms[1]} position={[-0.68, -0.05, 0.35]} castShadow>
          <meshStandardMaterial map={leafTex} roughness={0.88} />
        </mesh>
        <mesh geometry={geoms[2]} position={[0.68, 0.0, -0.25]} castShadow>
          <meshStandardMaterial map={leafTex} roughness={0.88} />
        </mesh>
        <mesh geometry={geoms[3]} position={[0.1, 0.15, 0.65]} castShadow>
          <meshStandardMaterial map={leafTex} roughness={0.88} />
        </mesh>
      </group>
    </group>
  )
}

/** Floating Pink Lotus & Lily Pads (Ao Sen Hồng) */
function LotusCluster({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Green lily pads */}
      {(
        [
          [0, 0, 0.34],
          [0.44, 0.22, 0.28],
          [-0.38, 0.26, 0.26],
        ] as const
      ).map(([x, z, r], idx) => (
        <mesh key={`pad-${idx}`} position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, idx * 1.4]}>
          <circleGeometry args={[r, 14, 0, Math.PI * 1.86]} />
          <meshStandardMaterial color={idx === 1 ? '#4ea346' : '#3d8a39'} roughness={0.82} />
        </mesh>
      ))}
      {/* Pink blooming lotus */}
      <group position={[0.05, 0.08, 0.02]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2
          return (
            <mesh
              key={`petal-${i}`}
              position={[Math.cos(ang) * 0.09, 0.05, Math.sin(ang) * 0.09]}
              rotation={[Math.sin(ang) * 0.55, ang, -Math.cos(ang) * 0.55]}
            >
              <coneGeometry args={[0.065, 0.18, 5]} />
              <meshStandardMaterial
                color="#f472b6"
                emissive="#f472b6"
                emissiveIntensity={0.22}
                roughness={0.7}
              />
            </mesh>
          )
        })}
        <mesh position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.45} />
        </mesh>
      </group>
    </group>
  )
}

/** Thatched Village Market Stall (Quán Chợ Phiên) with glowing red lantern & clay jars */
function VillageMarketStall({
  position,
  rotationY = 0,
}: {
  position: [number, number, number]
  rotationY?: number
}) {
  const woodTex = useMemo(() => getWoodTextures('plank'), [])
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 4 Bamboo posts */}
      {(
        [
          [-0.65, -0.42],
          [0.65, -0.42],
          [-0.65, 0.42],
          [0.65, 0.42],
        ] as const
      ).map(([x, z], idx) => (
        <mesh key={`post-${idx}`} position={[x, 0.62, z]} castShadow>
          <cylinderGeometry args={[0.04, 0.045, 1.24, 7]} />
          <meshStandardMaterial color="#8f6b3e" roughness={0.86} />
        </mesh>
      ))}
      {/* Wooden counter */}
      <mesh position={[0, 0.45, 0.1]} castShadow>
        <boxGeometry args={[1.38, 0.12, 0.62]} />
        <meshStandardMaterial map={woodTex.map} roughness={0.85} />
      </mesh>
      {/* Fruit baskets on counter */}
      <mesh position={[-0.32, 0.58, 0.12]}>
        <cylinderGeometry args={[0.18, 0.13, 0.16, 10]} />
        <meshStandardMaterial color="#c49a5c" roughness={0.9} />
      </mesh>
      <mesh position={[-0.32, 0.68, 0.12]}>
        <sphereGeometry args={[0.13, 8, 8]} />
        <meshStandardMaterial color="#ef4444" roughness={0.75} />
      </mesh>
      <mesh position={[0.25, 0.58, 0.12]}>
        <cylinderGeometry args={[0.18, 0.13, 0.16, 10]} />
        <meshStandardMaterial color="#c49a5c" roughness={0.9} />
      </mesh>
      <mesh position={[0.25, 0.68, 0.12]}>
        <sphereGeometry args={[0.13, 8, 8]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.75} />
      </mesh>
      {/* Slanted thatched straw roof */}
      <mesh position={[0, 1.26, 0]} rotation={[0.24, 0, 0]} castShadow>
        <boxGeometry args={[1.68, 0.14, 1.26]} />
        <meshStandardMaterial color="#d4a758" roughness={0.95} />
      </mesh>
      {/* Glowing Red Hoi An / Village Lantern */}
      <mesh position={[0.72, 1.0, 0.45]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
      {/* Terracotta clay jars beside stall */}
      <mesh position={[-0.95, 0.24, 0.22]} castShadow>
        <sphereGeometry args={[0.22, 10, 10]} />
        <meshStandardMaterial color="#9c5a3c" roughness={0.85} />
      </mesh>
    </group>
  )
}

/** Adorable Plush Chibi Water Buffalo + 4 Bobbing White Ducks (Chú Trâu & Đàn Vịt) */
function BuffaloAndDucksMascots({ position }: { position: [number, number, number] }) {
  const buffaloRef = useRef<Group>(null)
  const ducksRef = useRef<Group>(null)
  const buffaloPlush = useMemo(() => getPlushGradientTexture('#6b5a52', '#4a3d37'), [])
  const duckPlush = useMemo(() => getPlushGradientTexture('#fffdf7', '#e5e0d5'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (buffaloRef.current) {
      buffaloRef.current.position.y = Math.abs(Math.sin(t * 2.1)) * 0.04
      buffaloRef.current.rotation.y = -0.65 + Math.sin(t * 1.1) * 0.08
    }
    if (ducksRef.current) {
      ducksRef.current.children.forEach((child, idx) => {
        child.position.y = Math.abs(Math.sin(t * 3.2 + idx * 1.1)) * 0.05
      })
    }
  })

  return (
    <group position={position}>
      {/* Chibi Water Buffalo */}
      <group ref={buffaloRef} position={[0.75, 0, -0.35]} rotation={[0, -0.65, 0]}>
        <mesh position={[0, 0.34, 0]} scale={[1.18, 0.92, 0.88]} castShadow>
          <sphereGeometry args={[0.32, 14, 14]} />
          <meshStandardMaterial map={buffaloPlush} roughness={0.95} metalness={0} />
        </mesh>
        <mesh position={[0.32, 0.44, 0]} castShadow>
          <sphereGeometry args={[0.21, 14, 14]} />
          <meshStandardMaterial map={buffaloPlush} roughness={0.95} metalness={0} />
        </mesh>
        {/* Curved buffalo horns */}
        {([-0.14, 0.14] as const).map((z, idx) => (
          <mesh
            key={`horn-${idx}`}
            position={[0.3, 0.62, z]}
            rotation={[z > 0 ? -0.75 : 0.75, 0, -0.35]}
          >
            <coneGeometry args={[0.045, 0.24, 7]} />
            <meshStandardMaterial color="#d6c8b0" roughness={0.82} />
          </mesh>
        ))}
        {/* 4 stubby legs */}
        {(
          [
            [-0.18, -0.14],
            [0.18, -0.14],
            [-0.18, 0.14],
            [0.18, 0.14],
          ] as const
        ).map(([x, z], idx) => (
          <mesh key={`leg-${idx}`} position={[x, 0.12, z]}>
            <cylinderGeometry args={[0.06, 0.055, 0.22, 8]} />
            <meshStandardMaterial color="#3d322d" roughness={0.94} />
          </mesh>
        ))}
      </group>

      {/* 4 Cute White Ducks */}
      <group ref={ducksRef}>
        {(
          [
            [-0.4, 0.0, 0.35, 0.6],
            [-0.08, 0.0, 0.55, 0.25],
            [-0.65, 0.0, 0.72, 1.0],
            [-0.18, 0.0, 0.98, 0.4],
          ] as const
        ).map(([x, y, z, rot], idx) => (
          <group key={`duck-${idx}`} position={[x, y, z]} rotation={[0, rot, 0]}>
            <mesh position={[0, 0.12, 0]} scale={[1.2, 0.9, 0.95]} castShadow>
              <sphereGeometry args={[0.12, 10, 10]} />
              <meshStandardMaterial map={duckPlush} roughness={0.95} />
            </mesh>
            <mesh position={[0.1, 0.24, 0]}>
              <sphereGeometry args={[0.08, 10, 10]} />
              <meshStandardMaterial map={duckPlush} roughness={0.95} />
            </mesh>
            <mesh position={[0.18, 0.23, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.032, 0.08, 6]} />
              <meshStandardMaterial color="#f97316" roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

export default function VietnamVillageMap3D({
  activeNumber,
  completedNumbers,
  isWon,
}: VietnamVillageMap3DProps) {
  return (
    <group>
      <SeasonalWeather3D mapId="vietnam" />
      <DioramaBase3D
        mapId="vietnam"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />

      {/* Đình Làng mái ngói đỏ bên bờ Tây-Bắc */}
      <VillageCommunalHouse position={[-6.8, 0.28, -2.9]} rotationY={Math.PI / 2} />

      {/* Cây Đa cổ thụ đầu làng & góc Đông */}
      <VillageBanyanTree position={[-5.2, 0.25, -7.8]} scale={1.15} seed={11} />
      <VillageBanyanTree position={[7.4, 0.25, -3.1]} scale={0.95} seed={23} />

      {/* Các lũy tre xanh đung đưa trong gió */}
      <BambooGrove position={[-7.6, 0.25, -6.5]} scale={1.05} seed={1} />
      <BambooGrove position={[-8.1, 0.25, 2.2]} scale={0.95} seed={3} />
      <BambooGrove position={[5.6, 0.25, -7.2]} scale={1.0} seed={5} />
      <BambooGrove position={[-1.4, 0.25, -8.3]} scale={0.9} seed={7} />

      {/* Ao Sen Hồng nở rộ dọc dòng suối chữ U */}
      <LotusCluster position={[-3.2, 0.08, -6.4]} />
      <LotusCluster position={[0.6, 0.08, -6.6]} />
      <LotusCluster position={[-6.4, 0.08, 0.8]} />
      <LotusCluster position={[6.5, 0.08, 0.4]} />

      {/* 2 Quán Chợ Phiên mái lá có đèn lồng đỏ */}
      <VillageMarketStall position={[-7.7, 0.26, 3.6]} rotationY={Math.PI / 2} />
      <VillageMarketStall position={[7.4, 0.26, -1.2]} rotationY={-Math.PI / 2} />
      <VillageMarketStall position={[2.2, 0.26, 7.6]} rotationY={Math.PI} />

      {/* Chú Trâu Con & Đàn Vịt Trắng bên quảng trường phía Nam */}
      <BuffaloAndDucksMascots position={[3.6, 0.26, 6.2]} />
    </group>
  )
}
