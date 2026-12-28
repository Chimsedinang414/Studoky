/**
 * Fast (<5ms) deterministic-valid multi-difficulty Sudoku puzzle generator.
 *
 * Combines multiple non-isomorphic valid 9×9 base solutions with full
 * Sudoku validity-preserving symmetry transformations (digit relabeling,
 * 3-band & 3-stack permutations, row-within-band & column-within-stack
 * shuffles, and random transposition) plus balanced per-box/row/column
 * clue masking.
 */

import type { Difficulty } from '../../types/gameFlow'
import { GRID_SIZE, isValidMove } from './sudokuValidator'
import type { CellValue, SudokuBoard } from './types'

export const GIVENS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 43,
  medium: 34,
  hard: 27,
}

export interface GeneratedSudokuPuzzle {
  board: SudokuBoard
  solution: number[][]
}

const BASE_SOLUTIONS: readonly (readonly (readonly number[])[])[] = [
  [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9],
  ],
  [
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
    [4, 5, 6, 7, 8, 9, 1, 2, 3],
    [7, 8, 9, 1, 2, 3, 4, 5, 6],
    [2, 3, 1, 5, 6, 4, 8, 9, 7],
    [5, 6, 4, 8, 9, 7, 2, 3, 1],
    [8, 9, 7, 2, 3, 1, 5, 6, 4],
    [3, 1, 2, 6, 4, 5, 9, 7, 8],
    [6, 4, 5, 9, 7, 8, 3, 1, 2],
    [9, 7, 8, 3, 1, 2, 6, 4, 5],
  ],
  [
    [4, 3, 5, 2, 6, 9, 7, 8, 1],
    [6, 8, 2, 5, 7, 1, 4, 9, 3],
    [1, 9, 7, 8, 3, 4, 5, 6, 2],
    [8, 2, 6, 1, 9, 5, 3, 4, 7],
    [3, 7, 4, 6, 8, 2, 9, 1, 5],
    [9, 5, 1, 7, 4, 3, 6, 2, 8],
    [5, 1, 9, 3, 2, 6, 8, 7, 4],
    [2, 4, 8, 9, 5, 7, 1, 3, 6],
    [7, 6, 3, 4, 1, 8, 2, 5, 9],
  ],
  [
    [8, 1, 2, 7, 5, 3, 6, 4, 9],
    [9, 4, 3, 6, 8, 2, 1, 7, 5],
    [6, 7, 5, 4, 9, 1, 2, 8, 3],
    [1, 5, 4, 2, 3, 7, 8, 9, 6],
    [3, 6, 9, 8, 4, 5, 7, 2, 1],
    [2, 8, 7, 1, 6, 9, 5, 3, 4],
    [5, 2, 1, 9, 7, 4, 3, 6, 8],
    [4, 3, 8, 5, 2, 6, 9, 1, 7],
    [7, 9, 6, 3, 1, 8, 4, 5, 2],
  ],
]

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = copy[i]
    copy[i] = copy[j]
    copy[j] = temp
  }
  return copy
}

function buildPermutedIndices(): number[] {
  const groupOrder = shuffleArray([0, 1, 2])
  const indices: number[] = []
  for (const group of groupOrder) {
    const innerOrder = shuffleArray([0, 1, 2])
    for (const offset of innerOrder) {
      indices.push(group * 3 + offset)
    }
  }
  return indices
}

function generateTransformedSolution(): number[][] {
  const baseIndex = Math.floor(Math.random() * BASE_SOLUTIONS.length)
  const base = BASE_SOLUTIONS[baseIndex]

  const digitMap = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9])
  const rowOrder = buildPermutedIndices()
  const colOrder = buildPermutedIndices()
  const shouldTranspose = Math.random() < 0.5

  const grid: number[][] = Array.from({ length: GRID_SIZE }, () =>
    Array<number>(GRID_SIZE).fill(0),
  )

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const sourceRow = rowOrder[r]
      const sourceCol = colOrder[c]
      const rawDigit = base[sourceRow][sourceCol]
      const mappedDigit = digitMap[rawDigit - 1]

      if (shouldTranspose) {
        grid[c][r] = mappedDigit
      } else {
        grid[r][c] = mappedDigit
      }
    }
  }

  return grid
}

function createBalancedGivenMask(targetGivens: number): boolean[][] {
  const mask: boolean[][] = Array.from({ length: GRID_SIZE }, () =>
    Array<boolean>(GRID_SIZE).fill(false),
  )

  const basePerBox = Math.floor(targetGivens / 9)
  const extraBoxesCount = targetGivens % 9
  const shuffledBoxes = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8])

  const rowCounts = Array<number>(GRID_SIZE).fill(0)
  const colCounts = Array<number>(GRID_SIZE).fill(0)

  const localOffsets: { dr: number; dc: number }[] = []
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      localOffsets.push({ dr, dc })
    }
  }

  for (let idx = 0; idx < shuffledBoxes.length; idx++) {
    const boxId = shuffledBoxes[idx]
    const boxQuota = basePerBox + (idx < extraBoxesCount ? 1 : 0)
    const boxStartRow = Math.floor(boxId / 3) * 3
    const boxStartCol = (boxId % 3) * 3

    const candidates = shuffleArray(localOffsets)
    for (let pick = 0; pick < boxQuota; pick++) {
      let bestCandidateIndex = 0
      let lowestLineDensity = Number.POSITIVE_INFINITY

      for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
        const candidate = candidates[cIdx]
        const absRow = boxStartRow + candidate.dr
        const absCol = boxStartCol + candidate.dc
        const density = rowCounts[absRow] + colCounts[absCol]
        if (density < lowestLineDensity) {
          lowestLineDensity = density
          bestCandidateIndex = cIdx
        }
      }

      const chosen = candidates.splice(bestCandidateIndex, 1)[0]
      const chosenRow = boxStartRow + chosen.dr
      const chosenCol = boxStartCol + chosen.dc
      mask[chosenRow][chosenCol] = true
      rowCounts[chosenRow] += 1
      colCounts[chosenCol] += 1
    }
  }

  return mask
}

/**
 * Generates a fresh, valid 9×9 Sudoku puzzle and complete solution grid
 * tailored to the requested difficulty level.
 */
export function generateSudokuPuzzle(difficulty: Difficulty): GeneratedSudokuPuzzle {
  const solution = generateTransformedSolution()
  const targetGivens = GIVENS_BY_DIFFICULTY[difficulty]
  const givenMask = createBalancedGivenMask(targetGivens)

  const board: SudokuBoard = solution.map((row, r) =>
    row.map((digit, c) => {
      const isGiven = givenMask[r][c]
      return {
        value: isGiven ? (digit as Exclude<CellValue, null>) : null,
        isGiven,
      }
    }),
  )

  return { board, solution }
}

/**
 * Returns all digits (1..9) that currently have all 9 conflict-free placements
 * on the Sudoku board.
 */
export function computeCompletedNumbers(board: SudokuBoard): number[] {
  const positionsByDigit = new Map<number, { row: number; col: number }[]>()

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = board[r][c].value
      if (val !== null) {
        const list = positionsByDigit.get(val)
        if (list) {
          list.push({ row: r, col: c })
        } else {
          positionsByDigit.set(val, [{ row: r, col: c }])
        }
      }
    }
  }

  const completed: number[] = []
  for (let digit = 1; digit <= 9; digit++) {
    const placements = positionsByDigit.get(digit)
    if (!placements || placements.length !== GRID_SIZE) {
      continue
    }

    const typedDigit = digit as Exclude<CellValue, null>
    const allValid = placements.every((pos) => isValidMove(board, pos, typedDigit))
    if (allValid) {
      completed.push(digit)
    }
  }

  return completed
}
