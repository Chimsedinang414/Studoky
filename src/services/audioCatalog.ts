/**
 * audioCatalog — Strongly-typed catalog binding all 59 real `.mp3` assets inside
 * `src/services/audio/` via Vite static asset URLs (`import.meta.glob` with `?url`).
 *
 * Design rationale:
 * - Keeping `src/services/audio/` as the single source of truth avoids duplicating ~80 MB
 *   of audio into `public/`. Vite serves files directly in dev and emits hashed files
 *   into `dist/assets/` in production without base64-inlining (smallest file is 12 KB > 4 KB).
 * - Every single one of the 59 downloaded tracks (15 BGM + 16 Ambience + 28 SFX including
 *   the 10-track Mortar/Cannon mechanical & ballistic suite) is actively wired into the game.
 */

import type { MapId } from '../types/gameFlow'
import type { BgmThemeId } from './audioThemes'
import type { SoundEffectType } from './soundService'

export interface AudioTrackEntry {
  /** Relative path under `src/services/audio/`, e.g. `bgm/lobby.mp3` */
  readonly path: string
  /** Vite-resolved URL (dev path or hashed prod asset URL) */
  readonly url: string
  /** Human-readable track title displayed in SettingsModal */
  readonly title: string
  /** Attribution author */
  readonly author: string
  /** License label for attribution compliance */
  readonly license: string
}

export interface AmbienceAccentSpec {
  readonly path: string
  readonly url: string
  readonly title: string
  /** Relative atmospheric loudness multiplier (kept gentle so it never startles) */
  readonly gainScale: number
}

export interface AmbienceThemeAssets {
  /** Looping / cycling primary ambient soundscape beds */
  readonly beds: readonly AudioTrackEntry[]
  /** Optional subtle companion bed (e.g., crackling autumn hearth fire) */
  readonly secondaryBed?: AudioTrackEntry
  /** Maps where `secondaryBed` plays continuously alongside the primary bed */
  readonly secondaryBedMaps?: readonly MapId[]
  /** Periodic one-shot atmospheric accents (bubbles, chimes, steam, rooster, flute, dan moi) */
  readonly accents: readonly AmbienceAccentSpec[]
  /** Average interval in ms between periodic atmospheric accents */
  readonly accentIntervalMs: number
  /** Per-theme overall ambience gain calibration */
  readonly bedGainScale: number
}

export interface SfxLayerSpec {
  readonly path: string
  readonly url: string
  /** Relative gain multiplier (0..1.2) */
  readonly gain: number
  /** Optional start delay in seconds for multi-layer impact/fire/stamp polish */
  readonly delaySec?: number
  /** When true, applies ascending pentatonic playbackRate scaling with combo streak */
  readonly pitchShiftByCombo?: boolean
}

// Vite resolves every .mp3 inside ./audio/ into an on-demand URL without bundling bytes into JS
const RAW_AUDIO_MODULES = import.meta.glob<string>('./audio/**/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
})

const NORMALIZED_AUDIO_URLS = new Map<string, string>()
for (const [rawKey, resolvedUrl] of Object.entries(RAW_AUDIO_MODULES)) {
  const normalized = rawKey.replace(/^\.\/audio\//, '').replace(/\\/g, '/')
  NORMALIZED_AUDIO_URLS.set(normalized, resolvedUrl)
}

function resolveAudioUrl(relativePath: string): string {
  return NORMALIZED_AUDIO_URLS.get(relativePath) ?? ''
}

function track(
  path: string,
  title: string,
  author: string,
  license: string,
): AudioTrackEntry {
  return {
    path,
    url: resolveAudioUrl(path),
    title,
    author,
    license,
  }
}

function accent(path: string, title: string, gainScale: number): AmbienceAccentSpec {
  return {
    path,
    url: resolveAudioUrl(path),
    title,
    gainScale,
  }
}

function sfxLayer(
  path: string,
  gain: number,
  options?: { delaySec?: number; pitchShiftByCombo?: boolean },
): SfxLayerSpec {
  return {
    path,
    url: resolveAudioUrl(path),
    gain,
    delaySec: options?.delaySec,
    pitchShiftByCombo: options?.pitchShiftByCombo,
  }
}

/**
 * Curated BGM playlists per theme (13 world/lobby tracks).
 * Vietnam features a 5-track authentic Vietnamese rotation (Sáo Trúc, Đàn Tranh Hội An,
 * Đàn Bầu, Nhạc Cổ Truyền VN, and Ishikari Lore) playable sequentially or cycled manually.
 */
export const BGM_PLAYLISTS: Record<BgmThemeId, readonly AudioTrackEntry[]> = {
  lobby: [
    track('bgm/lobby.mp3', 'Morning (Guitar & Harp)', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
  vietnam: [
    track('bgm/vietnam_bamboo_flute.mp3', 'Sáo Trúc Rừng Tre', 'OpenGameArt', 'CC BY 3.0'),
    track('bgm/vietnam_dan_tranh_hoian.mp3', 'Đàn Tranh Hội An', 'TRP (Freesound)', 'CC0 1.0'),
    track('bgm/vietnam_dan_bau.mp3', 'Đàn Bầu Việt Nam', 'molinsky (Freesound)', 'CC0 1.0'),
    track('bgm/vietnam_traditional.mp3', 'Nhạc Cổ Truyền Việt Nam', 'lmartins (Freesound)', 'CC BY 4.0'),
    track('bgm/vietnam.mp3', 'Ishikari Lore (Ngũ Cung)', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
  ocean: [
    track('bgm/ocean.mp3', 'Kalimba Relaxation Music', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
  planets: [
    track('bgm/planets.mp3', 'Floating Cities', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
  meadow: [
    track('bgm/meadow.mp3', 'Easy Lemon (Acoustic)', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
  whimsy: [
    track('bgm/whimsy.mp3', 'Melodie Victoria (Music Box)', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
  winter: [
    track('bgm/winter.mp3', 'Frost Waltz (Celesta)', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
  clockwork: [
    track('bgm/clockwork.mp3', 'Fairytale Waltz (3/4)', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
  prehistoric: [
    track('bgm/prehistoric.mp3', 'Bumba Crossing (Marimba)', 'Kevin MacLeod', 'CC BY 4.0'),
  ],
}

/** Special dynamic BGM cues (2 tracks: Time Attack critical urgency & Victory Fanfare) */
export const SPECIAL_BGM_TRACKS = {
  timeAttack: track(
    'bgm/time_attack.mp3',
    'Decisions (Time Attack ≤ 60s)',
    'Kevin MacLeod',
    'CC BY 4.0',
  ),
  victoryFanfare: track(
    'bgm/victory_fanfare.mp3',
    'Jubilant Fanfare',
    'Mixkit',
    'Mixkit Free License',
  ),
} as const

/**
 * Curated Ambience beds, companion layers, and periodic accents (16 ambience files + 2 Vietnam accents).
 * Note: `whimsy` intentionally leaves `beds` empty so the engine uses its delicate procedural
 * music-box shimmer rather than forcing an unrelated nature recording.
 */
export const AMBIENCE_CATALOG: Record<BgmThemeId, AmbienceThemeAssets> = {
  lobby: {
    beds: [
      track('ambience/lobby.mp3', 'Gió Nhẹ Qua Tán Cây', 'Mixkit', 'Mixkit Free License'),
    ],
    accents: [],
    accentIntervalMs: 14000,
    bedGainScale: 0.72,
  },
  vietnam: {
    beds: [
      track('ambience/vietnam.mp3', 'Suối Róc Rách & Chim Đồng Quê', 'Mixkit', 'Mixkit Free License'),
      track('ambience/vietnam_mekong_canoe.mp3', 'Mái Chèo Sông Nước Mê Kông', 'kevp888 (Freesound)', 'CC BY 4.0'),
      track('ambience/vietnam_flute_night.mp3', 'Sáo Trúc Đêm Quê & Tiếng Dế', 'kevp888 (Freesound)', 'CC BY 4.0'),
      track('ambience/vietnam_cattien_night.mp3', 'Đêm Thôn Quê Cát Tiên', 'marc.om (Freesound)', 'CC0 1.0'),
    ],
    accents: [
      accent('sfx/vietnam/flute_accent.mp3', 'Âm Nhấn Sáo Trúc', 0.36),
      accent('sfx/vietnam/dan_moi.mp3', 'Đàn Môi Tây Bắc', 0.34),
      accent('ambience/vietnam_rooster.mp3', 'Gà Gáy Sớm Làng Quê', 0.28),
    ],
    accentIntervalMs: 16500,
    bedGainScale: 0.78,
  },
  ocean: {
    beds: [
      track('ambience/ocean.mp3', 'Nước Ngầm Đại Dương Sâu', 'Mixkit', 'Mixkit Free License'),
    ],
    accents: [
      accent('ambience/ocean_bubbles.mp3', 'Bọt Khí Biển Sâu', 0.42),
    ],
    accentIntervalMs: 11500,
    bedGainScale: 0.8,
  },
  planets: {
    beds: [
      track('ambience/planets.mp3', 'Âm Vang Ngân Hà Sâu Lắng', 'Mixkit', 'Mixkit Free License'),
    ],
    accents: [],
    accentIntervalMs: 15000,
    bedGainScale: 0.68,
  },
  meadow: {
    beds: [
      track('ambience/meadow.mp3', 'Thác Nước & Gió Rừng Xanh', 'Mixkit', 'Mixkit Free License'),
    ],
    secondaryBed: track(
      'ambience/meadow_fire.mp3',
      'Lửa Chậu Đá Tí Tách',
      'Mixkit',
      'Mixkit Free License',
    ),
    secondaryBedMaps: ['autumn', 'garden'],
    accents: [],
    accentIntervalMs: 14000,
    bedGainScale: 0.74,
  },
  whimsy: {
    // Graceful hybrid fallback to cozy procedural shimmer for Candy Kingdom & Toy World
    beds: [],
    accents: [],
    accentIntervalMs: 12000,
    bedGainScale: 0.6,
  },
  winter: {
    beds: [
      track('ambience/winter.mp3', 'Gió Tuyết Cực Quang', 'Mixkit', 'Mixkit Free License'),
    ],
    accents: [
      accent('ambience/winter_chimes.mp3', 'Chuông Gió Pha Lê', 0.36),
    ],
    accentIntervalMs: 13500,
    bedGainScale: 0.7,
  },
  clockwork: {
    beds: [
      track('ambience/clockwork.mp3', 'Bánh Răng Đồng Hồ Quả Lắc', 'Mixkit', 'Mixkit Free License'),
    ],
    accents: [
      accent('ambience/clockwork_steam.mp3', 'Hơi Nước Steampunk', 0.36),
    ],
    accentIntervalMs: 12500,
    bedGainScale: 0.68,
  },
  prehistoric: {
    beds: [
      track('ambience/prehistoric.mp3', 'Dung Nham Núi Lửa Sôi Trầm', 'Mixkit', 'Mixkit Free License'),
    ],
    accents: [],
    accentIntervalMs: 14000,
    bedGainScale: 0.74,
  },
}

/**
 * Curated SFX layer catalog covering all 24 `SoundEffectType` events (26 SFX files + Victory Fanfare).
 * Includes the complete 10-file mortar/cannon artillery suite:
 * - Turret movement (`cannonMove`, `cannonMoveShift`)
 * - Barrel ratcheting & target lock (`cannonAim`, `cannonAimTick`, `cannonLock`)
 * - Shell breech loading (`cannonLoad`, layered with `select`)
 * - Artillery blast & parabolic whistle arc (`fire`, `cannonFireClassic`, `cannonWhistleLaunch`, `cannonWhistleFall`)
 */
export const SFX_CATALOG: Record<SoundEffectType, readonly SfxLayerSpec[]> = {
  uiClick: [sfxLayer('sfx/ui/uiClick.mp3', 0.7)],
  uiOpen: [sfxLayer('sfx/ui/uiOpen.mp3', 0.78)],
  mapSwitch: [sfxLayer('sfx/ui/mapSwitch.mp3', 0.75)],
  select: [
    sfxLayer('sfx/gameplay/select.mp3', 0.56),
    sfxLayer('sfx/cannon/cannonLoad.mp3', 0.58, { delaySec: 0.04 }),
  ],
  cannonLoad: [sfxLayer('sfx/cannon/cannonLoad.mp3', 0.68)],
  cannonMove: [sfxLayer('sfx/cannon/cannonMove.mp3', 0.42)],
  cannonMoveShift: [sfxLayer('sfx/cannon/cannonMoveShift.mp3', 0.52)],
  cannonAim: [sfxLayer('sfx/cannon/cannonAim.mp3', 0.44)],
  cannonAimTick: [sfxLayer('sfx/cannon/cannonAimTick.mp3', 0.36)],
  cannonLock: [sfxLayer('sfx/cannon/cannonLock.mp3', 0.48)],
  fire: [
    sfxLayer('sfx/cannon/cannonFire.mp3', 0.88),
    sfxLayer('sfx/gameplay/fire.mp3', 0.42),
    sfxLayer('sfx/gameplay/fire_whoosh.mp3', 0.5, { delaySec: 0.035 }),
    sfxLayer('sfx/cannon/cannonWhistleLaunch.mp3', 0.46, { delaySec: 0.055 }),
  ],
  cannonFireClassic: [
    sfxLayer('sfx/cannon/cannonFireClassic.mp3', 0.88),
    sfxLayer('sfx/gameplay/fire_whoosh.mp3', 0.5, { delaySec: 0.035 }),
    sfxLayer('sfx/cannon/cannonWhistleLaunch.mp3', 0.46, { delaySec: 0.055 }),
  ],
  cannonWhistleLaunch: [sfxLayer('sfx/cannon/cannonWhistleLaunch.mp3', 0.54)],
  cannonWhistleFall: [sfxLayer('sfx/cannon/cannonWhistleFall.mp3', 0.52)],
  impact: [sfxLayer('sfx/gameplay/impact.mp3', 0.84, { pitchShiftByCombo: true })],
  digitComplete: [sfxLayer('sfx/gameplay/digitComplete.mp3', 0.88)],
  erase: [sfxLayer('sfx/gameplay/erase.mp3', 0.72)],
  error: [sfxLayer('sfx/gameplay/error.mp3', 0.82)],
  islandAscend: [sfxLayer('sfx/victory/islandAscend.mp3', 0.9)],
  stampDrop: [sfxLayer('sfx/victory/stampClaim.mp3', 0.68)],
  stampClaim: [
    sfxLayer('sfx/victory/stampDrop.mp3', 0.95),
    sfxLayer('sfx/victory/stampClaim.mp3', 0.82, { delaySec: 0.085 }),
  ],
  countdownTick: [sfxLayer('sfx/victory/countdownTick.mp3', 0.78)],
  victory: [
    sfxLayer('sfx/victory/victory.mp3', 0.84),
    sfxLayer('bgm/victory_fanfare.mp3', 0.85, { delaySec: 0.14 }),
  ],
  defeat: [sfxLayer('sfx/victory/defeat.mp3', 0.85)],
}

/** All 24 short UI, Cannon, Gameplay & Victory SFX preloaded into Web Audio buffers after first gesture */
export const PRELOAD_SFX_EFFECTS: readonly SoundEffectType[] = [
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

/** Returns every `.mp3` path discovered under `src/services/audio/` */
export function getDiscoveredAudioPaths(): string[] {
  return Array.from(NORMALIZED_AUDIO_URLS.keys()).sort()
}

/** Returns every distinct relative `.mp3` path wired into BGM, Ambience, or SFX catalogs */
export function getReferencedAudioPaths(): string[] {
  const paths = new Set<string>()

  for (const playlist of Object.values(BGM_PLAYLISTS)) {
    for (const item of playlist) paths.add(item.path)
  }
  paths.add(SPECIAL_BGM_TRACKS.timeAttack.path)
  paths.add(SPECIAL_BGM_TRACKS.victoryFanfare.path)

  for (const amb of Object.values(AMBIENCE_CATALOG)) {
    for (const bed of amb.beds) paths.add(bed.path)
    if (amb.secondaryBed) paths.add(amb.secondaryBed.path)
    for (const acc of amb.accents) paths.add(acc.path)
  }

  for (const layers of Object.values(SFX_CATALOG)) {
    for (const layer of layers) paths.add(layer.path)
  }

  return Array.from(paths).sort()
}
