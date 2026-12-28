/**
 * PrehistoricEraMap3D — "Thời Tiền Sử" (Volcanic Dino Basin) 3D Diorama Map.
 */

import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'

export interface PrehistoricEraMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

function EruptingVolcano({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <coneGeometry args={[2.2, 3.0, 10]} />
        <meshStandardMaterial color="#4a3b34" roughness={0.95} />
      </mesh>
      {/* Molten crater rim */}
      <mesh position={[0, 2.95, 0]}>
        <cylinderGeometry args={[0.52, 0.65, 0.24, 10]} />
        <meshStandardMaterial
          color="#fb923c"
          emissive="#ef4444"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

function PrehistoricPalm({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.15, 0]} rotation={[0.08, 0, -0.06]} castShadow>
        <cylinderGeometry args={[0.12, 0.22, 2.3, 8]} />
        <meshStandardMaterial color="#6e4b30" roughness={0.92} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ang = (i / 6) * Math.PI * 2
        return (
          <mesh
            key={`frond-${i}`}
            position={[Math.cos(ang) * 0.6, 2.25, Math.sin(ang) * 0.6]}
            rotation={[Math.sin(ang) * 0.65, ang, -Math.cos(ang) * 0.65]}
            castShadow
          >
            <boxGeometry args={[0.32, 0.06, 1.3]} />
            <meshStandardMaterial color="#4ea346" roughness={0.85} />
          </mesh>
        )
      })}
    </group>
  )
}

export default function PrehistoricEraMap3D({
  activeNumber,
  completedNumbers,
  isWon,
}: PrehistoricEraMap3DProps) {
  return (
    <group>
      <SeasonalWeather3D mapId="prehistoric" />
      <DioramaBase3D
        mapId="prehistoric"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />

      {/* Núi lửa phun nham thạch ở đỉnh phía Bắc */}
      <EruptingVolcano position={[-5.4, 0.2, -5.8]} />

      {/* Cổng xương khủng long & rặng cọ tiền sử */}
      <PrehistoricPalm position={[-7.6, 0.22, 1.4]} scale={1.1} />
      <PrehistoricPalm position={[-7.2, 0.22, -2.6]} scale={0.95} />
      <PrehistoricPalm position={[6.8, 0.22, -5.6]} scale={1.05} />
      <PrehistoricPalm position={[7.4, 0.22, -1.2]} scale={1.0} />
    </group>
  )
}
