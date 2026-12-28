/**
 * OceanDepthsMap3D — "Đáy Đại Dương" (Sunken Coral Sanctuary) 3D Diorama Map.
 *
 * Faithful to `public/maps/concepts/ocean-depths.jpg`, built atop DioramaBase3D:
 * - Sunken Wooden Shipwreck (`SunkenShipwreck`) with tilted mast, tattered sail & iron anchor
 * - Vibrant Coral Reefs & Swaying Seaweed Kelp (`CoralReefCluster`, `KelpCluster`)
 * - Sunken Treasure Chest overflowing with gold coins (`SunkenTreasureChest`)
 * - Adorable Plush Chibi Green Sea Turtle & Purple Octopus (`SeaTurtleAndOctopusMascots`)
 * - Rising bioluminescent underwater bubbles (`UnderwaterBubbles`)
 */

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'
import { getPlushGradientTexture, getWoodTextures } from './textures/stylizedTextures'

export interface OceanDepthsMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

/** Sunken Pirate Shipwreck resting on the upper-left seabed bank */
function SunkenShipwreck({
  position,
  rotationY = 0,
}: {
  position: [number, number, number]
  rotationY?: number
}) {
  const woodTex = useMemo(() => getWoodTextures('plank'), [])

  return (
    <group position={position} rotation={[0.12, rotationY, -0.14]}>
      {/* Curved weathered wooden hull */}
      <mesh position={[0, 0.45, 0]} scale={[1.35, 0.65, 0.72]} castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 0.6, 2.5, 12]} />
        <meshStandardMaterial map={woodTex.map} color="#6b4e38" roughness={0.9} />
      </mesh>
      {/* Stern cabin */}
      <mesh position={[0.92, 0.85, 0]} castShadow>
        <boxGeometry args={[1.05, 0.72, 1.05]} />
        <meshStandardMaterial map={woodTex.map} color="#5e4330" roughness={0.9} />
      </mesh>
      {/* Broken leaning main mast & yardarm */}
      <mesh position={[-0.1, 1.65, 0]} rotation={[0.08, 0, 0.16]} castShadow>
        <cylinderGeometry args={[0.06, 0.085, 2.6, 8]} />
        <meshStandardMaterial color="#593f2c" roughness={0.92} />
      </mesh>
      <mesh position={[-0.25, 2.25, 0]} rotation={[0, 0, Math.PI / 2 - 0.18]}>
        <cylinderGeometry args={[0.04, 0.045, 1.85, 7]} />
        <meshStandardMaterial color="#593f2c" roughness={0.92} />
      </mesh>
      {/* Tattered pale canvas sail */}
      <mesh position={[-0.22, 1.75, 0.12]} rotation={[0.1, 0.08, 0.14]}>
        <planeGeometry args={[1.45, 0.95]} />
        <meshStandardMaterial color="#cbd5ce" roughness={0.94} side={2} />
      </mesh>
      {/* Iron anchor resting beside bow */}
      <mesh position={[-1.35, 0.18, 0.45]} rotation={[0, 0.5, 0.35]}>
        <torusGeometry args={[0.24, 0.055, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#475569" roughness={0.7} metalness={0.45} />
      </mesh>
    </group>
  )
}

/** Colorful Stylized Branching Coral Cluster */
function CoralReefCluster({
  position,
  color,
  scale = 1,
}: {
  position: [number, number, number]
  color: string
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      {(
        [
          [0, 0.42, 0, 0.08, 0.85, 0.12, 0.05],
          [-0.22, 0.36, 0.12, 0.065, 0.72, -0.35, 0.25],
          [0.24, 0.38, -0.08, 0.07, 0.76, 0.32, -0.22],
          [0.05, 0.32, 0.22, 0.06, 0.6, 0.25, 0.35],
        ] as const
      ).map(([x, y, z, r, h, rz, rx], idx) => (
        <mesh key={`branch-${idx}`} position={[x, y, z]} rotation={[rx, idx * 0.9, rz]} castShadow>
          <capsuleGeometry args={[r, h, 4, 8]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.14}
            roughness={0.78}
          />
        </mesh>
      ))}
    </group>
  )
}

/** Swaying Underwater Kelp Seaweed Ribbons */
function KelpCluster({
  position,
  seed = 1,
}: {
  position: [number, number, number]
  seed?: number
}) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    ref.current.rotation.z = Math.sin(t * 1.4 + seed) * 0.12
    ref.current.rotation.x = Math.cos(t * 1.1 + seed) * 0.08
  })

  return (
    <group ref={ref} position={position}>
      {([-0.18, 0.04, 0.2] as const).map((x, idx) => (
        <mesh key={`kelp-${idx}`} position={[x, 0.75 + idx * 0.12, idx * 0.08]}>
          <capsuleGeometry args={[0.065, 1.35 + idx * 0.2, 4, 8]} />
          <meshStandardMaterial color={idx === 1 ? '#2d8a68' : '#1f6f5c'} roughness={0.85} />
        </mesh>
      ))}
    </group>
  )
}

/** Sunken Treasure Chest with gleaming golden pile */
function SunkenTreasureChest({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -Math.PI / 4, 0]}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[0.78, 0.44, 0.52]} />
        <meshStandardMaterial color="#7c4722" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.5, -0.18]} rotation={[-0.55, 0, 0]} castShadow>
        <boxGeometry args={[0.8, 0.22, 0.5]} />
        <meshStandardMaterial color="#6a3b1b" roughness={0.82} />
      </mesh>
      {/* Glowing golden treasure mound */}
      <mesh position={[0, 0.44, 0.02]}>
        <sphereGeometry args={[0.26, 10, 10]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={0.65}
          roughness={0.35}
          metalness={0.45}
        />
      </mesh>
    </group>
  )
}

/** Adorable Plush Chibi Green Sea Turtle & Purple Octopus */
function SeaTurtleAndOctopusMascots({ position }: { position: [number, number, number] }) {
  const turtleRef = useRef<Group>(null)
  const octopusRef = useRef<Group>(null)
  const shellTex = useMemo(() => getPlushGradientTexture('#38a169', '#22543d'), [])
  const octoTex = useMemo(() => getPlushGradientTexture('#c084fc', '#7e22ce'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (turtleRef.current) {
      turtleRef.current.position.y = 0.04 + Math.sin(t * 2.2) * 0.045
      turtleRef.current.rotation.y = 0.45 + Math.sin(t * 1.1) * 0.1
    }
    if (octopusRef.current) {
      octopusRef.current.position.y = 0.12 + Math.sin(t * 2.6 + 1.2) * 0.07
      octopusRef.current.rotation.y = -0.35 + Math.cos(t * 1.3) * 0.12
    }
  })

  return (
    <group position={position}>
      {/* Chibi Green Sea Turtle */}
      <group ref={turtleRef} position={[-0.65, 0, 0.15]}>
        <mesh position={[0, 0.22, 0]} scale={[1.15, 0.72, 0.95]} castShadow>
          <sphereGeometry args={[0.3, 14, 14]} />
          <meshStandardMaterial map={shellTex} roughness={0.92} metalness={0} />
        </mesh>
        <mesh position={[0.36, 0.26, 0]} castShadow>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color="#68d391" roughness={0.92} />
        </mesh>
        {(
          [
            [-0.18, 0.1, 0.26],
            [0.18, 0.1, 0.26],
            [-0.18, 0.1, -0.26],
            [0.18, 0.1, -0.26],
          ] as const
        ).map(([x, y, z], idx) => (
          <mesh key={`flipper-${idx}`} position={[x, y, z]} scale={[1.2, 0.4, 0.8]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color="#48bb78" roughness={0.92} />
          </mesh>
        ))}
      </group>

      {/* Chibi Purple Octopus */}
      <group ref={octopusRef} position={[0.45, 0, 0.35]}>
        <mesh position={[0, 0.36, 0]} castShadow>
          <sphereGeometry args={[0.26, 14, 14]} />
          <meshStandardMaterial map={octoTex} roughness={0.92} metalness={0} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2
          return (
            <mesh
              key={`tentacle-${i}`}
              position={[Math.cos(ang) * 0.2, 0.12, Math.sin(ang) * 0.2]}
              rotation={[Math.sin(ang) * 0.45, ang, -Math.cos(ang) * 0.45]}
            >
              <capsuleGeometry args={[0.055, 0.22, 4, 8]} />
              <meshStandardMaterial color="#a855f7" roughness={0.92} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

export default function OceanDepthsMap3D({
  activeNumber,
  completedNumbers,
  isWon,
}: OceanDepthsMap3DProps) {
  return (
    <group>
      <SeasonalWeather3D mapId="ocean" />
      <DioramaBase3D
        mapId="ocean"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />

      {/* Xác tàu gỗ cổ đắm bên góc Tây-Bắc */}
      <SunkenShipwreck position={[-6.8, 0.25, -2.8]} rotationY={0.55} />

      {/* Các rạn san hô sắc màu quanh bờ đảo */}
      <CoralReefCluster position={[-7.6, 0.22, 2.2]} color="#f43f5e" scale={1.15} />
      <CoralReefCluster position={[-6.5, 0.22, -6.5]} color="#fb7185" scale={1.0} />
      <CoralReefCluster position={[7.2, 0.22, -2.5]} color="#f97316" scale={1.15} />
      <CoralReefCluster position={[6.5, 0.22, 1.2]} color="#c084fc" scale={0.95} />
      <CoralReefCluster position={[1.5, 0.22, -7.8]} color="#ec4899" scale={1.05} />
      <CoralReefCluster position={[-3.2, 0.22, 7.6]} color="#f472b6" scale={0.9} />

      {/* Cụm rong biển đung đưa theo dòng hải lưu */}
      <KelpCluster position={[-8.1, 0.2, -0.5]} seed={1} />
      <KelpCluster position={[7.8, 0.2, -4.5]} seed={3} />
      <KelpCluster position={[-2.2, 0.2, -8.2]} seed={5} />

      {/* Rương châu báu đáy biển */}
      <SunkenTreasureChest position={[3.2, 0.25, 7.2]} />

      {/* Bé Rùa Biển Xanh & Bạch Tuộc Tím đáng yêu */}
      <SeaTurtleAndOctopusMascots position={[0.4, 0.25, 6.8]} />
    </group>
  )
}
