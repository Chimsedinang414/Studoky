/**
 * NatureVFX25D — Painterly Living Environment VFX for all 11 2.5D Illustrated Arenas:
 * - Hand-painted procedural sprite textures (bamboo leaves, blossom petals, maple leaves,
 *   dandelion seeds, 6-point snowflakes, glossy ocean bubbles, star sparkles, mist puffs)
 * - Pixel-locked Brazier & Volcano rising ember sparks + warm pulsing glow pools
 * - Per-world themed Waterfall plunge mist clouds & arcing splash droplets
 * - Localized Tree Canopy dappled sunlit glints & leaf-shedding right from painted tree crowns
 * - Zero camera/terrain wobble: all motion is calm, localized, and never obscures the Sudoku board.
 */

import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  InstancedMesh,
  NormalBlending,
  Object3D,
  SRGBColorSpace,
  type Blending,
} from 'three'
import { useFrame } from '@react-three/fiber'
import type { MapId } from '../../../types/gameFlow'
import { useAppStore } from '../../../store/useAppStore'

export type NatureSpriteKind =
  | 'bambooLeaf'
  | 'blossomPetal'
  | 'mapleLeaf'
  | 'dandelionSeed'
  | 'snowflake'
  | 'waterBubble'
  | 'starSparkle'
  | 'emberGlow'
  | 'mistPuff'

const spriteTextureCache = new Map<NatureSpriteKind, CanvasTexture>()

function createCachedCanvasSprite(
  kind: NatureSpriteKind,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
): CanvasTexture {
  const existing = spriteTextureCache.get(kind)
  if (existing) return existing

  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    draw(ctx, size)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  spriteTextureCache.set(kind, tex)
  return tex
}

/** Generates and caches hand-painted botanical & elemental sprite textures. */
export function getNatureSpriteTexture(kind: NatureSpriteKind): CanvasTexture {
  const cached = spriteTextureCache.get(kind)
  if (cached) return cached

  switch (kind) {
    case 'bambooLeaf':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        ctx.save()
        ctx.translate(s * 0.5, s * 0.5)
        ctx.rotate(-0.35)
        const grad = ctx.createLinearGradient(-44, 0, 44, 0)
        grad.addColorStop(0, '#4d8b31')
        grad.addColorStop(0.55, '#86cf54')
        grad.addColorStop(1, '#d9f99d')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.moveTo(-48, 0)
        ctx.quadraticCurveTo(-8, -18, 48, 0)
        ctx.quadraticCurveTo(-8, 18, -48, 0)
        ctx.closePath()
        ctx.fill()
        // Crisp central leaf vein
        ctx.strokeStyle = 'rgba(240, 253, 212, 0.72)'
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.moveTo(-38, 0)
        ctx.lineTo(38, 0)
        ctx.stroke()
        ctx.restore()
      })

    case 'blossomPetal':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        ctx.save()
        ctx.translate(s * 0.5, s * 0.54)
        const grad = ctx.createRadialGradient(0, -10, 4, 0, 0, 44)
        grad.addColorStop(0, '#fff5f8')
        grad.addColorStop(0.55, '#fbcfe8')
        grad.addColorStop(1, '#f472b6')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.moveTo(0, 34)
        ctx.bezierCurveTo(-36, 12, -34, -36, -6, -34)
        ctx.lineTo(0, -24)
        ctx.lineTo(6, -34)
        ctx.bezierCurveTo(34, -36, 36, 12, 0, 34)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      })

    case 'mapleLeaf':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        ctx.save()
        ctx.translate(s * 0.5, s * 0.55)
        const grad = ctx.createLinearGradient(0, -44, 0, 36)
        grad.addColorStop(0, '#fef08a')
        grad.addColorStop(0.45, '#f97316')
        grad.addColorStop(1, '#b91c1c')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.moveTo(0, 34)
        ctx.lineTo(4, 16)
        ctx.lineTo(34, 20)
        ctx.lineTo(22, 2)
        ctx.lineTo(44, -10)
        ctx.lineTo(18, -14)
        ctx.lineTo(0, -48)
        ctx.lineTo(-18, -14)
        ctx.lineTo(-44, -10)
        ctx.lineTo(-22, 2)
        ctx.lineTo(-34, 20)
        ctx.lineTo(-4, 16)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = 'rgba(255, 245, 210, 0.55)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(0, 34)
        ctx.lineTo(0, -34)
        ctx.moveTo(0, 4)
        ctx.lineTo(24, -4)
        ctx.moveTo(0, 4)
        ctx.lineTo(-24, -4)
        ctx.stroke()
        ctx.restore()
      })

    case 'dandelionSeed':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        ctx.save()
        ctx.translate(s * 0.5, s * 0.52)
        // Slender stem & tiny golden seed
        ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.moveTo(0, 36)
        ctx.lineTo(0, -10)
        ctx.stroke()
        ctx.fillStyle = '#ca8a04'
        ctx.beginPath()
        ctx.ellipse(0, 38, 4.5, 7, 0, 0, Math.PI * 2)
        ctx.fill()
        // Parachute pappus filaments
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
        ctx.lineWidth = 2
        for (let i = -4; i <= 4; i++) {
          const ang = -Math.PI * 0.5 + i * 0.24
          ctx.beginPath()
          ctx.moveTo(0, -10)
          ctx.lineTo(Math.cos(ang) * 34, -10 + Math.sin(ang) * 30)
          ctx.stroke()
        }
        const puff = ctx.createRadialGradient(0, -24, 2, 0, -24, 34)
        puff.addColorStop(0, 'rgba(255, 255, 255, 0.72)')
        puff.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = puff
        ctx.beginPath()
        ctx.arc(0, -24, 34, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      })

    case 'snowflake':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        ctx.save()
        ctx.translate(s * 0.5, s * 0.5)
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 52)
        glow.addColorStop(0, 'rgba(255, 255, 255, 0.92)')
        glow.addColorStop(0.55, 'rgba(224, 242, 254, 0.42)')
        glow.addColorStop(1, 'rgba(224, 242, 254, 0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(0, 0, 52, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = '#ffffff'
        ctx.lineCap = 'round'
        ctx.lineWidth = 4
        for (let i = 0; i < 6; i++) {
          ctx.save()
          ctx.rotate((i * Math.PI) / 3)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(0, -40)
          ctx.moveTo(0, -24)
          ctx.lineTo(-10, -32)
          ctx.moveTo(0, -24)
          ctx.lineTo(10, -32)
          ctx.stroke()
          ctx.restore()
        }
        ctx.restore()
      })

    case 'waterBubble':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        ctx.save()
        ctx.translate(s * 0.5, s * 0.5)
        const body = ctx.createRadialGradient(-10, -12, 4, 0, 0, 44)
        body.addColorStop(0, 'rgba(255, 255, 255, 0.25)')
        body.addColorStop(0.7, 'rgba(103, 232, 249, 0.22)')
        body.addColorStop(0.92, 'rgba(165, 243, 252, 0.78)')
        body.addColorStop(1, 'rgba(165, 243, 252, 0)')
        ctx.fillStyle = body
        ctx.beginPath()
        ctx.arc(0, 0, 44, 0, Math.PI * 2)
        ctx.fill()
        // Crisp glossy crescent specular
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
        ctx.beginPath()
        ctx.ellipse(-15, -15, 11, 6, -0.7, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(16, 18, 4.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      })

    case 'starSparkle':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        ctx.save()
        ctx.translate(s * 0.5, s * 0.5)
        const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 50)
        halo.addColorStop(0, 'rgba(255, 255, 255, 1)')
        halo.addColorStop(0.35, 'rgba(255, 250, 220, 0.65)')
        halo.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = halo
        ctx.beginPath()
        ctx.arc(0, 0, 50, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 46 : 11
          const a = (i * Math.PI) / 4
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
        }
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      })

    case 'emberGlow':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        const grad = ctx.createRadialGradient(s * 0.5, s * 0.5, 2, s * 0.5, s * 0.5, s * 0.46)
        grad.addColorStop(0, 'rgba(255, 255, 240, 1)')
        grad.addColorStop(0.28, 'rgba(255, 230, 160, 0.85)')
        grad.addColorStop(0.62, 'rgba(255, 160, 70, 0.28)')
        grad.addColorStop(1, 'rgba(255, 120, 40, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, s, s)
      })

    case 'mistPuff':
      return createCachedCanvasSprite(kind, (ctx, s) => {
        const grad = ctx.createRadialGradient(s * 0.5, s * 0.5, 4, s * 0.5, s * 0.5, s * 0.48)
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.82)')
        grad.addColorStop(0.45, 'rgba(240, 249, 255, 0.44)')
        grad.addColorStop(0.78, 'rgba(224, 242, 254, 0.14)')
        grad.addColorStop(1, 'rgba(224, 242, 254, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, s, s)
      })
  }
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

function artUvToPlaneLocal(u: number, vTop: number, artW: number, artH: number): [number, number] {
  return [(u - 0.5) * artW, (0.5 - vTop) * artH]
}

interface MapNatureProfile {
  /** Primary drifting leaf / petal / snow / bubble particle sprite */
  particleKind: NatureSpriteKind
  particleColor: string
  particleCount: number
  particleScale: number
  particleMotion: 'fall' | 'rise' | 'drift'
  particleBlending: Blending
  /** Secondary soft glowing firefly / pollen / stardust layer */
  moteColor: string
  moteCount: number
  /** Waterfall plunge mist & leaping droplet tints */
  waterfallMistColor: string
  waterfallDropColor: string
  waterfallIntensity: number
  /** Extra glowing volcano crater UV (Prehistoric) */
  volcanoUv?: readonly [number, number]
  /** Painted tree canopy / bamboo / coral UV centers (strictly outside the Sudoku board) */
  canopyZones: readonly (readonly [number, number])[]
  canopyLeafColor: string
  canopyDappleColor: string
}

export const MAP_NATURE_PROFILES: Record<MapId, MapNatureProfile> = {
  vietnam: {
    particleKind: 'bambooLeaf',
    particleColor: '#bbf7d0',
    particleCount: 28,
    particleScale: 0.44,
    particleMotion: 'fall',
    particleBlending: NormalBlending,
    moteColor: '#fde047',
    moteCount: 24,
    waterfallMistColor: '#ecfeff',
    waterfallDropColor: '#ffffff',
    waterfallIntensity: 0.34,
    canopyZones: [
      [0.14, 0.32],
      [0.24, 0.21],
      [0.37, 0.15],
      [0.79, 0.29],
      [0.85, 0.42],
    ],
    canopyLeafColor: '#86efac',
    canopyDappleColor: '#fef9c3',
  },
  spring: {
    particleKind: 'blossomPetal',
    particleColor: '#fce7f3',
    particleCount: 34,
    particleScale: 0.34,
    particleMotion: 'fall',
    particleBlending: NormalBlending,
    moteColor: '#5eead4',
    moteCount: 26,
    waterfallMistColor: '#ecfeff',
    waterfallDropColor: '#ffffff',
    waterfallIntensity: 0.36,
    canopyZones: [
      [0.11, 0.37],
      [0.41, 0.13],
      [0.58, 0.15],
      [0.88, 0.36],
    ],
    canopyLeafColor: '#fbcfe8',
    canopyDappleColor: '#fef9c3',
  },
  autumn: {
    particleKind: 'mapleLeaf',
    particleColor: '#ffffff',
    particleCount: 44,
    particleScale: 0.46,
    particleMotion: 'fall',
    particleBlending: NormalBlending,
    moteColor: '#fde68a',
    moteCount: 20,
    waterfallMistColor: '#fef3c7',
    waterfallDropColor: '#fffbeb',
    waterfallIntensity: 0.34,
    canopyZones: [
      [0.14, 0.31],
      [0.39, 0.14],
      [0.54, 0.14],
      [0.84, 0.32],
      [0.9, 0.43],
    ],
    canopyLeafColor: '#fb923c',
    canopyDappleColor: '#fde047',
  },
  winter: {
    particleKind: 'snowflake',
    particleColor: '#f0f9ff',
    particleCount: 72,
    particleScale: 0.3,
    particleMotion: 'fall',
    particleBlending: AdditiveBlending,
    moteColor: '#7dd3fc',
    moteCount: 20,
    waterfallMistColor: '#e0f2fe',
    waterfallDropColor: '#f0f9ff',
    waterfallIntensity: 0.38,
    canopyZones: [
      [0.19, 0.29],
      [0.49, 0.12],
      [0.56, 0.14],
      [0.87, 0.32],
    ],
    canopyLeafColor: '#e0f2fe',
    canopyDappleColor: '#bae6fd',
  },
  ocean: {
    particleKind: 'waterBubble',
    particleColor: '#cffafe',
    particleCount: 42,
    particleScale: 0.34,
    particleMotion: 'rise',
    particleBlending: AdditiveBlending,
    moteColor: '#67e8f9',
    moteCount: 24,
    waterfallMistColor: '#a5f3fc',
    waterfallDropColor: '#ecfeff',
    waterfallIntensity: 0.34,
    canopyZones: [
      [0.19, 0.35],
      [0.33, 0.19],
      [0.77, 0.33],
      [0.83, 0.45],
    ],
    canopyLeafColor: '#67e8f9',
    canopyDappleColor: '#a5f3fc',
  },
  garden: {
    particleKind: 'dandelionSeed',
    particleColor: '#fffef5',
    particleCount: 30,
    particleScale: 0.42,
    particleMotion: 'drift',
    particleBlending: NormalBlending,
    moteColor: '#fef08a',
    moteCount: 28,
    waterfallMistColor: '#ecfeff',
    waterfallDropColor: '#ffffff',
    waterfallIntensity: 0.32,
    canopyZones: [
      [0.16, 0.31],
      [0.32, 0.16],
      [0.64, 0.17],
      [0.83, 0.34],
    ],
    canopyLeafColor: '#bbf7d0',
    canopyDappleColor: '#fef9c3',
  },
  candy: {
    particleKind: 'starSparkle',
    particleColor: '#fbcfe8',
    particleCount: 30,
    particleScale: 0.32,
    particleMotion: 'drift',
    particleBlending: AdditiveBlending,
    moteColor: '#fef08a',
    moteCount: 22,
    waterfallMistColor: '#fde68a',
    waterfallDropColor: '#fffbeb',
    waterfallIntensity: 0.28,
    canopyZones: [
      [0.16, 0.34],
      [0.44, 0.14],
      [0.82, 0.36],
    ],
    canopyLeafColor: '#f9a8d4',
    canopyDappleColor: '#fef08a',
  },
  toy: {
    particleKind: 'starSparkle',
    particleColor: '#fde68a',
    particleCount: 26,
    particleScale: 0.28,
    particleMotion: 'drift',
    particleBlending: AdditiveBlending,
    moteColor: '#93c5fd',
    moteCount: 20,
    waterfallMistColor: '#f8fafc',
    waterfallDropColor: '#e0f2fe',
    waterfallIntensity: 0.16,
    canopyZones: [
      [0.19, 0.32],
      [0.8, 0.33],
    ],
    canopyLeafColor: '#bae6fd',
    canopyDappleColor: '#fef9c3',
  },
  prehistoric: {
    particleKind: 'emberGlow',
    particleColor: '#fb923c',
    particleCount: 36,
    particleScale: 0.3,
    particleMotion: 'rise',
    particleBlending: AdditiveBlending,
    moteColor: '#fde047',
    moteCount: 22,
    waterfallMistColor: '#fb923c',
    waterfallDropColor: '#fef08a',
    waterfallIntensity: 0.42,
    volcanoUv: [0.415, 0.125],
    canopyZones: [
      [0.2, 0.38],
      [0.27, 0.26],
      [0.76, 0.33],
      [0.82, 0.46],
    ],
    canopyLeafColor: '#86efac',
    canopyDappleColor: '#fdba74',
  },
  planets: {
    particleKind: 'starSparkle',
    particleColor: '#e9d5ff',
    particleCount: 36,
    particleScale: 0.34,
    particleMotion: 'drift',
    particleBlending: AdditiveBlending,
    moteColor: '#67e8f9',
    moteCount: 24,
    waterfallMistColor: '#c4b5fd',
    waterfallDropColor: '#e0f2fe',
    waterfallIntensity: 0.2,
    canopyZones: [
      [0.2, 0.25],
      [0.78, 0.28],
    ],
    canopyLeafColor: '#c4b5fd',
    canopyDappleColor: '#67e8f9',
  },
  clockwork: {
    particleKind: 'emberGlow',
    particleColor: '#fde68a',
    particleCount: 26,
    particleScale: 0.26,
    particleMotion: 'rise',
    particleBlending: AdditiveBlending,
    moteColor: '#67e8f9',
    moteCount: 22,
    waterfallMistColor: '#e2e8f0',
    waterfallDropColor: '#f8fafc',
    waterfallIntensity: 0.3,
    canopyZones: [
      [0.21, 0.3],
      [0.78, 0.31],
    ],
    canopyLeafColor: '#fde68a',
    canopyDappleColor: '#bae6fd',
  },
}

/**
 * Pixel-locked rising glowing embers & warm pulsing glow halos over the 4 painted corner braziers
 * (and volcano crater on Prehistoric). Mounted inside the backdrop plane coordinate frame.
 */
export function BrazierEmbers25D({
  mapId,
  brazierCoords,
  brazierColors,
  artW,
  artH,
}: {
  mapId: MapId
  brazierCoords: readonly [number, number][]
  brazierColors: readonly string[]
  artW: number
  artH: number
}) {
  const profile = MAP_NATURE_PROFILES[mapId]
  const emberTex = useMemo(() => getNatureSpriteTexture('emberGlow'), [])
  const meshRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const volcanoXY = useMemo(
    () =>
      profile.volcanoUv
        ? artUvToPlaneLocal(profile.volcanoUv[0], profile.volcanoUv[1], artW, artH)
        : null,
    [profile.volcanoUv, artW, artH],
  )

  const seeds = useMemo(() => {
    const anchors: { x: number; y: number; color: string; height: number }[] = brazierCoords.map(
      ([x, y], idx) => ({
        x,
        y: y + 0.18,
        color: brazierColors[idx] ?? '#f97316',
        height: 1.65,
      }),
    )
    if (volcanoXY) {
      anchors.push({
        x: volcanoXY[0],
        y: volcanoXY[1],
        color: '#fb923c',
        height: 2.8,
      })
    }

    const perAnchor = 7
    const list: {
      baseX: number
      baseY: number
      height: number
      drift: number
      speed: number
      phase: number
      size: number
      color: Color
    }[] = []

    anchors.forEach((anc, aIdx) => {
      for (let j = 0; j < perAnchor; j++) {
        const idx = aIdx * perAnchor + j
        list.push({
          baseX: anc.x + (seededRand(idx * 2.1 + 1) - 0.5) * 0.42,
          baseY: anc.y,
          height: anc.height * (0.75 + seededRand(idx * 3.7 + 2) * 0.5),
          drift: 0.22 + seededRand(idx * 5.3 + 3) * 0.35,
          speed: 0.42 + seededRand(idx * 7.1 + 4) * 0.42,
          phase: seededRand(idx * 9.7 + 5),
          size: 0.11 + seededRand(idx * 11.3 + 6) * 0.12,
          color: new Color(anc.color).lerp(new Color('#fef9c3'), 0.45),
        })
      }
    })
    return list
  }, [brazierCoords, brazierColors, volcanoXY])

  useEffect(() => {
    if (!meshRef.current) return
    seeds.forEach((s, i) => {
      meshRef.current?.setColorAt(i, s.color)
    })
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true
    }
  }, [seeds])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.getElapsedTime()
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i]
      const cycle = (t * s.speed + s.phase) % 1
      const fade = Math.sin(cycle * Math.PI)
      dummy.position.set(
        s.baseX + Math.sin(t * 2.8 + s.phase * 12) * s.drift * cycle,
        s.baseY + cycle * s.height,
        0.07,
      )
      dummy.scale.setScalar(s.size * (0.35 + fade * 0.95))
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, seeds.length]}
      frustumCulled={false}
      renderOrder={-7}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={emberTex}
        transparent
        opacity={0.92}
        blending={AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  )
}

/**
 * Pixel-locked Waterfall Plunge Mist Clouds & Arcing Splash Droplets tinted accurately per world.
 */
export function WaterfallSpray25D({
  mapId,
  waterfalls,
  artW,
  artH,
}: {
  mapId: MapId
  waterfalls: readonly (readonly [number, number])[]
  artW: number
  artH: number
}) {
  const profile = MAP_NATURE_PROFILES[mapId]
  const mistTex = useMemo(() => getNatureSpriteTexture('mistPuff'), [])
  const dropTex = useMemo(
    () =>
      getNatureSpriteTexture(
        mapId === 'ocean' ? 'waterBubble' : mapId === 'prehistoric' ? 'emberGlow' : 'emberGlow',
      ),
    [mapId],
  )
  const mistMeshRef = useRef<InstancedMesh>(null)
  const dropMeshRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const mistSeeds = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const wf = waterfalls[i % waterfalls.length]
        const [bx, by] = artUvToPlaneLocal(wf[0], wf[1], artW, artH)
        return {
          baseX: bx + (seededRand(i * 3.1 + 1) - 0.5) * 1.45,
          baseY: by - 0.15,
          speed: 0.36 + seededRand(i * 7.7 + 2) * 0.34,
          phase: seededRand(i * 11.3 + 3),
          size: 0.95 + seededRand(i * 5.3 + 4) * 1.05,
        }
      }),
    [waterfalls, artW, artH],
  )

  const dropSeeds = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const wf = waterfalls[i % waterfalls.length]
        const [bx, by] = artUvToPlaneLocal(wf[0], wf[1], artW, artH)
        return {
          baseX: bx + (seededRand(i * 4.3 + 7) - 0.5) * 0.95,
          baseY: by,
          vx: (seededRand(i * 6.1 + 8) - 0.5) * 1.35,
          arcH: 0.55 + seededRand(i * 8.9 + 9) * 0.8,
          speed: 0.72 + seededRand(i * 5.7 + 10) * 0.55,
          phase: seededRand(i * 13.1 + 11),
          size: 0.11 + seededRand(i * 2.9 + 12) * 0.11,
        }
      }),
    [waterfalls, artW, artH],
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    if (mistMeshRef.current) {
      for (let i = 0; i < mistSeeds.length; i++) {
        const m = mistSeeds[i]
        const cycle = (t * m.speed + m.phase) % 1
        const s = m.size * (0.55 + Math.sin(cycle * Math.PI) * 0.78)
        dummy.position.set(
          m.baseX + Math.sin(t * 0.9 + m.phase * 6.28) * 0.25,
          m.baseY - 0.35 + cycle * 1.95,
          0.055,
        )
        dummy.scale.set(s * 1.18, s * 0.92, 1)
        dummy.rotation.set(0, 0, cycle * 0.6)
        dummy.updateMatrix()
        mistMeshRef.current.setMatrixAt(i, dummy.matrix)
      }
      mistMeshRef.current.instanceMatrix.needsUpdate = true
    }

    if (dropMeshRef.current) {
      for (let i = 0; i < dropSeeds.length; i++) {
        const d = dropSeeds[i]
        const cycle = (t * d.speed + d.phase) % 1
        const parabola = 4 * cycle * (1 - cycle)
        dummy.position.set(
          d.baseX + d.vx * cycle,
          d.baseY + parabola * d.arcH - 0.18,
          0.068,
        )
        dummy.scale.setScalar(d.size * (0.4 + parabola * 0.85))
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        dropMeshRef.current.setMatrixAt(i, dummy.matrix)
      }
      dropMeshRef.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      <instancedMesh
        ref={mistMeshRef}
        args={[undefined, undefined, mistSeeds.length]}
        frustumCulled={false}
        renderOrder={-8}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={mistTex}
          color={profile.waterfallMistColor}
          transparent
          opacity={profile.waterfallIntensity}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>

      <instancedMesh
        ref={dropMeshRef}
        args={[undefined, undefined, dropSeeds.length]}
        frustumCulled={false}
        renderOrder={-7}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={dropTex}
          color={profile.waterfallDropColor}
          transparent
          opacity={0.78}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  )
}

/**
 * Pixel-locked Tree Canopy Dappled Sunlight & Localized Leaf-Shedding:
 * Brings painted trees, bamboo groves, pines & corals gently to life right at their crowns
 * while leaving the ground and Sudoku board 100% rock-steady.
 */
export function CanopyFoliageLife25D({
  mapId,
  artW,
  artH,
}: {
  mapId: MapId
  artW: number
  artH: number
}) {
  const enableWeatherParticles = useAppStore((s) => s.settings.enableWeatherParticles)
  const profile = MAP_NATURE_PROFILES[mapId]
  const leafTex = useMemo(() => getNatureSpriteTexture(profile.particleKind), [profile.particleKind])
  const dappleTex = useMemo(() => getNatureSpriteTexture('mistPuff'), [])
  const leafRef = useRef<InstancedMesh>(null)
  const dappleRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const canopyCenters = useMemo(
    () => profile.canopyZones.map(([u, v]) => artUvToPlaneLocal(u, v, artW, artH)),
    [profile.canopyZones, artW, artH],
  )

  const leafSeeds = useMemo(() => {
    const perCanopy = 4
    const list: {
      baseX: number
      baseY: number
      driftX: number
      dropY: number
      speed: number
      phase: number
      size: number
      spin: number
    }[] = []

    canopyCenters.forEach(([cx, cy], cIdx) => {
      for (let j = 0; j < perCanopy; j++) {
        const idx = cIdx * perCanopy + j
        list.push({
          baseX: cx + (seededRand(idx * 2.7 + 1) - 0.5) * 1.85,
          baseY: cy + (seededRand(idx * 4.1 + 2) - 0.5) * 1.15,
          driftX: 0.75 + seededRand(idx * 5.9 + 3) * 1.25,
          dropY: 2.1 + seededRand(idx * 7.3 + 4) * 1.65,
          speed: 0.14 + seededRand(idx * 8.9 + 5) * 0.13,
          phase: seededRand(idx * 10.7 + 6),
          size: profile.particleScale * (0.65 + seededRand(idx * 12.1 + 7) * 0.5),
          spin: (seededRand(idx * 14.3 + 8) - 0.5) * 2.8,
        })
      }
    })
    return list
  }, [canopyCenters, profile.particleScale])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    if (dappleRef.current) {
      for (let i = 0; i < canopyCenters.length; i++) {
        const [cx, cy] = canopyCenters[i]
        const pulse = 1.9 + Math.sin(t * 0.85 + i * 1.6) * 0.35
        dummy.position.set(
          cx + Math.sin(t * 0.65 + i * 2.1) * 0.18,
          cy + Math.cos(t * 0.55 + i * 1.4) * 0.12,
          0.035,
        )
        dummy.scale.set(pulse, pulse * 0.78, 1)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        dappleRef.current.setMatrixAt(i, dummy.matrix)
      }
      dappleRef.current.instanceMatrix.needsUpdate = true
    }

    if (leafRef.current && enableWeatherParticles) {
      for (let i = 0; i < leafSeeds.length; i++) {
        const l = leafSeeds[i]
        const cycle = (t * l.speed + l.phase) % 1
        const env = Math.sin(cycle * Math.PI)
        const dirY = profile.particleMotion === 'rise' ? 1 : -1
        const swayX = Math.sin(t * 1.7 + l.phase * 9.0) * 0.42
        dummy.position.set(
          l.baseX + cycle * l.driftX + swayX,
          l.baseY + dirY * cycle * l.dropY,
          0.072,
        )
        dummy.scale.setScalar(l.size * (0.35 + env * 0.8))
        dummy.rotation.set(0, 0, t * l.spin + l.phase * 6.28)
        dummy.updateMatrix()
        leafRef.current.setMatrixAt(i, dummy.matrix)
      }
      leafRef.current.instanceMatrix.needsUpdate = true
    }
  })

  if (canopyCenters.length === 0) return null

  return (
    <group>
      {/* Subtle sunlit dappled breeze glints across painted tree crowns */}
      <instancedMesh
        ref={dappleRef}
        args={[undefined, undefined, canopyCenters.length]}
        frustumCulled={false}
        renderOrder={-9}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={dappleTex}
          color={profile.canopyDappleColor}
          transparent
          opacity={0.14}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Localized leaves/petals/spores gently detaching from painted tree crowns */}
      {enableWeatherParticles && (
        <instancedMesh
          ref={leafRef}
          args={[undefined, undefined, leafSeeds.length]}
          frustumCulled={false}
          renderOrder={-6}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={leafTex}
            color={profile.canopyLeafColor}
            transparent
            opacity={0.86}
            blending={profile.particleBlending}
            depthWrite={false}
            side={DoubleSide}
            toneMapped={false}
          />
        </instancedMesh>
      )}
    </group>
  )
}

/**
 * Rich Foreground Nature & Weather Atmosphere (replaces blocky geometric octahedrons):
 * Combines custom painted botanical/elemental sprites with soft glowing fireflies / motes.
 */
export function LivingNatureAtmosphere25D({ mapId }: { mapId: MapId }) {
  const enableWeatherParticles = useAppStore((s) => s.settings.enableWeatherParticles)
  const profile = MAP_NATURE_PROFILES[mapId]
  const primaryTex = useMemo(() => getNatureSpriteTexture(profile.particleKind), [profile.particleKind])
  const moteTex = useMemo(() => getNatureSpriteTexture('emberGlow'), [])

  const primaryRef = useRef<InstancedMesh>(null)
  const moteRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const primarySeeds = useMemo(
    () =>
      Array.from({ length: profile.particleCount }, (_, i) => ({
        x: (seededRand(i * 1.7 + 1) - 0.5) * 24,
        y: seededRand(i * 2.3 + 2) * 14 - 1.5,
        z: (seededRand(i * 3.1 + 3) - 0.5) * 24,
        speed: 0.48 + seededRand(i * 4.7 + 4) * 0.85,
        phase: seededRand(i * 5.9 + 5) * Math.PI * 2,
        scale: profile.particleScale * (0.65 + seededRand(i * 6.3 + 6) * 0.65),
        spin: (seededRand(i * 7.9 + 7) - 0.5) * 2.2,
      })),
    [profile.particleCount, profile.particleScale],
  )

  const moteSeeds = useMemo(
    () =>
      Array.from({ length: profile.moteCount }, (_, i) => ({
        x: (seededRand(i * 2.9 + 31) - 0.5) * 20,
        y: 0.8 + seededRand(i * 3.7 + 32) * 7.5,
        z: (seededRand(i * 4.3 + 33) - 0.5) * 20,
        speed: 0.5 + seededRand(i * 5.1 + 34) * 0.65,
        phase: seededRand(i * 6.7 + 35) * Math.PI * 2,
        scale: 0.18 + seededRand(i * 8.3 + 36) * 0.16,
      })),
    [profile.moteCount],
  )

  useFrame(({ clock, camera }) => {
    if (!enableWeatherParticles) return
    const t = clock.getElapsedTime()

    if (primaryRef.current) {
      const yRange = 14
      for (let i = 0; i < primarySeeds.length; i++) {
        const s = primarySeeds[i]
        let x = s.x
        let y = s.y
        let z = s.z

        if (profile.particleMotion === 'fall') {
          y = (((s.y - t * s.speed) % yRange) + yRange) % yRange - 1.8
          x = s.x + Math.sin(t * 1.15 + s.phase) * 1.15
          z = s.z + Math.cos(t * 0.95 + s.phase) * 0.9
        } else if (profile.particleMotion === 'rise') {
          y = (((s.y + t * s.speed) % yRange) + yRange) % yRange - 1.8
          x = s.x + Math.sin(t * 1.3 + s.phase) * 0.65
          z = s.z + Math.cos(t * 1.1 + s.phase) * 0.55
        } else {
          x = s.x + Math.sin(t * s.speed * 0.65 + s.phase) * 1.35
          y = 0.8 + ((s.y + Math.sin(t * 0.55 + s.phase) * 1.2 + 8) % 9.5)
          z = s.z + Math.cos(t * s.speed * 0.55 + s.phase) * 1.1
        }

        dummy.position.set(x, y, z)
        dummy.quaternion.copy(camera.quaternion)
        if (profile.particleMotion === 'fall') {
          dummy.rotateZ(Math.sin(t * 1.6 + s.phase) * 0.75 + s.spin * 0.4)
        }
        const scalePulse =
          profile.particleKind === 'starSparkle'
            ? s.scale * (0.65 + 0.45 * Math.sin(t * 3.1 + s.phase))
            : s.scale
        dummy.scale.setScalar(scalePulse)
        dummy.updateMatrix()
        primaryRef.current.setMatrixAt(i, dummy.matrix)
      }
      primaryRef.current.instanceMatrix.needsUpdate = true
    }

    if (moteRef.current) {
      for (let i = 0; i < moteSeeds.length; i++) {
        const m = moteSeeds[i]
        dummy.position.set(
          m.x + Math.sin(t * m.speed * 0.75 + m.phase) * 0.85,
          m.y + Math.sin(t * m.speed * 1.1 + m.phase) * 0.55,
          m.z + Math.cos(t * m.speed * 0.7 + m.phase) * 0.85,
        )
        dummy.quaternion.copy(camera.quaternion)
        const pulse = m.scale * (0.45 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + m.phase), 1.6))
        dummy.scale.setScalar(pulse)
        dummy.updateMatrix()
        moteRef.current.setMatrixAt(i, dummy.matrix)
      }
      moteRef.current.instanceMatrix.needsUpdate = true
    }
  })

  if (!enableWeatherParticles) return null

  return (
    <group>
      <instancedMesh
        ref={primaryRef}
        args={[undefined, undefined, primarySeeds.length]}
        frustumCulled={false}
        renderOrder={8}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={primaryTex}
          color={profile.particleColor}
          transparent
          opacity={0.9}
          blending={profile.particleBlending}
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </instancedMesh>

      <instancedMesh
        ref={moteRef}
        args={[undefined, undefined, moteSeeds.length]}
        frustumCulled={false}
        renderOrder={9}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={moteTex}
          color={profile.moteColor}
          transparent
          opacity={0.78}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  )
}
