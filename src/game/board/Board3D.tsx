/**
 * Board3D — The complete 9×9 Seasonal Runic Stone Sudoku Board in 3D space.
 *
 * Composes:
 * - Seasonal dark stone mortar foundation bed
 * - Carved metallic/stone 3×3 region divider bars (`palette.dividerBar`) with glowing cross-studs
 * - 81 hand-painted carved stone `SudokuCell3D` tiles (~18 featuring glowing ancient rune watermarks)
 * - Row / Column / 3×3 Box peer highlighting & matching-digit resonance
 */

import { useMemo, useCallback } from 'react'
import { RoundedBox } from '@react-three/drei'
import SudokuCell3D from './SudokuCell3D'
import {
  GRID_SIZE,
  CELL_STEP,
  CELL_HEIGHT,
  BOARD_HALF,
  BASE_HEIGHT,
  BOARD_SIZE,
  areCellsPeers,
  getCellRuneVariant,
  getInkedCellTexture,
  getStoneTileTexture,
  gridToWorld,
} from './boardConfig'
import { SEASONAL_PALETTES } from '../maps/mapTypes'
import { useSudokuStore } from '../../store/useSudokuStore'
import { useAppStore } from '../../store/useAppStore'

export default function Board3D() {
  const board = useSudokuStore((s) => s.board)
  const selectedCell = useSudokuStore((s) => s.selectedCell)
  const hoveredCell = useSudokuStore((s) => s.hoveredCell)
  const selectCell = useSudokuStore((s) => s.selectCell)
  const fire = useSudokuStore((s) => s.fire)
  const placeNumber = useSudokuStore((s) => s.placeNumber)
  const hoverCell = useSudokuStore((s) => s.hoverCell)

  const selectedMap = useAppStore((s) => s.selectedMap) ?? 'winter'
  const cameraMode = useAppStore((s) => s.cameraMode) ?? 'isometric'
  const renderStyle = useAppStore((s) => s.settings.renderStyle)
  const highlightPeers = useAppStore((s) => s.settings.highlightPeers)
  const isIllustrated25D = renderStyle === 'illustrated25d'
  const palette = SEASONAL_PALETTES[selectedMap]

  const focusCell = hoveredCell ?? selectedCell
  const focusedValue =
    focusCell !== null
      ? (board[focusCell.row]?.[focusCell.col]?.value ?? null)
      : null

  // Pre-compute cell 3D world positions
  const cellPositions = useMemo(() => {
    const positions: [number, number, number][][] = []
    for (let row = 0; row < GRID_SIZE; row++) {
      positions[row] = []
      for (let col = 0; col < GRID_SIZE; col++) {
        positions[row][col] = gridToWorld(row, col)
      }
    }
    return positions
  }, [])

  // Pre-resolve cached hand-painted or cel-inked stone CanvasTexture & rune metadata per cell
  const cellVisualMeta = useMemo(() => {
    return Array.from({ length: GRID_SIZE }, (_, row) =>
      Array.from({ length: GRID_SIZE }, (__, col) => {
        const isAltTone = (row + col) % 2 === 1
        const runeVariant = getCellRuneVariant(row, col)
        return {
          texture: isIllustrated25D
            ? getInkedCellTexture(selectedMap, isAltTone, runeVariant)
            : getStoneTileTexture(selectedMap, isAltTone, runeVariant),
          hasRuneWatermark: runeVariant !== null,
        }
      }),
    )
  }, [selectedMap, isIllustrated25D])

  // Carved 3×3 region divider bars & outer frame trim
  const regionDividers = useMemo(() => {
    const bars: {
      position: [number, number, number]
      size: [number, number, number]
      isInnerDivider: boolean
    }[] = []

    const barHeight = CELL_HEIGHT * 0.88
    const barY = BASE_HEIGHT / 2 + barHeight / 2

    for (let i = 0; i <= GRID_SIZE; i += 3) {
      const isInner = i === 3 || i === 6
      const thickness = isInner ? 0.054 : 0.065
      const offset = i * CELL_STEP - BOARD_HALF

      // Horizontal bar (along X)
      bars.push({
        position: [0, barY, offset],
        size: [BOARD_SIZE + 0.08, barHeight, thickness],
        isInnerDivider: isInner,
      })
      // Vertical bar (along Z)
      bars.push({
        position: [offset, barY, 0],
        size: [thickness, barHeight, BOARD_SIZE + 0.08],
        isInnerDivider: isInner,
      })
    }

    return bars
  }, [])

  // 4 inner 3×3 cross-intersection runic studs
  const dividerStudCoords = useMemo<[number, number, number][]>(() => {
    const coords: [number, number, number][] = []
    const studY = BASE_HEIGHT / 2 + CELL_HEIGHT + 0.008
    for (const r of [3, 6]) {
      for (const c of [3, 6]) {
        coords.push([c * CELL_STEP - BOARD_HALF, studY, r * CELL_STEP - BOARD_HALF])
      }
    }
    return coords
  }, [])

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      fire({ row, col })
    },
    [fire],
  )

  const handleCellRightClick = useCallback(
    (row: number, col: number) => {
      selectCell({ row, col })
      placeNumber(null)
    },
    [selectCell, placeNumber],
  )

  const handleCellHover = useCallback(
    (row: number, col: number) => hoverCell({ row, col }),
    [hoverCell],
  )

  const handleCellHoverOut = useCallback(() => hoverCell(null), [hoverCell])

  return (
    <group>
      {/* Recessed stone mortar foundation bed (crisp opaque inked rim in 2.5D so painted hexagons never bleed through) */}
      {isIllustrated25D ? (
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[BOARD_SIZE + 0.24, 0.06, BOARD_SIZE + 0.24]} />
          <meshStandardMaterial
            color={palette.cliffLower}
            roughness={0.95}
            metalness={0.04}
          />
        </mesh>
      ) : (
        <RoundedBox
          args={[BOARD_SIZE + 0.22, BASE_HEIGHT, BOARD_SIZE + 0.22]}
          position={[0, 0, 0]}
          radius={0.05}
          smoothness={3}
          receiveShadow
        >
          <meshStandardMaterial
            color={palette.cliffLower}
            roughness={0.85}
            metalness={0.1}
          />
        </RoundedBox>
      )}

      {/* Carved metallic/stone 3×3 region divider bars */}
      {regionDividers.map((bar, index) => (
        <mesh
          key={`divider-${index}`}
          position={bar.position}
          castShadow={!isIllustrated25D}
          receiveShadow
        >
          <boxGeometry
            args={[
              bar.size[0],
              isIllustrated25D ? bar.size[1] * 0.55 : bar.size[1],
              bar.size[2],
            ]}
          />
          <meshStandardMaterial
            color={bar.isInnerDivider ? palette.dividerBar : palette.frameTrim}
            roughness={isIllustrated25D ? 0.85 : bar.isInnerDivider ? 0.38 : 0.62}
            metalness={isIllustrated25D ? 0.08 : bar.isInnerDivider ? 0.38 : 0.15}
          />
        </mesh>
      ))}

      {/* Glowing runic intersection studs at the 4 inner 3×3 cross-points */}
      {dividerStudCoords.map((pos, idx) => (
        <mesh
          key={`stud-${idx}`}
          position={pos}
          rotation={[-Math.PI / 2, 0, Math.PI / 4]}
        >
          <circleGeometry args={[0.075, 4]} />
          <meshStandardMaterial
            color={palette.tileRuneGlow}
            emissive={palette.tileRuneGlow}
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* 81 Hand-Painted Runic Stone Cells */}
      {board.map((row, rowIdx) =>
        row.map((cell, colIdx) => {
          const isSelected =
            selectedCell?.row === rowIdx && selectedCell?.col === colIdx
          const isPeer = highlightPeers && areCellsPeers(focusCell, rowIdx, colIdx)
          const isSameNumber =
            highlightPeers &&
            !isSelected &&
            focusedValue !== null &&
            cell.value !== null &&
            cell.value === focusedValue
          const visual = cellVisualMeta[rowIdx][colIdx]

          return (
            <SudokuCell3D
              key={`cell-${rowIdx}-${colIdx}`}
              cell={cell}
              position={cellPositions[rowIdx][colIdx]}
              isSelected={isSelected}
              isPeer={isPeer}
              isSameNumber={isSameNumber}
              isIllustrated25D={isIllustrated25D}
              mapId={selectedMap}
              palette={palette}
              cameraMode={isIllustrated25D ? 'isometric' : cameraMode}
              stoneTexture={visual.texture}
              hasRuneWatermark={visual.hasRuneWatermark}
              onSelect={() => handleCellClick(rowIdx, colIdx)}
              onRightClick={() => handleCellRightClick(rowIdx, colIdx)}
              onHover={() => handleCellHover(rowIdx, colIdx)}
              onHoverOut={handleCellHoverOut}
            />
          )
        }),
      )}
    </group>
  )
}
