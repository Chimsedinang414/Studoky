/**
 * Local authentication and player profile persistence service for Studoku.
 *
 * Persists registered users under `studoku_users_v1` and active session under
 * `studoku_session_v1` in `localStorage` (with a safe in-memory fallback when
 * running in headless Node test environments without `localStorage`).
 * Passwords are salted and hashed with SHA-256 (Web Crypto API with pure-TS
 * FIPS 180-4 SHA-256 fallback); raw passwords are never stored.
 */

import type { AvatarId, Difficulty, UserProfile, UserStats } from '../types/gameFlow'

export const USERS_STORAGE_KEY = 'studoku_users_v1'
export const SESSION_STORAGE_KEY = 'studoku_session_v1'

const MIN_USERNAME_LENGTH = 3
const MAX_USERNAME_LENGTH = 20
const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/

const MIN_DISPLAY_NAME_LENGTH = 2
const MAX_DISPLAY_NAME_LENGTH = 24
const MIN_PASSWORD_LENGTH = 4

const DEFAULT_GUEST_DISPLAY_NAME = 'Lữ Khách Cổ Ngữ'
const DEFAULT_GUEST_AVATAR: AvatarId = 'yeti'

export interface RegisterUserInput {
  username: string
  displayName: string
  password: string
  avatarId: AvatarId
}

export type AuthResult =
  | { ok: true; user: UserProfile }
  | { ok: false; error: string }

interface StoredUserRecord {
  profile: UserProfile
  passwordHash: string
  passwordSalt: string
}

interface StoredSessionRecord {
  userId: string
  isGuest: boolean
  guestProfile?: UserProfile
}

interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const memoryMap = new Map<string, string>()

const fallbackMemoryStorage: KeyValueStorage = {
  getItem: (key) => memoryMap.get(key) ?? null,
  setItem: (key, value) => {
    memoryMap.set(key, value)
  },
  removeItem: (key) => {
    memoryMap.delete(key)
  },
}

function getStorage(): KeyValueStorage {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      const candidate = globalThis.localStorage
      if (
        candidate &&
        typeof candidate.getItem === 'function' &&
        typeof candidate.setItem === 'function' &&
        typeof candidate.removeItem === 'function'
      ) {
        return candidate
      }
    }
  } catch {
    // Node 22+ may throw SecurityError when accessing globalThis.localStorage without --localstorage-file
  }
  return fallbackMemoryStorage
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

function rotateRight32(value: number, shift: number): number {
  return (value >>> shift) | (value << (32 - shift))
}

/**
 * Pure TypeScript FIPS 180-4 SHA-256 implementation used when Web Crypto
 * (`crypto.subtle.digest`) is unavailable in restricted/test environments.
 */
export function sha256PureTs(bytes: Uint8Array): string {
  const bitLength = bytes.length * 8
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLength)
  padded.set(bytes)
  padded[bytes.length] = 0x80

  const view = new DataView(padded.buffer)
  const highBits = Math.floor(bitLength / 0x100000000)
  const lowBits = bitLength >>> 0
  view.setUint32(paddedLength - 8, highBits, false)
  view.setUint32(paddedLength - 4, lowBits, false)

  let h0 = 0x6a09e667
  let h1 = 0xbb67ae85
  let h2 = 0x3c6ef372
  let h3 = 0xa54ff53a
  let h4 = 0x510e527f
  let h5 = 0x9b05688c
  let h6 = 0x1f83d9ab
  let h7 = 0x5be0cd19

  const w = new Int32Array(64)

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getInt32(offset + i * 4, false)
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotateRight32(w[i - 15], 7) ^ rotateRight32(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotateRight32(w[i - 2], 17) ^ rotateRight32(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }

    let a = h0
    let b = h1
    let c = h2
    let d = h3
    let e = h4
    let f = h5
    let g = h6
    let h = h7

    for (let i = 0; i < 64; i++) {
      const bigS1 = rotateRight32(e, 6) ^ rotateRight32(e, 11) ^ rotateRight32(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + bigS1 + ch + SHA256_K[i] + w[i]) | 0
      const bigS0 = rotateRight32(a, 2) ^ rotateRight32(a, 13) ^ rotateRight32(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (bigS0 + maj) | 0

      h = g
      g = f
      f = e
      e = (d + temp1) | 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) | 0
    }

    h0 = (h0 + a) | 0
    h1 = (h1 + b) | 0
    h2 = (h2 + c) | 0
    h3 = (h3 + d) | 0
    h4 = (h4 + e) | 0
    h5 = (h5 + f) | 0
    h6 = (h6 + g) | 0
    h7 = (h7 + h) | 0
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((word) => (word >>> 0).toString(16).padStart(8, '0'))
    .join('')
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = ''
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0')
  }
  return hex
}

/**
 * Hashes a password with a per-user salt using Web Crypto SHA-256,
 * falling back to pure-TS SHA-256 if `crypto.subtle` is unavailable.
 */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const payload = new TextEncoder().encode(`studoku_v1:${salt}:${password}`)

  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    globalThis.crypto.subtle &&
    typeof globalThis.crypto.subtle.digest === 'function'
  ) {
    try {
      const digestBuffer = await globalThis.crypto.subtle.digest('SHA-256', payload)
      return bytesToHex(new Uint8Array(digestBuffer))
    } catch {
      return sha256PureTs(payload)
    }
  }

  return sha256PureTs(payload)
}

function generateRandomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount)
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    globalThis.crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < byteCount; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  return bytesToHex(bytes)
}

function createInitialStats(): UserStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    bestTimeSeconds: {
      easy: null,
      medium: null,
      hard: null,
    },
  }
}

function cloneUserProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    stats: {
      gamesPlayed: profile.stats.gamesPlayed,
      gamesWon: profile.stats.gamesWon,
      bestTimeSeconds: {
        easy: profile.stats.bestTimeSeconds.easy,
        medium: profile.stats.bestTimeSeconds.medium,
        hard: profile.stats.bestTimeSeconds.hard,
      },
    },
  }
}

function readStoredUsers(): StoredUserRecord[] {
  const raw = getStorage().getItem(USERS_STORAGE_KEY)
  if (!raw) return []

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is StoredUserRecord =>
        typeof item === 'object' &&
        item !== null &&
        'profile' in item &&
        'passwordHash' in item &&
        'passwordSalt' in item &&
        typeof (item as StoredUserRecord).passwordHash === 'string' &&
        typeof (item as StoredUserRecord).passwordSalt === 'string',
    )
  } catch {
    return []
  }
}

function writeStoredUsers(records: StoredUserRecord[]): void {
  getStorage().setItem(USERS_STORAGE_KEY, JSON.stringify(records))
}

function readStoredSession(): StoredSessionRecord | null {
  const raw = getStorage().getItem(SESSION_STORAGE_KEY)
  if (!raw) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'userId' in parsed &&
      typeof (parsed as StoredSessionRecord).userId === 'string' &&
      'isGuest' in parsed &&
      typeof (parsed as StoredSessionRecord).isGuest === 'boolean'
    ) {
      return parsed as StoredSessionRecord
    }
    return null
  } catch {
    return null
  }
}

function writeStoredSession(session: StoredSessionRecord): void {
  getStorage().setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
}

function validateRegistrationInput(input: RegisterUserInput): string | null {
  const trimmedUsername = input.username.trim()
  if (!trimmedUsername) {
    return 'Vui lòng nhập tên tài khoản.'
  }
  if (
    trimmedUsername.length < MIN_USERNAME_LENGTH ||
    trimmedUsername.length > MAX_USERNAME_LENGTH
  ) {
    return `Tên tài khoản phải từ ${MIN_USERNAME_LENGTH} đến ${MAX_USERNAME_LENGTH} ký tự.`
  }
  if (!USERNAME_PATTERN.test(trimmedUsername)) {
    return 'Tên tài khoản chỉ được chứa chữ cái không dấu, chữ số và dấu gạch dưới (_).'
  }

  const trimmedDisplayName = input.displayName.trim()
  if (!trimmedDisplayName) {
    return 'Vui lòng nhập tên hiển thị.'
  }
  if (
    trimmedDisplayName.length < MIN_DISPLAY_NAME_LENGTH ||
    trimmedDisplayName.length > MAX_DISPLAY_NAME_LENGTH
  ) {
    return `Tên hiển thị phải từ ${MIN_DISPLAY_NAME_LENGTH} đến ${MAX_DISPLAY_NAME_LENGTH} ký tự.`
  }

  if (!input.password || input.password.length < MIN_PASSWORD_LENGTH) {
    return `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`
  }

  return null
}

function computeUpdatedStats(
  currentStats: UserStats,
  difficulty: Difficulty,
  won: boolean,
  elapsedSeconds: number,
): UserStats {
  const normalizedSeconds = Math.max(0, Math.floor(elapsedSeconds))
  const currentBest = currentStats.bestTimeSeconds[difficulty]
  const nextBest = won
    ? currentBest === null
      ? normalizedSeconds
      : Math.min(currentBest, normalizedSeconds)
    : currentBest

  return {
    gamesPlayed: currentStats.gamesPlayed + 1,
    gamesWon: won ? currentStats.gamesWon + 1 : currentStats.gamesWon,
    bestTimeSeconds: {
      ...currentStats.bestTimeSeconds,
      [difficulty]: nextBest,
    },
  }
}

/**
 * Registers a new user account, hashes their password with SHA-256,
 * persists the user record, and starts an authenticated session.
 */
export async function registerUser(input: RegisterUserInput): Promise<AuthResult> {
  const validationError = validateRegistrationInput(input)
  if (validationError) {
    return { ok: false, error: validationError }
  }

  const trimmedUsername = input.username.trim()
  const trimmedDisplayName = input.displayName.trim()
  const normalizedUsername = trimmedUsername.toLowerCase()

  const users = readStoredUsers()
  const hasDuplicate = users.some(
    (record) => record.profile.username.toLowerCase() === normalizedUsername,
  )
  if (hasDuplicate) {
    return {
      ok: false,
      error: 'Tên tài khoản này đã được sử dụng. Vui lòng chọn tên tài khoản khác.',
    }
  }

  const passwordSalt = generateRandomHex(16)
  const passwordHash = await hashPassword(input.password, passwordSalt)

  const profile: UserProfile = {
    id: `user_${generateRandomHex(8)}`,
    username: trimmedUsername,
    displayName: trimmedDisplayName,
    avatarId: input.avatarId,
    isGuest: false,
    stats: createInitialStats(),
    createdAt: new Date().toISOString(),
  }

  users.push({
    profile,
    passwordHash,
    passwordSalt,
  })
  writeStoredUsers(users)
  writeStoredSession({ userId: profile.id, isGuest: false })

  return { ok: true, user: cloneUserProfile(profile) }
}

/**
 * Authenticates an existing user by username and password.
 */
export async function loginUser(username: string, password: string): Promise<AuthResult> {
  const trimmedUsername = username.trim()
  if (!trimmedUsername) {
    return { ok: false, error: 'Vui lòng nhập tên tài khoản.' }
  }
  if (!password) {
    return { ok: false, error: 'Vui lòng nhập mật khẩu.' }
  }

  const normalizedUsername = trimmedUsername.toLowerCase()
  const users = readStoredUsers()
  const matchedRecord = users.find(
    (record) => record.profile.username.toLowerCase() === normalizedUsername,
  )

  if (!matchedRecord) {
    return { ok: false, error: 'Tên tài khoản hoặc mật khẩu không chính xác.' }
  }

  const candidateHash = await hashPassword(password, matchedRecord.passwordSalt)
  if (candidateHash !== matchedRecord.passwordHash) {
    return { ok: false, error: 'Tên tài khoản hoặc mật khẩu không chính xác.' }
  }

  writeStoredSession({ userId: matchedRecord.profile.id, isGuest: false })
  return { ok: true, user: cloneUserProfile(matchedRecord.profile) }
}

/**
 * Creates and persists an active guest player session for instant 1-click play.
 */
export function loginGuestUser(displayName?: string, avatarId?: AvatarId): UserProfile {
  const trimmedName = displayName?.trim() ?? ''
  const resolvedDisplayName =
    trimmedName.length >= MIN_DISPLAY_NAME_LENGTH
      ? trimmedName.slice(0, MAX_DISPLAY_NAME_LENGTH)
      : DEFAULT_GUEST_DISPLAY_NAME

  const shortToken = generateRandomHex(4)
  const guestProfile: UserProfile = {
    id: `guest_${shortToken}`,
    username: `guest_${shortToken}`,
    displayName: resolvedDisplayName,
    avatarId: avatarId ?? DEFAULT_GUEST_AVATAR,
    isGuest: true,
    stats: createInitialStats(),
    createdAt: new Date().toISOString(),
  }

  writeStoredSession({
    userId: guestProfile.id,
    isGuest: true,
    guestProfile,
  })

  return cloneUserProfile(guestProfile)
}

/**
 * Clears the active user session from storage.
 */
export function logoutUser(): void {
  getStorage().removeItem(SESSION_STORAGE_KEY)
}

/**
 * Restores the currently signed-in user (registered or guest) from active session storage.
 */
export function getSessionUser(): UserProfile | null {
  const session = readStoredSession()
  if (!session) return null

  if (session.isGuest) {
    return session.guestProfile ? cloneUserProfile(session.guestProfile) : null
  }

  const users = readStoredUsers()
  const matchedRecord = users.find((record) => record.profile.id === session.userId)
  return matchedRecord ? cloneUserProfile(matchedRecord.profile) : null
}

/**
 * Records a completed match result (win/loss and elapsed time) for the given user ID
 * and persists updated player statistics.
 */
export function recordUserGameResult(
  userId: string,
  difficulty: Difficulty,
  won: boolean,
  elapsedSeconds: number,
): UserProfile | null {
  if (!userId) return null

  const users = readStoredUsers()
  const recordIndex = users.findIndex((record) => record.profile.id === userId)

  if (recordIndex !== -1) {
    const existing = users[recordIndex]
    const updatedProfile: UserProfile = {
      ...existing.profile,
      stats: computeUpdatedStats(existing.profile.stats, difficulty, won, elapsedSeconds),
    }
    users[recordIndex] = {
      ...existing,
      profile: updatedProfile,
    }
    writeStoredUsers(users)
    return cloneUserProfile(updatedProfile)
  }

  const session = readStoredSession()
  if (session?.isGuest && session.guestProfile && session.guestProfile.id === userId) {
    const updatedGuest: UserProfile = {
      ...session.guestProfile,
      stats: computeUpdatedStats(session.guestProfile.stats, difficulty, won, elapsedSeconds),
    }
    writeStoredSession({
      ...session,
      guestProfile: updatedGuest,
    })
    return cloneUserProfile(updatedGuest)
  }

  return null
}
