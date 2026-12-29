/**
 * spriteMotion — Pure, framework-free math for layered 2.5D sprite actors (unit-testable).
 */

import type { WanderMotion } from './mapLayerConfig'

/** Size & resolution of the painted artwork inside the backdrop plane. */
export interface ArtFrame {
  /** Artwork width in backdrop-plane units. */
  artW: number
  /** Artwork height in backdrop-plane units. */
  artH: number
  /** Source image width in pixels. */
  texelW: number
  /** Source image height in pixels. */
  texelH: number
}

export interface WanderPose {
  /** Offset from the anchor in source pixels (+x right, +y down like the image). */
  offsetPx: readonly [number, number]
  /** 1 = keep the artwork orientation, -1 = mirror horizontally. */
  facingSign: 1 | -1
  /** Normalised walking speed [0..1] (0 = paused). */
  walkFactor: number
}

/** How strongly the wander speed eases in and out (must stay < 1 so motion never reverses). */
const WANDER_EASE = 0.8
const WANDER_EASE_FREQ = 0.7

/** Converts a source-pixel coordinate to backdrop-plane local XY (Y up). */
export function sourcePxToPlaneLocal(px: readonly [number, number], frame: ArtFrame): [number, number] {
  return [
    (px[0] / frame.texelW - 0.5) * frame.artW,
    (0.5 - px[1] / frame.texelH) * frame.artH,
  ]
}

/** Converts a length in source pixels to backdrop-plane units (vertical scale). */
export function sourcePxToPlaneLength(lengthPx: number, frame: ArtFrame): number {
  return (lengthPx / frame.texelH) * frame.artH
}

/**
 * Pose along an elliptical wander path. Speed eases in and out so actors look like they
 * pause to peck before walking on. Mirrors the sprite whenever movement opposes `artFacing`.
 */
export function computeWanderPose(motion: WanderMotion, timeSec: number): WanderPose {
  const easedTime = timeSec + (WANDER_EASE / WANDER_EASE_FREQ) * Math.sin(timeSec * WANDER_EASE_FREQ + motion.phase)
  const theta = motion.phase + motion.speed * easedTime
  const [rx, ry] = motion.radiusPx
  const velocityX = -rx * Math.sin(theta)
  const speedScale = 1 + WANDER_EASE * Math.cos(timeSec * WANDER_EASE_FREQ + motion.phase)
  const facesRight = motion.artFacing === 'right'
  const movingRight = velocityX > 0

  return {
    offsetPx: [rx * Math.cos(theta), ry * Math.sin(theta)],
    facingSign: movingRight === facesRight ? 1 : -1,
    walkFactor: Math.min(1, Math.max(0, speedScale / (1 + WANDER_EASE))),
  }
}
