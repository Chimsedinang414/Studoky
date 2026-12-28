/**
 * ClockworkCityMap3D — "Phố Cơ Khí" (Brass Steampunk Haven) 3D Diorama Map.
 */

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'

export interface ClockworkCityMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

function SpinningBrassGear({
  position,
  rotation,
  radius = 1.1,
  speed = 0.45,
}: {
  position: [number, number, number]
  rotation: [number, number, number]
  radius?: number
  speed?: number
}) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.rotation.z = clock.getElapsedTime() * speed
  })

  return (
    <group position={position} rotation={rotation}>
      <group ref={ref}>
        <mesh castShadow>
          <torusGeometry args={[radius, radius * 0.22, 8, 20]} />
          <meshStandardMaterial color="#b47b32" metalness={0.62} roughness={0.38} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const ang = (i / 8) * Math.PI * 2
          return (
            <mesh
              key={`tooth-${i}`}
              position={[Math.cos(ang) * (radius + 0.16), Math.sin(ang) * (radius + 0.16), 0]}
              rotation={[0, 0, ang]}
            >
              <boxGeometry args={[0.24, 0.22, 0.18]} />
              <meshStandardMaterial color="#c99342" metalness={0.65} roughness={0.35} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

function SteampunkClockTower({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.8, 0]} castShadow>
        <boxGeometry args={[1.45, 3.6, 1.45]} />
        <meshStandardMaterial color="#9e7442" roughness={0.72} metalness={0.25} />
      </mesh>
      <mesh position={[0, 4.15, 0]} castShadow>
        <coneGeometry args={[1.05, 1.2, 4]} />
        <meshStandardMaterial color="#5c4028" roughness={0.68} />
      </mesh>
      {/* Glowing clock dial */}
      <mesh position={[0, 2.75, 0.74]}>
        <circleGeometry args={[0.48, 20]} />
        <meshStandardMaterial
          color="#cffafe"
          emissive="#22d3ee"
          emissiveIntensity={0.95}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

function SteampunkAirship({
  position,
  rotationY = 0,
}: {
  position: [number, number, number]
  rotationY?: number
}) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 1.4) * 0.22
  })

  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      <mesh scale={[1.6, 0.85, 0.85]} castShadow>
        <sphereGeometry args={[0.75, 16, 14]} />
        <meshStandardMaterial color="#e6cfa8" roughness={0.72} />
      </mesh>
      <mesh position={[0, -0.78, 0]}>
        <boxGeometry args={[0.75, 0.28, 0.38]} />
        <meshStandardMaterial color="#6e4624" roughness={0.82} />
      </mesh>
    </group>
  )
}

export default function ClockworkCityMap3D({
  activeNumber,
  completedNumbers,
  isWon,
}: ClockworkCityMap3DProps) {
  return (
    <group>
      <SeasonalWeather3D mapId="clockwork" />
      <DioramaBase3D
        mapId="clockwork"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />

      {/* Tháp đồng hồ lớn & bánh răng quay */}
      <SteampunkClockTower position={[-6.8, 0.25, -4.4]} />
      <SpinningBrassGear position={[-5.2, -1.6, 9.3]} rotation={[0, 0, 0]} radius={1.25} speed={0.4} />
      <SpinningBrassGear position={[9.3, -1.6, 3.2]} rotation={[0, Math.PI / 2, 0]} radius={1.15} speed={-0.5} />

      {/* 2 Khinh khí cầu neo bến bay bổng */}
      <SteampunkAirship position={[-10.2, 0.4, 5.2]} rotationY={0.5} />
      <SteampunkAirship position={[10.0, 0.6, -2.5]} rotationY={-0.8} />
    </group>
  )
}
