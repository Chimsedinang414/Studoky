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
  DoubleSide,
  Group,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  Object3D,
  Quaternion,
  SRGBColorSpace,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
} from 'three'
import { useFrame } from '@react-three/fiber'
import { MAP_CATALOG, type MapId } from '../../types/gameFlow'
import { CANNON_MOUNT_POS, SEASONAL_PALETTES } from './mapTypes'
import {
  createFlameShaderMaterial,
  createPortalShaderMaterial,
  updateShaderTime,
} from './shaders/mapShaders'
import { useAppStore } from '../../store/useAppStore'
import { useSudokuStore } from '../../store/useSudokuStore'
import LivingWorldActors25D from './LivingWorldActors25D'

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

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

/**
 * Single-Pass OPAQUE Crisp Backdrop Shader (transparent: false, depthWrite: false, depthTest: false).
 * Keeps the 2K illustrated island 100% rock-steady and distortion-free (zero UV wobble or eye-strain),
 * while seamlessly feathering the outer margin into the exact pixel-matched seasonal sky gradient.
 */
function createOpaqueArenaBackdropMaterial(
  texture: Texture,
  landmarks: Map25DLandmarks,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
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
      uniform vec2 uTexelSize;
      uniform float uSharpness;
      uniform vec2 uArtScale;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyMid;
      uniform vec3 uSkyBottom;
      varying vec2 vUv;

      void main() {
        vec3 skyCol = vUv.y > 0.5
          ? mix(uSkyMid, uSkyTop, smoothstep(0.5, 0.92, vUv.y))
          : mix(uSkyBottom, uSkyMid, smoothstep(0.08, 0.5, vUv.y));

        vec2 artUv = (vUv - 0.5) * uArtScale + 0.5;
        vec2 clampedUv = clamp(artUv, vec2(0.002), vec2(0.998));

        // Rock-steady 2K sample + subtle 4-tap unsharp mask (zero UV warp or headache wobble)
        vec3 center = texture2D(uMap, clampedUv).rgb;
        vec3 n = texture2D(uMap, clamp(clampedUv + vec2(0.0, uTexelSize.y), 0.0, 1.0)).rgb;
        vec3 s = texture2D(uMap, clamp(clampedUv - vec2(0.0, uTexelSize.y), 0.0, 1.0)).rgb;
        vec3 e = texture2D(uMap, clamp(clampedUv + vec2(uTexelSize.x, 0.0), 0.0, 1.0)).rgb;
        vec3 w = texture2D(uMap, clamp(clampedUv - vec2(uTexelSize.x, 0.0), 0.0, 1.0)).rgb;
        vec3 blur = (n + s + e + w) * 0.25;
        vec3 sharpened = clamp(center + (center - blur) * uSharpness, 0.0, 1.0);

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

function createLeafShapeGeometry(): ShapeGeometry {
  const shape = new Shape()
  shape.moveTo(0, -0.15)
  shape.lineTo(0.04, -0.05)
  shape.lineTo(0.14, -0.07)
  shape.lineTo(0.09, 0.01)
  shape.lineTo(0.16, 0.08)
  shape.lineTo(0.05, 0.09)
  shape.lineTo(0.0, 0.19)
  shape.lineTo(-0.05, 0.09)
  shape.lineTo(-0.16, 0.08)
  shape.lineTo(-0.09, 0.01)
  shape.lineTo(-0.14, -0.07)
  shape.lineTo(-0.04, -0.05)
  shape.closePath()
  return new ShapeGeometry(shape)
}

/**
 * Unified Backdrop + Pixel-Locked Landmark Effects (Portal Swirl, 4 Brazier Flames, Waterfall Mist).
 * Because every landmark sits in the backdrop plane's own coordinate space, nothing ever drifts or
 * double-overlaps under parallax!
 */
function IllustratedBackdropWithLandmarks({ mapId }: { mapId: MapId }) {
  const landmarks = LANDMARKS_BY_MAP[mapId]
  const isWon = useSudokuStore((s) => s.isWon)
  const previewUrl = MAP_CATALOG[mapId].previewImage
  const ringRef = useRef<Mesh>(null)
  const mistRef = useRef<Group>(null)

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
  const glowTex = useMemo(() => getSoftGlowSpriteTexture(), [])

  const backdropMat = useMemo(
    () => createOpaqueArenaBackdropMaterial(mapTexture, landmarks),
    [mapTexture, landmarks],
  )

  const portalMat = useMemo(
    () => createPortalShaderMaterial(landmarks.portalPrimary, landmarks.portalSecondary),
    [landmarks.portalPrimary, landmarks.portalSecondary],
  )

  const flameMaterials = useMemo(
    () => landmarks.braziers.map((b, idx) => createFlameShaderMaterial(b.tip, idx * 1.7)),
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

  const mistSeeds = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const wf = landmarks.waterfalls[i % landmarks.waterfalls.length]
        const [bx, by] = artUvToPlaneLocal(wf[0], wf[1], landmarks.artW, landmarks.artH)
        return {
          baseX: bx + (seededRand(i * 3.1) - 0.5) * 1.5,
          baseY: by,
          speed: 0.45 + seededRand(i * 7.7) * 0.4,
          phase: seededRand(i * 11.3) * 6.28,
          size: 0.85 + seededRand(i * 5.3) * 0.8,
        }
      }),
    [landmarks.waterfalls, landmarks.artW, landmarks.artH],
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
    })

    if (ringRef.current) {
      ringRef.current.rotation.z = -t * (isWon ? 1.4 : 0.55)
      const pulse = 1 + Math.sin(t * 2.6) * 0.045
      ringRef.current.scale.set(pulse, pulse, 1)
    }

    if (mistRef.current) {
      const children = mistRef.current.children
      for (let i = 0; i < children.length; i++) {
        const m = mistSeeds[i]
        if (!m) continue
        const cycle = (t * m.speed + m.phase) % 1
        children[i].position.set(
          m.baseX + Math.sin(t + m.phase) * 0.18,
          m.baseY - 0.5 + cycle * 1.9,
          0.08,
        )
        const s = m.size * (0.65 + Math.sin(cycle * Math.PI) * 0.55)
        children[i].scale.set(s, s, 1)
      }
    }
  })

  return (
    <group position={backdropPos} quaternion={basisQuat}>
      {/* Single OPAQUE Pass: Full Ultrawide Sky + Crisp 2K Painting (always behind 3D Cannon & Board!) */}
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

      {/* Pixel-Locked Flickering Flame Shimmers over the 4 Painted Corner Braziers */}
      {brazierCoords.map(([bx, by], idx) => (
        <mesh
          key={`brazier-uv-${idx}`}
          position={[bx, by + 0.32, 0.04]}
          material={flameMaterials[idx]}
          renderOrder={-9}
        >
          <planeGeometry args={[0.85, 1.15]} />
        </mesh>
      ))}

      {/* Pixel-Locked Rising Mist Shimmers at the 2 Painted Waterfalls */}
      <group ref={mistRef}>
        {mistSeeds.map((m, idx) => (
          <mesh key={`wf-uv-${idx}`} position={[m.baseX, m.baseY, 0.05]} renderOrder={-8}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={glowTex}
              color="#e0f2fe"
              transparent
              opacity={0.24}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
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

/** Lightweight Foreground Seasonal Particles (Snow / Fireflies / Falling Maple Leaves) */
function ForegroundWeatherParticles25D({ mapId }: { mapId: MapId }) {
  const enableWeatherParticles = useAppStore((s) => s.settings.enableWeatherParticles)
  const palette = SEASONAL_PALETTES[mapId]
  const meshRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const count = mapId === 'winter' ? 85 : mapId === 'autumn' ? 48 : 42
  const leafGeom = useMemo(() => createLeafShapeGeometry(), [])

  useEffect(() => {
    return () => {
      leafGeom.dispose()
    }
  }, [leafGeom])

  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (seededRand(i * 1.7 + 1) - 0.5) * 24,
        y: seededRand(i * 2.3 + 2) * 14 - 1,
        z: (seededRand(i * 3.1 + 3) - 0.5) * 24,
        speed: 0.65 + seededRand(i * 4.7 + 4) * 1.15,
        phase: seededRand(i * 5.9 + 5) * Math.PI * 2,
        scale:
          mapId === 'winter'
            ? 0.055 + seededRand(i * 6.3) * 0.055
            : mapId === 'autumn'
              ? 0.6 + seededRand(i * 6.3) * 0.6
              : 0.065 + seededRand(i * 6.3) * 0.055,
      })),
    [count, mapId],
  )

  useFrame(({ clock }) => {
    if (!meshRef.current || !enableWeatherParticles) return
    const t = clock.getElapsedTime()

    for (let i = 0; i < count; i++) {
      const s = seeds[i]
      if (mapId !== 'winter' && mapId !== 'autumn') {
        dummy.position.set(
          s.x + Math.sin(t * s.speed * 0.8 + s.phase) * 0.85,
          0.6 + ((s.y + Math.sin(t * 0.6 + s.phase) * 1.1 + 8) % 9.5),
          s.z + Math.cos(t * s.speed * 0.7 + s.phase) * 0.85,
        )
        const pulse = s.scale * (0.7 + 0.5 * Math.sin(t * 3.2 + s.phase))
        dummy.scale.setScalar(pulse)
        dummy.rotation.set(0, 0, 0)
      } else {
        const yRange = 14
        const y = ((s.y - t * s.speed) % yRange + yRange) % yRange - 1.5
        dummy.position.set(
          s.x + Math.sin(t * 1.1 + s.phase) * (mapId === 'autumn' ? 1.3 : 0.65),
          y,
          s.z + Math.cos(t * 0.9 + s.phase) * (mapId === 'autumn' ? 1.0 : 0.45),
        )
        dummy.scale.setScalar(s.scale)
        if (mapId === 'autumn') {
          dummy.rotation.set(t * 1.8 + s.phase, t * 1.3, Math.sin(t * 2 + s.phase))
        } else {
          dummy.rotation.set(0, 0, 0)
        }
      }
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  if (!enableWeatherParticles) return null

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      frustumCulled={false}
      renderOrder={8}
    >
      {mapId === 'autumn' ? (
        <primitive object={leafGeom} attach="geometry" />
      ) : (
        <octahedronGeometry args={[1, 0]} />
      )}
      <meshBasicMaterial
        color={
          mapId === 'winter'
            ? '#f0f9ff'
            : mapId === 'autumn'
              ? '#fb923c'
              : palette.portalPrimary
        }
        transparent
        opacity={mapId === 'winter' ? 0.85 : 0.9}
        side={DoubleSide}
        toneMapped={false}
      />
    </instancedMesh>
  )
}

export default function IllustratedArena25D() {
  const selectedMap = useAppStore((s) => s.selectedMap) ?? 'winter'

  return (
    <group>
      <IllustratedBackdropWithLandmarks mapId={selectedMap} />
      <CannonGroundShadow />
      <WakfuSpiritWisps mapId={selectedMap} />
      <LivingWorldActors25D mapId={selectedMap} />
      <ForegroundWeatherParticles25D mapId={selectedMap} />
    </group>
  )
}
