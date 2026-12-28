/**
 * Core types for the Sudoku board and cells.
 *
 * These types are pure data — no dependency on React or Three.js,
 * enabling isolated unit testing of game logic.
 */

/** A value that can occupy a Sudoku cell: 1-9 or null (empty). */
export type CellValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | null

/** Identifies a cell's position on the 9×9 board. */
export interface CellPosition {
  /** Row index (0-8, top to bottom). */
  row: number
  /** Column index (0-8, left to right). */
  col: number
}

/** Represents a single cell in the Sudoku board. */
export interface SudokuCell {
  /** The current value in this cell. */
  value: CellValue
  /** Whether this cell was part of the original puzzle (read-only). */
  isGiven: boolean
}

/** A 9×9 Sudoku board represented as a 2D array. */
export type SudokuBoard = SudokuCell[][]
