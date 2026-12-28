/**
 * CandyKingdomMap3D — "Vương Quốc Bánh Kẹo" (Sweet Biscuit Citadel) 3D Diorama Map.
 *
 * Faithful to `public/maps/concepts/candy-kingdom.jpg`, built atop DioramaBase3D:
 * - Towering Ice Cream Cone Mountains (`IceCreamConeTower`) in strawberry, mint & lavender
 * - Rainbow Swirl Lollipops (`GiantLollipop`) & Frosted Donuts (`FrostedDonut`)
 * - 4 Glowing Cupcake Beacons & Candy Cane Fences
 */

import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'

export interface CandyKingdomMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

function IceCreamConeTower({
  position,
  scoopColor,
  scale = 1,
}: {
  position: [number, number, number]
  scoopColor: string
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      {/* Waffle cone */}
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.62, 1.45, 12]} />
        <meshStandardMaterial color="#d9a15b" roughness={0.85} />
      </mesh>
      {/* Swirled ice-cream scoops */}
      <mesh position={[0, 1.52, 0]} castShadow>
        <sphereGeometry args={[0.64, 14, 14]} />
        <meshStandardMaterial color={scoopColor} roughness={0.62} />
      </mesh>
      <mesh position={[0, 2.02, 0]} castShadow>
        <sphereGeometry args={[0.42, 12, 12]} />
        <meshStandardMaterial color={scoopColor} roughness={0.6} />
      </mesh>
      {/* Cherry on top */}
      <mesh position={[0, 2.42, 0]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color="#e11d48" roughness={0.35} />
      </mesh>
    </group>
  )
}

function GiantLollipop({
  position,
  color,
}: {
  position: [number, number, number]
  color: string
}) {
  return (
    <group position={position} rotation={[0, Math.PI / 4, 0]}>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 1.7, 8]} />
        <meshStandardMaterial color="#fffdf7" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.85, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.62, 0.2, 20]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.14}
          roughness={0.42}
        />
      </mesh>
    </group>
  )
}

function FrostedDonut({
  position,
  icingColor,
}: {
  position: [number, number, number]
  icingColor: string
}) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow>
        <torusGeometry args={[0.44, 0.2, 10, 18]} />
        <meshStandardMaterial color="#d89b56" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0, -0.05]}>
        <torusGeometry args={[0.44, 0.17, 10, 18]} />
        <meshStandardMaterial color={icingColor} roughness={0.55} />
      </mesh>
    </group>
  )
}

export default function CandyKingdomMap3D({
  activeNumber,
  completedNumbers,
  isWon,
}: CandyKingdomMap3DProps) {
  return (
    <group>
      <SeasonalWeather3D mapId="candy" />
      <DioramaBase3D
        mapId="candy"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />

      {/* Núi kem ốc quế pastel quanh thánh địa bánh quy */}
      <IceCreamConeTower position={[-7.6, 0.25, -1.8]} scoopColor="#f9a8d4" scale={1.15} />
      <IceCreamConeTower position={[-7.8, 0.25, 0.4]} scoopColor="#d8b4fe" scale={0.95} />
      <IceCreamConeTower position={[-6.4, 0.25, -4.4]} scoopColor="#86efac" scale={1.0} />
      <IceCreamConeTower position={[-2.6, 0.25, -8.2]} scoopColor="#f9a8d4" scale={1.2} />
      <IceCreamConeTower position={[-0.6, 0.25, -8.4]} scoopColor="#c4b5fd" scale={1.05} />
      <IceCreamConeTower position={[7.4, 0.25, -3.2]} scoopColor="#fef3c7" scale={1.1} />
      <IceCreamConeTower position={[7.6, 0.25, -1.0]} scoopColor="#f9a8d4" scale={0.95} />

      {/* Kẹo mút khổng lồ */}
      <GiantLollipop position={[-6.8, 0.25, -6.2]} color="#ec4899" />
      <GiantLollipop position={[6.2, 0.25, -6.8]} color="#38bdf8" />

      {/* Bánh Donut phủ kem */}
      <FrostedDonut position={[-7.1, 0.45, 2.2]} icingColor="#67e8f9" />
      <FrostedDonut position={[7.1, 0.45, 0.8]} icingColor="#f472b6" />
      <FrostedDonut position={[1.4, 0.45, -8.1]} icingColor="#fef08a" />
    </group>
  )
}
