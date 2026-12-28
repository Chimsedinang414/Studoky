/**
 * organicGeometries — Cached Vertex-Sculpted Organic BufferGeometries.
 *
 * Replaces stiff geometric cones, spheres, and sharp cubes with soft, hand-sculpted
 * organic shapes:
 * - Scalloped drooping pine-bough skirts (replaces rigid `<coneGeometry>`)
 * - Lumpy cloud-like foliage crowns (replaces bare `<sphereGeometry>`)
 * - Sculpted weathered cliff boulders with soft rounded facets
 * - Pillowy undulating snow drifts
 */

import {
  BufferGeometry,
  ConeGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  Vector3,
} from 'three'

const geometryCache = new Map<string, BufferGeometry>()

function smoothNoise3D(x: number, y: number, z: number, seed: number): number {
  const s = seed * 1.73
  const a = Math.sin(x * 2.4 + s) * Math.cos(y * 2.1 - s * 0.6) * Math.sin(z * 2.3 + s * 0.4)
  const b = Math.sin((x + z) * 4.1 - s * 1.2) * Math.cos((y - x) * 3.7 + s * 0.9) * 0.45
  return a + b
}

/**
 * 1. Sculpted Organic Pine Bough Tier:
 * Takes a segmented cone and gently flares, scallops, and droops its lower skirt
 * into soft layered bough tips so pine trees look cozy and organic instead of rigid pyramids.
 */
export function getOrganicPineTierGeometry(
  radius: number,
  height: number,
  flutes = 7,
  seed = 1,
): BufferGeometry {
  const key = `pine:${radius.toFixed(2)}:${height.toFixed(2)}:${flutes}:${seed}`
  const cached = geometryCache.get(key)
  if (cached) return cached

  const geom = new ConeGeometry(radius, height, 21, 5, false)
  const pos = geom.attributes.position
  const v = new Vector3()

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const normalizedY = (v.y + height * 0.5) / height // 0 at bottom rim, 1 at tip
    const angle = Math.atan2(v.z, v.x)
    const radialDist = Math.hypot(v.x, v.z)

    if (radialDist > 0.001) {
      // Scalloped bough lobes strongest near the bottom skirt
      const skirtWeight = Math.pow(1 - normalizedY, 1.35)
      const lobe = Math.cos(angle * flutes + seed * 1.9) * 0.14 + Math.sin(angle * (flutes - 2) - seed) * 0.06
      const flare = 1 + lobe * skirtWeight + Math.sin(normalizedY * Math.PI) * 0.06
      v.x *= flare
      v.z *= flare

      // Soft bough droop at outer tips
      const droop = -Math.max(0, lobe) * 0.16 * skirtWeight * height
      v.y += droop
    }

    pos.setXYZ(i, v.x, v.y, v.z)
  }

  geom.computeVertexNormals()
  geometryCache.set(key, geom)
  return geom
}

/**
 * 2. Soft Cloud-Like Organic Foliage Canopy Puff:
 * Replaces sterile smooth spheres on maple/oak/blossom trees & bushes with soft bumpy leaf clusters.
 */
export function getOrganicCanopyGeometry(
  radius = 1,
  seed = 1,
  bumpiness = 0.16,
): BufferGeometry {
  const key = `canopy:${radius.toFixed(2)}:${seed}:${bumpiness.toFixed(2)}`
  const cached = geometryCache.get(key)
  if (cached) return cached

  const geom = new IcosahedronGeometry(radius, 3)
  const pos = geom.attributes.position
  const v = new Vector3()

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const dir = v.clone().normalize()
    const n = smoothNoise3D(dir.x * 1.35, dir.y * 1.35, dir.z * 1.35, seed)
    // Slightly flatten bottom of canopy for natural cozy silhouette
    const flattenBottom = dir.y < 0 ? 1 - Math.abs(dir.y) * 0.16 : 1
    const r = radius * (1 + n * bumpiness) * flattenBottom
    v.copy(dir).multiplyScalar(r)
    pos.setXYZ(i, v.x, v.y, v.z)
  }

  geom.computeVertexNormals()
  geometryCache.set(key, geom)
  return geom
}

/**
 * 3. Sculpted Stylized Cliff Boulder / Stone Slab:
 * Organic beveled rock volume with chiseled uneven faces & soft edges.
 */
export function getSculptedRockGeometry(
  scaleX = 1,
  scaleY = 1,
  scaleZ = 1,
  seed = 1,
): BufferGeometry {
  const key = `rock:${scaleX.toFixed(2)}:${scaleY.toFixed(2)}:${scaleZ.toFixed(2)}:${seed}`
  const cached = geometryCache.get(key)
  if (cached) return cached

  const geom = new IcosahedronGeometry(1, 2)
  const pos = geom.attributes.position
  const v = new Vector3()

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const dir = v.clone().normalize()
    const n = smoothNoise3D(dir.x * 1.1, dir.y * 1.4, dir.z * 1.1, seed)
    // Flatten top slightly so snow/moss sits naturally on rocks
    const topFlatten = dir.y > 0.55 ? 0.88 : 1.0
    const mult = 0.88 + n * 0.16
    pos.setXYZ(
      i,
      dir.x * scaleX * mult,
      dir.y * scaleY * mult * topFlatten,
      dir.z * scaleZ * mult,
    )
  }

  geom.computeVertexNormals()
  geometryCache.set(key, geom)
  return geom
}

/**
 * 4. Pillowy Soft Snow Mound / Organic Ground Drift
 */
export function getSoftSnowPillowGeometry(
  radiusX = 1,
  height = 0.35,
  radiusZ = 1,
  seed = 1,
): BufferGeometry {
  const key = `snow:${radiusX.toFixed(2)}:${height.toFixed(2)}:${radiusZ.toFixed(2)}:${seed}`
  const cached = geometryCache.get(key)
  if (cached) return cached

  const geom = new SphereGeometry(1, 16, 12)
  const pos = geom.attributes.position
  const v = new Vector3()

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const n = smoothNoise3D(v.x * 1.6, v.y * 1.2, v.z * 1.6, seed)
    const yClamped = v.y < 0 ? v.y * 0.25 : v.y
    pos.setXYZ(
      i,
      v.x * radiusX * (1 + n * 0.08),
      yClamped * height * (1 + n * 0.12),
      v.z * radiusZ * (1 + n * 0.08),
    )
  }

  geom.computeVertexNormals()
  geometryCache.set(key, geom)
  return geom
}
