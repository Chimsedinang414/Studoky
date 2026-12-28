import { beforeEach, describe, expect, it } from 'vitest'
import { useAppStore } from '../store/useAppStore'
import { useSudokuStore } from '../store/useSudokuStore'
import {
  SESSION_STORAGE_KEY,
  USERS_STORAGE_KEY,
  getSessionUser,
  hashPassword,
  loginGuestUser,
  loginUser,
  logoutUser,
  recordUserGameResult,
  registerUser,
  sha256PureTs,
} from './authService'

function createMockLocalStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
}

describe('authService', () => {
  let mockStorage: Storage

  beforeEach(() => {
    mockStorage = createMockLocalStorage()
    Object.defineProperty(globalThis, 'localStorage', {
      value: mockStorage,
      configurable: true,
      writable: true,
    })
  })

  describe('registerUser', () => {
    it('should_register_user_and_hash_password_when_input_is_valid', async () => {
      const secretPassword = 'SuperSecretPassword!99'
      const result = await registerUser({
        username: 'dragon_slayer',
        displayName: 'Kỵ Sĩ Rồng Băng',
        password: secretPassword,
        avatarId: 'ice-dragon',
      })

      expect(result.ok).toBe(true)
      if (!result.ok) return

      expect(result.user.username).toBe('dragon_slayer')
      expect(result.user.displayName).toBe('Kỵ Sĩ Rồng Băng')
      expect(result.user.avatarId).toBe('ice-dragon')
      expect(result.user.isGuest).toBe(false)
      expect(result.user.stats.gamesPlayed).toBe(0)
      expect(result.user.stats.gamesWon).toBe(0)

      const rawStoredUsers = mockStorage.getItem(USERS_STORAGE_KEY)
      expect(rawStoredUsers).not.toBeNull()
      expect(rawStoredUsers).not.toContain(secretPassword)
    })

    it('should_reject_registration_when_username_already_exists', async () => {
      await registerUser({
        username: 'RunicHero',
        displayName: 'Anh Hùng Cổ Ngữ',
        password: 'password123',
        avatarId: 'forest-ram',
      })

      const duplicate = await registerUser({
        username: 'runichero',
        displayName: 'Bản Sao',
        password: 'password456',
        avatarId: 'yeti',
      })

      expect(duplicate.ok).toBe(false)
      if (!duplicate.ok) {
        expect(duplicate.error).toContain('đã được sử dụng')
      }
    })

    it('should_reject_registration_when_validation_constraints_fail', async () => {
      const badUsername = await registerUser({
        username: 'a!',
        displayName: 'Tên Hợp Lệ',
        password: 'abcd',
        avatarId: 'yeti',
      })
      expect(badUsername.ok).toBe(false)

      const badDisplayName = await registerUser({
        username: 'valid_user',
        displayName: 'A',
        password: 'abcd',
        avatarId: 'yeti',
      })
      expect(badDisplayName.ok).toBe(false)

      const shortPassword = await registerUser({
        username: 'valid_user',
        displayName: 'Tên Hợp Lệ',
        password: '123',
        avatarId: 'yeti',
      })
      expect(shortPassword.ok).toBe(false)
    })
  })

  describe('loginUser', () => {
    it('should_authenticate_user_when_credentials_match', async () => {
      await registerUser({
        username: 'winter_mage',
        displayName: 'Pháp Sư Tuyết',
        password: 'aurora2026',
        avatarId: 'yeti',
      })
      logoutUser()
      expect(getSessionUser()).toBeNull()

      const loginResult = await loginUser('winter_mage', 'aurora2026')
      expect(loginResult.ok).toBe(true)
      if (loginResult.ok) {
        expect(loginResult.user.displayName).toBe('Pháp Sư Tuyết')
      }
      expect(getSessionUser()?.username).toBe('winter_mage')
    })

    it('should_return_vietnamese_error_when_password_is_wrong_or_user_missing', async () => {
      await registerUser({
        username: 'amber_knight',
        displayName: 'Hiệp Sĩ Thu',
        password: 'correct_pw',
        avatarId: 'amber-dragon',
      })

      const wrongPw = await loginUser('amber_knight', 'wrong_pw')
      expect(wrongPw.ok).toBe(false)
      if (!wrongPw.ok) {
        expect(wrongPw.error).toContain('không chính xác')
      }

      const unknownUser = await loginUser('nobody_here', 'correct_pw')
      expect(unknownUser.ok).toBe(false)
    })
  })

  describe('guest login & session restore', () => {
    it('should_create_guest_session_and_restore_until_logout', () => {
      const guest = loginGuestUser()
      expect(guest.isGuest).toBe(true)
      expect(guest.displayName).toBe('Lữ Khách Cổ Ngữ')
      expect(mockStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull()

      const restored = getSessionUser()
      expect(restored).not.toBeNull()
      expect(restored?.id).toBe(guest.id)
      expect(restored?.isGuest).toBe(true)

      logoutUser()
      expect(getSessionUser()).toBeNull()
    })

    it('should_support_custom_display_name_and_avatar_for_guest', () => {
      const guest = loginGuestUser('Khách Phương Xa', 'amber-dragon')
      expect(guest.displayName).toBe('Khách Phương Xa')
      expect(guest.avatarId).toBe('amber-dragon')
    })
  })

  describe('recordUserGameResult', () => {
    it('should_update_games_played_wins_and_best_time_for_registered_user', async () => {
      const reg = await registerUser({
        username: 'stat_master',
        displayName: 'Cao Thủ Sudoku',
        password: 'pass1234',
        avatarId: 'forest-ram',
      })
      expect(reg.ok).toBe(true)
      if (!reg.ok) return

      const firstWin = recordUserGameResult(reg.user.id, 'medium', true, 185)
      expect(firstWin?.stats.gamesPlayed).toBe(1)
      expect(firstWin?.stats.gamesWon).toBe(1)
      expect(firstWin?.stats.bestTimeSeconds.medium).toBe(185)

      const fasterWin = recordUserGameResult(reg.user.id, 'medium', true, 140)
      expect(fasterWin?.stats.gamesPlayed).toBe(2)
      expect(fasterWin?.stats.gamesWon).toBe(2)
      expect(fasterWin?.stats.bestTimeSeconds.medium).toBe(140)

      const slowerWin = recordUserGameResult(reg.user.id, 'medium', true, 220)
      expect(slowerWin?.stats.bestTimeSeconds.medium).toBe(140)

      const lossResult = recordUserGameResult(reg.user.id, 'hard', false, 50)
      expect(lossResult?.stats.gamesPlayed).toBe(4)
      expect(lossResult?.stats.gamesWon).toBe(3)
      expect(lossResult?.stats.bestTimeSeconds.hard).toBeNull()

      expect(getSessionUser()?.stats.bestTimeSeconds.medium).toBe(140)
    })

    it('should_update_stats_for_active_guest_session', () => {
      const guest = loginGuestUser()
      const updated = recordUserGameResult(guest.id, 'easy', true, 95)
      expect(updated?.stats.gamesWon).toBe(1)
      expect(updated?.stats.bestTimeSeconds.easy).toBe(95)
      expect(getSessionUser()?.stats.bestTimeSeconds.easy).toBe(95)
    })
  })

  describe('pure-TS SHA-256 fallback parity', () => {
    it('should_match_standard_fips_180_4_sha256_digest', async () => {
      const abcDigest = sha256PureTs(new TextEncoder().encode('abc'))
      expect(abcDigest).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')

      const sampleHash = await hashPassword('secret', 'salt123')
      const pureHash = sha256PureTs(new TextEncoder().encode('studoku_v1:salt123:secret'))
      expect(sampleHash).toBe(pureHash)
    })
  })

  describe('useAppStore flow', () => {
    it('should_manage_auth_lobby_map_difficulty_camera_and_match_stats', async () => {
      useAppStore.getState().logout()
      expect(useAppStore.getState().screen).toBe('auth')
      expect(useAppStore.getState().currentUser).toBeNull()

      const ok = await useAppStore.getState().register({
        username: 'arena_champion',
        displayName: 'Quán Quân Đảo Bay',
        password: 'champion99',
        avatarId: 'ice-dragon',
      })
      expect(ok).toBe(true)
      expect(useAppStore.getState().screen).toBe('lobby')
      expect(useAppStore.getState().currentUser?.username).toBe('arena_champion')

      useAppStore.getState().selectMap('autumn')
      useAppStore.getState().selectDifficulty('hard')
      useAppStore.getState().toggleCameraMode()

      expect(useAppStore.getState().selectedMap).toBe('autumn')
      expect(useAppStore.getState().selectedDifficulty).toBe('hard')
      expect(useAppStore.getState().cameraMode).toBe('classic')

      useAppStore.getState().startGame()
      expect(useAppStore.getState().screen).toBe('game')
      expect(useSudokuStore.getState().difficulty).toBe('hard')

      useAppStore.getState().recordMatchResult(true, 210)
      expect(useAppStore.getState().currentUser?.stats.gamesWon).toBe(1)
      expect(useAppStore.getState().currentUser?.stats.bestTimeSeconds.hard).toBe(210)

      useAppStore.getState().returnToLobby()
      expect(useAppStore.getState().screen).toBe('lobby')
    })
  })
})
