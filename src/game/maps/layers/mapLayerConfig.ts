/**
 * mapLayerConfig — Data-driven layer manifests for all 11 2.5D illustrated arenas.
 *
 * Every map replaces the single baked artwork with:
 * - a CLEAN PLATE (the painting with every animated mascot removed),
 * - an optional LIQUID MASK (R = still water/lava/chocolate ripple, G = waterfall/fall flow),
 * - a list of SPRITE ACTORS (transparent cut-outs re-inserted at their painted positions).
 *
 * All positions are expressed in SOURCE-ARTWORK PIXELS so they can be read directly off the image.
 */

import { MAP_CATALOG, type MapId } from '../../../types/gameFlow'
import { publicAssetUrl } from '../../../utils/publicAssetUrl'

/** Whole-sprite idle deformation done in the vertex shader (breathing, head grazing, tail swish, float, squish). */
export interface IdleDeformMotion {
  /** Which side of the sprite the head is on, in the un-flipped artwork. */
  headSide: 'left' | 'right'
  /** Horizontal fraction [0..1] measured from the head side where the neck pivot sits. */
  neckRatio: number
  /** Vertical fraction [0..1] measured from the feet where the neck pivot sits. */
  neckHeightRatio: number
  /** Torso vertical swell amplitude (fraction of height). */
  breathAmount: number
  /** Maximum head-down rotation in radians while grazing / pecking. */
  grazeAngle: number
  /** Grazing cycle speed (rad/s of the underlying sine). */
  grazeSpeed: number
  /** Tail/wing sway amplitude (fraction of width), 0 disables. */
  tailAmount: number
  /** Optional vertical hover/bounce amplitude (fraction of height). */
  floatAmp?: number
  /** Optional vertical hover/bounce speed (rad/s). */
  floatSpeed?: number
  /** Optional gentle whole-body sway angle in radians. */
  tiltAmp?: number
  /** Optional gentle whole-body sway speed (rad/s). */
  tiltSpeed?: number
  /** Optional cartoon squash-and-stretch amplitude (fraction of width/height). */
  squishAmp?: number
  /** Optional phase offset in radians so neighbouring actors never move in lockstep. */
  phase?: number
}

/** Elliptical wander path on the painted ground, with waddle rocking while moving. */
export interface WanderMotion {
  /** Ellipse radii in source pixels (x, y). Keep y ≈ x / 2 to match the 2:1 isometric ground. */
  radiusPx: readonly [number, number]
  /** Angular speed in rad/s. */
  speed: number
  /** Phase offset in radians, lets several actors share a motion definition. */
  phase: number
  /** Waddle rocking angle in radians at full walking speed. */
  waddleAngle: number
  /** Which direction the un-flipped sprite faces; defaults to 'left'. */
  artFacing?: 'left' | 'right'
}

export interface SpriteActorLayer {
  id: string
  /** Public URL of the transparent sprite (trimmed, feet touching the bottom edge). */
  src: string
  /** Painted feet position (bottom-center of the sprite) in source pixels. */
  feetPx: readonly [number, number]
  /** Visible sprite height in source pixels (as painted in the original artwork). */
  heightPx: number
  idle: IdleDeformMotion
  /** Optional wander path; static actors stay on their feet position. */
  wander?: WanderMotion
}

export interface MapLayerSet {
  cleanPlate: string
  waterMask?: string
  /** Shimmer tint for liquid highlights (defaults to crisp white for water). */
  liquidTint?: string
  /** Relative flow speed multiplier (defaults to 1.0; slower for thick chocolate/lava). */
  liquidSpeed?: number
  actors: readonly SpriteActorLayer[]
}

const LAYERS_ROOT = publicAssetUrl('maps/layers')

const DUCK_IDLE: IdleDeformMotion = {
  headSide: 'left',
  neckRatio: 0.42,
  neckHeightRatio: 0.55,
  breathAmount: 0.015,
  grazeAngle: 0.35,
  grazeSpeed: 0.9,
  tailAmount: 0,
}

function createDuck(id: string, feetPx: readonly [number, number], phase: number): SpriteActorLayer {
  return {
    id,
    src: `${LAYERS_ROOT}/vietnam/duck.webp`,
    feetPx,
    heightPx: 22,
    idle: { ...DUCK_IDLE, grazeSpeed: DUCK_IDLE.grazeSpeed + phase * 0.05, phase },
    wander: { radiusPx: [14, 6], speed: 0.45 + phase * 0.03, phase, waddleAngle: 0.12, artFacing: 'left' },
  }
}

export const MAP_LAYER_SETS: Record<MapId, MapLayerSet> = {
  winter: {
    cleanPlate: `${LAYERS_ROOT}/winter/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/winter/water-mask.png`,
    liquidTint: '#e0f2fe',
    actors: [
      {
        id: 'santa-sheep',
        src: `${LAYERS_ROOT}/winter/santa-sheep.webp`,
        feetPx: [1166, 1038],
        heightPx: 112,
        idle: {
          headSide: 'right',
          neckRatio: 0.48,
          neckHeightRatio: 0.52,
          breathAmount: 0.024,
          grazeAngle: 0.14,
          grazeSpeed: 0.85,
          tailAmount: 0.03,
          floatAmp: 0.025,
          floatSpeed: 2.3,
          tiltAmp: 0.04,
          tiltSpeed: 1.5,
          phase: 0.4,
        },
      },
      {
        id: 'ice-dragon',
        src: `${LAYERS_ROOT}/winter/ice-dragon.webp`,
        feetPx: [1295, 1018],
        heightPx: 102,
        idle: {
          headSide: 'left',
          neckRatio: 0.46,
          neckHeightRatio: 0.62,
          breathAmount: 0.022,
          grazeAngle: 0.16,
          grazeSpeed: 1.05,
          tailAmount: 0.048,
          floatAmp: 0.055,
          floatSpeed: 2.6,
          tiltAmp: 0.035,
          tiltSpeed: 1.8,
          phase: 2.1,
        },
      },
    ],
  },

  spring: {
    cleanPlate: `${LAYERS_ROOT}/spring/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/spring/water-mask.png`,
    liquidTint: '#ecfeff',
    actors: [
      {
        id: 'spring-sheep-1',
        src: `${LAYERS_ROOT}/spring/sheep.webp`,
        feetPx: [574, 820],
        heightPx: 76,
        idle: {
          headSide: 'right',
          neckRatio: 0.42,
          neckHeightRatio: 0.56,
          breathAmount: 0.02,
          grazeAngle: 0.3,
          grazeSpeed: 0.65,
          tailAmount: 0.03,
          phase: 0.2,
        },
        wander: { radiusPx: [16, 7], speed: 0.36, phase: 0.2, waddleAngle: 0.08, artFacing: 'right' },
      },
      {
        id: 'spring-sheep-2',
        src: `${LAYERS_ROOT}/spring/sheep.webp`,
        feetPx: [664, 868],
        heightPx: 70,
        idle: {
          headSide: 'right',
          neckRatio: 0.42,
          neckHeightRatio: 0.56,
          breathAmount: 0.02,
          grazeAngle: 0.28,
          grazeSpeed: 0.72,
          tailAmount: 0.03,
          phase: 2.4,
        },
        wander: { radiusPx: [14, 6], speed: 0.4, phase: 2.4, waddleAngle: 0.09, artFacing: 'right' },
      },
      {
        id: 'mint-dragon',
        src: `${LAYERS_ROOT}/spring/mint-dragon.webp`,
        feetPx: [736, 902],
        heightPx: 82,
        idle: {
          headSide: 'right',
          neckRatio: 0.44,
          neckHeightRatio: 0.6,
          breathAmount: 0.022,
          grazeAngle: 0.16,
          grazeSpeed: 1.0,
          tailAmount: 0.048,
          floatAmp: 0.06,
          floatSpeed: 2.7,
          phase: 4.1,
        },
        wander: { radiusPx: [12, 5], speed: 0.38, phase: 4.1, waddleAngle: 0.07, artFacing: 'right' },
      },
    ],
  },

  autumn: {
    cleanPlate: `${LAYERS_ROOT}/autumn/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/autumn/water-mask.png`,
    liquidTint: '#fef9c3',
    actors: [
      {
        id: 'autumn-sheep',
        src: `${LAYERS_ROOT}/autumn/autumn-sheep.webp`,
        feetPx: [936, 1112],
        heightPx: 132,
        idle: {
          headSide: 'right',
          neckRatio: 0.48,
          neckHeightRatio: 0.54,
          breathAmount: 0.022,
          grazeAngle: 0.16,
          grazeSpeed: 0.7,
          tailAmount: 0.045,
          tiltAmp: 0.035,
          tiltSpeed: 1.4,
          phase: 0.5,
        },
      },
      {
        id: 'fire-dragon',
        src: `${LAYERS_ROOT}/autumn/fire-dragon.webp`,
        feetPx: [1086, 1114],
        heightPx: 120,
        idle: {
          headSide: 'left',
          neckRatio: 0.45,
          neckHeightRatio: 0.6,
          breathAmount: 0.024,
          grazeAngle: 0.18,
          grazeSpeed: 1.05,
          tailAmount: 0.048,
          floatAmp: 0.05,
          floatSpeed: 2.8,
          tiltAmp: 0.035,
          tiltSpeed: 1.9,
          phase: 2.2,
        },
      },
    ],
  },

  vietnam: {
    cleanPlate: `${LAYERS_ROOT}/vietnam/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/vietnam/water-mask.png`,
    actors: [
      {
        id: 'buffalo',
        src: `${LAYERS_ROOT}/vietnam/buffalo.webp`,
        feetPx: [757, 570],
        heightPx: 48,
        idle: {
          headSide: 'left',
          neckRatio: 0.44,
          neckHeightRatio: 0.58,
          breathAmount: 0.022,
          grazeAngle: 0.28,
          grazeSpeed: 0.55,
          tailAmount: 0.035,
        },
      },
      createDuck('duck-1', [688, 586], 0),
      createDuck('duck-2', [714, 594], 1.6),
      createDuck('duck-3', [684, 604], 3.2),
      createDuck('duck-4', [706, 578], 4.8),
    ],
  },

  ocean: {
    cleanPlate: `${LAYERS_ROOT}/ocean/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/ocean/water-mask.png`,
    liquidTint: '#a5f3fc',
    actors: [
      {
        id: 'sea-turtle',
        src: `${LAYERS_ROOT}/ocean/turtle.webp`,
        feetPx: [460, 430],
        heightPx: 42,
        idle: {
          headSide: 'right',
          neckRatio: 0.4,
          neckHeightRatio: 0.55,
          breathAmount: 0.018,
          grazeAngle: 0.14,
          grazeSpeed: 1.2,
          tailAmount: 0.04,
          floatAmp: 0.08,
          floatSpeed: 1.8,
          phase: 0.3,
        },
        wander: { radiusPx: [14, 6], speed: 0.38, phase: 0.3, waddleAngle: 0.06, artFacing: 'right' },
      },
      {
        id: 'baby-octopus',
        src: `${LAYERS_ROOT}/ocean/octopus.webp`,
        feetPx: [518, 456],
        heightPx: 52,
        idle: {
          headSide: 'left',
          neckRatio: 0.5,
          neckHeightRatio: 0.5,
          breathAmount: 0.025,
          grazeAngle: 0.08,
          grazeSpeed: 1.1,
          tailAmount: 0.035,
          floatAmp: 0.11,
          floatSpeed: 2.0,
          tiltAmp: 0.06,
          tiltSpeed: 1.5,
          squishAmp: 0.048,
          phase: 2.0,
        },
      },
    ],
  },

  garden: {
    cleanPlate: `${LAYERS_ROOT}/garden/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/garden/water-mask.png`,
    liquidTint: '#e0f2fe',
    actors: [
      {
        id: 'explorer-ant',
        src: `${LAYERS_ROOT}/garden/ant.webp`,
        feetPx: [423, 488],
        heightPx: 60,
        idle: {
          headSide: 'right',
          neckRatio: 0.45,
          neckHeightRatio: 0.58,
          breathAmount: 0.018,
          grazeAngle: 0.18,
          grazeSpeed: 1.1,
          tailAmount: 0.02,
          phase: 0.6,
        },
        wander: { radiusPx: [10, 5], speed: 0.48, phase: 0.6, waddleAngle: 0.09, artFacing: 'right' },
      },
      {
        id: 'ladybug',
        src: `${LAYERS_ROOT}/garden/ladybug.webp`,
        feetPx: [476, 508],
        heightPx: 50,
        idle: {
          headSide: 'right',
          neckRatio: 0.38,
          neckHeightRatio: 0.58,
          breathAmount: 0.018,
          grazeAngle: 0.14,
          grazeSpeed: 0.9,
          tailAmount: 0,
          squishAmp: 0.024,
          phase: 2.5,
        },
        wander: { radiusPx: [10, 5], speed: 0.42, phase: 2.5, waddleAngle: 0.07, artFacing: 'right' },
      },
    ],
  },

  candy: {
    cleanPlate: `${LAYERS_ROOT}/candy/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/candy/water-mask.png`,
    liquidTint: '#fde68a',
    liquidSpeed: 0.65,
    actors: [
      {
        id: 'gummy-knight',
        src: `${LAYERS_ROOT}/candy/gummy-knight.webp`,
        feetPx: [776, 608],
        heightPx: 78,
        idle: {
          headSide: 'left',
          neckRatio: 0.5,
          neckHeightRatio: 0.55,
          breathAmount: 0.02,
          grazeAngle: 0.12,
          grazeSpeed: 1.1,
          tailAmount: 0,
          floatAmp: 0.03,
          floatSpeed: 2.4,
          tiltAmp: 0.05,
          tiltSpeed: 1.7,
          squishAmp: 0.035,
          phase: 0.4,
        },
      },
      {
        id: 'marshmallow',
        src: `${LAYERS_ROOT}/candy/marshmallow.webp`,
        feetPx: [854, 586],
        heightPx: 54,
        idle: {
          headSide: 'left',
          neckRatio: 0.5,
          neckHeightRatio: 0.5,
          breathAmount: 0.02,
          grazeAngle: 0.08,
          grazeSpeed: 1.3,
          tailAmount: 0,
          floatAmp: 0.14,
          floatSpeed: 3.4,
          tiltAmp: 0.07,
          tiltSpeed: 2.2,
          squishAmp: 0.06,
          phase: 1.8,
        },
      },
    ],
  },

  toy: {
    cleanPlate: `${LAYERS_ROOT}/toy/clean-plate.webp`,
    actors: [
      {
        id: 'teddy-bear',
        src: `${LAYERS_ROOT}/toy/teddy-bear.webp`,
        feetPx: [430, 462],
        heightPx: 80,
        idle: {
          headSide: 'right',
          neckRatio: 0.5,
          neckHeightRatio: 0.56,
          breathAmount: 0.022,
          grazeAngle: 0.14,
          grazeSpeed: 0.85,
          tailAmount: 0,
          tiltAmp: 0.045,
          tiltSpeed: 1.5,
          phase: 0.3,
        },
      },
      {
        id: 'tin-robot',
        src: `${LAYERS_ROOT}/toy/tin-robot.webp`,
        feetPx: [488, 484],
        heightPx: 92,
        idle: {
          headSide: 'left',
          neckRatio: 0.48,
          neckHeightRatio: 0.64,
          breathAmount: 0.012,
          grazeAngle: 0.1,
          grazeSpeed: 1.6,
          tailAmount: 0.042,
          floatAmp: 0.028,
          floatSpeed: 3.8,
          tiltAmp: 0.038,
          tiltSpeed: 2.4,
          phase: 1.9,
        },
      },
    ],
  },

  prehistoric: {
    cleanPlate: `${LAYERS_ROOT}/prehistoric/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/prehistoric/water-mask.png`,
    liquidTint: '#fef08a',
    liquidSpeed: 0.72,
    actors: [
      {
        id: 'baby-trex',
        src: `${LAYERS_ROOT}/prehistoric/trex.webp`,
        feetPx: [634, 596],
        heightPx: 74,
        idle: {
          headSide: 'right',
          neckRatio: 0.42,
          neckHeightRatio: 0.62,
          breathAmount: 0.024,
          grazeAngle: 0.22,
          grazeSpeed: 1.15,
          tailAmount: 0.048,
          floatAmp: 0.025,
          floatSpeed: 2.5,
          phase: 0.2,
        },
      },
      {
        id: 'baby-triceratops',
        src: `${LAYERS_ROOT}/prehistoric/triceratops.webp`,
        feetPx: [728, 590],
        heightPx: 72,
        idle: {
          headSide: 'left',
          neckRatio: 0.44,
          neckHeightRatio: 0.56,
          breathAmount: 0.022,
          grazeAngle: 0.2,
          grazeSpeed: 0.9,
          tailAmount: 0.046,
          tiltAmp: 0.025,
          tiltSpeed: 1.4,
          phase: 2.3,
        },
      },
    ],
  },

  planets: {
    cleanPlate: `${LAYERS_ROOT}/planets/clean-plate.webp`,
    actors: [
      {
        id: 'astro-fox',
        src: `${LAYERS_ROOT}/planets/astro-fox.webp`,
        feetPx: [608, 594],
        heightPx: 90,
        idle: {
          headSide: 'right',
          neckRatio: 0.46,
          neckHeightRatio: 0.56,
          breathAmount: 0.018,
          grazeAngle: 0.1,
          grazeSpeed: 0.85,
          tailAmount: 0.046,
          floatAmp: 0.075,
          floatSpeed: 1.5,
          tiltAmp: 0.04,
          tiltSpeed: 1.2,
          phase: 0.5,
        },
      },
      {
        id: 'star-sprite',
        src: `${LAYERS_ROOT}/planets/star-sprite.webp`,
        feetPx: [744, 582],
        heightPx: 68,
        idle: {
          headSide: 'left',
          neckRatio: 0.48,
          neckHeightRatio: 0.55,
          breathAmount: 0.02,
          grazeAngle: 0.1,
          grazeSpeed: 1.3,
          tailAmount: 0.058,
          floatAmp: 0.14,
          floatSpeed: 2.4,
          tiltAmp: 0.08,
          tiltSpeed: 1.9,
          squishAmp: 0.03,
          phase: 2.1,
        },
      },
    ],
  },

  clockwork: {
    cleanPlate: `${LAYERS_ROOT}/clockwork/clean-plate.webp`,
    waterMask: `${LAYERS_ROOT}/clockwork/water-mask.png`,
    liquidTint: '#e0f2fe',
    actors: [
      {
        id: 'clockwork-owl',
        src: `${LAYERS_ROOT}/clockwork/clockwork-owl.webp`,
        feetPx: [634, 618],
        heightPx: 70,
        idle: {
          headSide: 'right',
          neckRatio: 0.46,
          neckHeightRatio: 0.6,
          breathAmount: 0.016,
          grazeAngle: 0.14,
          grazeSpeed: 1.1,
          tailAmount: 0.052,
          tiltAmp: 0.055,
          tiltSpeed: 1.6,
          phase: 0.4,
        },
      },
      {
        id: 'clockwork-puppy',
        src: `${LAYERS_ROOT}/clockwork/clockwork-puppy.webp`,
        feetPx: [724, 618],
        heightPx: 72,
        idle: {
          headSide: 'left',
          neckRatio: 0.44,
          neckHeightRatio: 0.58,
          breathAmount: 0.018,
          grazeAngle: 0.18,
          grazeSpeed: 1.25,
          tailAmount: 0.06,
          floatAmp: 0.035,
          floatSpeed: 3.2,
          phase: 2.0,
        },
      },
    ],
  },
}

/** Backdrop artwork for the arena: the clean plate when the map is layered, else the original. */
export function getArenaBackdropUrl(mapId: MapId): string {
  return MAP_LAYER_SETS[mapId]?.cleanPlate ?? MAP_CATALOG[mapId].previewImage
}
