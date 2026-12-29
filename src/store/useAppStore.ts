/**
 * Application-level Zustand store managing screen flow (`auth` → `lobby` → `game`),
 * authenticated/guest user profile, seasonal map selection, game mode, puzzle difficulty,
 * 3D camera projection mode, persisted system settings, and the PvZ-style Trophy Stamp Vault.
 */

import { create } from 'zustand'
import {
  getSessionUser,
  loginGuestUser,
  loginUser,
  logoutUser,
  recordUserGameResult,
  registerUser,
  type RegisterUserInput,
} from '../services/authService'
import {
  claimVictoryReward,
  evaluateVictoryReward,
  loadUserCollection,
} from '../services/collectionService'
import {
  getGraphicsPresetPatch,
  loadGameSettings,
  saveGameSettings,
} from '../services/settingsService'
import { playSoundEffect } from '../services/soundService'
import type { CollectedStamp, PendingVictoryReward } from '../types/collection'
import {
  DEFAULT_GAME_SETTINGS,
  type AppScreen,
  type AvatarId,
  type CameraMode,
  type Difficulty,
  type GameMode,
  type GameSettings,
  type GraphicsQuality,
  type MapId,
  type UserProfile,
} from '../types/gameFlow'
import { useSudokuStore } from './useSudokuStore'

const DEFAULT_MAP: MapId = 'vietnam'
const DEFAULT_DIFFICULTY: Difficulty = 'medium'
const DEFAULT_MODE: GameMode = 'classic'
const DEFAULT_CAMERA_MODE: CameraMode = 'isometric'

export interface AppState {
  screen: AppScreen
  currentUser: UserProfile | null
  selectedMap: MapId
  selectedDifficulty: Difficulty
  selectedMode: GameMode
  cameraMode: CameraMode
  settings: GameSettings
  isSettingsOpen: boolean
  isVaultOpen: boolean
  collectedStamps: CollectedStamp[]
  pendingReward: PendingVictoryReward | null
  lastClaimedReward: PendingVictoryReward | null
  authError: string | null

  login: (username: string, password: string) => Promise<boolean>
  register: (input: RegisterUserInput) => Promise<boolean>
  loginAsGuest: (displayName?: string, avatarId?: AvatarId) => void
  logout: () => void
  clearAuthError: () => void
  selectMap: (mapId: MapId) => void
  selectDifficulty: (difficulty: Difficulty) => void
  selectMode: (mode: GameMode) => void
  setCameraMode: (mode: CameraMode) => void
  toggleCameraMode: () => void
  updateSettings: (patch: Partial<GameSettings>) => void
  applyGraphicsQuality: (quality: GraphicsQuality) => void
  resetSettings: () => void
  setSettingsOpen: (isOpen: boolean) => void
  setVaultOpen: (isOpen: boolean) => void
  prepareVictoryReward: (mistakesCount: number, elapsedSeconds: number) => void
  claimPendingReward: () => void
  clearVictoryRewards: () => void
  startGame: () => void
  returnToLobby: () => void
  recordMatchResult: (won: boolean, elapsedSeconds: number) => void
}

const restoredSessionUser = getSessionUser()
const restoredSettings = loadGameSettings()
const restoredStamps = restoredSessionUser ? loadUserCollection(restoredSessionUser.id) : []

export const useAppStore = create<AppState>((set, get) => ({
  screen: restoredSessionUser ? 'lobby' : 'auth',
  currentUser: restoredSessionUser,
  selectedMap: DEFAULT_MAP,
  selectedDifficulty: DEFAULT_DIFFICULTY,
  selectedMode: DEFAULT_MODE,
  cameraMode: DEFAULT_CAMERA_MODE,
  settings: restoredSettings,
  isSettingsOpen: false,
  isVaultOpen: false,
  collectedStamps: restoredStamps,
  pendingReward: null,
  lastClaimedReward: null,
  authError: null,

  login: async (username, password) => {
    const result = await loginUser(username, password)
    if (result.ok) {
      const { settings } = get()
      playSoundEffect('uiOpen', settings.sfxEnabled, settings.sfxVolume)
      set({
        currentUser: result.user,
        collectedStamps: loadUserCollection(result.user.id),
        screen: 'lobby',
        authError: null,
      })
      return true
    }

    set({ authError: result.error })
    return false
  },

  register: async (input) => {
    const result = await registerUser(input)
    if (result.ok) {
      const { settings } = get()
      playSoundEffect('uiOpen', settings.sfxEnabled, settings.sfxVolume)
      set({
        currentUser: result.user,
        collectedStamps: loadUserCollection(result.user.id),
        screen: 'lobby',
        authError: null,
      })
      return true
    }

    set({ authError: result.error })
    return false
  },

  loginAsGuest: (displayName, avatarId) => {
    const { settings } = get()
    playSoundEffect('uiOpen', settings.sfxEnabled, settings.sfxVolume)
    const guestUser = loginGuestUser(displayName, avatarId)
    set({
      currentUser: guestUser,
      collectedStamps: loadUserCollection(guestUser.id),
      screen: 'lobby',
      authError: null,
    })
  },

  logout: () => {
    const { settings } = get()
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    logoutUser()
    set({
      currentUser: null,
      collectedStamps: [],
      pendingReward: null,
      lastClaimedReward: null,
      screen: 'auth',
      isSettingsOpen: false,
      isVaultOpen: false,
      authError: null,
    })
  },

  clearAuthError: () => set({ authError: null }),

  selectMap: (mapId) => {
    const { selectedMap, settings } = get()
    if (mapId !== selectedMap) {
      playSoundEffect('mapSwitch', settings.sfxEnabled, settings.sfxVolume)
    }
    set({ selectedMap: mapId })
  },

  selectDifficulty: (difficulty) => {
    const { selectedDifficulty, settings } = get()
    if (difficulty !== selectedDifficulty) {
      playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    }
    set({ selectedDifficulty: difficulty })
  },

  selectMode: (mode) => {
    const { selectedMode, settings } = get()
    if (mode !== selectedMode) {
      playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    }
    set({ selectedMode: mode })
  },

  setCameraMode: (mode) => {
    const { cameraMode, settings } = get()
    if (mode !== cameraMode) {
      playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    }
    set({ cameraMode: mode })
  },

  toggleCameraMode: () => {
    const { settings } = get()
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    set((state) => ({
      cameraMode: state.cameraMode === 'isometric' ? 'classic' : 'isometric',
    }))
  },

  updateSettings: (patch) =>
    set((state) => {
      const nextSettings: GameSettings = { ...state.settings, ...patch }
      saveGameSettings(nextSettings)
      return { settings: nextSettings }
    }),

  applyGraphicsQuality: (quality) => {
    const { settings } = get()
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    set((state) => {
      const nextSettings: GameSettings = {
        ...state.settings,
        ...getGraphicsPresetPatch(quality),
      }
      saveGameSettings(nextSettings)
      return { settings: nextSettings }
    })
  },

  resetSettings: () => {
    const defaults = { ...DEFAULT_GAME_SETTINGS }
    saveGameSettings(defaults)
    playSoundEffect('uiClick', defaults.sfxEnabled, defaults.sfxVolume)
    set({ settings: defaults })
  },

  setSettingsOpen: (isOpen) => {
    const { isSettingsOpen, settings } = get()
    if (isOpen && !isSettingsOpen) {
      playSoundEffect('uiOpen', settings.sfxEnabled, settings.sfxVolume)
    } else if (!isOpen && isSettingsOpen) {
      playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    }
    set({ isSettingsOpen: isOpen })
  },

  setVaultOpen: (isOpen) => {
    const { isVaultOpen, settings } = get()
    if (isOpen && !isVaultOpen) {
      playSoundEffect('uiOpen', settings.sfxEnabled, settings.sfxVolume)
    } else if (!isOpen && isVaultOpen) {
      playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    }
    set({ isVaultOpen: isOpen })
  },

  prepareVictoryReward: (mistakesCount, elapsedSeconds) => {
    const { currentUser, selectedMap, selectedDifficulty, selectedMode } = get()
    const userId = currentUser?.id ?? 'guest-fallback'
    const reward = evaluateVictoryReward({
      userId,
      mapId: selectedMap,
      difficulty: selectedDifficulty,
      gameMode: selectedMode,
      mistakesCount,
      elapsedSeconds,
    })
    set({ pendingReward: reward, lastClaimedReward: null })
  },

  claimPendingReward: () => {
    const { currentUser, pendingReward, settings } = get()
    if (!pendingReward) return
    const userId = currentUser?.id ?? 'guest-fallback'
    const { collection } = claimVictoryReward(userId, pendingReward)
    playSoundEffect('stampClaim', settings.sfxEnabled, settings.sfxVolume)
    set({
      collectedStamps: collection,
      pendingReward: null,
      lastClaimedReward: pendingReward,
    })
  },

  clearVictoryRewards: () => set({ pendingReward: null, lastClaimedReward: null }),

  startGame: () => {
    const { selectedDifficulty, selectedMode, settings } = get()
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    useSudokuStore.getState().initBoard(selectedDifficulty, selectedMode)
    set({
      screen: 'game',
      isSettingsOpen: false,
      isVaultOpen: false,
      pendingReward: null,
      lastClaimedReward: null,
    })
  },

  returnToLobby: () => {
    const { settings } = get()
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    set({
      screen: 'lobby',
      isSettingsOpen: false,
      isVaultOpen: false,
      pendingReward: null,
      lastClaimedReward: null,
    })
  },

  recordMatchResult: (won, elapsedSeconds) => {
    const { currentUser, selectedDifficulty } = get()
    if (!currentUser) return

    const updatedUser = recordUserGameResult(
      currentUser.id,
      selectedDifficulty,
      won,
      elapsedSeconds,
    )
    if (updatedUser) {
      set({ currentUser: updatedUser })
    }
  },
}))
