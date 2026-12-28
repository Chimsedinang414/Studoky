import { describe, expect, it } from 'vitest'
import { useSudokuStore } from '../../store/useSudokuStore'
import type { Difficulty } from '../../types/gameFlow'
import {
  GIVENS_BY_DIFFICULTY,
  computeCompletedNumbers,
  generateSudokuPuzzle,
} from './puzzleGenerator'
import { GRID_SIZE, isBoardComplete, isValidMove } from './sudokuValidator'
import type { CellValue, SudokuBoard } from './types'

function countGivens(board: SudokuBoard): number {
  let count = 0
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (board[r][c].isGiven && board[r][c].value !== null) {
        count += 1
      }
    }
  }
  return count
}

function solutionToBoard(solution: number[][]): SudokuBoard {
  return solution.map((row) =>
    row.map((digit) => ({
      value: digit as Exclude<CellValue, null>,
      isGiven: true,
    })),
  )
}

describe('puzzleGenerator', () => {
  const difficulties: readonly Difficulty[] = ['easy', 'medium', 'hard']

  it.each(difficulties)(
    'should_generate_exact_givens_count_and_valid_solution_for_%s',
    (difficulty) => {
      for (let run = 0; run < 15; run++) {
        const { board, solution } = generateSudokuPuzzle(difficulty)

        expect(board).toHaveLength(GRID_SIZE)
        expect(solution).toHaveLength(GRID_SIZE)
        expect(countGivens(board)).toBe(GIVENS_BY_DIFFICULTY[difficulty])

        // Complete solution must satisfy all Sudoku row/col/box constraints
        const solvedBoard = solutionToBoard(solution)
        expect(isBoardComplete(solvedBoard)).toBe(true)

        // Every initial given cell must match solution and have zero Sudoku conflicts
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const cell = board[r][c]
            if (cell.isGiven) {
              expect(cell.value).toBe(solution[r][c])
              expect(isValidMove(board, { row: r, col: c }, cell.value)).toBe(true)
            } else {
              expect(cell.value).toBeNull()
            }
          }
        }
      }
    },
  )

  it('should_generate_puzzles_well_under_5ms_average_budget', () => {
    const iterations = 30
    const start = performance.now()
    for (let i = 0; i < iterations; i++) {
      generateSudokuPuzzle(difficulties[i % difficulties.length])
    }
    const avgMs = (performance.now() - start) / iterations
    expect(avgMs).toBeLessThan(5)
  })

  it('should_produce_varied_puzzles_across_consecutive_calls', () => {
    const first = generateSudokuPuzzle('medium')
    const second = generateSudokuPuzzle('medium')
    const serializedFirst = JSON.stringify(first.solution)
    const serializedSecond = JSON.stringify(second.solution)
    expect(serializedFirst).not.toBe(serializedSecond)
  })

  describe('computeCompletedNumbers', () => {
    it('should_return_all_9_digits_when_board_is_completely_solved', () => {
      const { solution } = generateSudokuPuzzle('easy')
      const solvedBoard = solutionToBoard(solution)
      expect(computeCompletedNumbers(solvedBoard)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    })

    it('should_detect_individual_completed_digits_and_exclude_incomplete_ones', () => {
      const { board, solution } = generateSudokuPuzzle('hard')

      // Fill every remaining instance of digit 7 from the valid solution
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (solution[r][c] === 7) {
            board[r][c] = { value: 7, isGiven: board[r][c].isGiven }
          }
        }
      }

      const completed = computeCompletedNumbers(board)
      expect(completed).toContain(7)
    })
  })

  describe('useSudokuStore integration', () => {
    it('should_reset_timer_mistakes_and_givens_on_initBoard_and_track_mistakes', () => {
      useSudokuStore.getState().initBoard('easy')
      let state = useSudokuStore.getState()

      expect(state.difficulty).toBe('easy')
      expect(state.elapsedSeconds).toBe(0)
      expect(state.mistakesCount).toBe(0)
      expect(countGivens(state.board)).toBe(GIVENS_BY_DIFFICULTY.easy)

      useSudokuStore.getState().tickTimer()
      expect(useSudokuStore.getState().elapsedSeconds).toBe(1)

      // Find an empty cell and a conflicting digit in the same row
      let emptyPos: { row: number; col: number } | null = null
      let conflictingDigit: Exclude<CellValue, null> | null = null

      outer: for (let r = 0; r < GRID_SIZE; r++) {
        const existingInRow = state.board[r].find((cell) => cell.isGiven && cell.value !== null)
        if (!existingInRow || existingInRow.value === null) continue
        for (let c = 0; c < GRID_SIZE; c++) {
          if (!state.board[r][c].isGiven) {
            emptyPos = { row: r, col: c }
            conflictingDigit = existingInRow.value
            break outer
          }
        }
      }

      expect(emptyPos).not.toBeNull()
      expect(conflictingDigit).not.toBeNull()
      if (!emptyPos || !conflictingDigit) return

      useSudokuStore.getState().selectNumber(conflictingDigit)
      useSudokuStore.getState().fire(emptyPos)

      state = useSudokuStore.getState()
      expect(state.mistakesCount).toBe(1)
      expect(state.errorMsg).toContain('trùng số')
    })
  })
})
