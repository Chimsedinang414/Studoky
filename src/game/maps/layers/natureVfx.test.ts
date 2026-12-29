import { describe, expect, it } from 'vitest'
import { MAP_LIST } from '../../../types/gameFlow'
import { MAP_NATURE_PROFILES } from './NatureVFX25D'
import {
  createFlameBillboardShaderMaterial,
  createFlameShaderMaterial,
  createWaterShaderMaterial,
  updateShaderTime,
} from '../shaders/mapShaders'

describe('NatureVFX25D profiles & upgraded fire/water shaders', () => {
  it('should define valid nature particle, waterfall, and tree-canopy zones for all 11 worlds', () => {
    expect(MAP_LIST.length).toBe(11)
    for (const map of MAP_LIST) {
      const profile = MAP_NATURE_PROFILES[map.id]
      expect(profile).toBeDefined()
      expect(profile.particleCount).toBeGreaterThanOrEqual(20)
      expect(profile.canopyZones.length).toBeGreaterThanOrEqual(2)

      for (const [u, v] of profile.canopyZones) {
        expect(u).toBeGreaterThan(0)
        expect(u).toBeLessThan(1)
        expect(v).toBeGreaterThan(0)
        expect(v).toBeLessThan(1)
      }
    }

    expect(MAP_NATURE_PROFILES.vietnam.particleKind).toBe('bambooLeaf')
    expect(MAP_NATURE_PROFILES.spring.particleKind).toBe('blossomPetal')
    expect(MAP_NATURE_PROFILES.autumn.particleKind).toBe('mapleLeaf')
    expect(MAP_NATURE_PROFILES.garden.particleKind).toBe('dandelionSeed')
    expect(MAP_NATURE_PROFILES.ocean.particleKind).toBe('waterBubble')
    expect(MAP_NATURE_PROFILES.winter.particleKind).toBe('snowflake')
    expect(MAP_NATURE_PROFILES.prehistoric.volcanoUv).toBeDefined()
  })

  it('should create teardrop billboard flame, 3D flame, and caustic water shaders cleanly', () => {
    const billboardFlame = createFlameBillboardShaderMaterial('#f97316', 1.2)
    const coneFlame = createFlameShaderMaterial('#22d3ee', 0.5)
    const water = createWaterShaderMaterial('#0ea5e9', '#38bdf8', '#e0f2fe', 1.2)

    updateShaderTime(billboardFlame, 3.5)
    updateShaderTime(coneFlame, 2.2)
    updateShaderTime(water, 4.1)

    expect(billboardFlame.uniforms.uTime.value).toBe(3.5)
    expect(coneFlame.uniforms.uTime.value).toBe(2.2)
    expect(water.uniforms.uTime.value).toBe(4.1)
    expect(billboardFlame.fragmentShader).toContain('widthAtY')
    expect(water.fragmentShader).toContain('voronoiCaustic')

    billboardFlame.dispose()
    coneFlame.dispose()
    water.dispose()
  })
})
