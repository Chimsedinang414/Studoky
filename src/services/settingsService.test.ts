import { beforeEach, describe, expect, it } from 'vitest'
import {
  getGraphicsPresetPatch,
  loadGameSettings,
  saveGameSettings,
  SETTINGS_STORAGE_KEY,
} from './settingsService'
import { DEFAULT_GAME_SETTINGS } from '../types/gameFlow'
import { useSudokuStore } from '../store/useSudokuStore'

function createMockStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('settingsService & GameMode rules', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: createMockStorage() },
      configurable: true,
      writable: true,
    })
  })

  it('should return defaults when storage is empty', () => {
    const loaded = loadGameSettings()
    expect(loaded).toEqual(DEFAULT_GAME_SETTINGS)
  })

  it('should persist and restore custom settings cleanly', () => {
    const custom = {
      ...DEFAULT_GAME_SETTINGS,
      renderStyle: 'diorama3d' as const,
      graphicsQuality: 'low' as const,
      enablePostProcessing: false,
      bgmEnabled: false,
      bgmVolume: 0.25,
      ambienceEnabled: true,
      ambienceVolume: 0.6,
      sfxVolume: 0.35,
    }
    saveGameSettings(custom)
    expect(loadGameSettings()).toEqual(custom)
  })

  it('should backfill new audio channel defaults for legacy stored settings', () => {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ sfxEnabled: false, sfxVolume: 0.4 }),
    )
    const loaded = loadGameSettings()
    expect(loaded.sfxEnabled).toBe(false)
    expect(loaded.sfxVolume).toBe(0.4)
    expect(loaded.bgmEnabled).toBe(DEFAULT_GAME_SETTINGS.bgmEnabled)
    expect(loaded.bgmVolume).toBe(DEFAULT_GAME_SETTINGS.bgmVolume)
    expect(loaded.ambienceEnabled).toBe(DEFAULT_GAME_SETTINGS.ambienceEnabled)
    expect(loaded.ambienceVolume).toBe(DEFAULT_GAME_SETTINGS.ambienceVolume)
  })

  it('should clamp all 3 audio channel volumes independently', () => {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ bgmVolume: -0.5, ambienceVolume: 4.2, sfxVolume: Number.NaN }),
    )
    const loaded = loadGameSettings()
    expect(loaded.bgmVolume).toBe(0)
    expect(loaded.ambienceVolume).toBe(1)
    expect(loaded.sfxVolume).toBe(DEFAULT_GAME_SETTINGS.sfxVolume)
  })

  it('should default to illustrated25d and fallback when renderStyle is invalid', () => {
    expect(DEFAULT_GAME_SETTINGS.renderStyle).toBe('illustrated25d')
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ renderStyle: 'unknown_mode' }),
    )
    expect(loadGameSettings().renderStyle).toBe('illustrated25d')
  })

  it('should clamp invalid volume and ignore corrupted JSON gracefully', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, '{broken json')
    expect(loadGameSettings()).toEqual(DEFAULT_GAME_SETTINGS)

    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ sfxVolume: 99, graphicsQuality: 'ultra' }),
    )
    const loaded = loadGameSettings()
    expect(loaded.sfxVolume).toBe(1)
    expect(loaded.graphicsQuality).toBe('high')
  })

  it('should provide consistent graphics quality preset patches', () => {
    expect(getGraphicsPresetPatch('low')).toEqual({
      graphicsQuality: 'low',
      enablePostProcessing: false,
      enableWeatherParticles: false,
      enableSoftShadows: false,
    })
    expect(getGraphicsPresetPatch('medium').enableSoftShadows).toBe(false)
    expect(getGraphicsPresetPatch('high').enableSoftShadows).toBe(true)
  })

  it('should enforce time_attack countdown defeat when time expires', () => {
    useSudokuStore.getState().initBoard('hard', 'time_attack')
    const state = useSudokuStore.getState()
    expect(state.timeLimitSeconds).toBe(300)
    expect(state.isLost).toBe(false)

    for (let i = 0; i < 300; i++) {
      useSudokuStore.getState().tickTimer()
    }
    const ended = useSudokuStore.getState()
    expect(ended.isLost).toBe(true)
    expect(ended.lossReason).toBe('timeout')
  })

  it('should enforce survival 3-hearts limit on 3 invalid moves', () => {
    useSudokuStore.getState().initBoard('easy', 'survival')
    const { board } = useSudokuStore.getState()

    // Find an empty cell and a conflicting number already in its row
    let targetPos: { row: number; col: number } | null = null
    let conflictingNum: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | null = null

    for (let r = 0; r < 9 && !targetPos; r++) {
      const existing = board[r].find((c) => c.value !== null)?.value ?? null
      const emptyCol = board[r].findIndex((c) => !c.isGiven && c.value === null)
      if (existing !== null && emptyCol !== -1) {
        targetPos = { row: r, col: emptyCol }
        conflictingNum = existing
      }
    }

    expect(targetPos).not.toBeNull()
    expect(conflictingNum).not.toBeNull()

    useSudokuStore.getState().selectNumber(conflictingNum)
    useSudokuStore.getState().fire(targetPos!)
    useSudokuStore.getState().fire(targetPos!)
    expect(useSudokuStore.getState().isLost).toBe(false)

    useSudokuStore.getState().fire(targetPos!)
    expect(useSudokuStore.getState().isLost).toBe(true)
    expect(useSudokuStore.getState().lossReason).toBe('mistakes')
  })
})
