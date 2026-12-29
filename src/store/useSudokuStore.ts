/**
 * Zustand store for Sudoku board state.
 *
 * Manages the active multi-difficulty puzzle board, game mode rules
 * (Classic / Survival 3-Hearts / Time Attack countdown), selected cell,
 * cannon ammo orb selection, timer, mistakes counter, completed digits,
 * win/loss states, and Web Audio SFX triggers.
 */

import { create } from 'zustand'
import {
  computeCompletedNumbers,
  generateSudokuPuzzle,
} from '../game/sudoku/puzzleGenerator'
import { isBoardComplete, isValidMove } from '../game/sudoku/sudokuValidator'
import type { CellPosition, CellValue, SudokuBoard } from '../game/sudoku/types'
import { getCachedSettings } from '../services/settingsService'
import {
  playCannonFireEffect,
  playSoundEffect,
  type SoundEffectOptions,
  type SoundEffectType,
} from '../services/soundService'
import {
  SURVIVAL_MAX_MISTAKES,
  TIME_ATTACK_SECONDS_BY_DIFFICULTY,
  type Difficulty,
  type GameMode,
} from '../types/gameFlow'

const DEFAULT_DIFFICULTY: Difficulty = 'medium'
const DEFAULT_GAME_MODE: GameMode = 'classic'

const ERROR_GIVEN_FIRE = 'Không thể bắn vào ô đề bài có sẵn!'
const ERROR_GIVEN_OVERWRITE = 'Không thể ghi đè lên ô đề bài có sẵn!'
const ERROR_CONFLICT_MOVE = 'Nước đi trùng số trên hàng, cột hoặc vùng 3×3!'

export type LossReason = 'mistakes' | 'timeout' | null

function isDifficulty(value: unknown): value is Difficulty {
  return value === 'easy' || value === 'medium' || value === 'hard'
}

function isGameMode(value: unknown): value is GameMode {
  return value === 'classic' || value === 'survival' || value === 'time_attack'
}

function triggerSfx(effect: SoundEffectType, options?: SoundEffectOptions): void {
  const { sfxEnabled, sfxVolume } = getCachedSettings()
  playSoundEffect(effect, sfxEnabled, sfxVolume, options)
}

function computeModeLimits(difficulty: Difficulty, gameMode: GameMode) {
  return {
    maxMistakes: gameMode === 'survival' ? SURVIVAL_MAX_MISTAKES : null,
    timeLimitSeconds:
      gameMode === 'time_attack' ? TIME_ATTACK_SECONDS_BY_DIFFICULTY[difficulty] : null,
  }
}

export interface SudokuState {
  board: SudokuBoard
  selectedCell: CellPosition | null
  selectedNumber: CellValue
  isAmmoWheelOpen: boolean
  isWon: boolean
  isLost: boolean
  lossReason: LossReason
  errorMsg: string | null
  firingTarget: CellPosition | null
  hoveredCell: CellPosition | null
  difficulty: Difficulty
  gameMode: GameMode
  elapsedSeconds: number
  timeLimitSeconds: number | null
  mistakesCount: number
  maxMistakes: number | null
  comboStreak: number
  completedNumbers: number[]

  selectCell: (position: CellPosition | null) => void
  hoverCell: (position: CellPosition | null) => void
  selectNumber: (value: CellValue) => void
  toggleAmmoWheel: () => void
  setAmmoWheelOpen: (isOpen: boolean) => void
  fire: (position: CellPosition) => void
  placeNumber: (value: CellValue) => void
  clearError: () => void
  clearFiringTarget: () => void
  tickTimer: () => void
  initBoard: (difficulty?: Difficulty, gameMode?: GameMode) => void
}

const initialPuzzle = generateSudokuPuzzle(DEFAULT_DIFFICULTY)
const initialLimits = computeModeLimits(DEFAULT_DIFFICULTY, DEFAULT_GAME_MODE)

export const useSudokuStore = create<SudokuState>((set, get) => ({
  board: initialPuzzle.board,
  selectedCell: null,
  selectedNumber: 1 as CellValue,
  isAmmoWheelOpen: false,
  isWon: false,
  isLost: false,
  lossReason: null,
  errorMsg: null,
  firingTarget: null,
  hoveredCell: null,
  difficulty: DEFAULT_DIFFICULTY,
  gameMode: DEFAULT_GAME_MODE,
  elapsedSeconds: 0,
  timeLimitSeconds: initialLimits.timeLimitSeconds,
  mistakesCount: 0,
  maxMistakes: initialLimits.maxMistakes,
  comboStreak: 0,
  completedNumbers: computeCompletedNumbers(initialPuzzle.board),

  selectCell: (position) =>
    set((state) => {
      if (
        state.selectedCell &&
        position &&
        state.selectedCell.row === position.row &&
        state.selectedCell.col === position.col
      ) {
        return { selectedCell: null, errorMsg: null }
      }
      if (position) {
        const target = state.board[position.row]?.[position.col]
        if (target && !target.isGiven && target.value === null) {
          triggerSfx('cannonLock', { gainScale: 0.85 })
        }
      }
      return { selectedCell: position, errorMsg: null }
    }),

  hoverCell: (position) => set({ hoveredCell: position }),

  selectNumber: (value) => {
    if (value !== null) {
      triggerSfx('select')
      set({ selectedNumber: value, errorMsg: null })
    }
  },

  toggleAmmoWheel: () =>
    set((state) => {
      const nextOpen = !state.isAmmoWheelOpen
      triggerSfx(nextOpen ? 'cannonMoveShift' : 'uiClick')
      return { isAmmoWheelOpen: nextOpen }
    }),
  setAmmoWheelOpen: (isOpen) => set({ isAmmoWheelOpen: isOpen }),

  clearError: () => set({ errorMsg: null }),

  fire: (position) => {
    const { board, selectedNumber, isWon, isLost, maxMistakes } = get()
    if (isWon || isLost) {
      set({ isAmmoWheelOpen: false })
      return
    }

    const cell = board[position.row][position.col]
    if (cell.isGiven) {
      triggerSfx('error')
      set({ errorMsg: ERROR_GIVEN_FIRE, isAmmoWheelOpen: false })
      return
    }

    if (selectedNumber !== null && !isValidMove(board, position, selectedNumber)) {
      set((state) => {
        const nextMistakes = state.mistakesCount + 1
        const defeated = maxMistakes !== null && nextMistakes >= maxMistakes
        triggerSfx(defeated ? 'defeat' : 'error')
        return {
          errorMsg: defeated
            ? 'Hết 3 tim sinh tồn! Hòn đảo đã sụp đổ.'
            : ERROR_CONFLICT_MOVE,
          mistakesCount: nextMistakes,
          comboStreak: 0,
          isLost: defeated,
          lossReason: defeated ? 'mistakes' : state.lossReason,
          isAmmoWheelOpen: false,
        }
      })
      return
    }

    const { sfxEnabled, sfxVolume } = getCachedSettings()
    playCannonFireEffect(sfxEnabled, sfxVolume)
    set({
      firingTarget: position,
      selectedCell: position,
      errorMsg: null,
      isAmmoWheelOpen: false,
    })
  },

  clearFiringTarget: () => set({ firingTarget: null }),

  placeNumber: (value) => {
    const { board, selectedCell, isWon, isLost, maxMistakes } = get()
    if (isWon || isLost || !selectedCell) return

    const cell = board[selectedCell.row][selectedCell.col]
    if (cell.isGiven) {
      triggerSfx('error')
      set({ errorMsg: ERROR_GIVEN_OVERWRITE })
      return
    }

    if (value !== null && !isValidMove(board, selectedCell, value)) {
      set((state) => {
        const nextMistakes = state.mistakesCount + 1
        const defeated = maxMistakes !== null && nextMistakes >= maxMistakes
        triggerSfx(defeated ? 'defeat' : 'error')
        return {
          errorMsg: defeated
            ? 'Hết 3 tim sinh tồn! Hòn đảo đã sụp đổ.'
            : ERROR_CONFLICT_MOVE,
          mistakesCount: nextMistakes,
          comboStreak: 0,
          isLost: defeated,
          lossReason: defeated ? 'mistakes' : state.lossReason,
        }
      })
      return
    }

    set((state) => {
      const prevValue = state.board[selectedCell.row][selectedCell.col].value
      const newBoard = state.board.map((row) => [...row])
      newBoard[selectedCell.row][selectedCell.col] = {
        ...newBoard[selectedCell.row][selectedCell.col],
        value,
      }

      const won = isBoardComplete(newBoard)
      const completedNumbers = computeCompletedNumbers(newBoard)
      const justCompletedDigit =
        value !== null && completedNumbers.length > state.completedNumbers.length
      const nextCombo = value !== null ? state.comboStreak + 1 : state.comboStreak

      if (won) {
        triggerSfx('victory')
        triggerSfx('islandAscend')
      } else if (value === null) {
        if (prevValue !== null) {
          triggerSfx('erase')
        }
      } else if (justCompletedDigit) {
        triggerSfx('digitComplete')
      } else {
        triggerSfx('impact', { combo: nextCombo })
      }

      return {
        board: newBoard,
        isWon: won,
        comboStreak: nextCombo,
        completedNumbers,
        errorMsg: null,
        firingTarget: null,
        isAmmoWheelOpen: false,
      }
    })
  },

  tickTimer: () =>
    set((state) => {
      if (state.isWon || state.isLost) return state
      const nextElapsed = state.elapsedSeconds + 1
      if (state.timeLimitSeconds !== null && nextElapsed >= state.timeLimitSeconds) {
        triggerSfx('defeat')
        return {
          elapsedSeconds: state.timeLimitSeconds,
          isLost: true,
          lossReason: 'timeout',
          errorMsg: 'Hết thời gian đếm ngược!',
        }
      }
      if (state.timeLimitSeconds !== null) {
        const remaining = state.timeLimitSeconds - nextElapsed
        if (remaining > 0 && remaining <= 10) {
          triggerSfx('countdownTick')
        }
      }
      return { elapsedSeconds: nextElapsed }
    }),

  initBoard: (difficulty, gameMode) => {
    const nextDifficulty = isDifficulty(difficulty) ? difficulty : get().difficulty
    const nextMode = isGameMode(gameMode) ? gameMode : get().gameMode
    const freshPuzzle = generateSudokuPuzzle(nextDifficulty)
    const limits = computeModeLimits(nextDifficulty, nextMode)

    set({
      board: freshPuzzle.board,
      difficulty: nextDifficulty,
      gameMode: nextMode,
      elapsedSeconds: 0,
      timeLimitSeconds: limits.timeLimitSeconds,
      mistakesCount: 0,
      maxMistakes: limits.maxMistakes,
      comboStreak: 0,
      completedNumbers: computeCompletedNumbers(freshPuzzle.board),
      selectedCell: null,
      isAmmoWheelOpen: false,
      isWon: false,
      isLost: false,
      lossReason: null,
      firingTarget: null,
      errorMsg: null,
    })
  },
}))
