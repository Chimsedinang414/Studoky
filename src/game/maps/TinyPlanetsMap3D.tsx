/**
 * TinyPlanetsMap3D — "Hành Tinh Tí Hon" (Starlight Cosmic Isles) 3D Diorama Map.
 */

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'

export interface TinyPlanetsMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

function OrbitingMiniPlanet({
  position,
  color,
  ringColor,
  radius = 1.45,
}: {
  position: [number, number, number]
  color: string
  ringColor?: string
  radius?: number
}) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.rotation.y = clock.getElapsedTime() * 0.22
  })

  return (
    <group ref={ref} position={position}>
      <mesh castShadow>
        <sphereGeometry args={[radius, 18, 18]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      {ringColor && (
        <mesh rotation={[Math.PI / 2.6, 0.3, 0]}>
          <torusGeometry args={[radius * 1.48, 0.12, 8, 28]} />
          <meshStandardMaterial color={ringColor} roughness={0.6} transparent opacity={0.8} />
        </mesh>
      )}
    </group>
  )
}

function CosmicObservatory({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[1.15, 1.25, 1.5, 16]} />
        <meshStandardMaterial color="#d4be96" roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[1.14, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#475569" roughness={0.48} metalness={0.42} />
      </mesh>
      {/* Brass Telescope */}
      <mesh position={[0.6, 2.2, -0.3]} rotation={[0.45, 0.5, -0.75]}>
        <cylinderGeometry args={[0.16, 0.22, 1.15, 10]} />
        <meshStandardMaterial color="#e0a93b" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  )
}

export default function TinyPlanetsMap3D({
  activeNumber,
  completedNumbers,
  isWon,
}: TinyPlanetsMap3DProps) {
  return (
    <group>
      <SeasonalWeather3D mapId="planets" />
      <DioramaBase3D
        mapId="planets"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />

      {/* Đài thiên văn tinh vân */}
      <CosmicObservatory position={[-6.8, 0.25, -3.2]} />

      {/* 4 Hành tinh hệ sinh thái xoay nhẹ xung quanh */}
      <OrbitingMiniPlanet position={[-10.2, 0.8, 5.4]} color="#4ea346" radius={1.5} />
      <OrbitingMiniPlanet position={[-4.5, 2.4, -10.8]} color="#bae6fd" radius={1.35} />
      <OrbitingMiniPlanet position={[9.8, 1.2, -7.2]} color="#eab308" ringColor="#fde68a" radius={1.5} />
      <OrbitingMiniPlanet position={[9.2, -0.8, 6.2]} color="#0ea5e9" radius={1.4} />
    </group>
  )
}
