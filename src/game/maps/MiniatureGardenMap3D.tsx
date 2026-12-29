/**
 * MiniatureGardenMap3D — "Khu Vườn Tí Hon" (Tiny Dewdrop Garden) 3D Diorama Map.
 *
 * Faithful to `public/maps/concepts/miniature-garden.jpg`, built atop DioramaBase3D:
 * - Overturned Vintage Porcelain Teacup (`GiantPorcelainTeacup`) draped in moss
 * - Towering Red-Spotted Toadstools (`GiantMushroom`), Clover Clusters & Dandelion Puffballs
 * - 4 Glowing Firefly Mason Jars (`FireflyMasonJar`) & Wooden Fence
 */

import { useMemo } from 'react'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'
import { StylizedGrassAndWildflowers3D } from './shared/NaturalFlora3D'
import { getFoliageTexture } from './textures/stylizedTextures'

export interface MiniatureGardenMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

function GiantPorcelainTeacup({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0.15, 0.72, -1.25]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[1.35, 0.95, 1.9, 18, 1, true]} />
        <meshStandardMaterial color="#f5ede0" roughness={0.55} side={2} />
      </mesh>
      {/* Cup bottom */}
      <mesh position={[0, -0.95, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.95, 18]} />
        <meshStandardMaterial color="#e8decb" roughness={0.6} side={2} />
      </mesh>
      {/* Porcelain Handle */}
      <mesh position={[1.28, -0.1, 0]} rotation={[0, 0, -0.15]}>
        <torusGeometry args={[0.52, 0.12, 8, 16, Math.PI * 1.35]} />
        <meshStandardMaterial color="#f5ede0" roughness={0.52} />
      </mesh>
      {/* Moss patches climbing cup */}
      <mesh position={[-0.45, 0.35, 0.98]} scale={[0.9, 0.45, 0.45]}>
        <dodecahedronGeometry args={[0.5, 1]} />
        <meshStandardMaterial color="#5ea342" roughness={0.94} />
      </mesh>
    </group>
  )
}

function GiantMushroom({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.58, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.34, 1.16, 10]} />
        <meshStandardMaterial color="#f2e6d0" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.24, 0]} scale={[1, 0.62, 1]} castShadow>
        <sphereGeometry args={[0.88, 14, 12, 0, Math.PI * 2, 0, Math.PI / 1.8]} />
        <meshStandardMaterial color="#dc3b2b" roughness={0.78} />
      </mesh>
      {(
        [
          [0.35, 1.48, 0.32],
          [-0.42, 1.44, 0.2],
          [0.08, 1.62, -0.35],
          [-0.18, 1.56, 0.45],
        ] as const
      ).map(([x, y, z], idx) => (
        <mesh key={`spot-${idx}`} position={[x, y, z]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshStandardMaterial color="#fff9eb" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function GiantDandelion({
  position,
  height = 3.2,
}: {
  position: [number, number, number]
  height?: number
}) {
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.045, 0.07, height, 7]} />
        <meshStandardMaterial color="#68a844" roughness={0.85} />
      </mesh>
      <mesh position={[0, height + 0.1, 0]}>
        <icosahedronGeometry args={[0.72, 2]} />
        <meshStandardMaterial
          color="#fffef8"
          transparent
          opacity={0.84}
          roughness={0.96}
        />
      </mesh>
    </group>
  )
}

function CloverGrassTuft({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  const leafTex = useMemo(() => getFoliageTexture('#9ce065', '#58a340', '#2e6322'), [])
  return (
    <group position={position} scale={scale}>
      {[0, 1, 2, 3, 4].map((i) => {
        const ang = (i / 5) * Math.PI * 2
        return (
          <mesh
            key={`blade-${i}`}
            position={[Math.cos(ang) * 0.28, 0.85, Math.sin(ang) * 0.28]}
            rotation={[Math.sin(ang) * 0.35, ang, -Math.cos(ang) * 0.35]}
          >
            <coneGeometry args={[0.14, 1.85, 5]} />
            <meshStandardMaterial map={leafTex} roughness={0.88} />
          </mesh>
        )
      })}
    </group>
  )
}

export default function MiniatureGardenMap3D({
  activeNumber,
  completedNumbers,
  isWon,
}: MiniatureGardenMap3DProps) {
  return (
    <group>
      <SeasonalWeather3D mapId="garden" />
      <DioramaBase3D
        mapId="garden"
        activeNumber={activeNumber}
        completedNumbers={completedNumbers}
        isWon={isWon}
      />

      {/* Tách trà sứ nghiêng phủ rêu bên bờ Tây-Bắc */}
      <GiantPorcelainTeacup position={[-6.4, 1.1, -3.2]} />

      {/* Nấm đỏ chấm trắng khổng lồ */}
      <GiantMushroom position={[-2.2, 0.25, -8.2]} scale={1.15} />
      <GiantMushroom position={[-6.8, 0.25, -7.2]} scale={0.78} />
      <GiantMushroom position={[6.8, 0.25, -4.4]} scale={0.85} />

      {/* Hoa bồ công anh cao vút như cổ thụ */}
      <GiantDandelion position={[-7.6, 0.25, -1.6]} height={3.6} />
      <GiantDandelion position={[6.2, 0.25, -7.2]} height={3.2} />

      {/* Bụi cỏ cao khổng lồ quanh viền vườn */}
      <CloverGrassTuft position={[-8.2, 0.22, 1.6]} scale={1.15} />
      <CloverGrassTuft position={[7.8, 0.22, -1.2]} scale={1.1} />
      <CloverGrassTuft position={[-4.5, 0.22, -8.4]} scale={1.0} />
      <CloverGrassTuft position={[2.8, 0.22, -8.2]} scale={0.95} />

      {/* Bụi cỏ hoa dại mềm mại đung đưa quanh tách trà & nấm đỏ */}
      <StylizedGrassAndWildflowers3D position={[-7.6, 0.16, 4.4]} scale={1.4} flowerColor="#f472b6" seed={1} />
      <StylizedGrassAndWildflowers3D position={[6.9, 0.16, -2.8]} scale={1.35} flowerColor="#fde047" seed={2} />
      <StylizedGrassAndWildflowers3D position={[-0.6, 0.16, -8.0]} scale={1.3} flowerColor="#c084fc" seed={3} />
    </group>
  )
}
