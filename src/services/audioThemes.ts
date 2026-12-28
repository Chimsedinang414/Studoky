/**
 * audioThemes — Pure musical & atmospheric definitions for Studoku's Hybrid Audio Engine.
 *
 * Maps every application screen and all 11 floating-island worlds to a curated cozy BGM theme
 * (pentatonic/modal melodies with generous rests) and a gentle ambient soundscape profile.
 */

import type { AppScreen, MapId } from '../types/gameFlow'

export type BgmThemeId =
  | 'lobby'
  | 'vietnam'
  | 'ocean'
  | 'planets'
  | 'meadow'
  | 'whimsy'
  | 'winter'
  | 'clockwork'
  | 'prehistoric'

export type AmbienceAccentType =
  | 'breeze_chime'
  | 'bamboo_flute'
  | 'ocean_bubble'
  | 'star_twinkle'
  | 'icicle_bell'
  | 'clock_tick'
  | 'volcano_pulse'
  | 'whimsy_pop'

export interface BgmThemeConfig {
  id: BgmThemeId
  label: string
  /** Step duration in milliseconds (calm 74–88 BPM range) */
  stepMs: number
  /** Warm low-pass filter cutoff to keep synthesized timbre soft and acoustic */
  filterCutoffHz: number
  melodyWave: OscillatorType
  harmonyWave: OscillatorType
  /** Note attack/decay envelope in seconds */
  noteAttackSec: number
  noteDecaySec: number
  /** Melodic step sequence in Hz (null = rest for natural breathing room) */
  melodyPattern: readonly (number | null)[]
  /** Warm bass / drone accompaniment aligned with melody steps */
  bassPattern: readonly (number | null)[]
  /** Ambient noise filter configuration */
  ambienceFilterType: BiquadFilterType
  ambienceBaseFreqHz: number
  ambienceQ: number
  ambienceLfoHz: number
  ambienceLfoDepthHz: number
  ambienceGainScale: number
  ambienceAccent: AmbienceAccentType
  ambienceAccentIntervalMs: number
}

// Musical pitch reference constants (Hz)
const C3 = 130.81
const D3 = 146.83
const E3 = 164.81
const F3 = 174.61
const G3 = 196.0
const A3 = 220.0
const B3 = 246.94

const F4 = 349.23
const G4 = 392.0
const A4 = 440.0
const B4 = 493.88

const C5 = 523.25
const D5 = 587.33
const E5 = 659.25
const F5 = 698.46
const FS5 = 739.99
const G5 = 783.99
const A5 = 880.0
const B5 = 987.77
const C6 = 1046.5
const D6 = 1174.66
const E6 = 1318.51

/** Pentatonic ascending scale used for rewarding combo streaks on accurate rune hits */
export const COMBO_PENTATONIC_HZ: readonly number[] = [
  C5,
  D5,
  E5,
  G5,
  A5,
  C6,
  D6,
  E6,
]

export const MAP_TO_BGM_THEME: Record<MapId, BgmThemeId> = {
  vietnam: 'vietnam',
  ocean: 'ocean',
  planets: 'planets',
  garden: 'meadow',
  spring: 'meadow',
  autumn: 'meadow',
  candy: 'whimsy',
  toy: 'whimsy',
  winter: 'winter',
  clockwork: 'clockwork',
  prehistoric: 'prehistoric',
}

/**
 * Resolves the active BGM / ambience theme from the current app screen and selected island map.
 */
export function resolveBgmThemeForContext(screen: AppScreen, mapId: MapId): BgmThemeId {
  if (screen !== 'game') {
    return 'lobby'
  }
  return MAP_TO_BGM_THEME[mapId]
}

export const BGM_THEMES: Record<BgmThemeId, BgmThemeConfig> = {
  lobby: {
    id: 'lobby',
    label: 'Sảnh Cổ Ngữ (Harp & Piano Ấm)',
    stepMs: 420,
    filterCutoffHz: 2100,
    melodyWave: 'triangle',
    harmonyWave: 'sine',
    noteAttackSec: 0.035,
    noteDecaySec: 0.95,
    melodyPattern: [
      E5, null, G5, null, A5, G5, E5, null,
      D5, null, E5, null, C5, null, null, null,
      E5, null, G5, B5, A5, null, G5, null,
      E5, D5, C5, null, D5, null, null, null,
    ],
    bassPattern: [
      C3, null, null, null, G3, null, null, null,
      A3, null, null, null, F3, null, null, null,
      C3, null, null, null, E3, null, null, null,
      F3, null, null, null, G3, null, null, null,
    ],
    ambienceFilterType: 'bandpass',
    ambienceBaseFreqHz: 460,
    ambienceQ: 0.9,
    ambienceLfoHz: 0.11,
    ambienceLfoDepthHz: 110,
    ambienceGainScale: 0.55,
    ambienceAccent: 'breeze_chime',
    ambienceAccentIntervalMs: 6500,
  },

  vietnam: {
    id: 'vietnam',
    label: 'Làng Quê Việt Nam (Sáo Trúc & Đàn Tranh)',
    stepMs: 440,
    filterCutoffHz: 2300,
    melodyWave: 'sine',
    harmonyWave: 'triangle',
    noteAttackSec: 0.055,
    noteDecaySec: 1.05,
    // Vietnamese D-major pentatonic (D-E-G-A-B) serene countryside contour
    melodyPattern: [
      D5, null, E5, G5, A5, null, G5, E5,
      D5, null, B4, null, A4, null, null, null,
      G4, A4, B4, null, D5, null, E5, null,
      G5, E5, D5, null, A4, null, null, null,
    ],
    bassPattern: [
      D3, null, null, null, A3, null, null, null,
      G3, null, null, null, D3, null, null, null,
      E3, null, null, null, A3, null, null, null,
      G3, null, null, null, D3, null, null, null,
    ],
    ambienceFilterType: 'bandpass',
    ambienceBaseFreqHz: 540,
    ambienceQ: 1.1,
    ambienceLfoHz: 0.14,
    ambienceLfoDepthHz: 140,
    ambienceGainScale: 0.72,
    ambienceAccent: 'bamboo_flute',
    ambienceAccentIntervalMs: 5600,
  },

  ocean: {
    id: 'ocean',
    label: 'Đáy Đại Dương (Kalimba & Sóng Sâu)',
    stepMs: 460,
    filterCutoffHz: 1650,
    melodyWave: 'sine',
    harmonyWave: 'sine',
    noteAttackSec: 0.04,
    noteDecaySec: 1.25,
    // Ethereal D-Dorian aquatic kalimba motif
    melodyPattern: [
      A4, null, C5, null, D5, null, F5, null,
      E5, null, C5, null, A4, null, null, null,
      G4, null, A4, C5, D5, null, C5, null,
      A4, null, G4, null, F4, null, null, null,
    ],
    bassPattern: [
      D3, null, null, null, null, null, A3, null,
      F3, null, null, null, null, null, C3, null,
      G3, null, null, null, null, null, D3, null,
      A3, null, null, null, null, null, D3, null,
    ],
    ambienceFilterType: 'lowpass',
    ambienceBaseFreqHz: 250,
    ambienceQ: 0.8,
    ambienceLfoHz: 0.09,
    ambienceLfoDepthHz: 75,
    ambienceGainScale: 0.9,
    ambienceAccent: 'ocean_bubble',
    ambienceAccentIntervalMs: 4200,
  },

  planets: {
    id: 'planets',
    label: 'Hành Tinh Tí Hon (Chuông Pha Lê Vũ Trụ)',
    stepMs: 450,
    filterCutoffHz: 2400,
    melodyWave: 'sine',
    harmonyWave: 'triangle',
    noteAttackSec: 0.045,
    noteDecaySec: 1.35,
    // Dreamy C-Lydian cosmic glass chime progression
    melodyPattern: [
      G5, null, FS5, null, E5, null, B4, null,
      C5, null, D5, null, G5, null, null, null,
      A5, null, G5, null, FS5, null, D5, null,
      E5, null, B4, null, C5, null, null, null,
    ],
    bassPattern: [
      C3, null, null, null, G3, null, null, null,
      D3, null, null, null, A3, null, null, null,
      E3, null, null, null, B3, null, null, null,
      G3, null, null, null, C3, null, null, null,
    ],
    ambienceFilterType: 'bandpass',
    ambienceBaseFreqHz: 760,
    ambienceQ: 1.4,
    ambienceLfoHz: 0.08,
    ambienceLfoDepthHz: 180,
    ambienceGainScale: 0.5,
    ambienceAccent: 'star_twinkle',
    ambienceAccentIntervalMs: 4800,
  },

  meadow: {
    id: 'meadow',
    label: 'Thảo Nguyên & Khu Vườn (Acoustic Guitar)',
    stepMs: 400,
    filterCutoffHz: 2250,
    melodyWave: 'triangle',
    harmonyWave: 'sine',
    noteAttackSec: 0.025,
    noteDecaySec: 0.9,
    // Warm sunlit G-major pastoral melody
    melodyPattern: [
      B4, null, D5, null, G5, FS5, D5, null,
      E5, null, D5, B4, A4, null, null, null,
      G4, A4, B4, null, D5, null, E5, null,
      D5, B4, A4, null, G4, null, null, null,
    ],
    bassPattern: [
      G3, null, null, null, D3, null, null, null,
      E3, null, null, null, B3, null, null, null,
      C3, null, null, null, G3, null, null, null,
      D3, null, null, null, G3, null, null, null,
    ],
    ambienceFilterType: 'bandpass',
    ambienceBaseFreqHz: 600,
    ambienceQ: 0.95,
    ambienceLfoHz: 0.13,
    ambienceLfoDepthHz: 160,
    ambienceGainScale: 0.65,
    ambienceAccent: 'breeze_chime',
    ambienceAccentIntervalMs: 5400,
  },

  whimsy: {
    id: 'whimsy',
    label: 'Bánh Kẹo & Đồ Chơi (Hộp Nhạc Cổ Tích)',
    stepMs: 365,
    filterCutoffHz: 2600,
    melodyWave: 'sine',
    harmonyWave: 'triangle',
    noteAttackSec: 0.014,
    noteDecaySec: 0.72,
    // Delicate playful F-major music box motif
    melodyPattern: [
      C5, null, A4, C5, F5, null, E5, null,
      D5, null, C5, A4, G4, null, null, null,
      A4, C5, D5, null, F5, null, G5, null,
      F5, E5, D5, null, C5, null, null, null,
    ],
    bassPattern: [
      F3, null, null, null, C3, null, null, null,
      D3, null, null, null, A3, null, null, null,
      G3, null, null, null, C3, null, null, null,
      A3, null, null, null, F3, null, null, null,
    ],
    ambienceFilterType: 'bandpass',
    ambienceBaseFreqHz: 880,
    ambienceQ: 1.5,
    ambienceLfoHz: 0.15,
    ambienceLfoDepthHz: 140,
    ambienceGainScale: 0.42,
    ambienceAccent: 'whimsy_pop',
    ambienceAccentIntervalMs: 5000,
  },

  winter: {
    id: 'winter',
    label: 'Đảo Tuyết Cực Quang (Chuông Tuyết Celesta)',
    stepMs: 445,
    filterCutoffHz: 2500,
    melodyWave: 'sine',
    harmonyWave: 'sine',
    noteAttackSec: 0.025,
    noteDecaySec: 1.3,
    // Crystalline A-minor / C-major snow celesta lullaby
    melodyPattern: [
      E5, null, A5, null, G5, null, E5, null,
      D5, null, C5, null, B4, null, null, null,
      C5, null, E5, null, G5, null, A5, null,
      G5, null, E5, null, D5, null, null, null,
    ],
    bassPattern: [
      A3, null, null, null, E3, null, null, null,
      F3, null, null, null, C3, null, null, null,
      D3, null, null, null, A3, null, null, null,
      E3, null, null, null, A3, null, null, null,
    ],
    ambienceFilterType: 'bandpass',
    ambienceBaseFreqHz: 820,
    ambienceQ: 1.2,
    ambienceLfoHz: 0.1,
    ambienceLfoDepthHz: 210,
    ambienceGainScale: 0.65,
    ambienceAccent: 'icicle_bell',
    ambienceAccentIntervalMs: 5200,
  },

  clockwork: {
    id: 'clockwork',
    label: 'Phố Cơ Khí (Waltz 3/4 Đồng Thau)',
    stepMs: 380,
    filterCutoffHz: 2150,
    melodyWave: 'triangle',
    harmonyWave: 'triangle',
    noteAttackSec: 0.018,
    noteDecaySec: 0.78,
    // Charming 24-step 3/4 Steampunk music-box waltz
    melodyPattern: [
      D5, null, FS5, A5, null, G5,
      FS5, null, D5, E5, null, null,
      C5, null, E5, G5, null, FS5,
      E5, null, C5, D5, null, null,
    ],
    bassPattern: [
      D3, A3, A3, D3, A3, A3,
      G3, D3, D3, A3, E3, E3,
      C3, G3, G3, C3, G3, G3,
      A3, E3, E3, D3, A3, null,
    ],
    ambienceFilterType: 'bandpass',
    ambienceBaseFreqHz: 680,
    ambienceQ: 1.3,
    ambienceLfoHz: 0.16,
    ambienceLfoDepthHz: 110,
    ambienceGainScale: 0.45,
    ambienceAccent: 'clock_tick',
    ambienceAccentIntervalMs: 1000,
  },

  prehistoric: {
    id: 'prehistoric',
    label: 'Thời Tiền Sử (Marimba Gỗ & Sáo Đất)',
    stepMs: 390,
    filterCutoffHz: 1750,
    melodyWave: 'triangle',
    harmonyWave: 'sine',
    noteAttackSec: 0.02,
    noteDecaySec: 0.68,
    // Earthy A-minor pentatonic wooden marimba & ocarina groove
    melodyPattern: [
      A4, null, C5, D5, E5, null, D5, null,
      C5, A4, G4, null, A4, null, null, null,
      E5, null, G5, E5, D5, null, C5, null,
      D5, C5, A4, null, G4, null, null, null,
    ],
    bassPattern: [
      A3, null, E3, null, A3, null, null, null,
      G3, null, D3, null, A3, null, null, null,
      F3, null, C3, null, G3, null, null, null,
      E3, null, G3, null, A3, null, null, null,
    ],
    ambienceFilterType: 'lowpass',
    ambienceBaseFreqHz: 180,
    ambienceQ: 0.9,
    ambienceLfoHz: 0.08,
    ambienceLfoDepthHz: 55,
    ambienceGainScale: 0.85,
    ambienceAccent: 'volcano_pulse',
    ambienceAccentIntervalMs: 4600,
  },
}
