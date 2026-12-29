import { afterEach, describe, expect, it } from 'vitest'
import {
  AMBIENCE_CATALOG,
  BGM_PLAYLISTS,
  SFX_CATALOG,
  SPECIAL_BGM_TRACKS,
  getDiscoveredAudioPaths,
  getReferencedAudioPaths,
} from './audioCatalog'
import {
  BGM_THEMES,
  clearCustomBgmTrack,
  cycleNextBgmTrack,
  getActiveBgmTrackInfo,
  getCustomBgmTrackUrl,
  initAudioUnlockListeners,
  playCannonFireEffect,
  playSoundEffect,
  previewAmbienceTheme,
  previewBgmTheme,
  registerCustomBgmTrack,
  resolveBgmThemeForContext,
  resolveCannonFireEffectForMap,
  stopAllMusicAndAmbience,
  syncAudioEnvironment,
  type BgmThemeId,
  type SoundEffectType,
} from './soundService'
import { MAP_LIST } from '../types/gameFlow'

describe('soundService, audioCatalog & 59-Asset Hybrid Audio Engine', () => {
  afterEach(() => {
    clearCustomBgmTrack('vietnam')
    stopAllMusicAndAmbience()
  })

  it('should discover and wire all 59 real studio MP3 files with zero orphaned assets', () => {
    const discovered = getDiscoveredAudioPaths()
    const referenced = getReferencedAudioPaths()

    expect(discovered.length).toBe(59)
    expect(referenced).toEqual(discovered)

    // Verify every single resolved asset URL is a non-empty string
    for (const playlist of Object.values(BGM_PLAYLISTS)) {
      for (const entry of playlist) {
        expect(entry.url.length).toBeGreaterThan(0)
      }
    }
    expect(SPECIAL_BGM_TRACKS.timeAttack.url.length).toBeGreaterThan(0)
    expect(SPECIAL_BGM_TRACKS.victoryFanfare.url.length).toBeGreaterThan(0)

    for (const amb of Object.values(AMBIENCE_CATALOG)) {
      for (const bed of amb.beds) {
        expect(bed.url.length).toBeGreaterThan(0)
      }
      if (amb.secondaryBed) {
        expect(amb.secondaryBed.url.length).toBeGreaterThan(0)
      }
      for (const acc of amb.accents) {
        expect(acc.url.length).toBeGreaterThan(0)
      }
    }

    for (const layers of Object.values(SFX_CATALOG)) {
      expect(layers.length).toBeGreaterThanOrEqual(1)
      for (const layer of layers) {
        expect(layer.url.length).toBeGreaterThan(0)
      }
    }
  })

  it('should map auth and lobby screens to lobby theme regardless of selected map', () => {
    for (const map of MAP_LIST) {
      expect(resolveBgmThemeForContext('auth', map.id)).toBe('lobby')
      expect(resolveBgmThemeForContext('lobby', map.id)).toBe('lobby')
    }
  })

  it('should map every one of the 11 playable islands to a valid curated theme config & BGM', () => {
    expect(MAP_LIST.length).toBe(11)
    for (const map of MAP_LIST) {
      const themeId = resolveBgmThemeForContext('game', map.id)
      const config = BGM_THEMES[themeId]
      expect(config).toBeDefined()
      expect(config.melodyPattern.length).toBeGreaterThanOrEqual(16)
      expect(config.bassPattern.length).toBeGreaterThanOrEqual(16)
      expect(config.stepMs).toBeGreaterThanOrEqual(300)

      const trackInfo = getActiveBgmTrackInfo(themeId, false)
      expect(trackInfo.source).toBe('studio')
      expect(trackInfo.title.length).toBeGreaterThan(0)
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

  it('should support Vietnam 5-track authentic playlist cycling and Time Attack BGM override', () => {
    const initial = getActiveBgmTrackInfo('vietnam', false)
    expect(initial.trackCount).toBe(5)
    expect(initial.source).toBe('studio')

    const seenTitles = new Set<string>([initial.title])
    for (let i = 0; i < 4; i++) {
      const next = cycleNextBgmTrack('vietnam')
      seenTitles.add(next.title)
    }
    expect(seenTitles.size).toBe(5)

    const wrapped = cycleNextBgmTrack('vietnam')
    expect(wrapped.trackIndex).toBe(initial.trackIndex)

    const urgent = getActiveBgmTrackInfo('vietnam', true)
    expect(urgent.isTimeAttack).toBe(true)
    expect(urgent.title).toContain('Decisions')
  })

  it('should configure mortar/cannon artillery SFX layering and per-world cannon blast variants', () => {
    // 120mm Mortar Blast layers: cannonFire + bass fire + air whoosh + launch whistle
    expect(SFX_CATALOG.fire.length).toBe(4)
    expect(SFX_CATALOG.cannonFireClassic.length).toBe(3)
    expect(SFX_CATALOG.select.length).toBe(2) // revolver click + mortar breech slide
    expect(SFX_CATALOG.stampClaim.length).toBe(2)
    expect(SFX_CATALOG.victory.length).toBe(2)
    expect(SFX_CATALOG.impact[0].pitchShiftByCombo).toBe(true)

    expect(resolveCannonFireEffectForMap('ocean')).toBe('cannonFireClassic')
    expect(resolveCannonFireEffectForMap('clockwork')).toBe('cannonFireClassic')
    expect(resolveCannonFireEffectForMap('autumn')).toBe('cannonFireClassic')
    expect(resolveCannonFireEffectForMap('vietnam')).toBe('fire')
    expect(resolveCannonFireEffectForMap('prehistoric')).toBe('fire')

    // Vietnam ambience includes 4 authentic beds and 3 atmospheric accents
    expect(AMBIENCE_CATALOG.vietnam.beds.length).toBe(4)
    expect(AMBIENCE_CATALOG.vietnam.accents.length).toBe(3)
    expect(AMBIENCE_CATALOG.meadow.secondaryBedMaps).toContain('autumn')
  })

  it('should register, resolve, and clear optional custom external BGM track overrides', () => {
    expect(getCustomBgmTrackUrl('vietnam')).toBeNull()
    registerCustomBgmTrack('vietnam', ' /audio/bgm/vietnam.mp3 ')
    expect(getCustomBgmTrackUrl('vietnam')).toBe('/audio/bgm/vietnam.mp3')
    expect(getActiveBgmTrackInfo('vietnam', false).source).toBe('custom')

    clearCustomBgmTrack('vietnam')
    expect(getCustomBgmTrackUrl('vietnam')).toBeNull()
    expect(getActiveBgmTrackInfo('vietnam', false).source).toBe('studio')
  })

  it('should safely no-op all 24 SFX, cannon fire, previews, unlock, and sync without Web Audio', () => {
    const allEffects: SoundEffectType[] = [
      'uiClick',
      'uiOpen',
      'mapSwitch',
      'select',
      'cannonLoad',
      'cannonMove',
      'cannonMoveShift',
      'cannonAim',
      'cannonAimTick',
      'cannonLock',
      'fire',
      'cannonFireClassic',
      'cannonWhistleLaunch',
      'cannonWhistleFall',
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
    const allThemes: BgmThemeId[] = [
      'lobby',
      'vietnam',
      'ocean',
      'planets',
      'meadow',
      'whimsy',
      'winter',
      'clockwork',
      'prehistoric',
    ]

    expect(() => {
      const cleanup = initAudioUnlockListeners()
      for (const theme of allThemes) {
        previewBgmTheme(theme, 0.5)
        previewAmbienceTheme(theme, 'vietnam', 0.4)
      }
      syncAudioEnvironment({
        screen: 'game',
        mapId: 'ocean',
        isTimeCritical: true,
        settings: {
          bgmEnabled: true,
          bgmVolume: 0.45,
          ambienceEnabled: true,
          ambienceVolume: 0.35,
        },
      })
      playCannonFireEffect(true, 0.7)
      for (const effect of allEffects) {
        playSoundEffect(effect, true, 0.7, {
          combo: 4,
          gainScale: 0.8,
          playbackRate: 1.05,
        })
      }
      stopAllMusicAndAmbience()
      cleanup()
    }).not.toThrow()
  })
})
