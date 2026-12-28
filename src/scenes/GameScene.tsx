/**
 * GameScene — Main 3D scene composition with seasonal cinematic lighting,
 * floating diorama maps, 9×9 Sudoku board, aiming reticle, cannon, VFX,
 * and the Island Ascension & Restoration sequence upon winning (`isWon`).
 */

import { useCallback, useMemo, useRef } from 'react'
import { ContactShadows } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, DoubleSide, MathUtils } from 'three'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import Board3D from '../game/board/Board3D'
import TargetReticle3D from '../game/board/TargetReticle3D'
import MapRenderer3D from '../game/maps/MapRenderer3D'
import IllustratedArena25D from '../game/maps/IllustratedArena25D'
import Cannon3D from '../game/cannon/Cannon3D'
import Projectile3D from '../game/cannon/Projectile3D'
import ImpactVFX from '../game/cannon/ImpactVFX'
import { SEASONAL_PALETTES } from '../game/maps/mapTypes'
import { useAppStore } from '../store/useAppStore'
import { useSudokuStore } from '../store/useSudokuStore'
import type { MapId } from '../types/gameFlow'

interface SeasonalLightPreset {
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  sunColor: string
  sunIntensity: number
  sunPos: readonly [number, number, number]
  fillColor: string
  fillIntensity: number
  rimColor: string
  rimIntensity: number
  bounceColor: string
  bounceIntensity: number
}

const SEASONAL_LIGHTS: Record<MapId, SeasonalLightPreset> = {
  winter: {
    hemiSky: '#dbeafe',
    hemiGround: '#475569',
    hemiIntensity: 1.15,
    sunColor: '#f0f9ff',
    sunIntensity: 2.05,
    sunPos: [14, 22, 10],
    fillColor: '#93c5fd',
    fillIntensity: 0.85,
    rimColor: '#c084fc',
    rimIntensity: 0.65,
    bounceColor: '#fef3c7',
    bounceIntensity: 0.45,
  },
  spring: {
    hemiSky: '#ecfeff',
    hemiGround: '#5d7a52',
    hemiIntensity: 1.25,
    sunColor: '#fffbeb',
    sunIntensity: 2.45,
    sunPos: [15, 24, 10],
    fillColor: '#a7f3d0',
    fillIntensity: 0.75,
    rimColor: '#fde68a',
    rimIntensity: 0.55,
    bounceColor: '#dcfce7',
    bounceIntensity: 0.4,
  },
  autumn: {
    hemiSky: '#fef3c7',
    hemiGround: '#6b4730',
    hemiIntensity: 1.15,
    sunColor: '#fed7aa',
    sunIntensity: 2.5,
    sunPos: [16, 18, 11],
    fillColor: '#fdba74',
    fillIntensity: 0.75,
    rimColor: '#fbbf24',
    rimIntensity: 0.65,
    bounceColor: '#fecaca',
    bounceIntensity: 0.4,
  },
  vietnam: {
    hemiSky: '#fef9c3',
    hemiGround: '#607748',
    hemiIntensity: 1.22,
    sunColor: '#fffbeb',
    sunIntensity: 2.45,
    sunPos: [15, 22, 11],
    fillColor: '#bbf7d0',
    fillIntensity: 0.78,
    rimColor: '#fde047',
    rimIntensity: 0.6,
    bounceColor: '#fed7aa',
    bounceIntensity: 0.42,
  },
  ocean: {
    hemiSky: '#a5f3fc',
    hemiGround: '#164e63',
    hemiIntensity: 1.25,
    sunColor: '#cffafe',
    sunIntensity: 2.3,
    sunPos: [10, 26, 8],
    fillColor: '#67e8f9',
    fillIntensity: 0.85,
    rimColor: '#f472b6',
    rimIntensity: 0.55,
    bounceColor: '#22d3ee',
    bounceIntensity: 0.45,
  },
  garden: {
    hemiSky: '#ecfccb',
    hemiGround: '#4d7c3f',
    hemiIntensity: 1.25,
    sunColor: '#fffbeb',
    sunIntensity: 2.4,
    sunPos: [14, 24, 10],
    fillColor: '#bbf7d0',
    fillIntensity: 0.8,
    rimColor: '#fde047',
    rimIntensity: 0.55,
    bounceColor: '#dcfce7',
    bounceIntensity: 0.42,
  },
  candy: {
    hemiSky: '#fce7f3',
    hemiGround: '#8b5e3c',
    hemiIntensity: 1.28,
    sunColor: '#fff5f7',
    sunIntensity: 2.35,
    sunPos: [14, 23, 12],
    fillColor: '#fbcfe8',
    fillIntensity: 0.82,
    rimColor: '#a5f3fc',
    rimIntensity: 0.58,
    bounceColor: '#fef3c7',
    bounceIntensity: 0.45,
  },
  toy: {
    hemiSky: '#f0f9ff',
    hemiGround: '#829b6a',
    hemiIntensity: 1.28,
    sunColor: '#fffbeb',
    sunIntensity: 2.38,
    sunPos: [14, 24, 12],
    fillColor: '#fde68a',
    fillIntensity: 0.8,
    rimColor: '#93c5fd',
    rimIntensity: 0.55,
    bounceColor: '#fbcfe8',
    bounceIntensity: 0.42,
  },
  prehistoric: {
    hemiSky: '#fed7aa',
    hemiGround: '#543c2c',
    hemiIntensity: 1.18,
    sunColor: '#ffedd5',
    sunIntensity: 2.45,
    sunPos: [16, 20, 10],
    fillColor: '#fdba74',
    fillIntensity: 0.78,
    rimColor: '#ef4444',
    rimIntensity: 0.72,
    bounceColor: '#fb923c',
    bounceIntensity: 0.48,
  },
  planets: {
    hemiSky: '#c7d2fe',
    hemiGround: '#312e81',
    hemiIntensity: 1.15,
    sunColor: '#e0e7ff',
    sunIntensity: 2.15,
    sunPos: [14, 24, 12],
    fillColor: '#c084fc',
    fillIntensity: 0.85,
    rimColor: '#38bdf8',
    rimIntensity: 0.75,
    bounceColor: '#f5d0fe',
    bounceIntensity: 0.45,
  },
  clockwork: {
    hemiSky: '#fef3c7',
    hemiGround: '#6b4c2d',
    hemiIntensity: 1.2,
    sunColor: '#fde68a',
    sunIntensity: 2.45,
    sunPos: [15, 21, 11],
    fillColor: '#67e8f9',
    fillIntensity: 0.72,
    rimColor: '#f59e0b',
    rimIntensity: 0.68,
    bounceColor: '#fed7aa',
    bounceIntensity: 0.42,
  },
}

/**
 * Celebratory 3D restoration energy rings, skyward beam, and rising light motes
 * displayed while the restored island ascends after solving the puzzle.
 */
function VictoryRestorationVFX({ primaryColor, secondaryColor }: { primaryColor: string; secondaryColor: string }) {
  const ring1Ref = useRef<Mesh>(null)
  const ring2Ref = useRef<Mesh>(null)
  const beamRef = useRef<Mesh>(null)
  const motesRef = useRef<Group>(null)

  const moteSeeds = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.25
        const radius = 3.2 + (i % 6) * 1.15
        return {
          x: Math.cos(angle) * radius,
          z: Math.sin(angle) * radius,
          speed: 1.4 + (i % 5) * 0.45,
          phase: i * 0.7,
          size: 0.08 + (i % 3) * 0.045,
          isPrimary: i % 2 === 0,
        }
      }),
    [],
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    if (ring1Ref.current) {
      const cycle1 = (t * 0.55) % 1
      const scale1 = 1 + cycle1 * 9.5
      ring1Ref.current.scale.set(scale1, scale1, 1)
      ring1Ref.current.position.y = 0.25 + cycle1 * 2.4
      const mat = ring1Ref.current.material as MeshBasicMaterial
      mat.opacity = (1 - cycle1) * 0.72
    }

    if (ring2Ref.current) {
      const cycle2 = (t * 0.55 + 0.5) % 1
      const scale2 = 1 + cycle2 * 9.5
      ring2Ref.current.scale.set(scale2, scale2, 1)
      ring2Ref.current.position.y = 0.25 + cycle2 * 2.4
      const mat = ring2Ref.current.material as MeshBasicMaterial
      mat.opacity = (1 - cycle2) * 0.65
    }

    if (beamRef.current) {
      const pulse = 0.16 + Math.sin(t * 3.2) * 0.05
      const mat = beamRef.current.material as MeshBasicMaterial
      mat.opacity = pulse
      beamRef.current.rotation.y = t * 0.45
    }

    if (motesRef.current) {
      const children = motesRef.current.children
      for (let i = 0; i < children.length; i++) {
        const m = moteSeeds[i]
        if (!m) continue
        const y = ((t * m.speed + m.phase) % 7.5) - 0.5
        children[i].position.set(
          m.x + Math.sin(t * 1.5 + m.phase) * 0.25,
          y,
          m.z + Math.cos(t * 1.3 + m.phase) * 0.25,
        )
      }
    }
  })

  return (
    <group>
      {/* Expanding restoration halo rings */}
      <mesh ref={ring1Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
        <ringGeometry args={[0.9, 1.08, 48]} />
        <meshBasicMaterial
          color={primaryColor}
          transparent
          opacity={0.7}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
        <ringGeometry args={[0.85, 1.02, 48]} />
        <meshBasicMaterial
          color={secondaryColor}
          transparent
          opacity={0.65}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Translucent skyward restoration aura column */}
      <mesh ref={beamRef} position={[0, 5.5, 0]}>
        <cylinderGeometry args={[4.4, 5.2, 11, 24, 1, true]} />
        <meshBasicMaterial
          color={primaryColor}
          transparent
          opacity={0.18}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Rising golden/seasonal restoration light motes */}
      <group ref={motesRef}>
        {moteSeeds.map((m, idx) => (
          <mesh key={`win-mote-${idx}`} position={[m.x, 0, m.z]}>
            <octahedronGeometry args={[m.size, 0]} />
            <meshBasicMaterial
              color={m.isPrimary ? primaryColor : secondaryColor}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export default function GameScene() {
  const selectCell = useSudokuStore((s) => s.selectCell)
  const isWon = useSudokuStore((s) => s.isWon)
  const selectedMap = useAppStore((s) => s.selectedMap)
  const renderStyle = useAppStore((s) => s.settings.renderStyle)
  const isIllustrated25D = renderStyle === 'illustrated25d'

  const lights = SEASONAL_LIGHTS[selectedMap]
  const palette = SEASONAL_PALETTES[selectedMap]
  const islandAscentRef = useRef<Group>(null)

  /** Smoothly elevates the entire floating island upon winning (`+1.85` units + buoyant hover) */
  useFrame(({ clock }, delta) => {
    if (!islandAscentRef.current) return
    const dt = Math.min(delta, 0.05)
    const t = clock.getElapsedTime()
    const targetY = isWon ? 1.85 + Math.sin(t * 1.8) * 0.14 : 0
    islandAscentRef.current.position.y = MathUtils.damp(
      islandAscentRef.current.position.y,
      targetY,
      2.4,
      dt,
    )
  })

  /** Clicking the background deselects any active cell. */
  const handleBackgroundClick = useCallback(() => {
    selectCell(null)
  }, [selectCell])

  return (
    <>
      {/* ── Seasonal Cinematic Lighting Setup ── */}
      <hemisphereLight args={[lights.hemiSky, lights.hemiGround, lights.hemiIntensity]} />

      <directionalLight
        position={[lights.sunPos[0], lights.sunPos[1], lights.sunPos[2]]}
        intensity={lights.sunIntensity}
        color={lights.sunColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
      />

      <directionalLight
        position={[-12, 14, 10]}
        intensity={lights.fillIntensity}
        color={lights.fillColor}
      />

      <directionalLight
        position={[0, 12, -16]}
        intensity={lights.rimIntensity}
        color={lights.rimColor}
      />

      <directionalLight
        position={[8, 3, 14]}
        intensity={lights.bounceIntensity}
        color={lights.bounceColor}
      />

      {/* Baked single-frame Contact Shadows (3D Diorama mode only) */}
      {!isIllustrated25D && (
        <ContactShadows
          position={[0, -0.02, 0]}
          frames={1}
          resolution={256}
          opacity={0.32}
          scale={22}
          blur={2.2}
          far={6}
          color="#1e1b2e"
        />
      )}

      {/* Invisible click-away plane */}
      <mesh
        position={[0, -0.5, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={handleBackgroundClick}
      >
        <planeGeometry args={[120, 120]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {/* Entire Floating Island Assembly — smoothly rises into the sky on victory! */}
      <group ref={islandAscentRef}>
        {isIllustrated25D ? <IllustratedArena25D /> : <MapRenderer3D />}
        <Board3D />
        <TargetReticle3D />
        <Cannon3D />
        <Projectile3D />
        <ImpactVFX />
        {isWon && (
          <VictoryRestorationVFX
            primaryColor={palette.portalPrimary}
            secondaryColor={palette.portalSecondary}
          />
        )}
      </group>
    </>
  )
}
