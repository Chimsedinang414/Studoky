import { describe, it, expect, beforeEach } from 'vitest'
import { isValidMove, isBoardComplete } from './sudokuValidator'
import { createPuzzleBoard } from './puzzleData'
import type { SudokuBoard } from './types'

describe('sudokuValidator', () => {
  let board: SudokuBoard

  beforeEach(() => {
    board = createPuzzleBoard()
  })

  describe('isValidMove', () => {
    it('should return true for a valid move', () => {
      // In the sample puzzle:
      // Row 0: [5, 3, 0, 0, 7, 0, 0, 0, 0]
      // Placing 4 at (0, 2) is valid because 4 is not in row 0, col 2, or top-left box
      expect(isValidMove(board, { row: 0, col: 2 }, 4)).toBe(true)
    })

    it('should return false if value exists in the same row', () => {
      // Row 0 has 5 at (0, 0)
      expect(isValidMove(board, { row: 0, col: 2 }, 5)).toBe(false)
    })

    it('should return false if value exists in the same column', () => {
      // Col 2 has 8 at (2, 2)
      expect(isValidMove(board, { row: 0, col: 2 }, 8)).toBe(false)
    })

    it('should return false if value exists in the same 3x3 box', () => {
      // Top-left box has 6 at (1, 0)
      expect(isValidMove(board, { row: 0, col: 2 }, 6)).toBe(false)
    })

    it('should return true when clearing a cell (value is null)', () => {
      expect(isValidMove(board, { row: 0, col: 2 }, null)).toBe(true)
    })
  })

  describe('isBoardComplete', () => {
    it('should return false for an incomplete board', () => {
      expect(isBoardComplete(board)).toBe(false)
    })

    it('should return true for a complete and valid board', async () => {
      // We need a complete valid board. Let's use PUZZLE_SOLUTION from puzzleData
      const { PUZZLE_SOLUTION } = await import('./puzzleData')
      const completeBoard = PUZZLE_SOLUTION.map((row: number[]) => 
        row.map(val => ({ value: val as any, isGiven: true }))
      )
      expect(isBoardComplete(completeBoard)).toBe(true)
    })
  })
})
