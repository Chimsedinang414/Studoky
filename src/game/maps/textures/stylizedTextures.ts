/**
 * stylizedTextures — Procedural Hand-Painted Stylized Albedo & Bump Maps.
 *
 * Eliminates the "hard plastic solid-color" look by giving rocks, masonry, turf,
 * snow, wood planks, bark, tree foliage, and plush mascots painterly brush strokes,
 * subtle vertical AO gradients, and micro bump relief — generated once & cached.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import type { MapId } from '../../../types/gameFlow'
import { SEASONAL_PALETTES } from '../mapTypes'

export interface MaterialTexturePair {
  map: CanvasTexture
  bumpMap: CanvasTexture
}

const pairCache = new Map<string, MaterialTexturePair>()
const singleCache = new Map<string, CanvasTexture>()

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): CanvasTexture {
  const tex = new CanvasTexture(canvas)
  if (isColor) {
    tex.colorSpace = SRGBColorSpace
  }
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/**
 * 1. Painterly Layered Cliff Rock (Albedo + Bump)
 * Horizontal geological strata, watercolor brush strokes, dark crevice lines & moss/frost flecks.
 */
export function getCliffRockTextures(mapId: MapId): MaterialTexturePair {
  const key = `cliff:${mapId}`
  const cached = pairCache.get(key)
  if (cached) return cached

  const palette = SEASONAL_PALETTES[mapId]
  const size = 256

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const ctx = colorCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  if (ctx && bCtx) {
    // Vertical cliff gradient (lighter weathered top, richer darker base for natural AO)
    const grad = ctx.createLinearGradient(0, 0, 0, size)
    grad.addColorStop(0, palette.cliffUpper)
    grad.addColorStop(0.52, palette.cliffAccent)
    grad.addColorStop(1, palette.cliffLower)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    bCtx.fillStyle = '#808080'
    bCtx.fillRect(0, 0, size, size)

    // Painterly horizontal rock ledges & gouache stone strokes
    for (let i = 0; i < 64; i++) {
      const rx = hash2D(i, 1, 11) * size
      const ry = hash2D(i, 2, 17) * size
      const rw = 26 + hash2D(i, 3, 23) * 68
      const rh = 10 + hash2D(i, 4, 29) * 24
      const light = hash2D(i, 5, 31) > 0.45

      ctx.fillStyle = light ? 'rgba(255, 248, 235, 0.11)' : 'rgba(15, 20, 32, 0.16)'
      ctx.beginPath()
      ctx.roundRect(rx - rw * 0.5, ry - rh * 0.5, rw, rh, 6)
      ctx.fill()

      bCtx.fillStyle = light ? 'rgba(220, 220, 220, 0.25)' : 'rgba(45, 45, 45, 0.28)'
      bCtx.beginPath()
      bCtx.roundRect(rx - rw * 0.5, ry - rh * 0.5, rw, rh, 6)
      bCtx.fill()
    }

    // Chiseled strata cracks
    ctx.strokeStyle = 'rgba(18, 16, 22, 0.34)'
    ctx.lineWidth = 2.2
    bCtx.strokeStyle = 'rgba(20, 20, 20, 0.55)'
    bCtx.lineWidth = 2.6
    for (let row = 0; row < 6; row++) {
      const baseY = 22 + row * 40
      ctx.beginPath()
      bCtx.beginPath()
      ctx.moveTo(0, baseY)
      bCtx.moveTo(0, baseY)
      for (let x = 24; x <= size; x += 24) {
        const yOff = (hash2D(x, row, 43) - 0.5) * 14
        ctx.lineTo(x, baseY + yOff)
        bCtx.lineTo(x, baseY + yOff)
      }
      ctx.stroke()
      bCtx.stroke()
    }

    // Seasonal speckles (frost / moss / amber grit)
    const accentDot =
      mapId === 'winter'
        ? 'rgba(224, 242, 254, 0.22)'
        : mapId === 'spring'
          ? 'rgba(134, 239, 172, 0.18)'
          : 'rgba(251, 191, 36, 0.16)'
    ctx.fillStyle = accentDot
    for (let i = 0; i < 90; i++) {
      const px = hash2D(i, 7, 51) * size
      const py = hash2D(i, 8, 53) * size * 0.6
      const r = 1.5 + hash2D(i, 9, 59) * 3.5
      ctx.beginPath()
      ctx.arc(px, py, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const pair: MaterialTexturePair = {
    map: finalizeTexture(colorCanvas, true, 2, 1),
    bumpMap: finalizeTexture(bumpCanvas, false, 2, 1),
  }
  pairCache.set(key, pair)
  return pair
}

/**
 * 2. Soft Painterly Top Terrain Texture (Snow / Lush Grass / Autumn Meadow)
 */
export function getTurfTextures(mapId: MapId): MaterialTexturePair {
  const key = `turf:${mapId}`
  const cached = pairCache.get(key)
  if (cached) return cached

  const palette = SEASONAL_PALETTES[mapId]
  const size = 256

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const ctx = colorCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  if (ctx && bCtx) {
    ctx.fillStyle = palette.topTurf
    ctx.fillRect(0, 0, size, size)
    bCtx.fillStyle = '#808080'
    bCtx.fillRect(0, 0, size, size)

    // Soft painterly clouds of color variation (no flat plastic sheen)
    for (let i = 0; i < 85; i++) {
      const cx = hash2D(i, 1, 71) * size
      const cy = hash2D(i, 2, 73) * size
      const rad = 14 + hash2D(i, 3, 79) * 34
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad)
      if (mapId === 'winter' || mapId === 'ocean' || mapId === 'planets') {
        const cool = hash2D(i, 4, 83) > 0.5
        g.addColorStop(0, cool ? 'rgba(103, 232, 249, 0.24)' : 'rgba(255, 255, 255, 0.28)')
        g.addColorStop(1, 'rgba(255, 255, 255, 0)')
      } else if (
        mapId === 'spring' ||
        mapId === 'vietnam' ||
        mapId === 'garden' ||
        mapId === 'toy' ||
        mapId === 'prehistoric'
      ) {
        const bright = hash2D(i, 4, 83) > 0.5
        g.addColorStop(0, bright ? 'rgba(187, 247, 208, 0.24)' : 'rgba(54, 112, 46, 0.22)')
        g.addColorStop(1, 'rgba(119, 171, 86, 0)')
      } else {
        const warm = hash2D(i, 4, 83) > 0.45
        g.addColorStop(0, warm ? 'rgba(251, 191, 36, 0.24)' : 'rgba(146, 64, 14, 0.22)')
        g.addColorStop(1, 'rgba(179, 139, 64, 0)')
      }
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, Math.PI * 2)
      ctx.fill()

      const bg = bCtx.createRadialGradient(cx, cy, 1, cx, cy, rad * 0.7)
      bg.addColorStop(0, hash2D(i, 5, 89) > 0.5 ? 'rgba(175,175,175,0.22)' : 'rgba(95,95,95,0.22)')
      bg.addColorStop(1, 'rgba(128,128,128,0)')
      bCtx.fillStyle = bg
      bCtx.beginPath()
      bCtx.arc(cx, cy, rad * 0.7, 0, Math.PI * 2)
      bCtx.fill()
    }

    // Fine hand-painted grass tufts / snow sparkles / fallen leaf strokes
    for (let i = 0; i < 200; i++) {
      const px = hash2D(i, 6, 97) * size
      const py = hash2D(i, 7, 101) * size
      if (mapId === 'winter') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)'
        ctx.fillRect(px, py, 2, 2)
      } else {
        ctx.strokeStyle =
          mapId === 'spring'
            ? hash2D(i, 8, 103) > 0.5
              ? 'rgba(63, 122, 48, 0.38)'
              : 'rgba(217, 249, 157, 0.35)'
            : hash2D(i, 8, 103) > 0.5
              ? 'rgba(180, 83, 9, 0.38)'
              : 'rgba(253, 224, 71, 0.32)'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(px + (hash2D(i, 9, 107) - 0.5) * 6, py - 5 - hash2D(i, 10, 109) * 5)
        ctx.stroke()
      }
    }
  }

  const pair: MaterialTexturePair = {
    map: finalizeTexture(colorCanvas, true, 4, 4),
    bumpMap: finalizeTexture(bumpCanvas, false, 4, 4),
  }
  pairCache.set(key, pair)
  return pair
}

/**
 * 3. Hand-Chiseled Ashlar Masonry Stone (Arena Frame, Archway, Portal, Braziers)
 */
export function getMasonryTextures(mapId: MapId): MaterialTexturePair {
  const key = `masonry:${mapId}`
  const cached = pairCache.get(key)
  if (cached) return cached

  const palette = SEASONAL_PALETTES[mapId]
  const size = 256

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const ctx = colorCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  if (ctx && bCtx) {
    ctx.fillStyle = palette.frameStone
    ctx.fillRect(0, 0, size, size)
    bCtx.fillStyle = '#888888'
    bCtx.fillRect(0, 0, size, size)

    const rows = 4
    const rowH = size / rows
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 32
      for (let c = -1; c < 5; c++) {
        const x = c * 64 + offset
        const y = r * rowH
        const shade = (hash2D(c, r, 131) - 0.5) * 28
        ctx.fillStyle =
          shade >= 0
            ? `rgba(255, 250, 240, ${(shade / 180).toFixed(3)})`
            : `rgba(15, 23, 42, ${(-shade / 160).toFixed(3)})`
        ctx.fillRect(x + 2, y + 2, 60, rowH - 4)

        // Bright hand-painted chiseled top edge highlight (classic TFT/hand-painted trick!)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(x + 3, y + 4)
        ctx.lineTo(x + 61, y + 4)
        ctx.stroke()

        // Mortar seam
        ctx.strokeStyle = 'rgba(15, 20, 30, 0.35)'
        ctx.lineWidth = 2.5
        ctx.strokeRect(x + 1, y + 1, 62, rowH - 2)

        bCtx.strokeStyle = '#252525'
        bCtx.lineWidth = 3.5
        bCtx.strokeRect(x + 1, y + 1, 62, rowH - 2)
      }
    }

    // Soft stone grain speckles
    for (let i = 0; i < 240; i++) {
      const px = hash2D(i, 1, 149) * size
      const py = hash2D(i, 2, 151) * size
      const bright = hash2D(i, 3, 157) > 0.5
      ctx.fillStyle = bright ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.1)'
      ctx.fillRect(px, py, 2.5, 2.5)
      bCtx.fillStyle = bright ? 'rgba(210,210,210,0.22)' : 'rgba(60,60,60,0.22)'
      bCtx.fillRect(px, py, 3, 3)
    }
  }

  const pair: MaterialTexturePair = {
    map: finalizeTexture(colorCanvas, true, 1, 1),
    bumpMap: finalizeTexture(bumpCanvas, false, 1, 1),
  }
  pairCache.set(key, pair)
  return pair
}

/**
 * 4. Hand-Painted Wood Plank / Bark Texture (Bridges, Fences, Chests, Decks, Trunks)
 */
export function getWoodTextures(variant: 'plank' | 'bark' | 'birch' = 'plank'): MaterialTexturePair {
  const key = `wood:${variant}`
  const cached = pairCache.get(key)
  if (cached) return cached

  const size = 256
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const ctx = colorCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  if (ctx && bCtx) {
    if (variant === 'birch') {
      ctx.fillStyle = '#edeae0'
      ctx.fillRect(0, 0, size, size)
      bCtx.fillStyle = '#888888'
      bCtx.fillRect(0, 0, size, size)

      for (let i = 0; i < 40; i++) {
        const x = hash2D(i, 1, 173) * size
        const y = hash2D(i, 2, 179) * size
        const w = 14 + hash2D(i, 3, 181) * 34
        const h = 3 + hash2D(i, 4, 191) * 5
        ctx.fillStyle = i % 3 === 0 ? 'rgba(51, 45, 40, 0.72)' : 'rgba(120, 113, 108, 0.35)'
        ctx.fillRect(x, y, w, h)
        bCtx.fillStyle = '#404040'
        bCtx.fillRect(x, y, w, h)
      }
    } else {
      const base = variant === 'bark' ? '#5c3c24' : '#7c4e2d'
      ctx.fillStyle = base
      ctx.fillRect(0, 0, size, size)
      bCtx.fillStyle = '#808080'
      bCtx.fillRect(0, 0, size, size)

      // Flowing painterly wood grain ribbons
      for (let i = 0; i < 55; i++) {
        const y = (i / 55) * size
        ctx.strokeStyle =
          i % 2 === 0 ? 'rgba(255, 224, 182, 0.13)' : 'rgba(38, 22, 12, 0.24)'
        ctx.lineWidth = 2 + hash2D(i, 1, 193) * 3.5
        ctx.beginPath()
        ctx.moveTo(0, y)
        for (let x = 24; x <= size; x += 24) {
          ctx.lineTo(x, y + Math.sin(x * 0.04 + i * 0.7) * 4.5)
        }
        ctx.stroke()

        bCtx.strokeStyle = i % 2 === 0 ? 'rgba(180,180,180,0.28)' : 'rgba(55,55,55,0.32)'
        bCtx.lineWidth = 2.5
        bCtx.beginPath()
        bCtx.moveTo(0, y)
        for (let x = 24; x <= size; x += 24) {
          bCtx.lineTo(x, y + Math.sin(x * 0.04 + i * 0.7) * 4.5)
        }
        bCtx.stroke()
      }

      if (variant === 'plank') {
        // Horizontal plank seams
        ctx.strokeStyle = 'rgba(24, 14, 8, 0.5)'
        ctx.lineWidth = 3
        bCtx.strokeStyle = '#181818'
        bCtx.lineWidth = 4
        for (let p = 1; p < 4; p++) {
          const py = p * 64
          ctx.beginPath()
          ctx.moveTo(0, py)
          ctx.lineTo(size, py)
          ctx.stroke()
          bCtx.beginPath()
          bCtx.moveTo(0, py)
          bCtx.lineTo(size, py)
          bCtx.stroke()
        }
      }
    }
  }

  const pair: MaterialTexturePair = {
    map: finalizeTexture(colorCanvas, true, 1, 1),
    bumpMap: finalizeTexture(bumpCanvas, false, 1, 1),
  }
  pairCache.set(key, pair)
  return pair
}

/**
 * 5. Painterly Dappled Tree Foliage Texture (512×512 Ghibli/TFT hand-painted leaf clusters!)
 * Soft vertical sunlit-crown to cool-shadow gradient + layered botanical leaf fans & rim highlights.
 */
export function getFoliageTexture(
  topHex: string,
  midHex: string,
  bottomHex: string,
  snowTipped = false,
): CanvasTexture {
  const key = `foliage:${topHex}:${midHex}:${bottomHex}:${snowTipped ? 'S' : 'N'}`
  const cached = singleCache.get(key)
  if (cached) return cached

  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size)
    grad.addColorStop(0, snowTipped ? '#f0f9ff' : topHex)
    grad.addColorStop(snowTipped ? 0.28 : 0.44, midHex)
    grad.addColorStop(1, bottomHex)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    // Layer 1: Deep soft canopy ambient occlusion recesses
    for (let i = 0; i < 95; i++) {
      const cx = hash2D(i, 1, 205) * size
      const cy = size * 0.22 + hash2D(i, 2, 207) * size * 0.78
      const rad = 18 + hash2D(i, 3, 209) * 32
      const ao = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad)
      ao.addColorStop(0, 'rgba(8, 18, 24, 0.24)')
      ao.addColorStop(1, 'rgba(8, 18, 24, 0)')
      ctx.fillStyle = ao
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, Math.PI * 2)
      ctx.fill()
    }

    // Layer 2: Hand-painted pointed leaf-cluster fans (3-blade tufts)
    for (let i = 0; i < 220; i++) {
      const cx = hash2D(i, 1, 211) * size
      const cy = hash2D(i, 2, 223) * size
      const heightRatio = 1 - cy / size // 1 near sunlit crown top, 0 near underside
      const baseAngle = hash2D(i, 5, 233) * Math.PI * 2
      const bladeLen = 12 + hash2D(i, 3, 227) * 16
      const bladeW = 5 + hash2D(i, 4, 229) * 6
      const isHighlight = hash2D(i, 6, 239) < 0.34 + heightRatio * 0.42

      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(baseAngle)
      ctx.fillStyle = isHighlight
        ? `rgba(255, 253, 232, ${(0.12 + heightRatio * 0.2).toFixed(3)})`
        : `rgba(10, 22, 20, ${(0.14 + (1 - heightRatio) * 0.16).toFixed(3)})`

      for (let b = -1; b <= 1; b++) {
        ctx.save()
        ctx.rotate(b * 0.44)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(bladeLen * 0.5, -bladeW, bladeLen, 0)
        ctx.quadraticCurveTo(bladeLen * 0.5, bladeW, 0, 0)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()
    }

    // Layer 3: Crisp sunlit top-edge paint dabs for rich painterly volume
    for (let i = 0; i < 90; i++) {
      const cx = hash2D(i, 7, 243) * size
      const cy = hash2D(i, 8, 245) * size * 0.48
      const r = 4 + hash2D(i, 9, 247) * 7
      ctx.fillStyle = 'rgba(255, 255, 240, 0.22)'
      ctx.beginPath()
      ctx.ellipse(cx, cy, r * 1.4, r * 0.7, hash2D(i, 10, 249) * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }

    // Soft pillowy snow scallops with pale sky-blue underside shadows on winter pines
    if (snowTipped) {
      ctx.fillStyle = 'rgba(147, 197, 253, 0.34)'
      for (let x = 0; x <= size; x += 36) {
        const drop = 92 + Math.sin(x * 0.04) * 28 + hash2D(x, 2, 242) * 20
        ctx.beginPath()
        ctx.arc(x, drop * 0.62, 40, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = 'rgba(244, 250, 255, 0.92)'
      for (let x = 0; x <= size; x += 34) {
        const drop = 82 + Math.sin(x * 0.04) * 24 + hash2D(x, 1, 241) * 18
        ctx.beginPath()
        ctx.arc(x, drop * 0.55, 36, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  const tex = finalizeTexture(canvas, true, 1, 1)
  singleCache.set(key, tex)
  return tex
}

/**
 * 6. Soft Plush / Matte Gradient Texture for Chibi Mascots (no plastic shine!)
 */
export function getPlushGradientTexture(
  topHex: string,
  bottomHex: string,
): CanvasTexture {
  const key = `plush:${topHex}:${bottomHex}`
  const cached = singleCache.get(key)
  if (cached) return cached

  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size)
    grad.addColorStop(0, topHex)
    grad.addColorStop(0.65, topHex)
    grad.addColorStop(1, bottomHex)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    // Subtle soft velvet fuzz dots
    for (let i = 0; i < 120; i++) {
      const px = hash2D(i, 1, 251) * size
      const py = hash2D(i, 2, 257) * size
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'
      ctx.fillRect(px, py, 2, 2)
    }
  }

  const tex = finalizeTexture(canvas, true, 1, 1)
  singleCache.set(key, tex)
  return tex
}
