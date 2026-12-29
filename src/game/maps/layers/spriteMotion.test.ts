import { describe, expect, it } from 'vitest'
import {
  computeWanderPose,
  sourcePxToPlaneLength,
  sourcePxToPlaneLocal,
  type ArtFrame,
} from './spriteMotion'
import { MAP_LAYER_SETS, getArenaBackdropUrl } from './mapLayerConfig'
import type { WanderMotion } from './mapLayerConfig'
import { MAP_CATALOG, type MapId } from '../../../types/gameFlow'

const FRAME: ArtFrame = { artW: 20, artH: 10, texelW: 2000, texelH: 1000 }
const MOTION: WanderMotion = { radiusPx: [10, 5], speed: 1, phase: 0, waddleAngle: 0.1 }

describe('sourcePxToPlaneLocal', () => {
  it('should_map_image_center_to_origin_when_given_center_pixel', () => {
    expect(sourcePxToPlaneLocal([1000, 500], FRAME)).toEqual([0, 0])
  })

  it('should_map_top_left_pixel_to_negative_x_positive_y_when_given_origin_pixel', () => {
    expect(sourcePxToPlaneLocal([0, 0], FRAME)).toEqual([-10, 5])
  })
})

describe('sourcePxToPlaneLength', () => {
  it('should_scale_by_vertical_ratio_when_converting_height', () => {
    expect(sourcePxToPlaneLength(100, FRAME)).toBeCloseTo(1)
  })
})

describe('computeWanderPose', () => {
  it('should_stay_on_ellipse_when_sampled_at_any_time', () => {
    for (const t of [0, 1.3, 4.7, 12.9]) {
      const [x, y] = computeWanderPose(MOTION, t).offsetPx
      expect((x / 10) ** 2 + (y / 5) ** 2).toBeCloseTo(1)
    }
  })

  it('should_mirror_left_facing_sprite_when_moving_right', () => {
    // theta slightly below 2π → sin(theta) < 0 → velocityX > 0 (moving right)
    const pose = computeWanderPose({ ...MOTION, phase: -0.5, speed: 0, artFacing: 'left' }, 0)
    expect(pose.facingSign).toBe(-1)
  })

  it('should_keep_right_facing_sprite_unmirrored_when_moving_right', () => {
    const pose = computeWanderPose({ ...MOTION, phase: -0.5, speed: 0, artFacing: 'right' }, 0)
    expect(pose.facingSign).toBe(1)
  })

  it('should_keep_walk_factor_within_unit_range_when_sampled', () => {
    for (let t = 0; t < 20; t += 0.37) {
      const { walkFactor } = computeWanderPose(MOTION, t)
      expect(walkFactor).toBeGreaterThanOrEqual(0)
      expect(walkFactor).toBeLessThanOrEqual(1)
    }
  })
})

describe('MAP_LAYER_SETS & getArenaBackdropUrl', () => {
  it('should_define_clean_plate_and_actors_for_every_map_in_catalog', () => {
    const mapIds = Object.keys(MAP_CATALOG) as MapId[]
    for (const id of mapIds) {
      const set = MAP_LAYER_SETS[id]
      expect(set).toBeDefined()
      expect(set.cleanPlate).toBe(`/maps/layers/${id}/clean-plate.webp`)
      expect(set.actors.length).toBeGreaterThanOrEqual(2)
      expect(getArenaBackdropUrl(id)).toBe(set.cleanPlate)
    }
  })
})
