/**
 * Board layout constants & procedural hand-painted runic stone texture generator.
 *
 * All spatial values are in Three.js world units.
 * The board is centered at the origin (0, 0, 0).
 */

import { CanvasTexture, SRGBColorSpace } from 'three'
import type { MapId } from '../../types/gameFlow'
import { SEASONAL_PALETTES } from '../maps/mapTypes'

/** Number of rows/columns in the Sudoku grid. */
export const GRID_SIZE = 9

/** Size of each cell in world units. */
export const CELL_SIZE = 1.0

/** Small gap between cells for visual separation. */
export const CELL_GAP = 0.06

/** Effective step (cell + gap) between cell centers. */
export const CELL_STEP = CELL_SIZE + CELL_GAP

/** Total board dimension along one axis. */
export const BOARD_SIZE = GRID_SIZE * CELL_STEP

/** Half board size — used to center the grid around origin. */
export const BOARD_HALF = BOARD_SIZE / 2

/** Height (Y) of cell meshes. */
export const CELL_HEIGHT = 0.15

/** Height (Y) of the board base platform. */
export const BASE_HEIGHT = 0.1

/** Vertical offset so cells sit on top of the base. */
export const CELL_Y = BASE_HEIGHT / 2 + CELL_HEIGHT / 2

/** Legacy fallback colors preserved for backwards compatibility. */
export const BOARD_COLORS = {
  /** Default cell surface. */
  cellDefault: '#1e293b',
  /** Hovered cell. */
  cellHover: '#334155',
  /** Selected / active cell. */
  cellSelected: '#6366f1',
  /** Given (pre-filled) number text. */
  textGiven: '#e2e8f0',
  /** Player-entered number text. */
  textPlayer: '#818cf8',
  /** Board base platform. */
  base: '#0f172a',
  /** Thick grid lines (box borders). */
  gridLineThick: '#475569',
  /** Thin grid lines (cell borders). */
  gridLineThin: '#1e293b',
} as const

/**
 * Convert grid row/col to world X/Z coordinates.
 * Board is centered at origin, so we offset by half the board size.
 */
export function gridToWorld(row: number, col: number): [number, number, number] {
  const x = col * CELL_STEP - BOARD_HALF + CELL_STEP / 2
  const z = row * CELL_STEP - BOARD_HALF + CELL_STEP / 2
  return [x, CELL_Y, z]
}

/**
 * Returns true if (row, col) shares a row, column, or 3×3 region with `focusCell`
 * (excluding `focusCell` itself).
 */
export function areCellsPeers(
  focusCell: { row: number; col: number } | null,
  row: number,
  col: number,
): boolean {
  if (!focusCell) return false
  if (focusCell.row === row && focusCell.col === col) return false
  const sameRow = focusCell.row === row
  const sameCol = focusCell.col === col
  const sameBox =
    Math.floor(focusCell.row / 3) === Math.floor(row / 3) &&
    Math.floor(focusCell.col / 3) === Math.floor(col / 3)
  return sameRow || sameCol || sameBox
}

/**
 * 18 deterministic cell coordinates across the 9×9 board (2 per 3×3 box)
 * that display an etched glowing ancient rune sigil watermark on their stone face,
 * matching the glowing runic floor tiles in all 3 concept art images.
 */
const RUNE_TILE_MAP: ReadonlyMap<string, number> = new Map([
  ['0,2', 0],
  ['1,0', 3],
  ['0,5', 1],
  ['2,3', 4],
  ['1,7', 2],
  ['2,8', 5],
  ['3,1', 2],
  ['5,2', 5],
  ['3,4', 0],
  ['4,4', 3],
  ['4,6', 1],
  ['5,8', 4],
  ['6,0', 4],
  ['7,2', 1],
  ['6,5', 5],
  ['8,3', 2],
  ['7,7', 0],
  ['8,6', 3],
])

/**
 * Returns the ancient rune glyph variant (0..5) for ~18 deterministic cells, or null for regular stone.
 */
export function getCellRuneVariant(row: number, col: number): number | null {
  const variant = RUNE_TILE_MAP.get(`${row},${col}`)
  return variant !== undefined ? variant : null
}

/**
 * Returns a high-contrast outline color for 3D cell digits per seasonal stone palette
 * so numbers stay razor-sharp over both plain stone and glowing runic watermarks.
 */
export function getSeasonalTextOutlineColor(mapId: MapId): string {
  switch (mapId) {
    case 'winter':
      return '#0b1528'
    case 'spring':
      return '#fafaf5'
    case 'autumn':
      return '#fef7dc'
    case 'vietnam':
      return '#3b190d'
    case 'ocean':
      return '#ecfeff'
    case 'garden':
      return '#fafaf5'
    case 'candy':
      return '#4a1d0d'
    case 'toy':
      return '#fffef5'
    case 'prehistoric':
      return '#2e1a12'
    case 'planets':
      return '#0f1230'
    case 'clockwork':
      return '#261d14'
  }
}

const stoneTextureCache = new Map<string, CanvasTexture>()

/** Draws one of 6 stylized geometric ancient rune watermarks centered on a 256×256 tile */
function drawAncientRuneWatermark(
  ctx: CanvasRenderingContext2D,
  variant: number,
  glowHex: string,
): void {
  const cx = 128
  const cy = 128

  ctx.save()
  ctx.strokeStyle = glowHex
  ctx.fillStyle = glowHex
  ctx.shadowColor = glowHex
  ctx.shadowBlur = 14
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Outer runic seal frame (stronger near inner tile bevel, gentle toward center)
  ctx.globalAlpha = 0.46
  ctx.lineWidth = 4.5
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6
    const rx = cx + Math.cos(a) * 86
    const ry = cy + Math.sin(a) * 86
    if (i === 0) ctx.moveTo(rx, ry)
    else ctx.lineTo(rx, ry)
  }
  ctx.closePath()
  ctx.stroke()

  // Center watermark glyph (kept subtle so digits on top remain 100% legible)
  ctx.globalAlpha = 0.34
  ctx.lineWidth = 4.0
  ctx.beginPath()

  switch (variant % 6) {
    case 0: {
      // Diamond bindrune with wings
      ctx.moveTo(cx, cy - 54)
      ctx.lineTo(cx + 44, cy)
      ctx.lineTo(cx, cy + 54)
      ctx.lineTo(cx - 44, cy)
      ctx.closePath()
      ctx.moveTo(cx - 58, cy - 22)
      ctx.lineTo(cx, cy - 36)
      ctx.lineTo(cx + 58, cy - 22)
      break
    }
    case 1: {
      // Elder trident / Algiz rune
      ctx.moveTo(cx, cy + 58)
      ctx.lineTo(cx, cy - 56)
      ctx.moveTo(cx - 42, cy - 34)
      ctx.lineTo(cx, cy + 4)
      ctx.lineTo(cx + 42, cy - 34)
      ctx.moveTo(cx - 28, cy + 32)
      ctx.lineTo(cx + 28, cy + 32)
      break
    }
    case 2: {
      // Concentric astral ring + cardinal ticks
      ctx.arc(cx, cy, 44, 0, Math.PI * 2)
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2 + Math.PI / 4
        ctx.moveTo(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44)
        ctx.lineTo(cx + Math.cos(ang) * 68, cy + Math.sin(ang) * 68)
      }
      break
    }
    case 3: {
      // Othala / ancestral heritage seal
      ctx.moveTo(cx - 38, cy + 52)
      ctx.lineTo(cx + 36, cy - 12)
      ctx.lineTo(cx, cy - 52)
      ctx.lineTo(cx - 36, cy - 12)
      ctx.lineTo(cx + 38, cy + 52)
      break
    }
    case 4: {
      // Twin chevron vortex glyph
      ctx.moveTo(cx - 46, cy - 16)
      ctx.lineTo(cx, cy - 54)
      ctx.lineTo(cx + 46, cy - 16)
      ctx.moveTo(cx - 46, cy + 18)
      ctx.lineTo(cx, cy + 54)
      ctx.lineTo(cx + 46, cy + 18)
      ctx.moveTo(cx - 24, cy)
      ctx.lineTo(cx + 24, cy)
      break
    }
    default: {
      // Interlocking triangles / hexagram seal
      ctx.moveTo(cx, cy - 54)
      ctx.lineTo(cx + 48, cy + 30)
      ctx.lineTo(cx - 48, cy + 30)
      ctx.closePath()
      ctx.moveTo(cx - 34, cy - 22)
      ctx.lineTo(cx + 34, cy - 22)
      break
    }
  }

  ctx.stroke()
  ctx.restore()
}

/**
 * Generates (and caches) a stylized hand-painted stone CanvasTexture for a Sudoku tile:
 * - Painterly seasonal stone base & radial shading
 * - Subtle weathered grain speckles
 * - Chiseled beveled lighter top-left edge & darker bottom-right chamfer
 * - Fine corner stone cracks
 * - Optional glowing ancient rune sigil watermark
 */
export function getStoneTileTexture(
  mapId: MapId,
  isAltTone: boolean,
  runeVariant: number | null,
): CanvasTexture {
  const cacheKey = `${mapId}:${isAltTone ? 'B' : 'A'}:${runeVariant ?? 'plain'}`
  const existing = stoneTextureCache.get(cacheKey)
  if (existing) return existing

  const palette = SEASONAL_PALETTES[mapId]
  const baseHex = isAltTone ? palette.tileBaseB : palette.tileBaseA

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  if (ctx) {
    // 1. Base stone fill
    ctx.fillStyle = baseHex
    ctx.fillRect(0, 0, 256, 256)

    // 2. Soft painterly center lift & dark stone edge vignette
    const radial = ctx.createRadialGradient(120, 118, 18, 128, 128, 175)
    radial.addColorStop(0, 'rgba(255, 255, 255, 0.14)')
    radial.addColorStop(0.62, 'rgba(255, 255, 255, 0.02)')
    radial.addColorStop(1, 'rgba(15, 23, 42, 0.24)')
    ctx.fillStyle = radial
    ctx.fillRect(0, 0, 256, 256)

    // 3. Deterministic weathered stone speckles
    for (let i = 0; i < 64; i++) {
      const s1 = Math.sin(i * 78.233 + (isAltTone ? 19.1 : 3.7)) * 43758.5453
      const s2 = Math.sin(i * 41.123 + (isAltTone ? 7.3 : 29.9)) * 23421.631
      const px = (s1 - Math.floor(s1)) * 228 + 14
      const py = (s2 - Math.floor(s2)) * 228 + 14
      const r = 1.2 + (i % 3) * 0.9
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255, 255, 255, 0.065)' : 'rgba(15, 23, 42, 0.075)'
      ctx.beginPath()
      ctx.arc(px, py, r, 0, Math.PI * 2)
      ctx.fill()
    }

    // 4. Chiseled beveled stone border (top/left highlight, bottom/right shadow)
    const pad = 10
    ctx.lineWidth = 6
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
    ctx.beginPath()
    ctx.moveTo(pad, 256 - pad)
    ctx.lineTo(pad, pad)
    ctx.lineTo(256 - pad, pad)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.30)'
    ctx.beginPath()
    ctx.moveTo(256 - pad, pad)
    ctx.lineTo(256 - pad, 256 - pad)
    ctx.lineTo(pad, 256 - pad)
    ctx.stroke()

    // Crisp inner chiseled frame groove
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.strokeRect(18, 18, 220, 220)

    // 5. Fine hairline corner stone cracks (away from center digits)
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.26)'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    if (!isAltTone) {
      ctx.moveTo(10, 44)
      ctx.lineTo(30, 52)
      ctx.lineTo(44, 43)
      ctx.moveTo(214, 246)
      ctx.lineTo(202, 224)
      ctx.lineTo(216, 210)
    } else {
      ctx.moveTo(206, 10)
      ctx.lineTo(194, 30)
      ctx.lineTo(208, 44)
      ctx.moveTo(12, 208)
      ctx.lineTo(34, 198)
      ctx.lineTo(42, 214)
    }
    ctx.stroke()

    // 6. Optional glowing ancient rune sigil watermark (~18 cells)
    if (runeVariant !== null) {
      drawAncientRuneWatermark(ctx, runeVariant, palette.tileRuneGlow)
    }
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  stoneTextureCache.set(cacheKey, texture)
  return texture
}

const inkedTileTextureCache = new Map<string, CanvasTexture>()

/**
 * Generates (and caches) a Wakfu / Hades style hand-inked cel-shaded stone tile texture
 * for the 2.5D Illustrated Arena mode: crisp dark-ink outline, stepped cel-shaded top bevel,
 * clean matte center, and glowing rune watermark so digits remain razor-sharp.
 */
export function getInkedCellTexture(
  mapId: MapId,
  isAltTone: boolean,
  runeVariant: number | null,
): CanvasTexture {
  const cacheKey = `ink25d:${mapId}:${isAltTone ? 'B' : 'A'}:${runeVariant ?? 'plain'}`
  const existing = inkedTileTextureCache.get(cacheKey)
  if (existing) return existing

  const palette = SEASONAL_PALETTES[mapId]
  const baseHex = isAltTone ? palette.tileBaseB : palette.tileBaseA
  const inkHex =
    mapId === 'winter' || mapId === 'planets'
      ? '#0f172a'
      : mapId === 'spring' || mapId === 'garden'
        ? '#2c352d'
        : mapId === 'vietnam'
          ? '#3b190d'
          : mapId === 'ocean'
            ? '#0c3547'
            : mapId === 'candy' || mapId === 'toy'
              ? '#592312'
              : '#3a2315'

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  if (ctx) {
    // 1. Clean flat cel-shaded base stone fill
    ctx.fillStyle = baseHex
    ctx.fillRect(0, 0, 256, 256)

    // 2. Crisp 2-tone diagonal sunlit cel highlight (top-left bright, bottom-right warm shade)
    ctx.fillStyle = 'rgba(255, 252, 240, 0.16)'
    ctx.beginPath()
    ctx.moveTo(10, 10)
    ctx.lineTo(246, 10)
    ctx.lineTo(10, 246)
    ctx.closePath()
    ctx.fill()

    // 3. Sharp sunlit inner bevel highlight (top & left)
    ctx.lineWidth = 5
    ctx.strokeStyle = 'rgba(255, 253, 244, 0.52)'
    ctx.beginPath()
    ctx.moveTo(14, 242)
    ctx.lineTo(14, 14)
    ctx.lineTo(242, 14)
    ctx.stroke()

    // 4. Stepped cel-shadow bevel (bottom & right)
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)'
    ctx.beginPath()
    ctx.moveTo(242, 14)
    ctx.lineTo(242, 242)
    ctx.lineTo(14, 242)
    ctx.stroke()

    // 5. Crisp Wakfu dark-ink outer border lineart
    ctx.lineWidth = 7
    ctx.strokeStyle = inkHex
    ctx.strokeRect(4, 4, 248, 248)

    // 6. Subtle engraved corner tick marks for hand-drawn stone craft
    ctx.lineWidth = 2.5
    ctx.strokeStyle = inkHex
    ctx.globalAlpha = 0.35
    ctx.beginPath()
    ctx.moveTo(24, 34)
    ctx.lineTo(34, 24)
    ctx.moveTo(222, 232)
    ctx.lineTo(232, 222)
    ctx.stroke()
    ctx.globalAlpha = 1

    // 7. Optional glowing ancient rune sigil watermark
    if (runeVariant !== null) {
      drawAncientRuneWatermark(ctx, runeVariant, palette.tileRuneGlow)
    }
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  texture.needsUpdate = true
  inkedTileTextureCache.set(cacheKey, texture)
  return texture
}

const digitTextureCache = new Map<string, CanvasTexture>()

/**
 * Generates (and caches) a crisp bold outlined CanvasTexture for Sudoku digits 1–9.
 * Replaces heavy Troika SDF `<Text>` workers for instant zero-stall 3D board rendering.
 */
export function getDigitTexture(
  digit: number,
  fillColor: string,
  outlineColor: string,
  isGiven: boolean,
): CanvasTexture {
  const key = `${digit}:${fillColor}:${outlineColor}:${isGiven ? 'G' : 'P'}`
  const cached = digitTextureCache.get(key)
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.clearRect(0, 0, 128, 128)
    ctx.font = `${isGiven ? 800 : 700} 88px "Be Vietnam Pro", "Outfit", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 10
    ctx.strokeStyle = outlineColor
    ctx.strokeText(String(digit), 64, 68)
    ctx.fillStyle = fillColor
    ctx.fillText(String(digit), 64, 68)
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  digitTextureCache.set(key, texture)
  return texture
}
