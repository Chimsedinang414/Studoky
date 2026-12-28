import { describe, expect, it } from 'vitest'
import { generateSudokuPuzzle } from '../game/sudoku/puzzleGenerator'
import type { CellValue } from '../game/sudoku/types'
import { useSudokuStore } from './useSudokuStore'

describe('useSudokuStore — full board solve & victory transition', () => {
  it('should transition to isWon=true, complete all 9 digits, and stop timer after solving every empty cell', () => {
    const { board, solution } = generateSudokuPuzzle('easy')

    useSudokuStore.setState({
      board: board.map((row) => row.map((cell) => ({ ...cell }))),
      difficulty: 'easy',
      gameMode: 'classic',
      elapsedSeconds: 12,
      timeLimitSeconds: null,
      mistakesCount: 0,
      maxMistakes: null,
      completedNumbers: [],
      selectedCell: null,
      isWon: false,
      isLost: false,
      lossReason: null,
      firingTarget: null,
      errorMsg: null,
    })

    // Fill every empty cell with the exact solution digit
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c].isGiven) continue
        useSudokuStore.getState().selectCell({ row: r, col: c })
        useSudokuStore.getState().placeNumber(solution[r][c] as CellValue)
      }
    }

    const finalState = useSudokuStore.getState()
    expect(finalState.isWon).toBe(true)
    expect(finalState.isLost).toBe(false)
    expect(finalState.completedNumbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])

    // Timer must freeze after winning
    const frozenTime = finalState.elapsedSeconds
    useSudokuStore.getState().tickTimer()
    expect(useSudokuStore.getState().elapsedSeconds).toBe(frozenTime)
  })

  it('should automatically close ammo wheel when firing at any cell', () => {
    useSudokuStore.getState().initBoard('easy', 'classic')
    useSudokuStore.getState().setAmmoWheelOpen(true)
    expect(useSudokuStore.getState().isAmmoWheelOpen).toBe(true)

    useSudokuStore.getState().fire({ row: 0, col: 0 })
    expect(useSudokuStore.getState().isAmmoWheelOpen).toBe(false)
  })
})
