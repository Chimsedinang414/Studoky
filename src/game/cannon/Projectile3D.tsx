/**
 * Projectile3D — Animated seasonal ammo orb projectile with glowing trail.
 *
 * Launches from the exact Front-Bottom Cannon barrel mouth (`computeCannonAim`)
 * anchored around `CANNON_PIVOT_POS` ([6.55, 1.34, 6.55]) and follows the exact
 * parabolic curve previewed by `Cannon3D`.
 */

import { useEffect, useRef, useState } from 'react'
import { Vector3 } from 'three'
import { useFrame } from '@react-three/fiber'
import { useSudokuStore } from '../../store/useSudokuStore'
import { useAppStore } from '../../store/useAppStore'
import { getCachedSettings } from '../../services/settingsService'
import { playSoundEffect } from '../../services/soundService'
import { gridToWorld } from '../board/boardConfig'
import { SEASONAL_PALETTES } from '../maps/mapTypes'
import {
  AmmoBall,
  BALL_COLORS,
  CANNON_ARC_HEIGHT,
  CANNON_SCALE,
  computeCannonAim,
} from './Cannon3D'

const PROJECTILE_SPEED = 20
const TRAIL_COUNT = 12

export default function Projectile3D() {
  const firingTarget = useSudokuStore((s) => s.firingTarget)
  const clearFiringTarget = useSudokuStore((s) => s.clearFiringTarget)
  const placeNumber = useSudokuStore((s) => s.placeNumber)
  const selectedNumber = useSudokuStore((s) => s.selectedNumber)

  const selectedMap = useAppStore((s) => s.selectedMap) ?? 'winter'
  const palette = SEASONAL_PALETTES[selectedMap]

  const [isActive, setIsActive] = useState(false)
  const [startPos, setStartPos] = useState(() => new Vector3())
  const [targetPos, setTargetPos] = useState(() => new Vector3())
  const [progress, setProgress] = useState(0)
  const [currentPos, setCurrentPos] = useState(() => new Vector3())
  const [trail, setTrail] = useState<Vector3[]>([])
  const hasPlayedFallWhistleRef = useRef(false)

  const currentNum = selectedNumber || 1
  const ballColor = BALL_COLORS[(currentNum - 1 + 9) % 9]

  useEffect(() => {
    if (firingTarget) {
      const [tx, ty, tz] = gridToWorld(firingTarget.row, firingTarget.col)
      const targetVec = new Vector3(tx, ty, tz)
      const { mouthPos } = computeCannonAim(targetVec)

      hasPlayedFallWhistleRef.current = false
      setTargetPos(targetVec)
      setStartPos(mouthPos)
      setProgress(0)
      setCurrentPos(mouthPos.clone())
      setTrail([])
      setIsActive(true)
    }
  }, [firingTarget])

  useFrame((_, delta) => {
    if (!isActive) return

    const dist = Math.max(0.5, startPos.distanceTo(targetPos))
    const timeToHit = dist / PROJECTILE_SPEED
    const newProgress = progress + delta / timeToHit

    // Trigger descending parabolic mortar whistle once as the shell crests apex and dives down
    if (newProgress >= 0.52 && !hasPlayedFallWhistleRef.current) {
      hasPlayedFallWhistleRef.current = true
      const { sfxEnabled, sfxVolume } = getCachedSettings()
      playSoundEffect('cannonWhistleFall', sfxEnabled, sfxVolume)
    }

    if (newProgress >= 1) {
      setIsActive(false)
      if (selectedNumber !== null) {
        placeNumber(selectedNumber)
      }
      clearFiringTarget()
      setTrail([])
    } else {
      setProgress(newProgress)

      const pos = new Vector3().lerpVectors(startPos, targetPos, newProgress)
      const arcOffset =
        4 * CANNON_ARC_HEIGHT * newProgress * (1 - newProgress)
      pos.y += arcOffset

      setCurrentPos(pos)

      setTrail((prev) => {
        const next = [...prev, pos.clone()]
        return next.length > TRAIL_COUNT
          ? next.slice(next.length - TRAIL_COUNT)
          : next
      })
    }
  })

  if (!isActive) return null

  return (
    <group>
      {/* Fading glowing trail dots behind projectile */}
      {trail.map((pos, i) => {
        const ratio = (i + 1) / trail.length
        const opacity = ratio * 0.65
        const scale = 0.035 + ratio * 0.055
        return (
          <mesh key={`trail-${i}`} position={pos}>
            <sphereGeometry args={[scale, 8, 8]} />
            <meshStandardMaterial
              color={ballColor}
              emissive={ballColor}
              emissiveIntensity={3}
              transparent
              opacity={opacity}
              toneMapped={false}
            />
          </mesh>
        )
      })}

      {/* Main flying rune ammo orb */}
      <group position={currentPos}>
        <AmmoBall
          n={currentNum}
          radius={0.21 * CANNON_SCALE}
          trimColor={palette.cannonTrim}
        />
        <pointLight color={ballColor} intensity={7} distance={6} decay={2} />
      </group>
    </group>
  )
}
