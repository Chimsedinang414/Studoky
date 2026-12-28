/**
 * collectionService — Manages per-user PvZ-style Relic & Trophy Stamp collection
 * stored in localStorage.
 */

import {
  RELIC_BY_ID,
  RELIC_CATALOG,
  type CollectedStamp,
  type PendingVictoryReward,
  type RelicDefinition,
} from '../types/collection'
import type { Difficulty, GameMode, MapId } from '../types/gameFlow'

const COLLECTION_KEY_PREFIX = 'studoku_collection_v1_'

function storageKey(userId: string): string {
  return `${COLLECTION_KEY_PREFIX}${userId}`
}

export function loadUserCollection(userId: string): CollectedStamp[] {
  if (typeof window === 'undefined' || !window.localStorage) return []
  try {
    const raw = window.localStorage.getItem(storageKey(userId))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is CollectedStamp =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CollectedStamp).relicId === 'string' &&
        Boolean(RELIC_BY_ID[(item as CollectedStamp).relicId]),
    )
  } catch {
    return []
  }
}

export function saveUserCollection(userId: string, stamps: CollectedStamp[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(stamps))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface RewardEvaluationInput {
  userId: string
  mapId: MapId
  difficulty: Difficulty
  gameMode: GameMode
  mistakesCount: number
  elapsedSeconds: number
}

/**
 * Picks the most exciting eligible Relic/Stamp reward after a victory:
 * 1. Prioritizes newly unlocked Mastery stamps (Survival / Time Attack / Flawless)
 * 2. Next prioritizes the next uncollected seasonal stamp for the active Map (Tier 1 → Tier 2 → Tier 3)
 * 3. Falls back to awarding a collectible duplicate of the active map's highest-tier unlocked stamp
 */
export function evaluateVictoryReward(
  input: RewardEvaluationInput,
): PendingVictoryReward {
  const existing = loadUserCollection(input.userId)
  const ownedIds = new Set(existing.map((s) => s.relicId))

  const candidateIds: string[] = []

  // Eligible mastery achievements first (legendary/epic thrills!)
  if (input.gameMode === 'survival') {
    candidateIds.push('mastery-survival')
  }
  if (input.gameMode === 'time_attack' || input.elapsedSeconds <= 240) {
    candidateIds.push('mastery-speed')
  }
  if (input.mistakesCount === 0) {
    candidateIds.push('mastery-flawless')
  }

  // Seasonal progression stamps for the active map (always unlocks tier 1 -> 2 -> 3 progressively!)
  const mapStamps = RELIC_CATALOG.filter((r) => r.category === input.mapId)
  for (const stamp of mapStamps) {
    candidateIds.push(stamp.id)
  }

  // Pick the first uncollected eligible stamp so every victory feels like unlocking a new PvZ treasure!
  const firstNewId = candidateIds.find((id) => !ownedIds.has(id))
  if (firstNewId && RELIC_BY_ID[firstNewId]) {
    return {
      relic: RELIC_BY_ID[firstNewId],
      isNew: true,
      mapId: input.mapId,
      difficulty: input.difficulty,
      gameMode: input.gameMode,
    }
  }

  // If all eligible stamps are already owned, award a duplicate of the map's signature epic stamp
  const fallbackRelic: RelicDefinition =
    mapStamps[mapStamps.length - 1] ?? RELIC_CATALOG[0]

  return {
    relic: fallbackRelic,
    isNew: false,
    mapId: input.mapId,
    difficulty: input.difficulty,
    gameMode: input.gameMode,
  }
}

/**
 * Claims a pending victory reward, saves it as a stamp into the user's Trophy Vault,
 * and returns the updated collection list.
 */
export function claimVictoryReward(
  userId: string,
  reward: PendingVictoryReward,
): { stamp: CollectedStamp; collection: CollectedStamp[] } {
  const current = loadUserCollection(userId)
  const nowIso = new Date().toISOString()
  const existingIdx = current.findIndex((s) => s.relicId === reward.relic.id)

  let nextCollection: CollectedStamp[]
  let updatedStamp: CollectedStamp

  if (existingIdx >= 0) {
    const prev = current[existingIdx]
    updatedStamp = {
      ...prev,
      count: prev.count + 1,
      lastEarnedAt: nowIso,
      earnedMap: reward.mapId,
      earnedDifficulty: reward.difficulty,
      earnedMode: reward.gameMode,
    }
    nextCollection = current.map((item, idx) => (idx === existingIdx ? updatedStamp : item))
  } else {
    updatedStamp = {
      relicId: reward.relic.id,
      firstEarnedAt: nowIso,
      lastEarnedAt: nowIso,
      count: 1,
      earnedMap: reward.mapId,
      earnedDifficulty: reward.difficulty,
      earnedMode: reward.gameMode,
    }
    nextCollection = [...current, updatedStamp]
  }

  saveUserCollection(userId, nextCollection)
  return { stamp: updatedStamp, collection: nextCollection }
}
