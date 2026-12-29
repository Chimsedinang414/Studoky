/**
 * PrehistoricEraMap3D — "Thời Tiền Sử" (Volcanic Dino Basin) 3D Diorama Map.
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, type Sprite } from 'three'
import DioramaBase3D from './shared/DioramaBase3D'
import SeasonalWeather3D from './shared/SeasonalWeather3D'
import {
  LushPrehistoricPalm3D,
  StylizedGrassAndWildflowers3D,
} from './shared/NaturalFlora3D'
import { createFlameShaderMaterial, updateShaderTime } from './shaders/mapShaders'
import { getNatureSpriteTexture } from './layers/NatureVFX25D'

export interface PrehistoricEraMap3DProps {
  activeNumber: number | null
  completedNumbers: readonly number[]
  isWon: boolean
}

function EruptingVolcano({ position }: { position: [number, number, number] }) {
  const glowRef = useRef<Sprite>(null)
  const flameMat = useMemo(() => createFlameShaderMaterial('#f97316', 0.8), [])
  const emberTex = useMemo(() => getNatureSpriteTexture('emberGlow'), [])

  useEffect(() => {
    return () => {
      flameMat.dispose()
    }
  }, [flameMat])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    updateShaderTime(flameMat, t * 0.85)
    if (glowRef.current) {
      const s = 2.6 + Math.sin(t * 3.8) * 0.35
      glowRef.current.scale.set(s, s, 1)
    }
  })

  return (
    <group position={position}>
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <coneGeometry args={[2.25, 3.05, 12]} />
        <meshStandardMaterial color="#4a3b34" roughness={0.95} flatShading />
      </mesh>
      {/* Glowing magma fissure veins */}
      {[0, 1, 2].map((i) => {
        const ang = (i / 3) * Math.PI * 2 + 0.4
        return (
          <mesh
            key={`magma-vein-${i}`}
            position={[Math.cos(ang) * 0.92, 1.68, Math.sin(ang) * 0.92]}
            rotation={[Math.sin(ang) * 0.56, -ang, -Math.cos(ang) * 0.56]}
          >
            <cylinderGeometry args={[0.05, 0.14, 1.9, 6]} />
            <meshStandardMaterial
              color="#fb923c"
              emissive="#ef4444"
              emissiveIntensity={1.65}
              toneMapped={false}
            />
          </mesh>
        )
      })}
      {/* Molten crater rim & bubbling lava pool */}
      <mesh position={[0, 2.95, 0]}>
        <cylinderGeometry args={[0.56, 0.7, 0.26, 12]} />
        <meshStandardMaterial
          color="#fb923c"
          emissive="#ef4444"
          emissiveIntensity={1.85}
          toneMapped={false}
        />
      </mesh>
      {/* Volumetric volcanic fire plume + glowing halo */}
      <mesh position={[0, 3.55, 0]} material={flameMat}>
        <coneGeometry args={[0.52, 1.35, 14, 8, true]} />
      </mesh>
      <sprite ref={glowRef} position={[0, 3.35, 0]} scale={[2.6, 2.6, 1]}>
        <spriteMaterial
          map={emberTex}
          color="#fb923c"
          transparent
          opacity={0.48}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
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

      {/* Rặng cọ tiền sử thân cong tán lá mềm mại */}
      <LushPrehistoricPalm3D position={[-7.6, 0.22, 1.4]} scale={1.12} seed={1} />
      <LushPrehistoricPalm3D position={[-7.2, 0.22, -2.6]} scale={0.96} seed={2.4} />
      <LushPrehistoricPalm3D position={[6.8, 0.22, -5.6]} scale={1.06} seed={3.7} />
      <LushPrehistoricPalm3D position={[7.4, 0.22, -1.2]} scale={1.0} seed={5.1} />

      {/* Bụi dương xỉ tiền sử quanh vách đá & bờ dung nham */}
      <StylizedGrassAndWildflowers3D position={[-8.0, 0.15, 4.2]} scale={1.25} grassColor="#3f7d38" tipColor="#84cc16" seed={1} />
      <StylizedGrassAndWildflowers3D position={[7.6, 0.15, 0.6]} scale={1.18} grassColor="#4d8b31" tipColor="#a3e635" seed={2} />
      <StylizedGrassAndWildflowers3D position={[-2.2, 0.15, -7.8]} scale={1.15} grassColor="#3f7d38" tipColor="#bef264" seed={3} />
    </group>
  )
}
