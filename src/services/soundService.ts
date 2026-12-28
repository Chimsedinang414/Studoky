/**
 * soundService — Hybrid 3-Channel Web Audio Engine for Studoku (BGM + Ambience + SFX).
 *
 * Design principles:
 * - Zero-MB default experience: warm low-passed Web Audio procedural BGM & soft ambient
 *   soundscapes tailored to each of the 11 worlds + Lobby.
 * - Hybrid upgrade path: call `registerCustomBgmTrack(theme, '/audio/bgm/vietnam.mp3')` to
 *   seamlessly prefer real studio loops with automatic procedural fallback if unavailable.
 * - Autoplay-compliant: unlocks cleanly on the first pointer/key gesture and safely no-ops
 *   in headless / Vitest environments without Web Audio API support.
 */

import type { AppScreen, GameSettings, MapId } from '../types/gameFlow'
import {
  BGM_THEMES,
  COMBO_PENTATONIC_HZ,
  resolveBgmThemeForContext,
  type AmbienceAccentType,
  type BgmThemeConfig,
  type BgmThemeId,
} from './audioThemes'

export { resolveBgmThemeForContext, BGM_THEMES, type BgmThemeId }

export type SoundEffectType =
  | 'uiClick'
  | 'uiOpen'
  | 'mapSwitch'
  | 'select'
  | 'fire'
  | 'impact'
  | 'digitComplete'
  | 'erase'
  | 'error'
  | 'islandAscend'
  | 'stampDrop'
  | 'stampClaim'
  | 'countdownTick'
  | 'victory'
  | 'defeat'

export interface SoundEffectOptions {
  /** 1-based consecutive correct shot streak used for ascending pentatonic impact chimes */
  combo?: number
}

export interface AudioEnvironmentState {
  screen: AppScreen
  mapId: MapId
  isTimeCritical: boolean
  settings: Pick<
    GameSettings,
    'bgmEnabled' | 'bgmVolume' | 'ambienceEnabled' | 'ambienceVolume'
  >
}

const BGM_MASTER_SCALE = 0.22
const AMBIENCE_MASTER_SCALE = 0.14
const SFX_MASTER_SCALE = 0.28
const NOISE_BUFFER_SECONDS = 2.5

let sharedAudioCtx: AudioContext | null = null
let cachedNoiseBuffer: AudioBuffer | null = null
let isAudioUnlocked = false
let unlockListenersAttached = false

// Master filtered BGM bus
let bgmBusGain: GainNode | null = null
let bgmBusFilter: BiquadFilterNode | null = null

// Procedural BGM sequencer state
let bgmTimerId: number | null = null
let activeBgmTheme: BgmThemeId | null = null
let activeBgmStep = 0
let activeBgmTimeCritical = false

// Hybrid custom HTMLAudioElement BGM state
const customBgmRegistry = new Map<BgmThemeId, string>()
let activeCustomAudio: HTMLAudioElement | null = null
let activeCustomTheme: BgmThemeId | null = null

// Procedural Ambience bus & active nodes
let ambienceBusGain: GainNode | null = null
let ambienceNoiseSource: AudioBufferSourceNode | null = null
let ambienceFilter: BiquadFilterNode | null = null
let ambienceLfo: OscillatorNode | null = null
let ambienceLfoGain: GainNode | null = null
let ambienceAccentTimerId: number | null = null
let activeAmbienceTheme: BgmThemeId | null = null
let clockTickParity = false

// Latest desired environment remembered until browser unlocks AudioContext
let desiredEnvironment: AudioEnvironmentState | null = null

function clampUnit(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.max(0, Math.min(1, value))
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  return Ctor ?? null
}

function getAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor()
  if (!Ctor) return null

  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor()
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {
      // Autoplay policies keep context suspended until user interacts
    })
  }
  return sharedAudioCtx
}

function getOrCreateBgmBus(ctx: AudioContext): { gain: GainNode; filter: BiquadFilterNode } {
  if (!bgmBusGain || !bgmBusFilter) {
    bgmBusFilter = ctx.createBiquadFilter()
    bgmBusFilter.type = 'lowpass'
    bgmBusFilter.frequency.setValueAtTime(2100, ctx.currentTime)
    bgmBusFilter.Q.setValueAtTime(0.6, ctx.currentTime)

    bgmBusGain = ctx.createGain()
    bgmBusGain.gain.setValueAtTime(0.0001, ctx.currentTime)

    bgmBusFilter.connect(bgmBusGain)
    bgmBusGain.connect(ctx.destination)
  }
  return { gain: bgmBusGain, filter: bgmBusFilter }
}

function getOrCreateNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer
  }
  const length = Math.floor(ctx.sampleRate * NOISE_BUFFER_SECONDS)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  // Soft pink-tinted noise (Paul Kellet's 3-pole approximation) for smooth natural wind/water
  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    b0 = 0.997 * b0 + white * 0.029
    b1 = 0.985 * b1 + white * 0.032
    b2 = 0.95 * b2 + white * 0.048
    data[i] = (b0 + b1 + b2 + white * 0.018) * 1.4
  }

  // Crossfade last 5% with first 5% so loop seam is completely inaudible
  const fadeSamples = Math.floor(length * 0.05)
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples
    const tailIdx = length - fadeSamples + i
    data[tailIdx] = data[tailIdx] * (1 - t) + data[i] * t
  }

  cachedNoiseBuffer = buffer
  return buffer
}

function playFilteredTone(
  ctx: AudioContext,
  destination: AudioNode,
  options: {
    type: OscillatorType
    startFreq: number
    endFreq?: number
    startTime: number
    duration: number
    attackSec?: number
    gainPeak: number
    lowpassHz?: number
  },
): void {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = options.type
  osc.frequency.setValueAtTime(options.startFreq, options.startTime)
  if (options.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.endFreq),
      options.startTime + options.duration,
    )
  }

  const attack = Math.min(options.attackSec ?? 0.015, options.duration * 0.45)
  gain.gain.setValueAtTime(0.0001, options.startTime)
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, options.gainPeak), options.startTime + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, options.startTime + options.duration)

  if (options.lowpassHz !== undefined) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(options.lowpassHz, options.startTime)
    osc.connect(filter)
    filter.connect(gain)
  } else {
    osc.connect(gain)
  }

  gain.connect(destination)
  osc.start(options.startTime)
  osc.stop(options.startTime + options.duration + 0.03)
}

function playNoiseBurst(
  ctx: AudioContext,
  destination: AudioNode,
  options: {
    startTime: number
    duration: number
    filterType: BiquadFilterType
    startFreq: number
    endFreq?: number
    q?: number
    gainPeak: number
  },
): void {
  const src = ctx.createBufferSource()
  src.buffer = getOrCreateNoiseBuffer(ctx)

  const filter = ctx.createBiquadFilter()
  filter.type = options.filterType
  filter.frequency.setValueAtTime(options.startFreq, options.startTime)
  if (options.endFreq !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, options.endFreq),
      options.startTime + options.duration,
    )
  }
  filter.Q.setValueAtTime(options.q ?? 1.2, options.startTime)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, options.startTime)
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, options.gainPeak), options.startTime + 0.018)
  gain.gain.exponentialRampToValueAtTime(0.0001, options.startTime + options.duration)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(destination)
  src.start(options.startTime)
  src.stop(options.startTime + options.duration + 0.03)
}

/** Registers an optional external `.mp3`/`.ogg` track for a world theme (Hybrid Audio mode). */
export function registerCustomBgmTrack(theme: BgmThemeId, url: string): void {
  const trimmed = url.trim()
  if (!trimmed) return
  customBgmRegistry.set(theme, trimmed)
}

export function clearCustomBgmTrack(theme: BgmThemeId): void {
  customBgmRegistry.delete(theme)
}

export function getCustomBgmTrackUrl(theme: BgmThemeId): string | null {
  return customBgmRegistry.get(theme) ?? null
}

function stopCustomAudioElement(): void {
  if (activeCustomAudio) {
    try {
      activeCustomAudio.pause()
      activeCustomAudio.currentTime = 0
    } catch {
      // Ignore media element errors on teardown
    }
    activeCustomAudio = null
    activeCustomTheme = null
  }
}

function stopProceduralBgm(): void {
  if (bgmTimerId !== null && typeof window !== 'undefined') {
    window.clearInterval(bgmTimerId)
    bgmTimerId = null
  }
  activeBgmTheme = null
  activeBgmStep = 0
  if (sharedAudioCtx && bgmBusGain) {
    bgmBusGain.gain.setTargetAtTime(0.0001, sharedAudioCtx.currentTime, 0.08)
  }
}

function playBgmStep(ctx: AudioContext, config: BgmThemeConfig): void {
  if (ctx.state !== 'running') return
  const { filter } = getOrCreateBgmBus(ctx)
  const now = ctx.currentTime

  const melodyLen = config.melodyPattern.length
  const stepIdx = activeBgmStep % melodyLen
  const melodyFreq = config.melodyPattern[stepIdx]
  const bassFreq = config.bassPattern[stepIdx % config.bassPattern.length]
  const phraseCycle = Math.floor(activeBgmStep / melodyLen) % 2

  if (melodyFreq !== null) {
    // Subtle phrasing lift on alternating loops to prevent repetitive ear fatigue
    const gentleVelocity = phraseCycle === 1 && stepIdx % 4 === 0 ? 0.56 : 0.48
    playFilteredTone(ctx, filter, {
      type: config.melodyWave,
      startFreq: melodyFreq,
      startTime: now + 0.01,
      duration: config.noteDecaySec,
      attackSec: config.noteAttackSec,
      gainPeak: gentleVelocity,
    })

    // Delicate soft harmonic shimmer an octave above on phrase anchor notes
    if (stepIdx % 8 === 0) {
      playFilteredTone(ctx, filter, {
        type: 'sine',
        startFreq: melodyFreq * 2,
        startTime: now + 0.025,
        duration: config.noteDecaySec * 0.72,
        attackSec: config.noteAttackSec * 1.4,
        gainPeak: 0.11,
      })
    }
  }

  if (bassFreq !== null) {
    playFilteredTone(ctx, filter, {
      type: config.harmonyWave,
      startFreq: bassFreq,
      startTime: now + 0.005,
      duration: config.noteDecaySec * 1.45,
      attackSec: 0.06,
      gainPeak: 0.34,
    })
  }

  activeBgmStep += 1
}

function startProceduralBgm(themeId: BgmThemeId, volume: number, isTimeCritical: boolean): void {
  if (typeof window === 'undefined') return
  const ctx = getAudioContext()
  if (!ctx) return

  const config = BGM_THEMES[themeId]
  const { gain, filter } = getOrCreateBgmBus(ctx)
  const targetGain = Math.max(0.0001, clampUnit(volume) * BGM_MASTER_SCALE)
  gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.14)
  filter.frequency.setTargetAtTime(config.filterCutoffHz, ctx.currentTime, 0.2)

  // Already running the exact theme & tempo? Only update gain smoothly.
  if (
    bgmTimerId !== null &&
    activeBgmTheme === themeId &&
    activeBgmTimeCritical === isTimeCritical
  ) {
    return
  }

  if (bgmTimerId !== null) {
    window.clearInterval(bgmTimerId)
    bgmTimerId = null
  }

  activeBgmTheme = themeId
  activeBgmTimeCritical = isTimeCritical
  activeBgmStep = 0

  const stepIntervalMs = isTimeCritical
    ? Math.max(240, Math.round(config.stepMs * 0.85))
    : config.stepMs

  // Trigger opening note gently right away, then schedule steady steps
  playBgmStep(ctx, config)
  bgmTimerId = window.setInterval(() => {
    const activeCtx = sharedAudioCtx
    if (!activeCtx || activeCtx.state !== 'running') return
    playBgmStep(activeCtx, config)
  }, stepIntervalMs)
}

function syncBgmChannel(themeId: BgmThemeId, enabled: boolean, volume: number, isTimeCritical: boolean): void {
  const safeVol = clampUnit(volume)
  if (!enabled || safeVol <= 0.01) {
    stopCustomAudioElement()
    stopProceduralBgm()
    return
  }

  if (!isAudioUnlocked) return

  const customUrl = customBgmRegistry.get(themeId)
  if (customUrl && typeof Audio !== 'undefined') {
    stopProceduralBgm()
    if (activeCustomAudio && activeCustomTheme === themeId) {
      activeCustomAudio.volume = safeVol * 0.65
      activeCustomAudio.playbackRate = isTimeCritical ? 1.08 : 1.0
      return
    }
    stopCustomAudioElement()

    const audio = new Audio(customUrl)
    audio.loop = true
    audio.volume = safeVol * 0.65
    audio.playbackRate = isTimeCritical ? 1.08 : 1.0
    activeCustomAudio = audio
    activeCustomTheme = themeId

    void audio.play().catch(() => {
      // Automatic fallback to procedural cozy BGM if custom file is missing or blocked
      if (activeCustomAudio === audio) {
        stopCustomAudioElement()
        startProceduralBgm(themeId, safeVol, isTimeCritical)
      }
    })
    return
  }

  stopCustomAudioElement()
  startProceduralBgm(themeId, safeVol, isTimeCritical)
}

function playAmbienceAccent(ctx: AudioContext, destination: AudioNode, accent: AmbienceAccentType): void {
  if (ctx.state !== 'running') return
  const now = ctx.currentTime

  switch (accent) {
    case 'ocean_bubble': {
      const base = 300 + Math.random() * 180
      playFilteredTone(ctx, destination, {
        type: 'sine',
        startFreq: base,
        endFreq: base * 1.9,
        startTime: now,
        duration: 0.14,
        attackSec: 0.015,
        gainPeak: 0.22,
      })
      break
    }
    case 'bamboo_flute': {
      const notes = [587.33, 659.25, 783.99, 880]
      const pick = notes[Math.floor(Math.random() * notes.length)]
      playFilteredTone(ctx, destination, {
        type: 'sine',
        startFreq: pick,
        endFreq: pick * 1.015,
        startTime: now,
        duration: 0.45,
        attackSec: 0.08,
        gainPeak: 0.16,
      })
      break
    }
    case 'icicle_bell': {
      const notes = [1046.5, 1174.66, 1318.51, 1567.98]
      const pick = notes[Math.floor(Math.random() * notes.length)]
      playFilteredTone(ctx, destination, {
        type: 'sine',
        startFreq: pick,
        startTime: now,
        duration: 0.55,
        attackSec: 0.012,
        gainPeak: 0.15,
      })
      break
    }
    case 'clock_tick': {
      clockTickParity = !clockTickParity
      playFilteredTone(ctx, destination, {
        type: 'triangle',
        startFreq: clockTickParity ? 1120 : 880,
        endFreq: 420,
        startTime: now,
        duration: 0.032,
        attackSec: 0.004,
        gainPeak: 0.2,
      })
      break
    }
    case 'star_twinkle': {
      const notes = [987.77, 1174.66, 1479.98]
      const pick = notes[Math.floor(Math.random() * notes.length)]
      playFilteredTone(ctx, destination, {
        type: 'sine',
        startFreq: pick,
        startTime: now,
        duration: 0.65,
        attackSec: 0.04,
        gainPeak: 0.14,
      })
      break
    }
    case 'volcano_pulse': {
      playFilteredTone(ctx, destination, {
        type: 'sine',
        startFreq: 68,
        endFreq: 48,
        startTime: now,
        duration: 0.75,
        attackSec: 0.18,
        gainPeak: 0.25,
      })
      break
    }
    case 'whimsy_pop': {
      const notes = [698.46, 880, 1046.5]
      const pick = notes[Math.floor(Math.random() * notes.length)]
      playFilteredTone(ctx, destination, {
        type: 'sine',
        startFreq: pick,
        endFreq: pick * 1.12,
        startTime: now,
        duration: 0.18,
        attackSec: 0.01,
        gainPeak: 0.14,
      })
      break
    }
    case 'breeze_chime': {
      const notes = [523.25, 659.25, 783.99, 987.77]
      const pick = notes[Math.floor(Math.random() * notes.length)]
      playFilteredTone(ctx, destination, {
        type: 'sine',
        startFreq: pick,
        startTime: now,
        duration: 0.5,
        attackSec: 0.03,
        gainPeak: 0.12,
      })
      break
    }
  }
}

function stopAmbience(): void {
  if (ambienceAccentTimerId !== null && typeof window !== 'undefined') {
    window.clearInterval(ambienceAccentTimerId)
    ambienceAccentTimerId = null
  }
  try {
    ambienceNoiseSource?.stop()
    ambienceNoiseSource?.disconnect()
  } catch {
    // Already stopped
  }
  try {
    ambienceLfo?.stop()
    ambienceLfo?.disconnect()
    ambienceLfoGain?.disconnect()
    ambienceFilter?.disconnect()
  } catch {
    // Already disconnected
  }

  ambienceNoiseSource = null
  ambienceLfo = null
  ambienceLfoGain = null
  ambienceFilter = null
  activeAmbienceTheme = null

  if (sharedAudioCtx && ambienceBusGain) {
    ambienceBusGain.gain.setTargetAtTime(0.0001, sharedAudioCtx.currentTime, 0.08)
  }
}

function syncAmbienceChannel(themeId: BgmThemeId, enabled: boolean, volume: number): void {
  const safeVol = clampUnit(volume)
  if (!enabled || safeVol <= 0.01) {
    stopAmbience()
    return
  }

  if (!isAudioUnlocked || typeof window === 'undefined') return
  const ctx = getAudioContext()
  if (!ctx) return

  const config = BGM_THEMES[themeId]
  if (!ambienceBusGain) {
    ambienceBusGain = ctx.createGain()
    ambienceBusGain.gain.setValueAtTime(0.0001, ctx.currentTime)
    ambienceBusGain.connect(ctx.destination)
  }

  const targetGain = Math.max(
    0.0001,
    safeVol * AMBIENCE_MASTER_SCALE * config.ambienceGainScale,
  )

  if (activeAmbienceTheme === themeId && ambienceNoiseSource) {
    ambienceBusGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.2)
    return
  }

  stopAmbience()
  activeAmbienceTheme = themeId
  ambienceBusGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.25)

  const noise = ctx.createBufferSource()
  noise.buffer = getOrCreateNoiseBuffer(ctx)
  noise.loop = true

  const filter = ctx.createBiquadFilter()
  filter.type = config.ambienceFilterType
  filter.frequency.setValueAtTime(config.ambienceBaseFreqHz, ctx.currentTime)
  filter.Q.setValueAtTime(config.ambienceQ, ctx.currentTime)

  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  lfo.type = 'sine'
  lfo.frequency.setValueAtTime(config.ambienceLfoHz, ctx.currentTime)
  lfoGain.gain.setValueAtTime(config.ambienceLfoDepthHz, ctx.currentTime)

  lfo.connect(lfoGain)
  lfoGain.connect(filter.frequency)

  noise.connect(filter)
  filter.connect(ambienceBusGain)

  noise.start()
  lfo.start()

  ambienceNoiseSource = noise
  ambienceFilter = filter
  ambienceLfo = lfo
  ambienceLfoGain = lfoGain

  ambienceAccentTimerId = window.setInterval(() => {
    if (!sharedAudioCtx || !ambienceBusGain || sharedAudioCtx.state !== 'running') return
    playAmbienceAccent(sharedAudioCtx, ambienceBusGain, config.ambienceAccent)
  }, config.ambienceAccentIntervalMs)
}

/**
 * Synchronizes both BGM and Ambience channels with the active screen, map, urgency state,
 * and persisted user audio settings.
 */
export function syncAudioEnvironment(env: AudioEnvironmentState): void {
  desiredEnvironment = env
  const themeId = resolveBgmThemeForContext(env.screen, env.mapId)
  syncBgmChannel(themeId, env.settings.bgmEnabled, env.settings.bgmVolume, env.isTimeCritical)
  syncAmbienceChannel(themeId, env.settings.ambienceEnabled, env.settings.ambienceVolume)
}

/** Stops all active background music and ambient soundscapes cleanly. */
export function stopAllMusicAndAmbience(): void {
  stopCustomAudioElement()
  stopProceduralBgm()
  stopAmbience()
}

/**
 * Installs one-time global gesture listeners to satisfy browser Web Audio autoplay rules.
 * Once the player clicks or presses any key, BGM & Ambience smoothly fade in.
 */
export function initAudioUnlockListeners(): () => void {
  if (typeof window === 'undefined' || !getAudioContextConstructor()) {
    return () => {}
  }

  if (unlockListenersAttached) {
    return () => {}
  }
  unlockListenersAttached = true

  const handleUnlock = () => {
    isAudioUnlocked = true
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (desiredEnvironment) {
          syncAudioEnvironment(desiredEnvironment)
        }
      })
    } else if (desiredEnvironment) {
      syncAudioEnvironment(desiredEnvironment)
    }
    window.removeEventListener('pointerdown', handleUnlock)
    window.removeEventListener('keydown', handleUnlock)
    unlockListenersAttached = false
  }

  window.addEventListener('pointerdown', handleUnlock, { passive: true })
  window.addEventListener('keydown', handleUnlock, { passive: true })

  return () => {
    window.removeEventListener('pointerdown', handleUnlock)
    window.removeEventListener('keydown', handleUnlock)
    unlockListenersAttached = false
  }
}

/** Plays a brief 4-note sample of a BGM theme for the SettingsModal "Thử" button. */
export function previewBgmTheme(themeId: BgmThemeId, volume: number): void {
  const safeVol = clampUnit(volume)
  if (safeVol <= 0.01) return
  isAudioUnlocked = true
  const ctx = getAudioContext()
  if (!ctx) return

  const config = BGM_THEMES[themeId]
  const sampleNotes = config.melodyPattern
    .filter((freq): freq is number => freq !== null)
    .slice(0, 4)
  const now = ctx.currentTime
  const peak = safeVol * 0.22

  sampleNotes.forEach((freq, idx) => {
    playFilteredTone(ctx, ctx.destination, {
      type: config.melodyWave,
      startFreq: freq,
      startTime: now + idx * 0.16,
      duration: 0.48,
      attackSec: config.noteAttackSec,
      gainPeak: peak,
      lowpassHz: config.filterCutoffHz,
    })
  })
}

/**
 * Triggers a crisp, tactile one-shot sound effect (SFX channel).
 * Safely no-ops when muted or when Web Audio API is unavailable.
 */
export function playSoundEffect(
  effect: SoundEffectType,
  enabled: boolean,
  volume: number,
  options?: SoundEffectOptions,
): void {
  if (!enabled || volume <= 0.01) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const v = clampUnit(volume) * SFX_MASTER_SCALE

  switch (effect) {
    case 'uiClick': {
      // Soft tactile wood/parchment button click
      playFilteredTone(ctx, ctx.destination, {
        type: 'triangle',
        startFreq: 540,
        endFreq: 420,
        startTime: now,
        duration: 0.048,
        attackSec: 0.006,
        gainPeak: v * 0.35,
        lowpassHz: 1800,
      })
      break
    }

    case 'uiOpen': {
      // Storybook page turn flutter + soft chime
      playNoiseBurst(ctx, ctx.destination, {
        startTime: now,
        duration: 0.085,
        filterType: 'bandpass',
        startFreq: 950,
        endFreq: 1650,
        q: 1.4,
        gainPeak: v * 0.22,
      })
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: 523.25,
        endFreq: 659.25,
        startTime: now + 0.02,
        duration: 0.11,
        gainPeak: v * 0.3,
      })
      break
    }

    case 'mapSwitch': {
      // Breezy 3-note ascending harp flourish when flipping worlds
      const notes = [440, 554.37, 659.25]
      notes.forEach((freq, idx) => {
        playFilteredTone(ctx, ctx.destination, {
          type: 'triangle',
          startFreq: freq,
          startTime: now + idx * 0.045,
          duration: 0.2,
          attackSec: 0.012,
          gainPeak: v * 0.34,
          lowpassHz: 2200,
        })
      })
      break
    }

    case 'select': {
      // Tactile revolver ammo wheel click + bright confirmation ping
      playFilteredTone(ctx, ctx.destination, {
        type: 'triangle',
        startFreq: 680,
        endFreq: 910,
        startTime: now,
        duration: 0.068,
        attackSec: 0.005,
        gainPeak: v * 0.5,
      })
      break
    }

    case 'fire': {
      // Warm cannon barrel thump + parabolic arcane whoosh
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: 165,
        endFreq: 44,
        startTime: now,
        duration: 0.22,
        attackSec: 0.008,
        gainPeak: v * 1.1,
      })
      playNoiseBurst(ctx, ctx.destination, {
        startTime: now + 0.015,
        duration: 0.16,
        filterType: 'bandpass',
        startFreq: 460,
        endFreq: 1250,
        q: 1.6,
        gainPeak: v * 0.32,
      })
      playFilteredTone(ctx, ctx.destination, {
        type: 'triangle',
        startFreq: 310,
        endFreq: 690,
        startTime: now + 0.02,
        duration: 0.16,
        gainPeak: v * 0.38,
        lowpassHz: 2000,
      })
      break
    }

    case 'impact': {
      // Crystalline rune chime climbing a pentatonic scale with consecutive combo streak
      const comboIdx = Math.max(
        0,
        Math.min(COMBO_PENTATONIC_HZ.length - 1, (options?.combo ?? 1) - 1),
      )
      const rootFreq = COMBO_PENTATONIC_HZ[comboIdx]
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: rootFreq,
        startTime: now,
        duration: 0.24,
        attackSec: 0.01,
        gainPeak: v * 0.65,
      })
      playFilteredTone(ctx, ctx.destination, {
        type: 'triangle',
        startFreq: rootFreq * 1.5,
        startTime: now + 0.035,
        duration: 0.26,
        attackSec: 0.012,
        gainPeak: v * 0.42,
        lowpassHz: 2800,
      })
      break
    }

    case 'digitComplete': {
      // Golden shimmer chord celebrating a completed 9/9 digit
      const chord = [523.25, 659.25, 783.99, 1046.5]
      chord.forEach((freq, idx) => {
        playFilteredTone(ctx, ctx.destination, {
          type: 'sine',
          startFreq: freq,
          startTime: now + idx * 0.055,
          duration: 0.45,
          attackSec: 0.015,
          gainPeak: v * 0.52,
        })
      })
      break
    }

    case 'erase': {
      // Soft brush dust sweep when clearing a cell
      playNoiseBurst(ctx, ctx.destination, {
        startTime: now,
        duration: 0.14,
        filterType: 'bandpass',
        startFreq: 1400,
        endFreq: 480,
        q: 1.1,
        gainPeak: v * 0.32,
      })
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: 420,
        endFreq: 250,
        startTime: now,
        duration: 0.11,
        gainPeak: v * 0.28,
      })
      break
    }

    case 'error': {
      // Muted warm low stone thud (non-fatiguing tactile feedback)
      playFilteredTone(ctx, ctx.destination, {
        type: 'triangle',
        startFreq: 165,
        endFreq: 86,
        startTime: now,
        duration: 0.2,
        attackSec: 0.008,
        gainPeak: v * 0.72,
        lowpassHz: 420,
      })
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: 118,
        endFreq: 68,
        startTime: now + 0.06,
        duration: 0.18,
        gainPeak: v * 0.55,
      })
      break
    }

    case 'islandAscend': {
      // Majestic warm rising harmonic swell as the restored floating island ascends
      const swell = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99]
      swell.forEach((freq, idx) => {
        playFilteredTone(ctx, ctx.destination, {
          type: 'triangle',
          startFreq: freq,
          startTime: now + idx * 0.09,
          duration: 0.9,
          attackSec: 0.09,
          gainPeak: v * 0.42,
          lowpassHz: 2100,
        })
      })
      break
    }

    case 'stampDrop': {
      // Sparkling chime cascade when the PvZ collectible stamp floats into view
      const sparkles = [783.99, 987.77, 1174.66, 1567.98]
      sparkles.forEach((freq, idx) => {
        playFilteredTone(ctx, ctx.destination, {
          type: 'sine',
          startFreq: freq,
          startTime: now + idx * 0.065,
          duration: 0.42,
          attackSec: 0.012,
          gainPeak: v * 0.48,
        })
      })
      break
    }

    case 'stampClaim': {
      // Iconic wooden postal seal THUMP! + parchment rustle + bright sparkle triad
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: 145,
        endFreq: 48,
        startTime: now,
        duration: 0.16,
        attackSec: 0.006,
        gainPeak: v * 1.15,
      })
      playNoiseBurst(ctx, ctx.destination, {
        startTime: now + 0.01,
        duration: 0.09,
        filterType: 'bandpass',
        startFreq: 1100,
        endFreq: 700,
        q: 1.2,
        gainPeak: v * 0.35,
      })
      const sparkles = [587.33, 880, 1174.66]
      sparkles.forEach((freq, idx) => {
        playFilteredTone(ctx, ctx.destination, {
          type: 'triangle',
          startFreq: freq,
          startTime: now + 0.11 + idx * 0.06,
          duration: 0.38,
          attackSec: 0.012,
          gainPeak: v * 0.56,
          lowpassHz: 3000,
        })
      })
      break
    }

    case 'countdownTick': {
      // Crisp wooden metronome tick during final 10 seconds of Time Attack
      playFilteredTone(ctx, ctx.destination, {
        type: 'triangle',
        startFreq: 960,
        endFreq: 620,
        startTime: now,
        duration: 0.045,
        attackSec: 0.004,
        gainPeak: v * 0.52,
      })
      break
    }

    case 'victory': {
      // Warm storybook triumph fanfare arpeggio
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5]
      notes.forEach((freq, idx) => {
        playFilteredTone(ctx, ctx.destination, {
          type: 'triangle',
          startFreq: freq,
          startTime: now + idx * 0.095,
          duration: 0.5,
          attackSec: 0.018,
          gainPeak: v * 0.68,
          lowpassHz: 2600,
        })
      })
      break
    }

    case 'defeat': {
      // Soft melancholy descending cadence (warm & non-jarring)
      const notes = [392.0, 349.23, 311.13, 261.63]
      notes.forEach((freq, idx) => {
        playFilteredTone(ctx, ctx.destination, {
          type: 'triangle',
          startFreq: freq,
          startTime: now + idx * 0.14,
          duration: 0.42,
          attackSec: 0.025,
          gainPeak: v * 0.46,
          lowpassHz: 1100,
        })
      })
      break
    }
  }
}
