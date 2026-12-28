/**
 * ToyWorldMap3D — "Thế Giới Đồ Chơi" (Playroom Block Kingdom) 3D Diorama Map.
 */

import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'

export interface ToyWorldMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

function ToyBlockTower({
  position,
  baseColor,
  roofColor,
  height = 1.6,
}: {
  position: [number, number, number]
  baseColor: string
  roofColor: string
  height?: number
}) {
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <boxGeometry args={[0.82, height, 0.82]} />
        <meshStandardMaterial color={baseColor} roughness={0.68} />
      </mesh>
      <mesh position={[0, height + 0.45, 0]} castShadow>
        <coneGeometry args={[0.62, 0.9, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.62} />
      </mesh>
    </group>
  )
}

function WoodenToyTrain({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -Math.PI / 4, 0]}>
      {/* Engine */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <boxGeometry args={[0.95, 0.52, 0.56]} />
        <meshStandardMaterial color="#3b82f6" roughness={0.65} />
      </mesh>
      <mesh position={[0.25, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.16, 0.36, 10]} />
        <meshStandardMaterial color="#ef4444" roughness={0.65} />
      </mesh>
      {/* Cab */}
      <mesh position={[-0.22, 0.72, 0]} castShadow>
        <boxGeometry args={[0.45, 0.42, 0.52]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.65} />
      </mesh>
      {/* Cargo wagon */}
      <mesh position={[-1.08, 0.32, 0]} castShadow>
        <boxGeometry args={[0.78, 0.4, 0.5]} />
        <meshStandardMaterial color="#22c55e" roughness={0.65} />
      </mesh>
    </group>
  )
}

export default function ToyWorldMap3D({
  activeNumber,
  completedNumbers,
  isWon,
}: ToyWorldMap3DProps) {
  return (
    <group>
      <SeasonalWeather3D mapId="toy" />
      <DioramaBase3D
        mapId="toy"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />

      {/* Lâu đài khối gỗ xếp hình pastel */}
      <ToyBlockTower position={[-7.2, 0.25, -4.4]} baseColor="#f9a8d4" roofColor="#f59e0b" height={2.1} />
      <ToyBlockTower position={[-6.2, 0.25, -5.8]} baseColor="#93c5fd" roofColor="#ef4444" height={2.6} />
      <ToyBlockTower position={[-5.1, 0.25, -7.2]} baseColor="#fde68a" roofColor="#38bdf8" height={1.9} />
      <ToyBlockTower position={[7.2, 0.25, -2.5]} baseColor="#86efac" roofColor="#ef4444" height={1.8} />

      {/* Đoàn tàu hỏa gỗ mini */}
      <WoodenToyTrain position={[5.6, 0.26, 3.8]} />
    </group>
  )
}
