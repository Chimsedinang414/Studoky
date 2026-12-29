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
  combo?: number
  gainScale?: number
  playbackRate?: number
}

// Keep existing gameplay call sites safe while audio playback is disabled.
export function playSoundEffect(
  _effect: SoundEffectType,
  _enabled: boolean,
  _volume: number,
  _options?: SoundEffectOptions,
): void {}

export function playCannonFireEffect(_enabled: boolean, _volume: number): void {}
