/**
 * Pure TypeScript logic for Sudoku validation.
 * No UI or framework dependencies.
 */

import type { SudokuBoard, CellValue, CellPosition } from './types'

export const GRID_SIZE = 9

/**
 * Checks if placing a value at the given position is valid according to Sudoku rules.
 * This does NOT check if the value matches the solution, only if it violates rules
 * (i.e. conflicts with existing numbers in the same row, column, or 3x3 box).
 */
export function isValidMove(
  board: SudokuBoard,
  position: CellPosition,
  value: CellValue
): boolean {
  if (value === null) return true // Clearing a cell is always valid

  const { row, col } = position

  // Check row
  for (let c = 0; c < GRID_SIZE; c++) {
    if (c !== col && board[row][c].value === value) {
      return false
    }
  }

  // Check column
  for (let r = 0; r < GRID_SIZE; r++) {
    if (r !== row && board[r][col].value === value) {
      return false
    }
  }

  // Check 3x3 box
  const startRow = Math.floor(row / 3) * 3
  const startCol = Math.floor(col / 3) * 3
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const checkRow = startRow + r
      const checkCol = startCol + c
      if ((checkRow !== row || checkCol !== col) && board[checkRow][checkCol].value === value) {
        return false
      }
    }
  }

  return true
}

/**
 * Checks if the entire board is full and valid (win condition).
 */
export function isBoardComplete(board: SudokuBoard): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = board[r][c]
      if (cell.value === null) return false
      // If we only allow valid moves during play, the board is valid if it's full.
      // But to be safe, we can do a quick check here.
      if (!isValidMove(board, { row: r, col: c }, cell.value)) {
        return false
      }
    }
  }
  return true
}
