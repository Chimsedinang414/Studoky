/**
 * IllustratedArena25D — Hybrid 2.5D Hand-Painted Isometric Arena (Wakfu / Hades style).
 *
 * Rendering Order Guarantee (prevents opaque 3D Cannon / Board occlusion):
 * - The 2K illustrated backdrop + sky extension is rendered in a SINGLE OPAQUE shader pass
 *   (`transparent: false, depthWrite: false, depthTest: false, renderOrder: -20`) so Three.js
 *   ALWAYS draws it BEFORE every opaque 3D mesh (Cannon3D, Board3D, Projectile3D) and every
 *   transparent VFX layer!
 * - Animated GLSL Portal Vortex, Corner Brazier glows, and Waterfall mist are mounted in the
 *   backdrop plane's exact UV coordinate frame so they remain 100% pixel-locked to the artwork
 *   with zero parallax double-vision or overlap.
 */

import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  NoColorSpace,
  Quaternion,
  SRGBColorSpace,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
} from 'three'
import { useFrame } from '@react-three/fiber'
import type { MapId } from '../../types/gameFlow'
import { CANNON_MOUNT_POS } from './mapTypes'
import {
  createFlameBillboardShaderMaterial,
  createPortalShaderMaterial,
  updateShaderTime,
} from './shaders/mapShaders'
import { useAppStore } from '../../store/useAppStore'
import { useSudokuStore } from '../../store/useSudokuStore'
import LayeredSpriteActors25D from './layers/LayeredSpriteActors25D'
import {
  BrazierEmbers25D,
  CanopyFoliageLife25D,
  LivingNatureAtmosphere25D,
  WaterfallSpray25D,
} from './layers/NatureVFX25D'
import { MAP_LAYER_SETS, getArenaBackdropUrl } from './layers/mapLayerConfig'
import type { ArtFrame } from './layers/spriteMotion'

/** Exact 30° elevation, 45° azimuth unit basis matching 2:1 isometric concept art */
export const ISO25D_VIEW_DIR = new Vector3(0.6123724, 0.5, 0.6123724).normalize()
export const ISO25D_RIGHT = new Vector3(0.7071068, 0, -0.7071068).normalize()
export const ISO25D_UP = new Vector3().crossVectors(ISO25D_VIEW_DIR, ISO25D_RIGHT).normalize()

/** Camera distance for FOV 22° giving generous breathing room for Board + Cannon above bottom HUD */
export const ISO25D_CAM_DISTANCE = 48.5
export const ISO25D_CAM_TARGET: readonly [number, number, number] = [0.0, -0.95, 0.0]

/** Slight parallax depth behind origin for gentle 2.5D layered motion */
const BACKDROP_DEPTH_BEHIND = 1.6
const PARALLAX_COMPENSATION = (ISO25D_CAM_DISTANCE + BACKDROP_DEPTH_BEHIND) / ISO25D_CAM_DISTANCE

/** Outer canvas plane spans well past 21:9 ultrawide monitors while keeping artwork centered */
const FULL_CANVAS_WIDTH = 92
const FULL_CANVAS_HEIGHT = 56
const ART_4_3_W = 36.26 * PARALLAX_COMPENSATION
const ART_4_3_H = 27.2 * PARALLAX_COMPENSATION
const ART_16_9_W = 35.88 * PARALLAX_COMPENSATION
const ART_16_9_H = 20.18 * PARALLAX_COMPENSATION

/** Converts normalized image UV (u in [0..1] left->right, vTop in [0..1] top->bottom) to plane-local XY */
function artUvToPlaneLocal(
  u: number,
  vTop: number,
  artW: number,
  artH: number,
): [number, number] {
  return [(u - 0.5) * artW, (0.5 - vTop) * artH]
}

interface Map25DLandmarks {
  artW: number
  artH: number
  texelW: number
  texelH: number
  diamondUpOffset: number
  /** Normalized top-down V coordinate of the painted diamond center (keeps wind sway outside board) */
  diamondCenterVTop: number
  /** Wind / underwater current foliage sway amplitude & speed */
  swayAmp: number
  swaySpeed: number
  /** Volumetric God Rays / underwater caustic sunbeam tint & intensity */
  rayColor: string
  rayStrength: number
  /** Image-UV coordinates (u, vTop) of the painted portal center */
  portalUv: readonly [number, number]
  portalRadius: number
  portalPrimary: string
  portalSecondary: string
  /** Image-UV coordinates (u, vTop) of the 4 painted corner braziers */
  braziers: readonly { uv: readonly [number, number]; tip: string }[]
  /** Image-UV coordinates (u, vTop) of the 2 waterfall plunge mists */
  waterfalls: readonly (readonly [number, number])[]
  wispColor: string
  wispCore: string
  skyTop: string
  skyMid: string
  skyBottom: string
}

const LANDMARKS_BY_MAP: Record<MapId, Map25DLandmarks> = {
  winter: {
    artW: ART_4_3_W,
    artH: ART_4_3_H,
    texelW: 2000,
    texelH: 1500,
    diamondUpOffset: 1.82,
    diamondCenterVTop: 0.435,
    swayAmp: 0.0014,
    swaySpeed: 1.65,
    rayColor: '#67e8f9',
    rayStrength: 0.06,
    portalUv: [0.713, 0.268],
    portalRadius: 1.38,
    portalPrimary: '#38bdf8',
    portalSecondary: '#fef08a',
    braziers: [
      { uv: [0.496, 0.242], tip: '#f97316' },
      { uv: [0.272, 0.398], tip: '#f97316' },
      { uv: [0.742, 0.395], tip: '#f97316' },
      { uv: [0.518, 0.608], tip: '#f97316' },
    ],
    waterfalls: [
      [0.205, 0.65],
      [0.788, 0.65],
    ],
    wispColor: '#38bdf8',
    wispCore: '#e0f2fe',
    skyTop: '#4d6897',
    skyMid: '#99aac4',
    skyBottom: '#96b2ca',
  },
  spring: {
    artW: ART_4_3_W,
    artH: ART_4_3_H,
    texelW: 2000,
    texelH: 1500,
    diamondUpOffset: 1.82,
    diamondCenterVTop: 0.43,
    swayAmp: 0.0018,
    swaySpeed: 1.9,
    rayColor: '#fef9c3',
    rayStrength: 0.075,
    portalUv: [0.701, 0.262],
    portalRadius: 1.34,
    portalPrimary: '#38bdf8',
    portalSecondary: '#c084fc',
    braziers: [
      { uv: [0.496, 0.22], tip: '#f97316' },
      { uv: [0.248, 0.395], tip: '#f97316' },
      { uv: [0.748, 0.402], tip: '#22d3ee' }, // Signature cyan spirit flame
      { uv: [0.502, 0.562], tip: '#f97316' },
    ],
    waterfalls: [
      [0.155, 0.62],
      [0.825, 0.62],
    ],
    wispColor: '#22d3ee',
    wispCore: '#ecfeff',
    skyTop: '#d5d8c0',
    skyMid: '#c5d4c1',
    skyBottom: '#beb1b1',
  },
  autumn: {
    artW: ART_4_3_W,
    artH: ART_4_3_H,
    texelW: 2000,
    texelH: 1500,
    diamondUpOffset: 1.82,
    diamondCenterVTop: 0.435,
    swayAmp: 0.002,
    swaySpeed: 2.1,
    rayColor: '#fde68a',
    rayStrength: 0.085,
    portalUv: [0.696, 0.255],
    portalRadius: 1.4,
    portalPrimary: '#fbbf24',
    portalSecondary: '#f97316',
    braziers: [
      { uv: [0.478, 0.242], tip: '#ea580c' },
      { uv: [0.278, 0.388], tip: '#ea580c' },
      { uv: [0.738, 0.398], tip: '#ea580c' },
      { uv: [0.548, 0.565], tip: '#ea580c' },
    ],
    waterfalls: [
      [0.18, 0.635],
      [0.79, 0.635],
    ],
    wispColor: '#fbbf24',
    wispCore: '#fffbeb',
    skyTop: '#edce8b',
    skyMid: '#e5c686',
    skyBottom: '#d1985e',
  },
  vietnam: {
    artW: ART_16_9_W,
    artH: ART_16_9_H,
    texelW: 1344,
    texelH: 756,
    diamondUpOffset: 0.36,
    diamondCenterVTop: 0.482,
    swayAmp: 0.0021,
    swaySpeed: 2.0,
    rayColor: '#fef3c7',
    rayStrength: 0.08,
    portalUv: [0.677, 0.272],
    portalRadius: 1.24,
    portalPrimary: '#fde047',
    portalSecondary: '#f97316',
    braziers: [
      { uv: [0.5, 0.238], tip: '#f97316' },
      { uv: [0.286, 0.432], tip: '#f97316' },
      { uv: [0.714, 0.432], tip: '#f97316' },
      { uv: [0.5, 0.63], tip: '#f97316' },
    ],
    waterfalls: [
      [0.2, 0.665],
      [0.785, 0.665],
    ],
    wispColor: '#fde047',
    wispCore: '#fffbeb',
    skyTop: '#96b9c2',
    skyMid: '#e2d6b4',
    skyBottom: '#c4b0a5',
  },
  ocean: {
    artW: 40.88 * PARALLAX_COMPENSATION,
    artH: 23.0 * PARALLAX_COMPENSATION,
    texelW: 1344,
    texelH: 756,
    diamondUpOffset: 1.38,
    diamondCenterVTop: 0.44,
    swayAmp: 0.0028,
    swaySpeed: 1.75,
    rayColor: '#67e8f9',
    rayStrength: 0.13,
    portalUv: [0.652, 0.242],
    portalRadius: 1.15,
    portalPrimary: '#22d3ee',
    portalSecondary: '#a5f3fc',
    braziers: [
      { uv: [0.5, 0.22], tip: '#67e8f9' },
      { uv: [0.308, 0.402], tip: '#67e8f9' },
      { uv: [0.692, 0.402], tip: '#67e8f9' },
      { uv: [0.5, 0.578], tip: '#67e8f9' },
    ],
    waterfalls: [
      [0.232, 0.65],
      [0.752, 0.65],
    ],
    wispColor: '#67e8f9',
    wispCore: '#ecfeff',
    skyTop: '#25859e',
    skyMid: '#16526c',
    skyBottom: '#0d314b',
  },
  garden: {
    artW: 35.13 * PARALLAX_COMPENSATION,
    artH: 19.76 * PARALLAX_COMPENSATION,
    texelW: 1344,
    texelH: 756,
    diamondUpOffset: 0.59,
    diamondCenterVTop: 0.47,
    swayAmp: 0,
    swaySpeed: 1,
    rayColor: '#fef9c3',
    rayStrength: 0,
    portalUv: [0.678, 0.258],
    portalRadius: 1.2,
    portalPrimary: '#5eead4',
    portalSecondary: '#f472b6',
    braziers: [
      { uv: [0.5, 0.255], tip: '#fde047' },
      { uv: [0.278, 0.452], tip: '#fde047' },
      { uv: [0.722, 0.452], tip: '#fde047' },
      { uv: [0.5, 0.652], tip: '#fde047' },
    ],
    waterfalls: [
      [0.19, 0.675],
      [0.79, 0.675],
    ],
    wispColor: '#fde047',
    wispCore: '#fffbeb',
    skyTop: '#7db6d4',
    skyMid: '#c4ded4',
    skyBottom: '#bfc9ca',
  },
  candy: {
    artW: 33.06 * PARALLAX_COMPENSATION,
    artH: 18.6 * PARALLAX_COMPENSATION,
    texelW: 1344,
    texelH: 756,
    diamondUpOffset: 0.28,
    diamondCenterVTop: 0.485,
    swayAmp: 0,
    swaySpeed: 1,
    rayColor: '#fce7f3',
    rayStrength: 0,
    portalUv: [0.703, 0.258],
    portalRadius: 1.22,
    portalPrimary: '#f472b6',
    portalSecondary: '#67e8f9',
    braziers: [
      { uv: [0.498, 0.242], tip: '#fbbf24' },
      { uv: [0.285, 0.452], tip: '#fbbf24' },
      { uv: [0.728, 0.448], tip: '#fbbf24' },
      { uv: [0.518, 0.692], tip: '#fbbf24' },
    ],
    waterfalls: [
      [0.22, 0.78],
      [0.768, 0.78],
    ],
    wispColor: '#f472b6',
    wispCore: '#fdf2f8',
    skyTop: '#d7b2c5',
    skyMid: '#f2d3c2',
    skyBottom: '#d8c1d0',
  },
  toy: {
    artW: 35.13 * PARALLAX_COMPENSATION,
    artH: 19.76 * PARALLAX_COMPENSATION,
    texelW: 1344,
    texelH: 756,
    diamondUpOffset: 1.34,
    diamondCenterVTop: 0.432,
    swayAmp: 0,
    swaySpeed: 1,
    rayColor: '#fef9c3',
    rayStrength: 0,
    portalUv: [0.68, 0.165],
    portalRadius: 1.08,
    portalPrimary: '#38bdf8',
    portalSecondary: '#c084fc',
    braziers: [
      { uv: [0.5, 0.218], tip: '#fef08a' },
      { uv: [0.282, 0.415], tip: '#fef08a' },
      { uv: [0.718, 0.415], tip: '#fef08a' },
      { uv: [0.5, 0.605], tip: '#fef08a' },
    ],
    waterfalls: [
      [0.21, 0.52],
      [0.77, 0.52],
    ],
    wispColor: '#fde047',
    wispCore: '#fffbeb',
    skyTop: '#b7d1d2',
    skyMid: '#dfd9be',
    skyBottom: '#d4b9bf',
  },
  prehistoric: {
    artW: 42.16 * PARALLAX_COMPENSATION,
    artH: 23.71 * PARALLAX_COMPENSATION,
    texelW: 1344,
    texelH: 756,
    diamondUpOffset: 1.19,
    diamondCenterVTop: 0.45,
    swayAmp: 0,
    swaySpeed: 1,
    rayColor: '#fdba74',
    rayStrength: 0,
    portalUv: [0.653, 0.242],
    portalRadius: 1.32,
    portalPrimary: '#fbbf24',
    portalSecondary: '#ef4444',
    braziers: [
      { uv: [0.478, 0.258], tip: '#f97316' },
      { uv: [0.32, 0.422], tip: '#f97316' },
      { uv: [0.696, 0.402], tip: '#f97316' },
      { uv: [0.525, 0.612], tip: '#f97316' },
    ],
    waterfalls: [
      [0.232, 0.695],
      [0.735, 0.72],
    ],
    wispColor: '#fb923c',
    wispCore: '#fef08a',
    skyTop: '#bb895c',
    skyMid: '#c9985a',
    skyBottom: '#986042',
  },
  planets: {
    artW: 40.88 * PARALLAX_COMPENSATION,
    artH: 23.0 * PARALLAX_COMPENSATION,
    texelW: 1344,
    texelH: 756,
    diamondUpOffset: 0.69,
    diamondCenterVTop: 0.47,
    swayAmp: 0,
    swaySpeed: 1,
    rayColor: '#c084fc',
    rayStrength: 0,
    portalUv: [0.674, 0.268],
    portalRadius: 1.22,
    portalPrimary: '#818cf8',
    portalSecondary: '#38bdf8',
    braziers: [
      { uv: [0.495, 0.262], tip: '#fde047' },
      { uv: [0.318, 0.44], tip: '#fde047' },
      { uv: [0.696, 0.438], tip: '#fde047' },
      { uv: [0.516, 0.65], tip: '#fde047' },
    ],
    waterfalls: [
      [0.228, 0.485],
      [0.708, 0.68],
    ],
    wispColor: '#c084fc',
    wispCore: '#f5d0fe',
    skyTop: '#222141',
    skyMid: '#252a54',
    skyBottom: '#2e2e58',
  },
  clockwork: {
    artW: 37.47 * PARALLAX_COMPENSATION,
    artH: 21.08 * PARALLAX_COMPENSATION,
    texelW: 1344,
    texelH: 756,
    diamondUpOffset: 0.84,
    diamondCenterVTop: 0.46,
    swayAmp: 0,
    swaySpeed: 1,
    rayColor: '#fde68a',
    rayStrength: 0,
    portalUv: [0.678, 0.22],
    portalRadius: 1.34,
    portalPrimary: '#22d3ee',
    portalSecondary: '#60a5fa',
    braziers: [
      { uv: [0.478, 0.252], tip: '#22d3ee' },
      { uv: [0.312, 0.418], tip: '#22d3ee' },
      { uv: [0.704, 0.402], tip: '#22d3ee' },
      { uv: [0.528, 0.63], tip: '#22d3ee' },
    ],
    waterfalls: [
      [0.222, 0.665],
      [0.745, 0.695],
    ],
    wispColor: '#22d3ee',
    wispCore: '#ecfeff',
    skyTop: '#d9b37c',
    skyMid: '#e5c588',
    skyBottom: '#d29b61',
  },
}

const mapTextureCache = new Map<string, Texture>()
const sharedLoader = new TextureLoader()

function getCachedMapTexture(url: string): Texture {
  const existing = mapTextureCache.get(url)
  if (existing) return existing
  const tex = sharedLoader.load(url)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 16
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.needsUpdate = true
  mapTextureCache.set(url, tex)
  return tex
}

/** Water masks hold data (not colour), so they must stay in linear / no colour space. */
function getCachedMaskTexture(url: string): Texture {
  const existing = mapTextureCache.get(url)
  if (existing) return existing
  const tex = sharedLoader.load(url)
  tex.colorSpace = NoColorSpace
  tex.minFilter = LinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  mapTextureCache.set(url, tex)
  return tex
}

let cachedEmptyMaskTexture: DataTexture | null = null
/** 1×1 black mask used by maps that have no water mask (shader effect becomes a no-op). */
function getEmptyMaskTexture(): DataTexture {
  if (cachedEmptyMaskTexture) return cachedEmptyMaskTexture
  cachedEmptyMaskTexture = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  cachedEmptyMaskTexture.needsUpdate = true
  return cachedEmptyMaskTexture
}

let cachedGlowSpriteTexture: CanvasTexture | null = null
function getSoftGlowSpriteTexture(): CanvasTexture {
  if (cachedGlowSpriteTexture) return cachedGlowSpriteTexture
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62)
    grad.addColorStop(0.0, 'rgba(255,255,255,1.0)')
    grad.addColorStop(0.3, 'rgba(255,255,255,0.68)')
    grad.addColorStop(0.65, 'rgba(255,255,255,0.18)')
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  cachedGlowSpriteTexture = tex
  return tex
}

let cachedShadowDiscTexture: CanvasTexture | null = null
function getGroundShadowTexture(): CanvasTexture {
  if (cachedShadowDiscTexture) return cachedShadowDiscTexture
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60)
    grad.addColorStop(0.0, 'rgba(15, 18, 28, 0.62)')
    grad.addColorStop(0.55, 'rgba(15, 18, 28, 0.28)')
    grad.addColorStop(1.0, 'rgba(15, 18, 28, 0.0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  }
  const tex = new CanvasTexture(canvas)
  tex.needsUpdate = true
  cachedShadowDiscTexture = tex
  return tex
}

/**
 * Single-Pass OPAQUE Crisp Backdrop Shader (transparent: false, depthWrite: false, depthTest: false).
 * Keeps the 2K illustrated island 100% rock-steady and distortion-free outside the liquid mask,
 * while rendering sunlit caustic shimmer, flowing stream currents, and foaming waterfall cascades
 * strictly inside `uWaterMask` (R = ponds/streams, G = waterfalls).
 */
function createOpaqueArenaBackdropMaterial(
  texture: Texture,
  landmarks: Map25DLandmarks,
  waterMask: Texture | null,
  liquidTint = '#ffffff',
  liquidSpeed = 1,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uWaterMask: { value: waterMask ?? getEmptyMaskTexture() },
      uWaterStrength: { value: waterMask ? 1 : 0 },
      uLiquidTint: { value: new Color(liquidTint) },
      uLiquidSpeed: { value: liquidSpeed },
      uTime: { value: 0 },
      uTexelSize: { value: new Vector2(1 / landmarks.texelW, 1 / landmarks.texelH) },
      uSharpness: { value: 0.28 },
      uArtScale: {
        value: new Vector2(FULL_CANVAS_WIDTH / landmarks.artW, FULL_CANVAS_HEIGHT / landmarks.artH),
      },
      uSkyTop: { value: new Color(landmarks.skyTop) },
      uSkyMid: { value: new Color(landmarks.skyMid) },
      uSkyBottom: { value: new Color(landmarks.skyBottom) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform sampler2D uWaterMask;
      uniform float uWaterStrength;
      uniform vec3 uLiquidTint;
      uniform float uLiquidSpeed;
      uniform float uTime;
      uniform vec2 uTexelSize;
      uniform float uSharpness;
      uniform vec2 uArtScale;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyMid;
      uniform vec3 uSkyBottom;
      varying vec2 vUv;

      // Fast smooth cellular caustic interference for crisp sparkling streams & ponds
      float causticPattern(vec2 p, float t) {
        vec2 a = vec2(
          sin(p.x * 1.15 + t * 0.95) + cos(p.y * 1.45 - t * 0.72),
          cos(p.x * 1.35 - t * 0.84) + sin(p.y * 1.1 + t * 1.05)
        );
        float ridge = 1.0 - abs(sin(a.x * 1.65) * cos(a.y * 1.65));
        return pow(clamp(ridge, 0.0, 1.0), 4.5);
      }

      void main() {
        vec3 skyCol = vUv.y > 0.5
          ? mix(uSkyMid, uSkyTop, smoothstep(0.5, 0.92, vUv.y))
          : mix(uSkyBottom, uSkyMid, smoothstep(0.08, 0.5, vUv.y));

        vec2 artUv = (vUv - 0.5) * uArtScale + 0.5;
        vec2 clampedUv = clamp(artUv, vec2(0.002), vec2(0.998));

        // Liquid mask (R = still water/stream/lava/chocolate, G = waterfall/fall).
        // Outside the mask stays 100% rock-steady; inside moves by <= 1.25 texels so edges stay crisp.
        float lt = uTime * uLiquidSpeed;
        vec2 water = texture2D(uWaterMask, clampedUv).rg * uWaterStrength;
        vec2 ripple = vec2(
          sin(clampedUv.y * 165.0 + clampedUv.x * 45.0 + lt * 1.85),
          cos(clampedUv.x * 135.0 - clampedUv.y * 38.0 + lt * 1.45)
        ) * uTexelSize * 1.15 * water.r;
        float flowWave = sin(clampedUv.y * 95.0 - lt * 6.8 + sin(clampedUv.x * 360.0) * 2.2);
        vec2 fall = vec2(flowWave * 0.85, -0.45 * (0.5 + 0.5 * flowWave)) * uTexelSize * water.g;
        vec2 sampleUv = clampedUv + ripple + fall;

        // Rock-steady 2K sample + subtle 4-tap unsharp mask
        vec3 center = texture2D(uMap, sampleUv).rgb;
        vec3 n = texture2D(uMap, clamp(sampleUv + vec2(0.0, uTexelSize.y), 0.0, 1.0)).rgb;
        vec3 s = texture2D(uMap, clamp(sampleUv - vec2(0.0, uTexelSize.y), 0.0, 1.0)).rgb;
        vec3 e = texture2D(uMap, clamp(sampleUv + vec2(uTexelSize.x, 0.0), 0.0, 1.0)).rgb;
        vec3 w = texture2D(uMap, clamp(sampleUv - vec2(uTexelSize.x, 0.0), 0.0, 1.0)).rgb;
        vec3 blur = (n + s + e + w) * 0.25;
        vec3 sharpened = clamp(center + (center - blur) * uSharpness, 0.0, 1.0);

        // Dual-layer sunlit caustic web + sparkling specular diamond glints on ponds/streams (R)
        float cWeb = causticPattern(clampedUv * vec2(85.0, 62.0), lt * 1.1)
                   + causticPattern(clampedUv * vec2(130.0, 96.0) + vec2(4.2, 1.7), -lt * 0.85) * 0.55;
        float caustic = cWeb * water.r * 0.14;
        float glint = pow(max(0.0,
          sin(clampedUv.x * 235.0 + clampedUv.y * 165.0 + lt * 1.55) *
          cos(clampedUv.y * 275.0 - clampedUv.x * 110.0 - lt * 1.25)), 10.0) * water.r * 0.28;

        // Multi-stream aerated whitewater ribbons & sparkling foam rushing down waterfalls (G)
        float streakA = smoothstep(0.45, 0.96,
          sin(clampedUv.y * 115.0 - lt * 7.8 + sin(clampedUv.x * 460.0) * 2.8));
        float streakB = smoothstep(0.55, 0.98,
          sin(clampedUv.y * 185.0 - lt * 10.5 + cos(clampedUv.x * 680.0 + 1.4) * 2.4));
        float cascade = (streakA * 0.16 + streakB * 0.14) * water.g;

        sharpened = clamp(sharpened + uLiquidTint * (caustic + glint + cascade), 0.0, 1.0);

        float edgeX = smoothstep(0.0, 0.065, artUv.x) * smoothstep(1.0, 0.935, artUv.x);
        float edgeY = smoothstep(0.0, 0.065, artUv.y) * smoothstep(1.0, 0.935, artUv.y);
        float artMask = edgeX * edgeY;

        gl_FragColor = vec4(mix(skyCol, sharpened, artMask), 1.0);
      }
    `,
    transparent: false,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  })
}

/**
 * Unified Backdrop + Pixel-Locked Landmark Effects:
 * Swirling Portal Vortex, Organic Teardrop Brazier Flames + Warm Halos + Rising Embers,
 * Themed Waterfall Mist + Splash Droplets, and Localized Tree Canopy Dapple & Leaf-Shedding.
 */
function IllustratedBackdropWithLandmarks({ mapId }: { mapId: MapId }) {
  const landmarks = LANDMARKS_BY_MAP[mapId]
  const isWon = useSudokuStore((s) => s.isWon)
  const previewUrl = getArenaBackdropUrl(mapId)
  const layerSet = MAP_LAYER_SETS[mapId]
  const waterMaskUrl = layerSet?.waterMask
  const ringRef = useRef<Mesh>(null)
  const haloRefs = useRef<(Mesh | null)[]>([])

  const basisQuat = useMemo(() => {
    const mat = new Matrix4().makeBasis(ISO25D_RIGHT, ISO25D_UP, ISO25D_VIEW_DIR)
    return new Quaternion().setFromRotationMatrix(mat)
  }, [])

  const backdropPos = useMemo<[number, number, number]>(() => {
    const pos = new Vector3(0, 0.125, 0)
      .addScaledVector(ISO25D_VIEW_DIR, -BACKDROP_DEPTH_BEHIND)
      .addScaledVector(ISO25D_UP, -landmarks.diamondUpOffset * PARALLAX_COMPENSATION)
    return [pos.x, pos.y, pos.z]
  }, [landmarks.diamondUpOffset])

  const mapTexture = useMemo(() => getCachedMapTexture(previewUrl), [previewUrl])
  const waterMaskTexture = useMemo(
    () => (waterMaskUrl ? getCachedMaskTexture(waterMaskUrl) : null),
    [waterMaskUrl],
  )
  const glowTex = useMemo(() => getSoftGlowSpriteTexture(), [])
  const shadowTex = useMemo(() => getGroundShadowTexture(), [])
  const artFrame = useMemo<ArtFrame>(
    () => ({
      artW: landmarks.artW,
      artH: landmarks.artH,
      texelW: landmarks.texelW,
      texelH: landmarks.texelH,
    }),
    [landmarks.artW, landmarks.artH, landmarks.texelW, landmarks.texelH],
  )

  const backdropMat = useMemo(
    () =>
      createOpaqueArenaBackdropMaterial(
        mapTexture,
        landmarks,
        waterMaskTexture,
        layerSet.liquidTint,
        layerSet.liquidSpeed,
      ),
    [mapTexture, landmarks, waterMaskTexture, layerSet.liquidTint, layerSet.liquidSpeed],
  )

  const portalMat = useMemo(
    () => createPortalShaderMaterial(landmarks.portalPrimary, landmarks.portalSecondary),
    [landmarks.portalPrimary, landmarks.portalSecondary],
  )

  const flameMaterials = useMemo(
    () =>
      landmarks.braziers.map((b, idx) =>
        createFlameBillboardShaderMaterial(b.tip, idx * 1.9),
      ),
    [landmarks.braziers],
  )

  const portalXY = useMemo(
    () =>
      artUvToPlaneLocal(
        landmarks.portalUv[0],
        landmarks.portalUv[1],
        landmarks.artW,
        landmarks.artH,
      ),
    [landmarks.portalUv, landmarks.artW, landmarks.artH],
  )

  const brazierCoords = useMemo(
    () =>
      landmarks.braziers.map((b) =>
        artUvToPlaneLocal(b.uv[0], b.uv[1], landmarks.artW, landmarks.artH),
      ),
    [landmarks.braziers, landmarks.artW, landmarks.artH],
  )

  const brazierColors = useMemo(
    () => landmarks.braziers.map((b) => b.tip),
    [landmarks.braziers],
  )

  useEffect(() => {
    return () => {
      backdropMat.dispose()
      portalMat.dispose()
      flameMaterials.forEach((m) => m.dispose())
    }
  }, [backdropMat, portalMat, flameMaterials])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    backdropMat.uniforms.uTime.value = t
    updateShaderTime(portalMat, t * (isWon ? 2.1 : 1.15))
    portalMat.uniforms.uIntensity.value = isWon ? 1.55 : 0.85

    flameMaterials.forEach((mat, i) => {
      updateShaderTime(mat, t + i * 1.7)
      const halo = haloRefs.current[i]
      if (halo) {
        const flicker = 1 + Math.sin(t * 7.8 + i * 2.3) * 0.08 + Math.cos(t * 13.5 + i) * 0.04
        halo.scale.set(flicker, flicker, 1)
      }
    })

    if (ringRef.current) {
      ringRef.current.rotation.z = -t * (isWon ? 1.4 : 0.55)
      const pulse = 1 + Math.sin(t * 2.6) * 0.045
      ringRef.current.scale.set(pulse, pulse, 1)
    }
  })

  return (
    <group position={backdropPos} quaternion={basisQuat}>
      {/* Single OPAQUE Pass: Full Ultrawide Sky + Crisp 2K Painting + Caustic Water/Falls */}
      <mesh renderOrder={-20} material={backdropMat}>
        <planeGeometry args={[FULL_CANVAS_WIDTH, FULL_CANVAS_HEIGHT]} />
      </mesh>

      {/* Pixel-Locked Swirling Portal Energy Overlay */}
      <group position={[portalXY[0], portalXY[1], 0.04]}>
        <mesh material={portalMat} renderOrder={-10}>
          <circleGeometry args={[landmarks.portalRadius, 36]} />
        </mesh>
        <mesh ref={ringRef} position={[0, 0, 0.02]} renderOrder={-9}>
          <ringGeometry
            args={[landmarks.portalRadius * 0.84, landmarks.portalRadius * 0.98, 36]}
          />
          <meshBasicMaterial
            color={landmarks.portalPrimary}
            transparent
            opacity={0.42}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Pixel-Locked Warm Firelight Halos + Organic Teardrop Flames over the 4 Corner Braziers */}
      {brazierCoords.map(([bx, by], idx) => (
        <group key={`brazier-uv-${idx}`} position={[bx, by, 0.04]}>
          <mesh
            ref={(el) => {
              haloRefs.current[idx] = el
            }}
            position={[0, 0.2, -0.005]}
            renderOrder={-10}
          >
            <planeGeometry args={[1.95, 1.95]} />
            <meshBasicMaterial
              map={glowTex}
              color={brazierColors[idx]}
              transparent
              opacity={0.28}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            position={[0, 0.36, 0.008]}
            material={flameMaterials[idx]}
            renderOrder={-9}
          >
            <planeGeometry args={[1.05, 1.38]} />
          </mesh>
        </group>
      ))}

      {/* Pixel-Locked Rising Glowing Embers from Braziers (& Volcano on Prehistoric) */}
      <BrazierEmbers25D
        mapId={mapId}
        brazierCoords={brazierCoords}
        brazierColors={brazierColors}
        artW={landmarks.artW}
        artH={landmarks.artH}
      />

      {/* Pixel-Locked Themed Waterfall Plunge Mist Clouds & Leaping Splash Droplets */}
      <WaterfallSpray25D
        mapId={mapId}
        waterfalls={landmarks.waterfalls}
        artW={landmarks.artW}
        artH={landmarks.artH}
      />

      {/* Pixel-Locked Tree Canopy Sunlit Dapple & Localized Leaf/Petal Shedding */}
      <CanopyFoliageLife25D mapId={mapId} artW={landmarks.artW} artH={landmarks.artH} />

      {/* Layered maps: animated cut-out actors over the clean plate (pixel-locked, no double drawing) */}
      {layerSet && (
        <LayeredSpriteActors25D actors={layerSet.actors} frame={artFrame} shadowTexture={shadowTex} />
      )}
    </group>
  )
}

/** Subtle Ground Contact Shadow under the 3D Cannon so it sits firmly on the painted terrace */
function CannonGroundShadow() {
  const shadowTex = useMemo(() => getGroundShadowTexture(), [])
  return (
    <mesh
      position={[CANNON_MOUNT_POS[0], CANNON_MOUNT_POS[1] - 0.02, CANNON_MOUNT_POS[2]]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
    >
      <planeGeometry args={[2.9, 2.9]} />
      <meshBasicMaterial
        map={shadowTex}
        transparent
        opacity={0.8}
        depthWrite={false}
      />
    </mesh>
  )
}

/** 4 Gentle Wakfu-Style Glowing Spirit Wisps floating cleanly outside the board perimeter */
function WakfuSpiritWisps({ mapId }: { mapId: MapId }) {
  const landmarks = LANDMARKS_BY_MAP[mapId]
  const glowTex = useMemo(() => getSoftGlowSpriteTexture(), [])
  const wispsRef = useRef<Group>(null)

  const wispAnchors = useMemo(
    () => [
      { base: [-5.6, 0.9, -1.6] as const, amp: 0.28, speed: 1.25, phase: 0.0, size: 0.56 },
      { base: [-1.8, 0.95, -5.6] as const, amp: 0.26, speed: 1.1, phase: 1.7, size: 0.5 },
      { base: [5.6, 0.9, 1.4] as const, amp: 0.3, speed: 1.35, phase: 3.1, size: 0.52 },
      { base: [-4.8, 0.82, 4.2] as const, amp: 0.24, speed: 1.2, phase: 4.5, size: 0.48 },
    ],
    [],
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (!wispsRef.current) return
    const children = wispsRef.current.children
    for (let i = 0; i < children.length; i++) {
      const w = wispAnchors[i]
      if (!w) continue
      children[i].position.set(
        w.base[0] + Math.sin(t * w.speed + w.phase) * w.amp,
        w.base[1] + Math.sin(t * w.speed * 1.5 + w.phase) * 0.2,
        w.base[2] + Math.cos(t * w.speed * 0.85 + w.phase) * w.amp,
      )
    }
  })

  return (
    <group ref={wispsRef}>
      {wispAnchors.map((w, idx) => (
        <group key={`wisp-${idx}`} position={[w.base[0], w.base[1], w.base[2]]}>
          <sprite scale={[w.size * 1.85, w.size * 1.85, 1]} renderOrder={6}>
            <spriteMaterial
              map={glowTex}
              color={landmarks.wispColor}
              transparent
              opacity={0.72}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
          <sprite scale={[w.size * 0.58, w.size * 0.58, 1]} renderOrder={7}>
            <spriteMaterial
              map={glowTex}
              color={landmarks.wispCore}
              transparent
              opacity={0.95}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        </group>
      ))}
    </group>
  )
}

export default function IllustratedArena25D() {
  const selectedMap = useAppStore((s) => s.selectedMap) ?? 'winter'

  return (
    <group>
      <IllustratedBackdropWithLandmarks mapId={selectedMap} />
      <CannonGroundShadow />
      <WakfuSpiritWisps mapId={selectedMap} />
      <LivingNatureAtmosphere25D mapId={selectedMap} />
    </group>
  )
}
