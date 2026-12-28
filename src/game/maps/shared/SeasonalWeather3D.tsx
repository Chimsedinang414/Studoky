/**
 * SeasonalWeather3D — Atmospheric Sky Dome, Floating Cloud Bed, and Seasonal VFX:
 * - Gradient Sky Dome (radius 135, BackSide, smooth CanvasTexture vertical gradient)
 * - Fluffy Cloud Bed cradling the lower floating island perimeter & waterfall plunge
 * - Winter ('winter'): Waving Aurora Borealis sky curtains + 180 falling snow particles + twinkling stars
 * - Spring ('spring'): 90 drifting golden/teal magic fireflies & sun-motes + soft daytime sky clouds
 * - Autumn ('autumn'): 95 tumbling, swaying 3D autumn maple leaves + warm golden-hour clouds
 */

import { useEffect, useMemo, useRef } from 'react'
import {
  BackSide,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  LinearFilter,
  Object3D,
  PerspectiveCamera,
  SRGBColorSpace,
  Shape,
  ShapeGeometry,
} from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import type { MapId } from '../../../types/gameFlow'
import { SEASONAL_PALETTES } from '../mapTypes'
import { useAppStore } from '../../../store/useAppStore'
import {
  createAuroraShaderMaterial,
  updateShaderTime,
} from '../shaders/mapShaders'

interface SeasonalWeather3DProps {
  mapId: MapId
}

/** Deterministic pseudo-random helper in [0, 1) so particle seeds stay pure & reproducible */
function seededUnit(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

/** Builds a smooth vertical gradient CanvasTexture for the BackSide sky sphere */
function createSkyGradientTexture(
  topHex: string,
  midHex: string,
  bottomHex: string,
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    // Sphere UV y=1 is North Pole (+Y zenith), y=0.5 is horizon, y=0 is nadir (-Y)
    const grad = ctx.createLinearGradient(0, 0, 0, 512)
    grad.addColorStop(0.0, topHex)
    grad.addColorStop(0.32, midHex)
    grad.addColorStop(0.54, bottomHex)
    grad.addColorStop(0.76, midHex)
    grad.addColorStop(1.0, topHex)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 32, 512)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

/** Builds a stylized multi-lobed maple leaf 2D ShapeGeometry for Autumn */
function createMapleLeafGeometry(): ShapeGeometry {
  const shape = new Shape()
  shape.moveTo(0, -0.16)
  shape.lineTo(0.04, -0.06)
  shape.lineTo(0.15, -0.08)
  shape.lineTo(0.10, 0.01)
  shape.lineTo(0.17, 0.08)
  shape.lineTo(0.06, 0.09)
  shape.lineTo(0.0, 0.21)
  shape.lineTo(-0.06, 0.09)
  shape.lineTo(-0.17, 0.08)
  shape.lineTo(-0.10, 0.01)
  shape.lineTo(-0.15, -0.08)
  shape.lineTo(-0.04, -0.06)
  shape.closePath()
  return new ShapeGeometry(shape)
}

interface CloudClusterDef {
  position: [number, number, number]
  scale: number
  speed: number
  phase: number
  puffs: readonly { offset: [number, number, number]; radius: number }[]
}

export default function SeasonalWeather3D({ mapId }: SeasonalWeather3DProps) {
  const palette = SEASONAL_PALETTES[mapId]
  const enableWeatherParticles = useAppStore((s) => s.settings.enableWeatherParticles)
  const { camera } = useThree()

  // Ensure camera far plane easily encompasses the radius-135 sky dome
  useEffect(() => {
    if ((camera as PerspectiveCamera).far < 320) {
      ;(camera as PerspectiveCamera).far = 320
      camera.updateProjectionMatrix()
    }
  }, [camera])

  const skyTexture = useMemo(
    () => createSkyGradientTexture(palette.skyTop, palette.skyMid, palette.skyBottom),
    [palette.skyTop, palette.skyMid, palette.skyBottom],
  )

  useEffect(() => {
    return () => {
      skyTexture.dispose()
    }
  }, [skyTexture])

  // Fluffy Cloud Bed cradling the lower floating island perimeter (y = -4.6 to -7.6)
  const cloudBedClusters = useMemo<CloudClusterDef[]>(() => {
    const clusters: CloudClusterDef[] = []
    const ringCount = 18
    for (let i = 0; i < ringCount; i++) {
      const angle = (i / ringCount) * Math.PI * 2 + seededUnit(i * 3) * 0.22
      const radius = 9.4 + seededUnit(i * 7 + 1) * 5.8
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const y = -5.1 - seededUnit(i * 11 + 2) * 2.2
      clusters.push({
        position: [x, y, z],
        scale: 1.05 + seededUnit(i * 13 + 3) * 0.75,
        speed: 0.25 + seededUnit(i * 17 + 4) * 0.3,
        phase: seededUnit(i * 19 + 5) * Math.PI * 2,
        puffs: [
          { offset: [0, 0, 0], radius: 1.55 },
          { offset: [1.15, -0.18, 0.35], radius: 1.18 },
          { offset: [-1.1, -0.22, -0.3], radius: 1.12 },
          { offset: [0.35, 0.42, -0.65], radius: 0.98 },
        ],
      })
    }

    // Extra dense waterfall-mist cloud cushions beneath the 2 waterfalls
    const waterfallCloudAnchors: [number, number, number][] = [
      [-4.3, -5.65, 9.6],
      [9.6, -5.65, 2.3],
      [6.5, -6.1, 8.8],
      [-8.5, -5.9, 6.5],
    ]
    waterfallCloudAnchors.forEach((pos, idx) => {
      clusters.push({
        position: pos,
        scale: 1.25,
        speed: 0.45,
        phase: idx * 1.4,
        puffs: [
          { offset: [0, 0, 0], radius: 1.45 },
          { offset: [0.95, 0.15, -0.4], radius: 1.15 },
          { offset: [-0.9, -0.1, 0.45], radius: 1.1 },
        ],
      })
    })

    return clusters
  }, [])

  // Higher distant backdrop clouds for Spring & Autumn (matching upper corners of concept art)
  const horizonClouds = useMemo<CloudClusterDef[]>(() => {
    const anchors: [number, number, number][] = [
      [-24, 3.5, -6],
      [-18, 5.2, -22],
      [6, 4.8, -25],
      [24, 3.2, -12],
      [-26, 1.5, 12],
      [14, 1.8, -22],
    ]
    return anchors.map((pos, idx) => ({
      position: pos,
      scale: 1.9 + (idx % 3) * 0.45,
      speed: 0.18 + idx * 0.03,
      phase: idx * 1.1,
      puffs: [
        { offset: [0, 0, 0], radius: 1.65 },
        { offset: [1.35, -0.2, 0.4], radius: 1.25 },
        { offset: [-1.25, -0.25, -0.35], radius: 1.2 },
        { offset: [0.3, 0.52, -0.2], radius: 1.1 },
      ],
    }))
  }, [])

  const cloudBedGroupRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (cloudBedGroupRef.current) {
      const children = cloudBedGroupRef.current.children
      for (let i = 0; i < children.length; i++) {
        const def = cloudBedClusters[i]
        if (!def) continue
        children[i].position.y =
          def.position[1] + Math.sin(t * def.speed + def.phase) * 0.24
        children[i].position.x =
          def.position[0] + Math.cos(t * def.speed * 0.6 + def.phase) * 0.28
      }
    }
  })

  const cloudTint =
    mapId === 'winter'
      ? { color: '#e2ecff', emissive: '#6e85b7', opacity: 0.52 }
      : mapId === 'spring'
        ? { color: '#fffcf2', emissive: '#e9dec0', opacity: 0.62 }
        : { color: '#fde7b6', emissive: '#d99b43', opacity: 0.58 }

  return (
    <group>
      {/* Smooth Vertical Gradient Sky Dome */}
      <mesh renderOrder={-10}>
        <sphereGeometry args={[135, 40, 28]} />
        <meshBasicMaterial
          map={skyTexture}
          side={BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Fluffy Cloud Bed cradling the lower floating island perimeter */}
      <group ref={cloudBedGroupRef}>
        {cloudBedClusters.map((cluster, idx) => (
          <group
            key={`cloud-bed-${idx}`}
            position={cluster.position}
            scale={[cluster.scale, cluster.scale * 0.62, cluster.scale]}
          >
            {cluster.puffs.map((puff, pIdx) => (
              <mesh key={`puff-${pIdx}`} position={puff.offset}>
                <icosahedronGeometry args={[puff.radius, 2]} />
                <meshStandardMaterial
                  color={cloudTint.color}
                  emissive={cloudTint.emissive}
                  emissiveIntensity={0.35}
                  roughness={0.95}
                  metalness={0}
                  transparent
                  opacity={cloudTint.opacity}
                  depthWrite={false}
                  fog={false}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Distant daytime / golden-hour sky clouds for Spring & Autumn */}
      {mapId !== 'winter' && (
        <group>
          {horizonClouds.map((cluster, idx) => (
            <group
              key={`horizon-cloud-${idx}`}
              position={cluster.position}
              scale={[cluster.scale * 1.25, cluster.scale * 0.68, cluster.scale]}
            >
              {cluster.puffs.map((puff, pIdx) => (
                <mesh key={`hpuff-${pIdx}`} position={puff.offset}>
                  <icosahedronGeometry args={[puff.radius, 2]} />
                  <meshStandardMaterial
                    color={cloudTint.color}
                    emissive={cloudTint.emissive}
                    emissiveIntensity={0.42}
                    roughness={0.95}
                    transparent
                    opacity={cloudTint.opacity * 0.85}
                    depthWrite={false}
                    fog={false}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      )}

      {/* Map-specific weather & sky VFX */}
      {enableWeatherParticles && mapId === 'winter' && <WinterAuroraAndSnow />}
      {enableWeatherParticles && mapId === 'autumn' && <AutumnFallingLeaves />}
      {enableWeatherParticles && mapId !== 'winter' && mapId !== 'autumn' && (
        <SpringFireflies />
      )}
    </group>
  )
}

/** Winter: Waving Aurora Borealis sky curtains + 180 falling snowflakes + twinkling stars */
function WinterAuroraAndSnow() {
  const SNOW_COUNT = 180
  const STAR_COUNT = 88

  const auroraMatMain = useMemo(() => createAuroraShaderMaterial(0.64), [])
  const auroraMatSub = useMemo(() => createAuroraShaderMaterial(0.46), [])

  useEffect(() => {
    return () => {
      auroraMatMain.dispose()
      auroraMatSub.dispose()
    }
  }, [auroraMatMain, auroraMatSub])

  const snowRef = useRef<InstancedMesh>(null)
  const starsRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const snowSeeds = useMemo(
    () =>
      Array.from({ length: SNOW_COUNT }, (_, i) => ({
        x: (seededUnit(i * 5 + 1) - 0.5) * 30,
        y: seededUnit(i * 5 + 2) * 19 - 4,
        z: (seededUnit(i * 5 + 3) - 0.5) * 30,
        speed: 0.95 + seededUnit(i * 5 + 4) * 1.15,
        size: 0.045 + seededUnit(i * 5 + 5) * 0.065,
        phase: seededUnit(i * 7 + 6) * Math.PI * 2,
      })),
    [],
  )

  const starSeeds = useMemo(
    () =>
      Array.from({ length: STAR_COUNT }, (_, i) => {
        // Concentrate stars across the visible upper backdrop (-X, +Y, -Z)
        const az = -Math.PI * 0.75 + (seededUnit(i * 3 + 1) - 0.5) * Math.PI * 1.35
        const el = 0.14 + seededUnit(i * 3 + 2) * 0.62
        const dist = 68 + seededUnit(i * 3 + 3) * 18
        return {
          x: Math.cos(az) * Math.cos(el) * dist,
          y: Math.sin(el) * dist,
          z: Math.sin(az) * Math.cos(el) * dist,
          baseSize: 0.16 + seededUnit(i * 3 + 4) * 0.24,
          twinkleSpeed: 1.6 + seededUnit(i * 3 + 5) * 2.8,
          phase: seededUnit(i * 3 + 6) * Math.PI * 2,
        }
      }),
    [],
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    updateShaderTime(auroraMatMain, t)
    updateShaderTime(auroraMatSub, t * 0.85 + 3.1)

    if (snowRef.current) {
      for (let i = 0; i < SNOW_COUNT; i++) {
        const s = snowSeeds[i]
        const span = 19
        const wrappedY = ((((s.y - t * s.speed) % span) + span) % span) - 4.5
        const driftX = s.x + Math.sin(t * 0.85 + s.phase) * 0.75
        const driftZ = s.z + Math.cos(t * 0.72 + s.phase) * 0.75
        dummy.position.set(driftX, wrappedY, driftZ)
        dummy.rotation.set(t * 0.6 + s.phase, t * 0.8, 0)
        dummy.scale.setScalar(s.size)
        dummy.updateMatrix()
        snowRef.current.setMatrixAt(i, dummy.matrix)
      }
      snowRef.current.instanceMatrix.needsUpdate = true
    }

    if (starsRef.current) {
      for (let i = 0; i < STAR_COUNT; i++) {
        const st = starSeeds[i]
        const pulse = 0.55 + 0.45 * Math.sin(t * st.twinkleSpeed + st.phase)
        dummy.position.set(st.x, st.y, st.z)
        dummy.rotation.set(0, Math.PI / 4, t * 0.25 + st.phase)
        dummy.scale.setScalar(st.baseSize * pulse)
        dummy.updateMatrix()
        starsRef.current.setMatrixAt(i, dummy.matrix)
      }
      starsRef.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      {/* Primary sweeping Aurora Borealis sky ribbon arching behind the Winter island */}
      <mesh
        position={[-16, 13.5, -16]}
        rotation={[0.14, Math.PI / 4, -0.06]}
        material={auroraMatMain}
      >
        <planeGeometry args={[62, 14, 72, 12]} />
      </mesh>

      {/* Secondary high violet-emerald Aurora curtain */}
      <mesh
        position={[-22, 18.5, -19]}
        rotation={[0.2, Math.PI / 4 + 0.18, 0.08]}
        material={auroraMatSub}
      >
        <planeGeometry args={[54, 11.5, 64, 10]} />
      </mesh>

      {/* 180 Falling Snowflakes */}
      <instancedMesh ref={snowRef} args={[undefined, undefined, SNOW_COUNT]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color="#f8fbff"
          transparent
          opacity={0.88}
          toneMapped={false}
          fog={false}
        />
      </instancedMesh>

      {/* Twinkling Winter Night Stars */}
      <instancedMesh ref={starsRef} args={[undefined, undefined, STAR_COUNT]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color="#fef9c3"
          transparent
          opacity={0.92}
          toneMapped={false}
          fog={false}
        />
      </instancedMesh>
    </group>
  )
}

/** Spring: 90 drifting golden & mint-teal magic fireflies & sun-motes */
function SpringFireflies() {
  const MOTES_COUNT = 90
  const meshRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const moteSeeds = useMemo(
    () =>
      Array.from({ length: MOTES_COUNT }, (_, i) => {
        const angle = seededUnit(i * 4 + 1) * Math.PI * 2
        const radius = 3.2 + seededUnit(i * 4 + 2) * 10.5
        return {
          x: Math.cos(angle) * radius,
          y: 0.25 + seededUnit(i * 4 + 3) * 6.8,
          z: Math.sin(angle) * radius,
          speed: 0.45 + seededUnit(i * 4 + 4) * 0.65,
          size: 0.032 + seededUnit(i * 7 + 5) * 0.042,
          phase: seededUnit(i * 9 + 6) * Math.PI * 2,
          isTeal: i % 3 === 0,
        }
      }),
    [],
  )

  useEffect(() => {
    if (!meshRef.current) return
    const gold = new Color('#fef08a')
    const teal = new Color('#5eead4')
    for (let i = 0; i < MOTES_COUNT; i++) {
      meshRef.current.setColorAt(i, moteSeeds[i].isTeal ? teal : gold)
    }
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true
    }
  }, [moteSeeds])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.getElapsedTime()
    for (let i = 0; i < MOTES_COUNT; i++) {
      const m = moteSeeds[i]
      const x = m.x + Math.sin(t * m.speed + m.phase) * 0.85
      const y = m.y + Math.sin(t * m.speed * 1.3 + m.phase * 1.7) * 0.65
      const z = m.z + Math.cos(t * m.speed * 0.9 + m.phase) * 0.85
      const blink = 0.55 + 0.45 * Math.sin(t * 2.6 + m.phase)
      dummy.position.set(x, y, z)
      dummy.scale.setScalar(m.size * blink)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MOTES_COUNT]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial
        color="#ffffff"
        transparent
        opacity={0.9}
        toneMapped={false}
        fog={false}
      />
    </instancedMesh>
  )
}

/** Autumn: 95 tumbling, swaying 3D autumn maple leaves (crimson, burnt-orange, golden-amber) */
function AutumnFallingLeaves() {
  const LEAF_COUNT = 95
  const meshRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])
  const leafGeometry = useMemo(() => createMapleLeafGeometry(), [])

  useEffect(() => {
    return () => {
      leafGeometry.dispose()
    }
  }, [leafGeometry])

  const leafSeeds = useMemo(
    () =>
      Array.from({ length: LEAF_COUNT }, (_, i) => ({
        x: (seededUnit(i * 6 + 1) - 0.5) * 26,
        y: seededUnit(i * 6 + 2) * 18 - 4.5,
        z: (seededUnit(i * 6 + 3) - 0.5) * 26,
        fallSpeed: 0.72 + seededUnit(i * 6 + 4) * 0.85,
        swayAmp: 0.75 + seededUnit(i * 6 + 5) * 0.95,
        scale: 0.75 + seededUnit(i * 6 + 6) * 0.65,
        phase: seededUnit(i * 8 + 7) * Math.PI * 2,
        colorIndex: i % 3,
      })),
    [],
  )

  useEffect(() => {
    if (!meshRef.current) return
    const leafColors = [
      new Color('#dc2626'), // Crimson red
      new Color('#ea580c'), // Burnt orange
      new Color('#f59e0b'), // Golden amber
    ]
    for (let i = 0; i < LEAF_COUNT; i++) {
      meshRef.current.setColorAt(i, leafColors[leafSeeds[i].colorIndex])
    }
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true
    }
  }, [leafSeeds])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.getElapsedTime()
    const span = 18.5
    for (let i = 0; i < LEAF_COUNT; i++) {
      const lf = leafSeeds[i]
      const wrappedY = ((((lf.y - t * lf.fallSpeed) % span) + span) % span) - 5.0
      const x = lf.x + Math.sin(t * 1.15 + lf.phase) * lf.swayAmp
      const z = lf.z + Math.cos(t * 0.92 + lf.phase * 1.3) * lf.swayAmp
      dummy.position.set(x, wrappedY, z)
      dummy.rotation.set(
        t * 1.6 + lf.phase,
        t * 1.2 + lf.phase * 0.7,
        Math.sin(t * 2.1 + lf.phase) * 0.85,
      )
      dummy.scale.setScalar(lf.scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[leafGeometry, undefined, LEAF_COUNT]}>
      <meshStandardMaterial
        color="#ffffff"
        roughness={0.65}
        metalness={0.05}
        side={DoubleSide}
        fog={false}
      />
    </instancedMesh>
  )
}
