/**
 * GameCanvas — The R3F Canvas wrapper with dynamic seasonal atmosphere,
 * Isometric/Classic camera rig, firing recoil shake, and post-processing.
 */

import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer, SoftShadows } from '@react-three/drei'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { ComponentRef } from 'react'
import GameScene from './GameScene'
import PostProcessing from './PostProcessing'
import {
  ISO25D_CAM_DISTANCE,
  ISO25D_CAM_TARGET,
  ISO25D_VIEW_DIR,
} from '../game/maps/IllustratedArena25D'
import { getArenaBackdropUrl } from '../game/maps/layers/mapLayerConfig'
import { useAppStore } from '../store/useAppStore'
import { useSudokuStore } from '../store/useSudokuStore'
import { SEASONAL_PALETTES } from '../game/maps/mapTypes'
import type { CameraMode, MapId, RenderStyle } from '../types/gameFlow'

const ISO25D_BASE_POS: readonly [number, number, number] = [
  ISO25D_CAM_TARGET[0] + ISO25D_VIEW_DIR.x * ISO25D_CAM_DISTANCE,
  ISO25D_CAM_TARGET[1] + ISO25D_VIEW_DIR.y * ISO25D_CAM_DISTANCE,
  ISO25D_CAM_TARGET[2] + ISO25D_VIEW_DIR.z * ISO25D_CAM_DISTANCE,
]

const CAMERA_PRESETS: Record<
  CameraMode,
  { position: readonly [number, number, number]; target: readonly [number, number, number] }
> = {
  /** Low-FOV telephoto 45° isometric angle (Godot/Monument Valley diorama feel without perspective warp) */
  isometric: {
    position: [22.8, 23.2, 22.8],
    target: [0.25, -0.45, 0.25],
  },
  /** Classic front-angled perspective calibrated for FOV 26 */
  classic: {
    position: [0, 24.5, 21.2],
    target: [0, 0.1, 1.4],
  },
}

const ENV_LIGHT_BY_MAP: Record<
  MapId,
  { topColor: string; sideColor: string; warmColor: string; intensity: number }
> = {
  winter: { topColor: '#bae6fd', sideColor: '#818cf8', warmColor: '#fde68a', intensity: 0.48 },
  spring: { topColor: '#e0f2fe', sideColor: '#5eead4', warmColor: '#fef08a', intensity: 0.55 },
  autumn: { topColor: '#fde68a', sideColor: '#fb923c', warmColor: '#f59e0b', intensity: 0.58 },
  vietnam: { topColor: '#fef3c7', sideColor: '#86efac', warmColor: '#fbbf24', intensity: 0.56 },
  ocean: { topColor: '#a5f3fc', sideColor: '#22d3ee', warmColor: '#f472b6', intensity: 0.55 },
  garden: { topColor: '#dcfce7', sideColor: '#86efac', warmColor: '#fef08a', intensity: 0.56 },
  candy: { topColor: '#fce7f3', sideColor: '#fbcfe8', warmColor: '#fef08a', intensity: 0.58 },
  toy: { topColor: '#e0f2fe', sideColor: '#fde68a', warmColor: '#f9a8d4', intensity: 0.58 },
  prehistoric: { topColor: '#fed7aa', sideColor: '#fb923c', warmColor: '#ef4444', intensity: 0.56 },
  planets: { topColor: '#c7d2fe', sideColor: '#c084fc', warmColor: '#67e8f9', intensity: 0.52 },
  clockwork: { topColor: '#fef3c7', sideColor: '#67e8f9', warmColor: '#f59e0b', intensity: 0.58 },
}

const CAMERA_FOV_3D = 26
const CAMERA_FOV_25D = 22

/**
 * Smoothly transitions camera between 2.5D Illustrated (exact 30° 2:1 isometric + pointer parallax)
 * and 3D Diorama (Isometric / Classic), and injects a brief recoil impulse when firing.
 */
function CameraRig({
  cameraMode,
  renderStyle,
  enableCameraShake,
}: {
  cameraMode: CameraMode
  renderStyle: RenderStyle
  enableCameraShake: boolean
}) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const firingTarget = useSudokuStore((s) => s.firingTarget)
  const shakeRef = useRef(0)
  const is25D = renderStyle === 'illustrated25d'

  const initialPos = is25D ? ISO25D_BASE_POS : CAMERA_PRESETS[cameraMode].position
  const initialTarget = is25D ? ISO25D_CAM_TARGET : CAMERA_PRESETS[cameraMode].target
  const desiredPos = useRef(new Vector3(initialPos[0], initialPos[1], initialPos[2]))
  const desiredTarget = useRef(new Vector3(initialTarget[0], initialTarget[1], initialTarget[2]))
  const { camera } = useThree()

  useEffect(() => {
    if (is25D) {
      desiredPos.current.set(ISO25D_BASE_POS[0], ISO25D_BASE_POS[1], ISO25D_BASE_POS[2])
      desiredTarget.current.set(ISO25D_CAM_TARGET[0], ISO25D_CAM_TARGET[1], ISO25D_CAM_TARGET[2])
    } else {
      const preset = CAMERA_PRESETS[cameraMode]
      desiredPos.current.set(...preset.position)
      desiredTarget.current.set(...preset.target)
    }
  }, [cameraMode, is25D])

  useEffect(() => {
    if (firingTarget && enableCameraShake) {
      shakeRef.current = 0.08
    }
  }, [firingTarget, enableCameraShake])

  useFrame(({ clock }, delta) => {
    const clampedDelta = Math.min(delta, 0.05)

    // Smoothly adapt FOV between 22° (2.5D crisp orthographic-feel) and 26° (3D diorama)
    const targetFov = is25D ? CAMERA_FOV_25D : CAMERA_FOV_3D
    if (camera instanceof PerspectiveCamera && Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = MathUtils.damp(camera.fov, targetFov, 6, clampedDelta)
      camera.updateProjectionMatrix()
    }

    // Rock-steady camera damping (zero mouse parallax wobble to prevent eye fatigue)
    camera.position.x = MathUtils.damp(camera.position.x, desiredPos.current.x, 6.5, clampedDelta)
    camera.position.y = MathUtils.damp(camera.position.y, desiredPos.current.y, 6.5, clampedDelta)
    camera.position.z = MathUtils.damp(camera.position.z, desiredPos.current.z, 6.5, clampedDelta)

    // Gentle brief firing recoil impulse
    if (shakeRef.current > 0.001) {
      const t = clock.elapsedTime * 42
      const amp = shakeRef.current * 0.45
      camera.position.x += Math.sin(t) * amp
      camera.position.y += Math.cos(t * 1.2) * amp * 0.6
      shakeRef.current = Math.max(0, shakeRef.current - clampedDelta * 1.4)
    }

    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, Math.min(1, clampedDelta * 6.5))
      controlsRef.current.update()
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      target={[initialTarget[0], initialTarget[1], initialTarget[2]]}
      enableRotate={false}
      enableZoom={false}
      enablePan={false}
    />
  )
}

/**
 * Signals parent App once WebGL has painted initial frames and the active map's
 * 2K artwork image is decoded, allowing the AAA loading screen to fade out cleanly.
 */
function SceneReadyNotifier({
  mapId,
  onReady,
}: {
  mapId: MapId
  onReady?: () => void
}) {
  const framesRef = useRef(0)
  const imageLoadedRef = useRef(false)
  const notifiedRef = useRef(false)

  useEffect(() => {
    framesRef.current = 0
    imageLoadedRef.current = false
    notifiedRef.current = false

    const img = new Image()
    const markLoaded = () => {
      imageLoadedRef.current = true
    }
    img.onload = markLoaded
    img.onerror = markLoaded
    img.src = getArenaBackdropUrl(mapId)
    if (img.complete) {
      imageLoadedRef.current = true
    }

    // Safety fallback so loading screen can never stall
    const fallbackTimer = window.setTimeout(() => {
      if (!notifiedRef.current) {
        notifiedRef.current = true
        onReady?.()
      }
    }, 1800)

    return () => window.clearTimeout(fallbackTimer)
  }, [mapId, onReady])

  useFrame(() => {
    if (notifiedRef.current) return
    framesRef.current += 1
    if (framesRef.current >= 4 && imageLoadedRef.current) {
      notifiedRef.current = true
      onReady?.()
    }
  })

  return null
}

export default function GameCanvas({ onSceneReady }: { onSceneReady?: () => void }) {
  const selectedMap = useAppStore((s) => s.selectedMap)
  const cameraMode = useAppStore((s) => s.cameraMode)
  const settings = useAppStore((s) => s.settings)

  const palette = SEASONAL_PALETTES[selectedMap]
  const envLight = ENV_LIGHT_BY_MAP[selectedMap]
  const is25D = settings.renderStyle === 'illustrated25d'
  const initialPos = is25D ? ISO25D_BASE_POS : CAMERA_PRESETS[cameraMode].position

  return (
    <Canvas
      shadows={settings.graphicsQuality !== 'low'}
      dpr={settings.graphicsQuality === 'low' ? 1 : [1, 2]}
      camera={{
        position: [initialPos[0], initialPos[1], initialPos[2]],
        fov: is25D ? CAMERA_FOV_25D : CAMERA_FOV_3D,
        near: 0.1,
        far: 240,
      }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      }}
      style={{ width: '100%', height: '100%' }}
    >
      {/* Seasonal sky backdrop fallback */}
      <color attach="background" args={[palette.fogColor]} />

      {/* Gentle atmospheric distance fog (disabled in 2.5D mode so 2K painting stays razor-sharp) */}
      {!is25D && <fog attach="fog" args={[palette.fogColor, 68, 170]} />}

      {/* Optional PCSS Soft Shadows (disabled by default for instant load & 60 FPS) */}
      {!is25D && settings.enableSoftShadows && <SoftShadows size={18} samples={8} focus={0.5} />}

      {/* Zero-network procedural IBL Environment for instant reflections without CDN stall */}
      <Environment resolution={64} frames={1} environmentIntensity={envLight.intensity}>
        <Lightformer
          form="ring"
          intensity={1.6}
          color={envLight.topColor}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={18}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color={envLight.warmColor}
          position={[12, 8, 10]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[12, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color={envLight.sideColor}
          position={[-12, 6, -8]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[12, 8, 1]}
        />
      </Environment>

      <Suspense fallback={null}>
        <GameScene />
        <SceneReadyNotifier mapId={selectedMap} onReady={onSceneReady} />
      </Suspense>

      {settings.enablePostProcessing && <PostProcessing />}

      <CameraRig
        cameraMode={cameraMode}
        renderStyle={settings.renderStyle}
        enableCameraShake={settings.enableCameraShake}
      />
    </Canvas>
  )
}
