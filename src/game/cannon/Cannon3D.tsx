/**
 * Cannon3D — Hand-Painted Stylized Fantasy Runic Artillery Cannon
 *
 * Designed to blend organically into the 3 seasonal diorama islands:
 * - Chiseled stone octagonal turntable base (`getMasonryTextures`)
 * - Weathered hand-painted timber gun carriage (`getWoodTextures`) with chunky
 *   spoked wooden artillery wheels & hammered bronze rims
 * - Sculpted `LatheGeometry` plump fantasy mortar barrel with etched arcane rune
 *   texture, flared bell muzzle, cascabel pommel & forged bronze bands
 * - Levitating rotating arcane power crystal cradled in bronze claws above the breech
 * - Seasonal micro-accents (snow drifts in Winter, moss in Spring, autumn leaves in Autumn)
 * - Exact ballistic parity via `computeCannonAim` shared with `Projectile3D`
 */

import { useRef, useEffect, useState, useMemo } from 'react'
import {
  CanvasTexture,
  Group,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three'
import { useFrame } from '@react-three/fiber'
import { QuadraticBezierLine, RoundedBox } from '@react-three/drei'
import { useSudokuStore } from '../../store/useSudokuStore'
import { useAppStore } from '../../store/useAppStore'
import { getCachedSettings } from '../../services/settingsService'
import { playSoundEffect } from '../../services/soundService'
import { gridToWorld } from '../board/boardConfig'
import {
  CANNON_MOUNT_POS,
  CANNON_PIVOT_POS,
  SEASONAL_PALETTES,
} from '../maps/mapTypes'
import {
  getMasonryTextures,
  getWoodTextures,
} from '../maps/textures/stylizedTextures'
import type { CellValue } from '../sudoku/types'

/** 9 Ammo Ball Colors */
export const BALL_COLORS = [
  '#2f6bff', // 1: Blue
  '#ff8a1f', // 2: Orange
  '#ffc933', // 3: Yellow
  '#3fbf4f', // 4: Green
  '#e3262e', // 5: Red
  '#8a4bff', // 6: Purple
  '#19c6d8', // 7: Teal
  '#d63fbd', // 8: Pink
  '#5b5cf0', // 9: Indigo
] as const

export const CANNON_SCALE = 0.8
const BARREL_LEN = 2.0

/** Local Y offset of the pitch axle inside the 0.8-scaled cannon group: (1.34 - 0.52) / 0.8 = 1.025 */
const LOCAL_PIVOT_Y = (CANNON_PIVOT_POS[1] - CANNON_MOUNT_POS[1]) / CANNON_SCALE

/** Local Z distance from pivot axle to the flared muzzle mouth */
const LOCAL_MUZZLE_Z = BARREL_LEN / 2 + 0.14

/** Exact world distance from CANNON_PIVOT_POS to the barrel mouth */
export const WORLD_MUZZLE_DISTANCE = LOCAL_MUZZLE_Z * CANNON_SCALE

/** Shared parabolic apex lift above the midpoint of mouth -> target */
export const CANNON_ARC_HEIGHT = 1.95

/** Upward mortar elevation angle boost (radians) so the barrel aligns with the parabolic lob */
const LOB_ELEVATION_BOOST = 0.3

const CANNON_PIVOT_VEC = new Vector3(
  CANNON_PIVOT_POS[0],
  CANNON_PIVOT_POS[1],
  CANNON_PIVOT_POS[2],
)

const DEFAULT_AIM_TARGET = new Vector3(0, 0.125, 0)

export interface CannonAimSolution {
  yaw: number
  elevationAngle: number
  mouthPos: Vector3
  midPos: Vector3
  targetPos: Vector3
}

/**
 * Pure shared ballistic aim solver used by both Cannon3D and Projectile3D
 * so projectile launches and aiming trajectory lines match the barrel mouth 100%.
 */
export function computeCannonAim(targetPos: Vector3): CannonAimSolution {
  const dx = targetPos.x - CANNON_PIVOT_VEC.x
  const dz = targetPos.z - CANNON_PIVOT_VEC.z
  const dy = targetPos.y - CANNON_PIVOT_VEC.y

  const yaw = Math.atan2(dx, dz) + Math.PI
  const distXZ = Math.hypot(dx, dz)
  const rawPitch = Math.atan2(dy, distXZ)
  const elevationAngle = MathUtils.clamp(rawPitch + LOB_ELEVATION_BOOST, -0.35, 0.68)

  const cosPitch = Math.cos(elevationAngle)
  const forwardDir = new Vector3(
    -Math.sin(yaw) * cosPitch,
    Math.sin(elevationAngle),
    -Math.cos(yaw) * cosPitch,
  ).normalize()

  const mouthPos = CANNON_PIVOT_VEC.clone().addScaledVector(
    forwardDir,
    WORLD_MUZZLE_DISTANCE,
  )

  const midPos = new Vector3().lerpVectors(mouthPos, targetPos, 0.5)
  midPos.y += CANNON_ARC_HEIGHT * 2

  return {
    yaw,
    elevationAngle,
    mouthPos,
    midPos,
    targetPos: targetPos.clone(),
  }
}

/**
 * Sculpted LatheGeometry profile for a chunky, stylized fantasy mortar barrel
 * (breech pommel -> bulbous chamber -> tapered waist -> flared bell muzzle).
 * Oriented along +Y from y = -1.16 (cascabel) to y = +1.14 (muzzle rim).
 */
function createStylizedBarrelGeometry(): LatheGeometry {
  const pts: Vector2[] = [
    new Vector2(0.01, -1.18),
    new Vector2(0.14, -1.15),
    new Vector2(0.18, -1.06),
    new Vector2(0.12, -0.97), // pommel neck
    new Vector2(0.36, -0.92), // breech back bevel
    new Vector2(0.45, -0.78), // plump reinforced breech chamber
    new Vector2(0.44, -0.38),
    new Vector2(0.37, -0.26), // first decorative step
    new Vector2(0.35, 0.28),  // gently tapered mid barrel
    new Vector2(0.32, 0.68),  // neck before muzzle bell
    new Vector2(0.37, 0.84),
    new Vector2(0.44, 1.04),  // bold flared fantasy bell muzzle
    new Vector2(0.42, 1.13),  // beveled muzzle lip
    new Vector2(0.30, 1.14),  // inner rim
    new Vector2(0.25, 0.92),  // recessed dark bore lip
  ]
  const geom = new LatheGeometry(pts, 28)
  geom.computeVertexNormals()
  return geom
}

/** Hand-painted forged metal + etched runic frieze texture for the cannon barrel */
function useForgedBarrelTexture(bodyHex: string, trimHex: string, runeHex: string) {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')

    if (ctx) {
      // Soft vertical hammered metal shading
      const grad = ctx.createLinearGradient(0, 0, 0, 256)
      grad.addColorStop(0, trimHex)
      grad.addColorStop(0.16, bodyHex)
      grad.addColorStop(0.82, bodyHex)
      grad.addColorStop(1, trimHex)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 256, 256)

      // Painterly hammered patina patches
      for (let i = 0; i < 90; i++) {
        const x = ((i * 53) % 256)
        const y = ((i * 89) % 256)
        const r = 6 + (i % 5) * 4
        ctx.fillStyle =
          i % 2 === 0 ? 'rgba(255, 248, 232, 0.08)' : 'rgba(10, 14, 24, 0.14)'
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Decorative forged bronze horizontal bands
      for (const bandY of [42, 118, 178, 224]) {
        ctx.fillStyle = trimHex
        ctx.fillRect(0, bandY - 5, 256, 10)
        ctx.fillStyle = 'rgba(255, 250, 230, 0.25)'
        ctx.fillRect(0, bandY - 4, 256, 2)
        ctx.fillStyle = 'rgba(15, 18, 28, 0.35)'
        ctx.fillRect(0, bandY + 4, 256, 2)
      }

      // Etched glowing rune frieze along mid-barrel
      ctx.strokeStyle = runeHex
      ctx.lineWidth = 2.6
      ctx.globalAlpha = 0.85
      for (let k = 0; k < 8; k++) {
        const cx = 16 + k * 32
        const cy = 148
        ctx.beginPath()
        ctx.moveTo(cx, cy - 11)
        ctx.lineTo(cx + 8, cy)
        ctx.lineTo(cx, cy + 11)
        ctx.lineTo(cx - 8, cy)
        ctx.closePath()
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }, [bodyHex, trimHex, runeHex])
}

/** Generates painterly canvas texture for numbers 1-9 on ammo orbs */
function useBallTexture(n: number) {
  return useMemo(() => {
    const baseColor = BALL_COLORS[(n - 1 + 9) % 9]
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')!

    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, 'rgba(255,255,255,0.35)')
    g.addColorStop(0.5, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,0.38)')

    ctx.fillStyle = baseColor
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 256)

    ctx.font = '800 150px "Be Vietnam Pro", "Outfit", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    for (const x of [128, 384]) {
      ctx.lineWidth = 12
      ctx.strokeStyle = 'rgba(0,0,40,0.48)'
      ctx.strokeText(String(n), x, 134)
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = '#ffffff'
      ctx.shadowBlur = 12
      ctx.fillText(String(n), x, 134)
      ctx.shadowBlur = 0
    }

    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }, [n])
}

/** 3D Arcane Ammo Orb with number n */
export function AmmoBall({
  n,
  radius = 0.2,
  trimColor = '#c8aa6e',
}: {
  n: number
  radius?: number
  trimColor?: string
}) {
  const map = useBallTexture(n)
  const body = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    if (body.current) {
      const m = body.current.material as MeshStandardMaterial
      m.emissiveIntensity = 0.42 + Math.sin(clock.elapsedTime * 4) * 0.12
    }
  })

  const color = BALL_COLORS[(n - 1 + 9) % 9]

  return (
    <group>
      <mesh ref={body} castShadow>
        <sphereGeometry args={[radius, 24, 24]} />
        <meshStandardMaterial
          map={map}
          emissive={color}
          emissiveIntensity={0.42}
          roughness={0.35}
          metalness={0.12}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 1.01, radius * 0.075, 10, 24]} />
        <meshStandardMaterial color={trimColor} metalness={0.62} roughness={0.38} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[radius * 1.01, radius * 0.055, 10, 24]} />
        <meshStandardMaterial color={trimColor} metalness={0.62} roughness={0.38} />
      </mesh>
    </group>
  )
}

/** Chunky Hand-Painted Stylized Wooden Spoked Artillery Wheel with Bronze Rim */
function FantasyArtilleryWheel({
  position,
  woodMap,
  woodBump,
  trimHex,
  runeHex,
}: {
  position: [number, number, number]
  woodMap: CanvasTexture
  woodBump: CanvasTexture
  trimHex: string
  runeHex: string
}) {
  const wheelRadius = 0.56
  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      {/* Outer forged bronze tire rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[wheelRadius, 0.068, 10, 24]} />
        <meshStandardMaterial color={trimHex} metalness={0.55} roughness={0.44} />
      </mesh>
      {/* Inner thick wooden felloe ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[wheelRadius - 0.07, 0.062, 10, 24]} />
        <meshStandardMaterial
          map={woodMap}
          bumpMap={woodBump}
          bumpScale={0.04}
          color="#d9b48f"
          roughness={0.9}
          metalness={0}
        />
      </mesh>
      {/* 6 chunky wooden spokes */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0, (i * Math.PI) / 3, 0]} castShadow>
          <boxGeometry args={[wheelRadius * 1.82, 0.075, 0.09]} />
          <meshStandardMaterial
            map={woodMap}
            color="#c79b70"
            roughness={0.9}
            metalness={0}
          />
        </mesh>
      ))}
      {/* Bronze center axle hubcap + tiny arcane stud */}
      <mesh castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.2, 14]} />
        <meshStandardMaterial color={trimHex} metalness={0.58} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <octahedronGeometry args={[0.075, 0]} />
        <meshStandardMaterial
          color={runeHex}
          emissive={runeHex}
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, -0.11, 0]}>
        <octahedronGeometry args={[0.075, 0]} />
        <meshStandardMaterial
          color={runeHex}
          emissive={runeHex}
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

export default function Cannon3D() {
  const selectedNumber = useSudokuStore((s) => s.selectedNumber)
  const selectNumber = useSudokuStore((s) => s.selectNumber)
  const toggleAmmoWheel = useSudokuStore((s) => s.toggleAmmoWheel)
  const setAmmoWheelOpen = useSudokuStore((s) => s.setAmmoWheelOpen)
  const firingTarget = useSudokuStore((s) => s.firingTarget)
  const hoveredCell = useSudokuStore((s) => s.hoveredCell)
  const isWon = useSudokuStore((s) => s.isWon)
  const isLost = useSudokuStore((s) => s.isLost)

  const selectedMap = useAppStore((s) => s.selectedMap) ?? 'winter'
  const showTrajectory = useAppStore((s) => s.settings.showTrajectory)
  const palette = SEASONAL_PALETTES[selectedMap]

  const cannonBaseRef = useRef<Group>(null)
  const cannonPitchRef = useRef<Group>(null)
  const barrelRecoilRef = useRef<Group>(null)
  const gemGroupRef = useRef<Group>(null)
  const gemRef = useRef<Mesh>(null)
  const gemLightRef = useRef<PointLight>(null)

  const recoilRef = useRef(0)
  const prevAimRef = useRef<{ yaw: number; elev: number; wasShootable: boolean } | null>(null)

  const woodTex = useMemo(() => getWoodTextures('plank'), [])
  const masonryTex = useMemo(() => getMasonryTextures(selectedMap), [selectedMap])
  const barrelGeometry = useMemo(() => createStylizedBarrelGeometry(), [])
  const barrelTexture = useForgedBarrelTexture(
    palette.cannonBody,
    palette.cannonTrim,
    palette.cannonGem,
  )

  useEffect(() => {
    return () => {
      barrelGeometry.dispose()
    }
  }, [barrelGeometry])

  const idleAim = useMemo(() => computeCannonAim(DEFAULT_AIM_TARGET), [])
  const [targetYaw, setTargetYaw] = useState(idleAim.yaw)
  const [targetElevation, setTargetElevation] = useState(idleAim.elevationAngle)

  const activeTarget = firingTarget || hoveredCell
  const [aimLine, setAimLine] = useState<{
    start: Vector3
    mid: Vector3
    end: Vector3
  } | null>(null)

  const currentNum = selectedNumber || 1
  const activeBallColor = BALL_COLORS[(currentNum - 1 + 9) % 9]

  // Trigger snappy barrel recoil kickback whenever firingTarget becomes non-null
  useEffect(() => {
    if (firingTarget) {
      recoilRef.current = 1.0
    }
  }, [firingTarget])

  // Compute yaw, pitch, parabolic trajectory & tactile mechanical turret/aim SFX
  useEffect(() => {
    if (activeTarget) {
      const [tx, ty, tz] = gridToWorld(activeTarget.row, activeTarget.col)
      const solution = computeCannonAim(new Vector3(tx, ty, tz))
      setTargetYaw(solution.yaw)
      setTargetElevation(solution.elevationAngle)
      setAimLine({
        start: solution.mouthPos,
        mid: solution.midPos,
        end: solution.targetPos,
      })

      // Trigger subtle mechanical aiming & target-lock SFX on pointer sweep (never during firing or match end)
      if (!firingTarget && !isWon && !isLost) {
        const { sfxEnabled, sfxVolume } = getCachedSettings()
        const cell = useSudokuStore.getState().board[activeTarget.row]?.[activeTarget.col]
        const isShootable = Boolean(cell && !cell.isGiven && cell.value === null)
        const prev = prevAimRef.current
        const deltaAngle = prev
          ? Math.abs(solution.yaw - prev.yaw) + Math.abs(solution.elevationAngle - prev.elev)
          : 0.25
        const pitchRate = 0.96 + ((activeTarget.row + activeTarget.col) / 16) * 0.12

        if (deltaAngle > 0.36) {
          playSoundEffect('cannonMove', sfxEnabled, sfxVolume, {
            gainScale: 0.72,
            playbackRate: pitchRate,
          })
        } else if (deltaAngle > 0.16) {
          playSoundEffect('cannonAim', sfxEnabled, sfxVolume, {
            gainScale: 0.72,
            playbackRate: pitchRate,
          })
        } else if (deltaAngle > 0.01) {
          playSoundEffect('cannonAimTick', sfxEnabled, sfxVolume, {
            gainScale: 0.65,
            playbackRate: pitchRate,
          })
        }

        if (isShootable && (!prev || !prev.wasShootable)) {
          playSoundEffect('cannonLock', sfxEnabled, sfxVolume, { gainScale: 0.68 })
        }

        prevAimRef.current = {
          yaw: solution.yaw,
          elev: solution.elevationAngle,
          wasShootable: isShootable,
        }
      }
    } else {
      setAimLine(null)
      if (prevAimRef.current) {
        prevAimRef.current = { ...prevAimRef.current, wasShootable: false }
      }
    }
  }, [activeTarget, firingTarget, isWon, isLost])

  useFrame(({ clock }, delta) => {
    recoilRef.current = MathUtils.damp(recoilRef.current, 0, 14, delta)
    const recoil = recoilRef.current
    const t = clock.getElapsedTime()

    if (cannonBaseRef.current) {
      cannonBaseRef.current.rotation.y = MathUtils.damp(
        cannonBaseRef.current.rotation.y,
        targetYaw,
        7.5,
        delta,
      )
    }

    if (cannonPitchRef.current) {
      cannonPitchRef.current.rotation.x = MathUtils.damp(
        cannonPitchRef.current.rotation.x,
        targetElevation + recoil * 0.13,
        7.5,
        delta,
      )
    }

    if (barrelRecoilRef.current) {
      barrelRecoilRef.current.position.z = recoil * 0.34
    }

    // Floating rotating arcane crystal above breech
    if (gemGroupRef.current) {
      gemGroupRef.current.rotation.y = t * 1.4
      gemGroupRef.current.position.y = 0.12 + Math.sin(t * 2.8) * 0.045
    }

    const pulse = 1.85 + Math.sin(t * 3.2) * 0.35 + recoil * 2.6
    if (gemRef.current) {
      ;(gemRef.current.material as MeshStandardMaterial).emissiveIntensity = pulse
    }
    if (gemLightRef.current) {
      gemLightRef.current.intensity = 1.2 + recoil * 4.5
    }
  })

  // Mouse wheel & keyboard 1-9 listeners for quick ammo switching
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const current = selectedNumber || 1
      if (e.deltaY > 0) {
        const next = current + 1 > 9 ? 1 : current + 1
        selectNumber(next as CellValue)
        setAmmoWheelOpen(true)
      } else if (e.deltaY < 0) {
        const prev = current - 1 < 1 ? 9 : current - 1
        selectNumber(prev as CellValue)
        setAmmoWheelOpen(true)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return
      }
      const num = parseInt(e.key, 10)
      if (num >= 1 && num <= 9) {
        selectNumber(num as CellValue)
        setAmmoWheelOpen(true)
      } else if (e.key === 'Escape') {
        setAmmoWheelOpen(false)
      }
    }

    window.addEventListener('wheel', handleWheel)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedNumber, selectNumber, setAmmoWheelOpen])

  return (
    <>
      <group
        position={[CANNON_MOUNT_POS[0], CANNON_MOUNT_POS[1], CANNON_MOUNT_POS[2]]}
        scale={CANNON_SCALE}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'default'
        }}
        onClick={(event) => {
          event.stopPropagation()
          toggleAmmoWheel()
        }}
      >
        <group ref={cannonBaseRef} rotation={[0, idleAim.yaw, 0]}>
          {/* 1. Chiseled Octagonal Stone Turntable Base */}
          <mesh position={[0, -0.18, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.18, 1.32, 0.22, 8]} />
            <meshStandardMaterial
              map={masonryTex.map}
              bumpMap={masonryTex.bumpMap}
              bumpScale={0.05}
              color="#eae6de"
              roughness={0.9}
              metalness={0.02}
            />
          </mesh>
          {/* Inlaid Forged Bronze Ring around Turntable */}
          <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.1, 0.055, 10, 24]} />
            <meshStandardMaterial
              color={palette.cannonTrim}
              metalness={0.55}
              roughness={0.44}
            />
          </mesh>

          {/* 2. Weathered Hand-Painted Timber Gun Carriage Bed */}
          <RoundedBox
            args={[1.16, 0.2, 1.56]}
            position={[0, 0.14, 0.12]}
            radius={0.04}
            smoothness={2}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={woodTex.map}
              bumpMap={woodTex.bumpMap}
              bumpScale={0.05}
              color="#d4ad84"
              roughness={0.9}
              metalness={0}
            />
          </RoundedBox>

          {/* Sculpted Wooden Side Cheeks & Stepped Rear Trails */}
          {([-0.54, 0.54] as const).map((x) => (
            <group key={x} position={[x, 0.24, 0]}>
              {/* Main forward cheek holding the trunnion */}
              <RoundedBox
                args={[0.22, 0.88, 1.12]}
                position={[0, 0.42, -0.05]}
                radius={0.04}
                smoothness={2}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  map={woodTex.map}
                  bumpMap={woodTex.bumpMap}
                  bumpScale={0.04}
                  color="#c99d70"
                  roughness={0.9}
                  metalness={0}
                />
              </RoundedBox>
              {/* Stepped rear wooden trail */}
              <RoundedBox
                args={[0.2, 0.54, 0.62]}
                position={[0, 0.25, 0.68]}
                rotation={[0.24, 0, 0]}
                radius={0.035}
                smoothness={2}
                castShadow
              >
                <meshStandardMaterial
                  map={woodTex.map}
                  color="#b88b5e"
                  roughness={0.92}
                  metalness={0}
                />
              </RoundedBox>
              {/* Forged Bronze Trunnion Bracket Strap */}
              <RoundedBox
                args={[0.26, 0.16, 0.36]}
                position={[0, LOCAL_PIVOT_Y - 0.22, 0]}
                radius={0.03}
                smoothness={2}
                castShadow
              >
                <meshStandardMaterial
                  color={palette.cannonTrim}
                  metalness={0.56}
                  roughness={0.42}
                />
              </RoundedBox>
              {/* Decorative Bronze Side Plate Rivets */}
              {([-0.3, 0.25] as const).map((rz, rIdx) => (
                <mesh
                  key={rIdx}
                  position={[x > 0 ? 0.12 : -0.12, 0.36, rz]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <cylinderGeometry args={[0.045, 0.045, 0.03, 10]} />
                  <meshStandardMaterial
                    color={palette.cannonTrim}
                    metalness={0.62}
                    roughness={0.38}
                  />
                </mesh>
              ))}
            </group>
          ))}

          {/* 3. Two Chunky Stylized Wooden Spoked Artillery Wheels */}
          <FantasyArtilleryWheel
            position={[-0.78, 0.34, 0.12]}
            woodMap={woodTex.map}
            woodBump={woodTex.bumpMap}
            trimHex={palette.cannonTrim}
            runeHex={palette.cannonGem}
          />
          <FantasyArtilleryWheel
            position={[0.78, 0.34, 0.12]}
            woodMap={woodTex.map}
            woodBump={woodTex.bumpMap}
            trimHex={palette.cannonTrim}
            runeHex={palette.cannonGem}
          />

          {/* Seasonal Micro-Trim on Carriage (Snow in Winter / Moss in Spring / Leaf in Autumn) */}
          {selectedMap === 'winter' && (
            <group>
              <mesh position={[-0.54, 0.72, 0.65]} scale={[0.16, 0.07, 0.24]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color="#f0f9ff" roughness={0.95} metalness={0} />
              </mesh>
              <mesh position={[0.54, 0.72, 0.65]} scale={[0.16, 0.07, 0.24]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color="#f0f9ff" roughness={0.95} metalness={0} />
              </mesh>
            </group>
          )}
          {(selectedMap === 'spring' || selectedMap === 'ocean' || selectedMap === 'garden') && (
            <group>
              <mesh position={[-0.95, -0.02, 0.68]} scale={[0.24, 0.14, 0.22]}>
                <dodecahedronGeometry args={[1, 1]} />
                <meshStandardMaterial
                  color={
                    selectedMap === 'ocean'
                      ? '#f472b6'
                      : selectedMap === 'garden'
                        ? '#4ade80'
                        : '#589b44'
                  }
                  roughness={0.94}
                  metalness={0}
                />
              </mesh>
              <mesh position={[0.92, -0.02, 0.72]} scale={[0.2, 0.12, 0.2]}>
                <dodecahedronGeometry args={[1, 1]} />
                <meshStandardMaterial
                  color={
                    selectedMap === 'ocean'
                      ? '#22d3ee'
                      : selectedMap === 'garden'
                        ? '#facc15'
                        : '#6db255'
                  }
                  roughness={0.94}
                  metalness={0}
                />
              </mesh>
            </group>
          )}
          {(selectedMap === 'autumn' || selectedMap === 'vietnam' || selectedMap === 'candy') && (
            <group>
              <mesh position={[-0.9, -0.04, 0.7]} rotation={[-Math.PI / 2, 0, 0.5]}>
                <circleGeometry args={[0.18, 5]} />
                <meshStandardMaterial
                  color={
                    selectedMap === 'candy'
                      ? '#f472b6'
                      : selectedMap === 'vietnam'
                        ? '#f472b6'
                        : '#dc2626'
                  }
                  roughness={0.9}
                  metalness={0}
                />
              </mesh>
              <mesh position={[0.88, -0.04, 0.64]} rotation={[-Math.PI / 2, 0, -0.4]}>
                <circleGeometry args={[0.16, 5]} />
                <meshStandardMaterial
                  color={
                    selectedMap === 'candy'
                      ? '#67e8f9'
                      : selectedMap === 'vietnam'
                        ? '#fde047'
                        : '#f59e0b'
                  }
                  roughness={0.9}
                  metalness={0}
                />
              </mesh>
            </group>
          )}

          {/* 4. Pitch Assembly anchored at exact world CANNON_PIVOT_POS */}
          <group
            ref={cannonPitchRef}
            position={[0, LOCAL_PIVOT_Y, 0]}
            rotation={[idleAim.elevationAngle, 0, 0]}
          >
            {/* Forged Bronze Trunnion Axle */}
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.11, 0.11, 1.48, 14]} />
              <meshStandardMaterial
                color={palette.cannonTrimDark}
                metalness={0.58}
                roughness={0.44}
              />
            </mesh>

            {/* Recoiling Sculpted Fantasy Mortar Barrel */}
            <group ref={barrelRecoilRef}>
              {/* Rx(-PI/2) orients +Y (flared bell muzzle) toward local -Z (forward toward board) */}
              <group rotation={[-Math.PI / 2, 0, 0]}>
                <mesh geometry={barrelGeometry} castShadow receiveShadow>
                  <meshStandardMaterial
                    map={barrelTexture}
                    color="#ffffff"
                    metalness={0.42}
                    roughness={0.56}
                  />
                </mesh>

                {/* Sculpted Raised Bronze Belly Rings */}
                {([-0.76, -0.26, 0.68, 1.05] as const).map((ry, idx) => {
                  const ringRadius =
                    idx === 0 ? 0.455 : idx === 1 ? 0.38 : idx === 2 ? 0.335 : 0.445
                  return (
                    <mesh key={ry} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[ringRadius, 0.042, 10, 28]} />
                      <meshStandardMaterial
                        color={palette.cannonTrim}
                        metalness={0.58}
                        roughness={0.38}
                      />
                    </mesh>
                  )
                })}

                {/* Deep Shadowed Bore + Subtle Glowing Arcane Rim Inside Muzzle */}
                <mesh position={[0, 1.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.28, 24]} />
                  <meshBasicMaterial color="#090e1c" />
                </mesh>
                <mesh position={[0, 1.135, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.27, 0.32, 28]} />
                  <meshStandardMaterial
                    color={palette.cannonGem}
                    emissive={palette.cannonGem}
                    emissiveIntensity={1.6}
                    toneMapped={false}
                  />
                </mesh>
              </group>

              {/* 5. Floating Rotating Arcane Crystal Core cradled in 3 bronze claws above breech */}
              <group position={[0, 0.48, 0.48]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.17, 0.036, 8, 20]} />
                  <meshStandardMaterial
                    color={palette.cannonTrim}
                    metalness={0.6}
                    roughness={0.38}
                  />
                </mesh>
                {[0, 1, 2].map((i) => {
                  const a = (i / 3) * Math.PI * 2
                  return (
                    <mesh
                      key={i}
                      position={[Math.cos(a) * 0.14, 0.08, Math.sin(a) * 0.14]}
                      rotation={[Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]}
                    >
                      <coneGeometry args={[0.032, 0.18, 5]} />
                      <meshStandardMaterial
                        color={palette.cannonTrim}
                        metalness={0.62}
                        roughness={0.38}
                      />
                    </mesh>
                  )
                })}
                <group ref={gemGroupRef} position={[0, 0.12, 0]}>
                  <mesh ref={gemRef} scale={[1, 1.38, 1]}>
                    <octahedronGeometry args={[0.125, 0]} />
                    <meshStandardMaterial
                      color={palette.cannonGem}
                      emissive={palette.cannonGem}
                      emissiveIntensity={2.0}
                      roughness={0.2}
                      toneMapped={false}
                    />
                  </mesh>
                </group>
                <pointLight
                  ref={gemLightRef}
                  position={[0, 0.25, 0]}
                  color={palette.cannonGem}
                  distance={4.2}
                  intensity={1.2}
                />
              </group>

              {/* Loaded Ammo Orb nested cleanly at the bell muzzle */}
              {!firingTarget && (
                <group position={[0, 0, -LOCAL_MUZZLE_Z]}>
                  <AmmoBall
                    n={currentNum}
                    radius={0.21}
                    trimColor={palette.cannonTrim}
                  />
                </group>
              )}
            </group>
          </group>
        </group>
      </group>

      {/* Parabolic Trajectory Line in World Space starting from exact Barrel Mouth */}
      {showTrajectory && aimLine && (
        <QuadraticBezierLine
          start={aimLine.start}
          end={aimLine.end}
          mid={aimLine.mid}
          color={activeBallColor}
          lineWidth={2.5}
          dashed
          dashScale={26}
          dashSize={4}
          dashOffset={0}
        />
      )}
    </>
  )
}
