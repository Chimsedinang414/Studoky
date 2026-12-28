import { beforeEach, describe, expect, it } from 'vitest'
import {
  claimVictoryReward,
  evaluateVictoryReward,
  loadUserCollection,
} from './collectionService'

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

describe('collectionService — PvZ Relic & Stamp Vault', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: createMockStorage() },
      configurable: true,
      writable: true,
    })
  })

  it('should award the map tier-1 stamp on first classic win with mistakes', () => {
    const reward = evaluateVictoryReward({
      userId: 'user-1',
      mapId: 'winter',
      difficulty: 'easy',
      gameMode: 'classic',
      mistakesCount: 2,
      elapsedSeconds: 400,
    })
    expect(reward.isNew).toBe(true)
    expect(reward.relic.id).toBe('winter-crystal')

    const { stamp, collection } = claimVictoryReward('user-1', reward)
    expect(stamp.count).toBe(1)
    expect(collection).toHaveLength(1)
    expect(loadUserCollection('user-1')).toHaveLength(1)
  })

  it('should prioritize mastery stamps when winning in Survival or Flawless', () => {
    const survivalReward = evaluateVictoryReward({
      userId: 'user-2',
      mapId: 'spring',
      difficulty: 'medium',
      gameMode: 'survival',
      mistakesCount: 1,
      elapsedSeconds: 300,
    })
    expect(survivalReward.isNew).toBe(true)
    expect(survivalReward.relic.id).toBe('mastery-survival')
  })

  it('should progressively unlock tier 1 -> 2 -> 3 on repeated map wins and then increment count', () => {
    const ids: string[] = []
    for (let i = 0; i < 4; i++) {
      const reward = evaluateVictoryReward({
        userId: 'user-3',
        mapId: 'autumn',
        difficulty: 'medium',
        gameMode: 'classic',
        mistakesCount: 1,
        elapsedSeconds: 500,
      })
      ids.push(reward.relic.id)
      claimVictoryReward('user-3', reward)
    }

    expect(ids).toEqual(['autumn-leaf', 'autumn-amber', 'autumn-dragon', 'autumn-dragon'])
    const saved = loadUserCollection('user-3')
    const dragonStamp = saved.find((s) => s.relicId === 'autumn-dragon')
    expect(dragonStamp?.count).toBe(2)
  })
})
