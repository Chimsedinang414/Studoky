/**
 * SudokuCell3D — Interactive hand-painted carved stone tile on the 3D Sudoku board.
 *
 * Features:
 * - Seasonal hand-painted stone CanvasTexture (with ~18 glowing ancient rune sigil watermarks)
 * - Upright horizontal digit orientation in both Isometric 45° (+PI/4) and Classic (0) camera modes
 * - High-contrast seasonal outline (`outlineWidth={0.028}`) for 100% digit legibility
 * - Subtle row / column / 3×3-box peer highlight and matching-digit runic resonance
 */

import { memo, useMemo, useRef, useState, useCallback } from 'react'
import { useFrame } from '@react-three/fiber'
import type {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial as MeshStandardMaterialType,
} from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import {
  CELL_SIZE,
  CELL_HEIGHT,
  getDigitTexture,
  getSeasonalTextOutlineColor,
} from './boardConfig'
import type { SudokuCell } from '../sudoku/types'
import type { CameraMode, MapId } from '../../types/gameFlow'
import type { SeasonalDioramaPalette } from '../maps/mapTypes'

interface SudokuCell3DProps {
  /** Cell data (value, isGiven). */
  cell: SudokuCell
  /** 3D position [x, y, z]. */
  position: [number, number, number]
  /** Whether this cell is currently selected. */
  isSelected: boolean
  /** Whether this cell shares row, column, or 3×3 box with the hovered/selected cell. */
  isPeer: boolean
  /** Whether this cell contains the same non-null digit as the hovered/selected cell. */
  isSameNumber: boolean
  /** Whether the 2.5D Illustrated Arena mode is active (renders sleek translucent cel-inked tiles). */
  isIllustrated25D?: boolean
  /** Active seasonal map identifier. */
  mapId: MapId
  /** Active seasonal color palette. */
  palette: SeasonalDioramaPalette
  /** Active camera orientation ('isometric' | 'classic'). */
  cameraMode: CameraMode
  /** Cached hand-painted stone CanvasTexture for this tile. */
  stoneTexture: CanvasTexture
  /** Whether this cell features a glowing etched ancient rune watermark. */
  hasRuneWatermark: boolean
  /** Callback when this cell is left-clicked (fire cannon). */
  onSelect: () => void
  /** Callback when this cell is right-clicked (clear player number). */
  onRightClick: () => void
  /** Callback when pointer enters cell. */
  onHover: () => void
  /** Callback when pointer leaves cell. */
  onHoverOut: () => void
}

function SudokuCell3D({
  cell,
  position,
  isSelected,
  isPeer,
  isSameNumber,
  isIllustrated25D = false,
  mapId,
  palette,
  cameraMode,
  stoneTexture,
  hasRuneWatermark,
  onSelect,
  onRightClick,
  onHover,
  onHoverOut,
}: SudokuCell3DProps) {
  const meshRef = useRef<Mesh>(null)
  const [isHovered, setIsHovered] = useState(false)

  // Multiply color over the hand-painted stone texture
  const surfaceColor = isSelected
    ? palette.tileSelected
    : isHovered
      ? palette.tileHover
      : '#ffffff'

  const emissiveColor = isSelected
    ? palette.tileSelected
    : isHovered
      ? palette.tileHover
      : isSameNumber
        ? palette.tileRuneGlow
        : isPeer
          ? palette.tileHover
          : hasRuneWatermark
            ? palette.tileRuneGlow
            : '#000000'

  const baseEmissiveIntensity = isSelected
    ? 0.42
    : isHovered
      ? 0.28
      : isSameNumber
        ? 0.24
        : isPeer
          ? 0.13
          : hasRuneWatermark
            ? 0.08
            : 0

  const textColor = cell.isGiven ? palette.textGiven : palette.textPlayer
  const outlineColor = getSeasonalTextOutlineColor(mapId)
  const textRotationZ = cameraMode === 'isometric' ? Math.PI / 4 : 0

  const digitTexture = useMemo(() => {
    if (cell.value === null) return null
    return getDigitTexture(cell.value, textColor, outlineColor, cell.isGiven)
  }, [cell.value, cell.isGiven, textColor, outlineColor])

  // Gentle vertical lift for interactive responsiveness
  const liftY = isSelected ? 0.022 : isHovered ? 0.015 : isPeer ? 0.005 : 0

  // Animate emissive pulse on selected cell only
  useFrame(({ clock }) => {
    if (meshRef.current && isSelected) {
      const mat = meshRef.current.material as MeshStandardMaterialType
      if (mat.emissiveIntensity !== undefined) {
        mat.emissiveIntensity = 0.36 + Math.sin(clock.elapsedTime * 3.5) * 0.14
      }
    }
  })

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      if (event.button === 0) {
        onSelect()
      }
    },
    [onSelect],
  )

  const handleContextMenu = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      onRightClick()
    },
    [onRightClick],
  )

  const handlePointerOver = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      setIsHovered(true)
      document.body.style.cursor = 'pointer'
      onHover()
    },
    [onHover],
  )

  const handlePointerOut = useCallback(() => {
    setIsHovered(false)
    document.body.style.cursor = 'default'
    onHoverOut()
  }, [onHoverOut])

  const tileHeight = isIllustrated25D ? CELL_HEIGHT * 0.55 : CELL_HEIGHT

  return (
    <group position={[position[0], position[1] + liftY, position[2]]}>
      {/* Lightweight carved seasonal stone paver (opaque cel-inked stone in 2.5D so background art never clashes) */}
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        receiveShadow={!isIllustrated25D}
      >
        <boxGeometry args={[CELL_SIZE, tileHeight, CELL_SIZE]} />
        <meshStandardMaterial
          map={stoneTexture}
          color={surfaceColor}
          roughness={isIllustrated25D ? 0.96 : isSelected || isHovered ? 0.42 : 0.72}
          metalness={isIllustrated25D ? 0 : isSelected ? 0.16 : 0.06}
          emissive={emissiveColor}
          emissiveIntensity={baseEmissiveIntensity}
        />
      </mesh>

      {/* Runic selection / resonance glow ring */}
      {(isSelected || isSameNumber) && (
        <mesh
          position={[0, tileHeight / 2 + 0.008, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry
            args={[
              CELL_SIZE * (isSelected ? 0.4 : 0.42),
              CELL_SIZE * 0.47,
              32,
            ]}
          />
          <meshStandardMaterial
            color={palette.tileRuneGlow}
            emissive={palette.tileRuneGlow}
            emissiveIntensity={isSelected ? 2.2 : 1.35}
            transparent
            opacity={isSelected ? 0.85 : 0.58}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Upright camera-aligned Sudoku digit on lightweight cached CanvasTexture */}
      {digitTexture !== null && (
        <mesh
          position={[0, tileHeight / 2 + 0.015, 0]}
          rotation={[-Math.PI / 2, 0, textRotationZ]}
        >
          <planeGeometry args={[isIllustrated25D ? 0.78 : 0.74, isIllustrated25D ? 0.78 : 0.74]} />
          <meshBasicMaterial
            map={digitTexture}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  )
}

export default memo(SudokuCell3D)
