import { afterEach, describe, expect, it } from 'vitest'
import {
  BGM_THEMES,
  clearCustomBgmTrack,
  getCustomBgmTrackUrl,
  initAudioUnlockListeners,
  playSoundEffect,
  previewBgmTheme,
  registerCustomBgmTrack,
  resolveBgmThemeForContext,
  stopAllMusicAndAmbience,
  syncAudioEnvironment,
  type SoundEffectType,
} from './soundService'
import { MAP_LIST } from '../types/gameFlow'

describe('soundService & Hybrid Audio Engine', () => {
  afterEach(() => {
    clearCustomBgmTrack('vietnam')
    stopAllMusicAndAmbience()
  })

  it('should map auth and lobby screens to lobby theme regardless of selected map', () => {
    for (const map of MAP_LIST) {
      expect(resolveBgmThemeForContext('auth', map.id)).toBe('lobby')
      expect(resolveBgmThemeForContext('lobby', map.id)).toBe('lobby')
    }
  })

  it('should map every one of the 11 playable islands to a valid curated theme config', () => {
    expect(MAP_LIST.length).toBe(11)
    for (const map of MAP_LIST) {
      const themeId = resolveBgmThemeForContext('game', map.id)
      const config = BGM_THEMES[themeId]
      expect(config).toBeDefined()
      expect(config.melodyPattern.length).toBeGreaterThanOrEqual(16)
      expect(config.bassPattern.length).toBeGreaterThanOrEqual(16)
      expect(config.stepMs).toBeGreaterThanOrEqual(300)
    }

    expect(resolveBgmThemeForContext('game', 'vietnam')).toBe('vietnam')
    expect(resolveBgmThemeForContext('game', 'ocean')).toBe('ocean')
    expect(resolveBgmThemeForContext('game', 'planets')).toBe('planets')
    expect(resolveBgmThemeForContext('game', 'clockwork')).toBe('clockwork')
    expect(resolveBgmThemeForContext('game', 'prehistoric')).toBe('prehistoric')
    expect(resolveBgmThemeForContext('game', 'winter')).toBe('winter')
    expect(resolveBgmThemeForContext('game', 'candy')).toBe('whimsy')
    expect(resolveBgmThemeForContext('game', 'toy')).toBe('whimsy')
    expect(resolveBgmThemeForContext('game', 'garden')).toBe('meadow')
    expect(resolveBgmThemeForContext('game', 'spring')).toBe('meadow')
    expect(resolveBgmThemeForContext('game', 'autumn')).toBe('meadow')
  })

  it('should register, resolve, and clear optional custom external BGM track URLs', () => {
    expect(getCustomBgmTrackUrl('vietnam')).toBeNull()
    registerCustomBgmTrack('vietnam', ' /audio/bgm/vietnam.mp3 ')
    expect(getCustomBgmTrackUrl('vietnam')).toBe('/audio/bgm/vietnam.mp3')

    clearCustomBgmTrack('vietnam')
    expect(getCustomBgmTrackUrl('vietnam')).toBeNull()
  })

  it('should safely no-op all SFX, preview, unlock, and environment sync without Web Audio', () => {
    const allEffects: SoundEffectType[] = [
      'uiClick',
      'uiOpen',
      'mapSwitch',
      'select',
      'fire',
      'impact',
      'digitComplete',
      'erase',
      'error',
      'islandAscend',
      'stampDrop',
      'stampClaim',
      'countdownTick',
      'victory',
      'defeat',
    ]

    expect(() => {
      const cleanup = initAudioUnlockListeners()
      syncAudioEnvironment({
        screen: 'game',
        mapId: 'vietnam',
        isTimeCritical: false,
        settings: {
          bgmEnabled: true,
          bgmVolume: 0.45,
          ambienceEnabled: true,
          ambienceVolume: 0.35,
        },
      })
      previewBgmTheme('vietnam', 0.5)
      for (const effect of allEffects) {
        playSoundEffect(effect, true, 0.7, { combo: 4 })
      }
      stopAllMusicAndAmbience()
      cleanup()
    }).not.toThrow()
  })
})
