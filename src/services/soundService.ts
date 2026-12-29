/**
 * soundService — Hybrid 3-Channel Web Audio & Streaming Engine for Studoku
 * (BGM + Ambience + SFX).
 *
 * Architecture:
 * - **BGM Channel:** Streams bundled studio `.mp3` tracks (and multi-track playlists
 *   like Làng Quê Việt Nam's 5 authentic Vietnamese tracks) via `HTMLAudioElement` with
 *   smooth crossfades, Time Attack critical cue switching (`bgm/time_attack.mp3`), and
 *   temporary ducking during victory fanfare. Runtime overrides via `registerCustomBgmTrack`
 *   take highest precedence; automatic fallback to cozy procedural Web Audio synth if needed.
 * - **Ambience Channel:** Streams looping/cycling natural soundscape `.mp3` beds,
 *   optional companion layers (e.g. crackling autumn braziers), and periodic real audio
 *   accents (ocean bubbles, winter chimes, steampunk steam, rooster, bamboo flute, dan moi)
 *   via decoded Web Audio buffers, with seamless procedural fallback (e.g. for `whimsy`).
 * - **SFX Channel:** Preloads and decodes short `.mp3` sound effects into cached Web Audio
 *   `AudioBuffer`s for <1ms latency, unlimited overlapping polyphony, multi-layer cues
 *   (`fire + fire_whoosh`, `stampDrop + stampClaim`, `victory + victory_fanfare`), and
 *   ascending pentatonic combo pitch-shifting on `impact`, with instant synth fallback.
 */

import type { AppScreen, GameSettings, MapId } from '../types/gameFlow'
import {
  AMBIENCE_CATALOG,
  BGM_PLAYLISTS,
  PRELOAD_SFX_EFFECTS,
  SFX_CATALOG,
  SPECIAL_BGM_TRACKS,
  type AmbienceAccentSpec,
  type AudioTrackEntry,
} from './audioCatalog'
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
  | 'cannonLoad'
  | 'cannonMove'
  | 'cannonMoveShift'
  | 'cannonAim'
  | 'cannonAimTick'
  | 'cannonLock'
  | 'fire'
  | 'cannonFireClassic'
  | 'cannonWhistleLaunch'
  | 'cannonWhistleFall'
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
  /** Optional relative loudness multiplier (0.1..1.5) for subtle mechanical aiming ticks */
  gainScale?: number
  /** Optional playback speed / pitch multiplier (0.7..1.6) */
  playbackRate?: number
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

export interface ActiveBgmTrackInfo {
  themeId: BgmThemeId
  title: string
  author: string
  license: string
  trackIndex: number
  trackCount: number
  isTimeAttack: boolean
  source: 'custom' | 'studio' | 'synth'
}

// Calibrated mix headroom constants (keeps BGM & Ambience warm while SFX stays crisp)
const BGM_SYNTH_MASTER_SCALE = 0.22
const BGM_HTML_AUDIO_MAX_GAIN = 0.52
const AMBIENCE_SYNTH_MASTER_SCALE = 0.14
const AMBIENCE_HTML_AUDIO_MAX_GAIN = 0.34
const AMBIENCE_SECONDARY_RELATIVE_GAIN = 0.36
const AMBIENCE_ACCENT_MASTER_SCALE = 0.34
const SFX_SYNTH_MASTER_SCALE = 0.28
const SFX_SAMPLE_MASTER_SCALE = 0.72
const NOISE_BUFFER_SECONDS = 2.5

/** Pentatonic pitch-shift playbackRate multipliers for consecutive accurate shots */
const COMBO_PITCH_RATIOS: readonly number[] = [
  1.0,
  1.06,
  1.122,
  1.26,
  1.335,
  1.498,
  1.682,
  1.888,
]

let sharedAudioCtx: AudioContext | null = null
let cachedNoiseBuffer: AudioBuffer | null = null
let isAudioUnlocked = false
let unlockListenersAttached = false

// Master filtered procedural BGM bus
let bgmBusGain: GainNode | null = null
let bgmBusFilter: BiquadFilterNode | null = null

// Procedural BGM sequencer state
let bgmTimerId: number | null = null
let activeBgmTheme: BgmThemeId | null = null
let activeBgmStep = 0
let activeBgmTimeCritical = false

// Streaming HTMLAudioElement BGM state (supports runtime override + studio playlists)
const customBgmRegistry = new Map<BgmThemeId, string>()
const bgmTrackIndexByTheme = new Map<BgmThemeId, number>()
let activeBgmAudio: HTMLAudioElement | null = null
let activeBgmUrl: string | null = null
let activeBgmStreamKey: string | null = null
let bgmDuckMultiplier = 1.0
let bgmDuckRestoreTimerId: number | null = null

// Streaming HTMLAudioElement Ambience state (primary bed + optional secondary bed + accents)
const ambienceTrackIndexByTheme = new Map<BgmThemeId, number>()
let activeAmbienceAudio: HTMLAudioElement | null = null
let activeAmbienceSecondaryAudio: HTMLAudioElement | null = null
let activeAmbienceStreamKey: string | null = null
let activeAmbienceAccentUrlTimerId: number | null = null
let activeAmbienceAccentIndex = 0

// Procedural Ambience bus & active nodes (fallback & `whimsy` world)
let ambienceBusGain: GainNode | null = null
let ambienceNoiseSource: AudioBufferSourceNode | null = null
let ambienceFilter: BiquadFilterNode | null = null
let ambienceLfo: OscillatorNode | null = null
let ambienceLfoGain: GainNode | null = null
let ambienceAccentTimerId: number | null = null
let activeProceduralAmbienceTheme: BgmThemeId | null = null
let clockTickParity = false

// Active SettingsModal preview audio (auto-stopped on next preview or teardown)
let activePreviewAudio: HTMLAudioElement | null = null
let activePreviewStopTimerId: number | null = null

// Active smooth fade timers per HTMLAudioElement
const activeAudioFades = new Map<HTMLAudioElement, number>()

// Decoded Web Audio SFX & Ambient-Accent Buffer Cache (<1ms latency, full polyphony)
const decodedBufferCache = new Map<string, AudioBuffer>()
const pendingBufferLoads = new Map<string, Promise<AudioBuffer | null>>()
const failedBufferUrls = new Set<string>()
let coreSfxPreloaded = false

/** Minimum cooldown per rapid-fire mechanical SFX so mouse sweeps stay crisp and never spam */
const SFX_COOLDOWN_MS: Partial<Record<SoundEffectType, number>> = {
  cannonAimTick: 95,
  cannonAim: 320,
  cannonMove: 780,
  cannonMoveShift: 260,
  cannonLock: 240,
  cannonLoad: 110,
}
const lastSfxPlayedAtMs = new Map<SoundEffectType, number>()

/** Maps classic wooden-ship / brass-era worlds to the classic ship-artillery blast variant */
const CLASSIC_CANNON_MAPS = new Set<MapId>(['ocean', 'clockwork', 'autumn'])

/** Resolves whether the active island fires the 120mm Mortar or Classic Artillery Cannon blast. */
export function resolveCannonFireEffectForMap(mapId: MapId): 'fire' | 'cannonFireClassic' {
  return CLASSIC_CANNON_MAPS.has(mapId) ? 'cannonFireClassic' : 'fire'
}

/** Triggers the active world's tailored cannon blast (120mm Mortar or Classic Ship Artillery). */
export function playCannonFireEffect(enabled: boolean, volume: number): void {
  const mapId = desiredEnvironment?.mapId ?? 'vietnam'
  playSoundEffect(resolveCannonFireEffectForMap(mapId), enabled, volume)
}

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

function cancelAudioFade(audio: HTMLAudioElement): void {
  const timerId = activeAudioFades.get(audio)
  if (timerId !== undefined && typeof window !== 'undefined') {
    window.clearInterval(timerId)
    activeAudioFades.delete(audio)
  }
}

/** Smoothly interpolates an HTMLAudioElement's volume to eliminate clicks & abrupt cuts. */
function fadeHtmlAudio(
  audio: HTMLAudioElement,
  targetVolume: number,
  durationMs: number,
  onComplete?: () => void,
): void {
  cancelAudioFade(audio)
  const clampedTarget = clampUnit(targetVolume)

  if (typeof window === 'undefined' || durationMs <= 20) {
    try {
      audio.volume = clampedTarget
    } catch {
      // Ignore volume errors on detached media elements
    }
    onComplete?.()
    return
  }

  const startVol = clampUnit(audio.volume)
  if (Math.abs(startVol - clampedTarget) < 0.005) {
    audio.volume = clampedTarget
    onComplete?.()
    return
  }

  const stepMs = 25
  const totalSteps = Math.max(1, Math.round(durationMs / stepMs))
  let currentStep = 0

  const timerId = window.setInterval(() => {
    currentStep += 1
    const progress = Math.min(1, currentStep / totalSteps)
    try {
      audio.volume = clampUnit(startVol + (clampedTarget - startVol) * progress)
    } catch {
      cancelAudioFade(audio)
      onComplete?.()
      return
    }
    if (progress >= 1) {
      cancelAudioFade(audio)
      onComplete?.()
    }
  }, stepMs)

  activeAudioFades.set(audio, timerId)
}

function disposeHtmlAudio(audio: HTMLAudioElement | null, fadeOutMs = 0): void {
  if (!audio) return
  audio.onended = null
  audio.onerror = null

  if (fadeOutMs > 0 && typeof window !== 'undefined' && !audio.paused) {
    fadeHtmlAudio(audio, 0, fadeOutMs, () => {
      try {
        audio.pause()
        audio.currentTime = 0
      } catch {
        // Ignore teardown errors
      }
    })
    return
  }

  cancelAudioFade(audio)
  try {
    audio.pause()
    audio.currentTime = 0
  } catch {
    // Ignore teardown errors
  }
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

// ── Decoded Web Audio Buffer Loader (for low-latency SFX & ambient accents) ──

function loadDecodedBuffer(url: string): Promise<AudioBuffer | null> {
  if (!url || failedBufferUrls.has(url)) return Promise.resolve(null)
  const cached = decodedBufferCache.get(url)
  if (cached) return Promise.resolve(cached)

  const inflight = pendingBufferLoads.get(url)
  if (inflight) return inflight

  if (typeof fetch !== 'function') return Promise.resolve(null)
  const ctx = getAudioContext()
  if (!ctx || typeof ctx.decodeAudioData !== 'function') return Promise.resolve(null)

  const promise = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.arrayBuffer()
    })
    .then((arrayBuffer) => ctx.decodeAudioData(arrayBuffer))
    .then((decoded) => {
      decodedBufferCache.set(url, decoded)
      pendingBufferLoads.delete(url)
      return decoded
    })
    .catch(() => {
      failedBufferUrls.add(url)
      pendingBufferLoads.delete(url)
      return null
    })

  pendingBufferLoads.set(url, promise)
  return promise
}

/** Eagerly warms up short UI & Gameplay SFX buffers once after the first user gesture. */
function preloadCoreSfxBuffers(): void {
  if (coreSfxPreloaded) return
  coreSfxPreloaded = true

  for (const effect of PRELOAD_SFX_EFFECTS) {
    for (const layer of SFX_CATALOG[effect]) {
      if (layer.url) {
        void loadDecodedBuffer(layer.url)
      }
    }
  }
}

function playDecodedBufferOneShot(
  ctx: AudioContext,
  buffer: AudioBuffer,
  options: { gain: number; delaySec?: number; playbackRate?: number },
): void {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  if (options.playbackRate !== undefined && options.playbackRate !== 1) {
    source.playbackRate.setValueAtTime(options.playbackRate, ctx.currentTime)
  }

  const gainNode = ctx.createGain()
  const safeGain = Math.max(0.0001, Math.min(1.5, options.gain))
  gainNode.gain.setValueAtTime(safeGain, ctx.currentTime)

  source.connect(gainNode)
  gainNode.connect(ctx.destination)
  source.start(ctx.currentTime + (options.delaySec ?? 0))
}

// ── Custom Runtime Override Registry (backward-compatible API) ──

/** Registers an optional runtime external `.mp3`/`.ogg` override for a world theme. */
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

// ── BGM Playlist & Active Track Metadata ──

function resolveBgmPlaylist(themeId: BgmThemeId, isTimeCritical: boolean): {
  entries: readonly AudioTrackEntry[]
  source: 'custom' | 'studio'
  isTimeAttack: boolean
} {
  const customOverride = customBgmRegistry.get(themeId)
  if (customOverride) {
    return {
      entries: [
        {
          path: customOverride,
          url: customOverride,
          title: BGM_THEMES[themeId].label,
          author: 'Tùy chỉnh',
          license: 'Custom',
        },
      ],
      source: 'custom',
      isTimeAttack: false,
    }
  }

  if (isTimeCritical && SPECIAL_BGM_TRACKS.timeAttack.url) {
    return {
      entries: [SPECIAL_BGM_TRACKS.timeAttack],
      source: 'studio',
      isTimeAttack: true,
    }
  }

  return {
    entries: BGM_PLAYLISTS[themeId],
    source: 'studio',
    isTimeAttack: false,
  }
}

function getTrackIndexForTheme(themeId: BgmThemeId, playlistLength: number): number {
  if (playlistLength <= 1) return 0
  const saved = bgmTrackIndexByTheme.get(themeId) ?? 0
  return ((saved % playlistLength) + playlistLength) % playlistLength
}

/** Returns metadata about the currently active or queued BGM track for UI display. */
export function getActiveBgmTrackInfo(
  themeId: BgmThemeId,
  isTimeCritical = false,
): ActiveBgmTrackInfo {
  const resolved = resolveBgmPlaylist(themeId, isTimeCritical)
  const validEntries = resolved.entries.filter((entry) => Boolean(entry.url))

  if (validEntries.length === 0) {
    return {
      themeId,
      title: BGM_THEMES[themeId].label,
      author: 'Web Audio Synth',
      license: 'Built-in',
      trackIndex: 0,
      trackCount: 1,
      isTimeAttack: false,
      source: 'synth',
    }
  }

  const index = resolved.isTimeAttack ? 0 : getTrackIndexForTheme(themeId, validEntries.length)
  const current = validEntries[index]
  return {
    themeId,
    title: current.title,
    author: current.author,
    license: current.license,
    trackIndex: index,
    trackCount: validEntries.length,
    isTimeAttack: resolved.isTimeAttack,
    source: resolved.source,
  }
}

/** Cycles to the next track in a multi-track playlist (e.g., Làng Quê Việt Nam's 5 tracks). */
export function cycleNextBgmTrack(themeId: BgmThemeId): ActiveBgmTrackInfo {
  const playlist = BGM_PLAYLISTS[themeId].filter((entry) => Boolean(entry.url))
  if (playlist.length > 1) {
    const nextIdx = (getTrackIndexForTheme(themeId, playlist.length) + 1) % playlist.length
    bgmTrackIndexByTheme.set(themeId, nextIdx)
    if (desiredEnvironment) {
      syncAudioEnvironment(desiredEnvironment)
    }
  }
  return getActiveBgmTrackInfo(themeId, desiredEnvironment?.isTimeCritical ?? false)
}

function computeTargetBgmHtmlVolume(volume: number): number {
  return clampUnit(volume) * BGM_HTML_AUDIO_MAX_GAIN * bgmDuckMultiplier
}

function applyCurrentBgmDucking(fadeMs: number): void {
  if (!desiredEnvironment || !desiredEnvironment.settings.bgmEnabled) return
  const safeVol = clampUnit(desiredEnvironment.settings.bgmVolume)
  if (activeBgmAudio) {
    fadeHtmlAudio(activeBgmAudio, computeTargetBgmHtmlVolume(safeVol), fadeMs)
  }
  if (sharedAudioCtx && bgmBusGain && bgmTimerId !== null) {
    const targetGain = Math.max(
      0.0001,
      safeVol * BGM_SYNTH_MASTER_SCALE * bgmDuckMultiplier,
    )
    bgmBusGain.gain.setTargetAtTime(targetGain, sharedAudioCtx.currentTime, 0.14)
  }
}

/** Temporarily ducks BGM volume during celebratory cues (victory fanfare / preview). */
function duckBgmTemporarily(durationMs: number, duckLevel = 0.22): void {
  if (typeof window === 'undefined') return
  if (bgmDuckRestoreTimerId !== null) {
    window.clearTimeout(bgmDuckRestoreTimerId)
    bgmDuckRestoreTimerId = null
  }
  bgmDuckMultiplier = clampUnit(duckLevel)
  applyCurrentBgmDucking(180)

  bgmDuckRestoreTimerId = window.setTimeout(() => {
    bgmDuckRestoreTimerId = null
    bgmDuckMultiplier = 1.0
    applyCurrentBgmDucking(650)
  }, durationMs)
}

function stopStreamingBgm(fadeOutMs = 280): void {
  if (activeBgmAudio) {
    disposeHtmlAudio(activeBgmAudio, fadeOutMs)
    activeBgmAudio = null
    activeBgmUrl = null
    activeBgmStreamKey = null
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
    const gentleVelocity = phraseCycle === 1 && stepIdx % 4 === 0 ? 0.56 : 0.48
    playFilteredTone(ctx, filter, {
      type: config.melodyWave,
      startFreq: melodyFreq,
      startTime: now + 0.01,
      duration: config.noteDecaySec,
      attackSec: config.noteAttackSec,
      gainPeak: gentleVelocity,
    })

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
  const targetGain = Math.max(
    0.0001,
    clampUnit(volume) * BGM_SYNTH_MASTER_SCALE * bgmDuckMultiplier,
  )
  gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.14)
  filter.frequency.setTargetAtTime(config.filterCutoffHz, ctx.currentTime, 0.2)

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

  playBgmStep(ctx, config)
  bgmTimerId = window.setInterval(() => {
    const activeCtx = sharedAudioCtx
    if (!activeCtx || activeCtx.state !== 'running') return
    playBgmStep(activeCtx, config)
  }, stepIntervalMs)
}

function syncBgmChannel(
  themeId: BgmThemeId,
  enabled: boolean,
  volume: number,
  isTimeCritical: boolean,
): void {
  const safeVol = clampUnit(volume)
  if (!enabled || safeVol <= 0.01) {
    stopStreamingBgm(260)
    stopProceduralBgm()
    return
  }

  if (!isAudioUnlocked) return

  const resolved = resolveBgmPlaylist(themeId, isTimeCritical)
  const validEntries = resolved.entries.filter((entry) => Boolean(entry.url))

  if (validEntries.length > 0 && typeof Audio !== 'undefined') {
    const trackIdx = resolved.isTimeAttack ? 0 : getTrackIndexForTheme(themeId, validEntries.length)
    const entry = validEntries[trackIdx]
    const streamKey = `${resolved.isTimeAttack ? 'time_attack' : themeId}:${entry.url}`
    const targetHtmlVol = computeTargetBgmHtmlVolume(safeVol)

    stopProceduralBgm()

    if (activeBgmAudio && activeBgmStreamKey === streamKey && activeBgmUrl === entry.url) {
      fadeHtmlAudio(activeBgmAudio, targetHtmlVol, 180)
      activeBgmAudio.playbackRate = resolved.isTimeAttack ? 1.0 : isTimeCritical ? 1.08 : 1.0
      return
    }

    // Smooth crossfade out of previous BGM track
    stopStreamingBgm(450)

    const audio = new Audio(entry.url)
    audio.preload = 'auto'
    audio.loop = validEntries.length <= 1
    audio.volume = 0.001
    audio.playbackRate = resolved.isTimeAttack ? 1.0 : isTimeCritical ? 1.08 : 1.0

    // Auto-advance multi-track playlists (e.g. Làng Quê Việt Nam's 5 authentic tracks)
    if (validEntries.length > 1) {
      audio.onended = () => {
        if (activeBgmAudio !== audio) return
        const nextIdx = (trackIdx + 1) % validEntries.length
        bgmTrackIndexByTheme.set(themeId, nextIdx)
        if (desiredEnvironment) {
          syncAudioEnvironment(desiredEnvironment)
        }
      }
    }

    activeBgmAudio = audio
    activeBgmUrl = entry.url
    activeBgmStreamKey = streamKey

    void audio
      .play()
      .then(() => {
        if (activeBgmAudio === audio) {
          fadeHtmlAudio(audio, targetHtmlVol, 650)
        }
      })
      .catch(() => {
        // Automatic fallback to procedural cozy BGM if studio file fails or is blocked
        if (activeBgmAudio === audio) {
          stopStreamingBgm(0)
          startProceduralBgm(themeId, safeVol, isTimeCritical)
        }
      })
    return
  }

  stopStreamingBgm(260)
  startProceduralBgm(themeId, safeVol, isTimeCritical)
}

// ── Ambience Channel (Real Studio Beds + Secondary Companion Layer + Real Accents) ──

function playProceduralAmbienceAccent(
  ctx: AudioContext,
  destination: AudioNode,
  accent: AmbienceAccentType,
): void {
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

function stopStreamingAmbience(fadeOutMs = 260): void {
  if (activeAmbienceAccentUrlTimerId !== null && typeof window !== 'undefined') {
    window.clearInterval(activeAmbienceAccentUrlTimerId)
    activeAmbienceAccentUrlTimerId = null
  }
  if (activeAmbienceAudio) {
    disposeHtmlAudio(activeAmbienceAudio, fadeOutMs)
    activeAmbienceAudio = null
  }
  if (activeAmbienceSecondaryAudio) {
    disposeHtmlAudio(activeAmbienceSecondaryAudio, fadeOutMs)
    activeAmbienceSecondaryAudio = null
  }
  activeAmbienceStreamKey = null
}

function stopProceduralAmbience(): void {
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
  activeProceduralAmbienceTheme = null

  if (sharedAudioCtx && ambienceBusGain) {
    ambienceBusGain.gain.setTargetAtTime(0.0001, sharedAudioCtx.currentTime, 0.08)
  }
}

function stopAmbience(): void {
  stopStreamingAmbience(240)
  stopProceduralAmbience()
}

function startProceduralAmbience(themeId: BgmThemeId, safeVol: number): void {
  if (typeof window === 'undefined') return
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
    safeVol * AMBIENCE_SYNTH_MASTER_SCALE * config.ambienceGainScale,
  )

  if (activeProceduralAmbienceTheme === themeId && ambienceNoiseSource) {
    ambienceBusGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.2)
    return
  }

  stopProceduralAmbience()
  activeProceduralAmbienceTheme = themeId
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
    playProceduralAmbienceAccent(sharedAudioCtx, ambienceBusGain, config.ambienceAccent)
  }, config.ambienceAccentIntervalMs)
}

function triggerRealAmbienceAccent(spec: AmbienceAccentSpec, ambienceVolume: number): void {
  if (!spec.url || ambienceVolume <= 0.01) return
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== 'running') return

  const targetGain = clampUnit(ambienceVolume) * AMBIENCE_ACCENT_MASTER_SCALE * spec.gainScale
  const cached = decodedBufferCache.get(spec.url)
  if (cached) {
    playDecodedBufferOneShot(ctx, cached, { gain: targetGain })
    return
  }

  void loadDecodedBuffer(spec.url).then((decoded) => {
    if (!decoded || !desiredEnvironment?.settings.ambienceEnabled) return
    const activeCtx = sharedAudioCtx
    if (!activeCtx || activeCtx.state !== 'running') return
    playDecodedBufferOneShot(activeCtx, decoded, { gain: targetGain })
  })
}

function syncAmbienceChannel(
  themeId: BgmThemeId,
  mapId: MapId,
  enabled: boolean,
  volume: number,
): void {
  const safeVol = clampUnit(volume)
  if (!enabled || safeVol <= 0.01) {
    stopAmbience()
    return
  }

  if (!isAudioUnlocked || typeof window === 'undefined') return

  const catalog = AMBIENCE_CATALOG[themeId]
  const validBeds = catalog.beds.filter((bed) => Boolean(bed.url))

  if (validBeds.length > 0 && typeof Audio !== 'undefined') {
    const savedIdx = ambienceTrackIndexByTheme.get(themeId) ?? 0
    const bedIdx = ((savedIdx % validBeds.length) + validBeds.length) % validBeds.length
    const primaryBed = validBeds[bedIdx]
    const shouldPlaySecondary = Boolean(
      catalog.secondaryBed?.url && catalog.secondaryBedMaps?.includes(mapId),
    )
    const streamKey = `${themeId}:${mapId}:${primaryBed.url}:${shouldPlaySecondary ? 'sec' : 'pri'}`
    const targetPrimaryVol = safeVol * AMBIENCE_HTML_AUDIO_MAX_GAIN * catalog.bedGainScale
    const targetSecondaryVol = targetPrimaryVol * AMBIENCE_SECONDARY_RELATIVE_GAIN

    stopProceduralAmbience()

    if (activeAmbienceAudio && activeAmbienceStreamKey === streamKey) {
      fadeHtmlAudio(activeAmbienceAudio, targetPrimaryVol, 180)
      if (activeAmbienceSecondaryAudio) {
        fadeHtmlAudio(activeAmbienceSecondaryAudio, targetSecondaryVol, 180)
      }
      return
    }

    stopStreamingAmbience(420)

    const primaryAudio = new Audio(primaryBed.url)
    primaryAudio.preload = 'auto'
    primaryAudio.loop = validBeds.length <= 1
    primaryAudio.volume = 0.001

    if (validBeds.length > 1) {
      primaryAudio.onended = () => {
        if (activeAmbienceAudio !== primaryAudio) return
        const nextIdx = (bedIdx + 1) % validBeds.length
        ambienceTrackIndexByTheme.set(themeId, nextIdx)
        if (desiredEnvironment) {
          syncAudioEnvironment(desiredEnvironment)
        }
      }
    }

    activeAmbienceAudio = primaryAudio
    activeAmbienceStreamKey = streamKey

    void primaryAudio
      .play()
      .then(() => {
        if (activeAmbienceAudio === primaryAudio) {
          fadeHtmlAudio(primaryAudio, targetPrimaryVol, 700)
        }
      })
      .catch(() => {
        if (activeAmbienceAudio === primaryAudio) {
          stopStreamingAmbience(0)
          startProceduralAmbience(themeId, safeVol)
        }
      })

    // Companion continuous ambient layer (e.g. crackling stone braziers on Autumn & Garden)
    if (shouldPlaySecondary && catalog.secondaryBed?.url) {
      const secondaryAudio = new Audio(catalog.secondaryBed.url)
      secondaryAudio.preload = 'auto'
      secondaryAudio.loop = true
      secondaryAudio.volume = 0.001
      activeAmbienceSecondaryAudio = secondaryAudio

      void secondaryAudio
        .play()
        .then(() => {
          if (activeAmbienceSecondaryAudio === secondaryAudio) {
            fadeHtmlAudio(secondaryAudio, targetSecondaryVol, 850)
          }
        })
        .catch(() => {
          if (activeAmbienceSecondaryAudio === secondaryAudio) {
            disposeHtmlAudio(secondaryAudio, 0)
            activeAmbienceSecondaryAudio = null
          }
        })
    }

    // Periodic real atmospheric accents (ocean bubbles, winter chimes, steam, VN flute/dan moi/rooster)
    const validAccents = catalog.accents.filter((item) => Boolean(item.url))
    if (validAccents.length > 0) {
      // Pre-warm the theme's accents silently in background
      for (const acc of validAccents) {
        void loadDecodedBuffer(acc.url)
      }
      activeAmbienceAccentIndex = 0
      activeAmbienceAccentUrlTimerId = window.setInterval(() => {
        if (!desiredEnvironment?.settings.ambienceEnabled) return
        const currentVol = clampUnit(desiredEnvironment.settings.ambienceVolume)
        if (currentVol <= 0.01) return
        const chosen = validAccents[activeAmbienceAccentIndex % validAccents.length]
        activeAmbienceAccentIndex += 1
        triggerRealAmbienceAccent(chosen, currentVol)
      }, catalog.accentIntervalMs)
    }

    return
  }

  // Worlds without a dedicated ambience MP3 (e.g. `whimsy`) use soft procedural atmosphere
  stopStreamingAmbience(240)
  startProceduralAmbience(themeId, safeVol)
}

// ── Public Lifecycle & Preview APIs ──

/**
 * Synchronizes both BGM and Ambience channels with the active screen, map, urgency state,
 * and persisted user audio settings.
 */
export function syncAudioEnvironment(env: AudioEnvironmentState): void {
  desiredEnvironment = env
  const themeId = resolveBgmThemeForContext(env.screen, env.mapId)
  syncBgmChannel(themeId, env.settings.bgmEnabled, env.settings.bgmVolume, env.isTimeCritical)
  syncAmbienceChannel(
    themeId,
    env.mapId,
    env.settings.ambienceEnabled,
    env.settings.ambienceVolume,
  )
}

function stopActivePreview(): void {
  if (activePreviewStopTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(activePreviewStopTimerId)
    activePreviewStopTimerId = null
  }
  if (activePreviewAudio) {
    disposeHtmlAudio(activePreviewAudio, 120)
    activePreviewAudio = null
  }
}

/** Stops all active background music, previews, and ambient soundscapes cleanly. */
export function stopAllMusicAndAmbience(): void {
  if (bgmDuckRestoreTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(bgmDuckRestoreTimerId)
    bgmDuckRestoreTimerId = null
  }
  bgmDuckMultiplier = 1.0
  stopActivePreview()
  stopStreamingBgm(0)
  stopProceduralBgm()
  stopStreamingAmbience(0)
  stopProceduralAmbience()
}

/**
 * Installs one-time global gesture listeners to satisfy browser Web Audio autoplay rules.
 * Once the player clicks or presses any key, BGM & Ambience fade in and core SFX decode eagerly.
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
    preloadCoreSfxBuffers()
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

/** Plays a brief 3-second studio BGM preview (with procedural fallback) for SettingsModal. */
export function previewBgmTheme(themeId: BgmThemeId, volume: number): void {
  const safeVol = clampUnit(volume)
  if (safeVol <= 0.01) return
  isAudioUnlocked = true
  stopActivePreview()

  const resolved = resolveBgmPlaylist(themeId, false)
  const validEntries = resolved.entries.filter((entry) => Boolean(entry.url))

  if (validEntries.length > 0 && typeof Audio !== 'undefined' && typeof window !== 'undefined') {
    const idx = getTrackIndexForTheme(themeId, validEntries.length)
    const entry = validEntries[idx]
    const preview = new Audio(entry.url)
    preview.volume = 0.001
    activePreviewAudio = preview

    duckBgmTemporarily(3300, 0.12)

    void preview
      .play()
      .then(() => {
        if (activePreviewAudio !== preview) return
        fadeHtmlAudio(preview, safeVol * BGM_HTML_AUDIO_MAX_GAIN, 250)
        activePreviewStopTimerId = window.setTimeout(() => {
          if (activePreviewAudio === preview) {
            disposeHtmlAudio(preview, 350)
            activePreviewAudio = null
          }
          activePreviewStopTimerId = null
        }, 2800)
      })
      .catch(() => {
        if (activePreviewAudio === preview) {
          activePreviewAudio = null
        }
        playSynthesizedBgmPreview(themeId, safeVol)
      })
    return
  }

  playSynthesizedBgmPreview(themeId, safeVol)
}

function playSynthesizedBgmPreview(themeId: BgmThemeId, safeVol: number): void {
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

/** Plays a brief 2.8-second sample of the active world's ambient soundscape + accent. */
export function previewAmbienceTheme(
  themeId: BgmThemeId,
  mapId: MapId,
  volume: number,
): void {
  const safeVol = clampUnit(volume)
  if (safeVol <= 0.01) return
  isAudioUnlocked = true
  stopActivePreview()

  const catalog = AMBIENCE_CATALOG[themeId]
  const validBeds = catalog.beds.filter((bed) => Boolean(bed.url))
  const validAccents = catalog.accents.filter((acc) => Boolean(acc.url))

  // Also trigger the world's signature atmospheric accent (e.g., bamboo flute / bubbles / chimes)
  if (validAccents.length > 0) {
    triggerRealAmbienceAccent(validAccents[0], Math.min(1, safeVol * 1.15))
  }

  if (validBeds.length > 0 && typeof Audio !== 'undefined' && typeof window !== 'undefined') {
    const bed =
      catalog.secondaryBed?.url && catalog.secondaryBedMaps?.includes(mapId)
        ? catalog.secondaryBed
        : validBeds[0]
    const preview = new Audio(bed.url)
    preview.volume = 0.001
    activePreviewAudio = preview

    void preview
      .play()
      .then(() => {
        if (activePreviewAudio !== preview) return
        fadeHtmlAudio(preview, safeVol * AMBIENCE_HTML_AUDIO_MAX_GAIN * 1.25, 250)
        activePreviewStopTimerId = window.setTimeout(() => {
          if (activePreviewAudio === preview) {
            disposeHtmlAudio(preview, 350)
            activePreviewAudio = null
          }
          activePreviewStopTimerId = null
        }, 2400)
      })
      .catch(() => {
        if (activePreviewAudio === preview) {
          activePreviewAudio = null
        }
      })
    return
  }

  // Procedural accent preview for `whimsy` or headless environments
  const ctx = getAudioContext()
  if (ctx) {
    playProceduralAmbienceAccent(ctx, ctx.destination, BGM_THEMES[themeId].ambienceAccent)
  }
}

// ── SFX Engine (Decoded Studio AudioBuffer with Instant Procedural Fallback) ──

/**
 * Triggers a crisp, tactile one-shot sound effect (SFX channel).
 * Prefers decoded studio `.mp3` buffers for <1ms latency and polyphony,
 * automatically falling back to procedural Web Audio synth while loading or offline.
 */
export function playSoundEffect(
  effect: SoundEffectType,
  enabled: boolean,
  volume: number,
  options?: SoundEffectOptions,
): void {
  if (!enabled || volume <= 0.01) return

  // Enforce clean anti-spam cooldown for rapid mechanical cannon aiming/turret cues
  const minCooldown = SFX_COOLDOWN_MS[effect]
  if (minCooldown !== undefined) {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const prevMs = lastSfxPlayedAtMs.get(effect) ?? -Infinity
    if (nowMs - prevMs < minCooldown) return
    lastSfxPlayedAtMs.set(effect, nowMs)
  }

  const ctx = getAudioContext()
  if (!ctx) return

  const gainScale =
    options?.gainScale !== undefined
      ? Math.max(0.05, Math.min(1.5, options.gainScale))
      : 1.0
  const safeVol = clampUnit(volume) * gainScale
  if (effect === 'victory') {
    duckBgmTemporarily(4200, 0.22)
  }

  const layers = SFX_CATALOG[effect]
  const validLayers = layers.filter((layer) => Boolean(layer.url) && !failedBufferUrls.has(layer.url))

  if (validLayers.length > 0) {
    const allDecoded = validLayers.every((layer) => decodedBufferCache.has(layer.url))
    if (allDecoded) {
      const comboIdx = Math.max(
        0,
        Math.min(COMBO_PITCH_RATIOS.length - 1, (options?.combo ?? 1) - 1),
      )
      const comboRate = COMBO_PITCH_RATIOS[comboIdx]
      const customRate =
        options?.playbackRate !== undefined
          ? Math.max(0.7, Math.min(1.6, options.playbackRate))
          : 1.0

      for (const layer of validLayers) {
        const buffer = decodedBufferCache.get(layer.url)
        if (!buffer) continue
        playDecodedBufferOneShot(ctx, buffer, {
          gain: safeVol * SFX_SAMPLE_MASTER_SCALE * layer.gain,
          delaySec: layer.delaySec,
          playbackRate: layer.pitchShiftByCombo ? comboRate : customRate,
        })
      }
      return
    }

    // Warm up uncached SFX buffers in background so subsequent triggers use decoded studio clips
    for (const layer of validLayers) {
      if (!decodedBufferCache.has(layer.url)) {
        void loadDecodedBuffer(layer.url)
      }
    }
  }

  // Instant zero-latency procedural fallback on the very first uncached tap or offline mode
  playSynthesizedSoundEffect(ctx, effect, safeVol, options)
}

function playSynthesizedSoundEffect(
  ctx: AudioContext,
  effect: SoundEffectType,
  safeVol: number,
  options?: SoundEffectOptions,
): void {
  const now = ctx.currentTime
  const v = safeVol * SFX_SYNTH_MASTER_SCALE

  switch (effect) {
    case 'uiClick': {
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

    case 'cannonLoad': {
      playNoiseBurst(ctx, ctx.destination, {
        startTime: now,
        duration: 0.14,
        filterType: 'bandpass',
        startFreq: 720,
        endFreq: 340,
        q: 1.8,
        gainPeak: v * 0.34,
      })
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: 210,
        endFreq: 110,
        startTime: now + 0.08,
        duration: 0.09,
        gainPeak: v * 0.48,
      })
      break
    }

    case 'cannonMove':
    case 'cannonMoveShift': {
      playNoiseBurst(ctx, ctx.destination, {
        startTime: now,
        duration: effect === 'cannonMove' ? 0.18 : 0.09,
        filterType: 'lowpass',
        startFreq: 520,
        endFreq: 280,
        q: 1.2,
        gainPeak: v * 0.28,
      })
      break
    }

    case 'cannonAim':
    case 'cannonAimTick': {
      playFilteredTone(ctx, ctx.destination, {
        type: 'triangle',
        startFreq: effect === 'cannonAim' ? 840 : 1080,
        endFreq: 520,
        startTime: now,
        duration: 0.036,
        attackSec: 0.004,
        gainPeak: v * 0.26,
        lowpassHz: 2200,
      })
      break
    }

    case 'cannonLock': {
      playFilteredTone(ctx, ctx.destination, {
        type: 'triangle',
        startFreq: 920,
        endFreq: 1240,
        startTime: now,
        duration: 0.055,
        attackSec: 0.004,
        gainPeak: v * 0.38,
      })
      break
    }

    case 'cannonWhistleLaunch': {
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: 420,
        endFreq: 980,
        startTime: now,
        duration: 0.22,
        attackSec: 0.02,
        gainPeak: v * 0.28,
      })
      break
    }

    case 'cannonWhistleFall': {
      playFilteredTone(ctx, ctx.destination, {
        type: 'sine',
        startFreq: 860,
        endFreq: 320,
        startTime: now,
        duration: 0.2,
        attackSec: 0.015,
        gainPeak: v * 0.28,
      })
      break
    }

    case 'fire':
    case 'cannonFireClassic': {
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
