/**
 * settingsService — Persists and validates user GameSettings in localStorage.
 */

import {
  DEFAULT_GAME_SETTINGS,
  type GameSettings,
  type GraphicsQuality,
  type RenderStyle,
} from '../types/gameFlow'

export const SETTINGS_STORAGE_KEY = 'studoku_settings_v1'

let cachedSettings: GameSettings | null = null

export function getCachedSettings(): GameSettings {
  if (!cachedSettings) {
    cachedSettings = loadGameSettings()
  }
  return cachedSettings
}

function isGraphicsQuality(value: unknown): value is GraphicsQuality {
  return value === 'low' || value === 'medium' || value === 'high'
}

function isRenderStyle(value: unknown): value is RenderStyle {
  return value === 'illustrated25d' || value === 'diorama3d'
}

function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return fallback
  }
  return Math.max(0, Math.min(1, value))
}

export function loadGameSettings(): GameSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_GAME_SETTINGS }
  }

  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_GAME_SETTINGS }
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_GAME_SETTINGS }
    const record = parsed as Record<string, unknown>

    return {
      renderStyle: isRenderStyle(record.renderStyle)
        ? record.renderStyle
        : DEFAULT_GAME_SETTINGS.renderStyle,
      graphicsQuality: isGraphicsQuality(record.graphicsQuality)
        ? record.graphicsQuality
        : DEFAULT_GAME_SETTINGS.graphicsQuality,
      enablePostProcessing:
        typeof record.enablePostProcessing === 'boolean'
          ? record.enablePostProcessing
          : DEFAULT_GAME_SETTINGS.enablePostProcessing,
      enableWeatherParticles:
        typeof record.enableWeatherParticles === 'boolean'
          ? record.enableWeatherParticles
          : DEFAULT_GAME_SETTINGS.enableWeatherParticles,
      enableSoftShadows:
        typeof record.enableSoftShadows === 'boolean'
          ? record.enableSoftShadows
          : DEFAULT_GAME_SETTINGS.enableSoftShadows,
      showTrajectory:
        typeof record.showTrajectory === 'boolean'
          ? record.showTrajectory
          : DEFAULT_GAME_SETTINGS.showTrajectory,
      highlightPeers:
        typeof record.highlightPeers === 'boolean'
          ? record.highlightPeers
          : DEFAULT_GAME_SETTINGS.highlightPeers,
      enableCameraShake:
        typeof record.enableCameraShake === 'boolean'
          ? record.enableCameraShake
          : DEFAULT_GAME_SETTINGS.enableCameraShake,
      bgmEnabled:
        typeof record.bgmEnabled === 'boolean'
          ? record.bgmEnabled
          : DEFAULT_GAME_SETTINGS.bgmEnabled,
      bgmVolume: clampVolume(record.bgmVolume, DEFAULT_GAME_SETTINGS.bgmVolume),
      ambienceEnabled:
        typeof record.ambienceEnabled === 'boolean'
          ? record.ambienceEnabled
          : DEFAULT_GAME_SETTINGS.ambienceEnabled,
      ambienceVolume: clampVolume(
        record.ambienceVolume,
        DEFAULT_GAME_SETTINGS.ambienceVolume,
      ),
      sfxEnabled:
        typeof record.sfxEnabled === 'boolean'
          ? record.sfxEnabled
          : DEFAULT_GAME_SETTINGS.sfxEnabled,
      sfxVolume: clampVolume(record.sfxVolume, DEFAULT_GAME_SETTINGS.sfxVolume),
    }
  } catch {
    return { ...DEFAULT_GAME_SETTINGS }
  }
}

export function saveGameSettings(settings: GameSettings): void {
  cachedSettings = { ...settings }
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/** Preset helper for quickly switching graphics quality tiers */
export function getGraphicsPresetPatch(quality: GraphicsQuality): Partial<GameSettings> {
  if (quality === 'low') {
    return {
      graphicsQuality: 'low',
      enablePostProcessing: false,
      enableWeatherParticles: false,
      enableSoftShadows: false,
    }
  }
  if (quality === 'medium') {
    return {
      graphicsQuality: 'medium',
      enablePostProcessing: true,
      enableWeatherParticles: true,
      enableSoftShadows: false,
    }
  }
  return {
    graphicsQuality: 'high',
    enablePostProcessing: true,
    enableWeatherParticles: true,
    enableSoftShadows: true,
  }
}
