/**
 * Custom GLSL ShaderMaterial factories for the 3 Isometric Floating Island Dioramas:
 * - Swirling Magic Portal Vortex (galaxy spiral arms, glowing core, Bloom-ready HDR)
 * - Animated Flowing Stream & Twin Cascading Waterfalls (dual-wave caustics & edge froth)
 * - Brazier Elemental Flames (procedural swaying fire & soul-cyan flame tongues)
 * - Winter Aurora Borealis Sky Ribbons (translucent waving emerald/cyan/violet curtains)
 */

import {
  AdditiveBlending,
  Color,
  DoubleSide,
  ShaderMaterial,
} from 'three'

export interface WaterShaderOptions {
  flowSpeed?: number
  foamAmount?: number
  opacity?: number
}

/**
 * Updates the `uTime` uniform on any map custom ShaderMaterial.
 */
export function updateShaderTime(
  material: ShaderMaterial | null | undefined,
  elapsedTime: number,
): void {
  if (!material || !material.uniforms?.uTime) return
  material.uniforms.uTime.value = elapsedTime
}

const PORTAL_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec2 centered = (uv - 0.5) * 2.0;
    float r = length(centered);
    vec3 displaced = position;
    displaced.z += sin(r * 7.0 - uTime * 3.2) * 0.035 * (1.0 - smoothstep(0.6, 1.0, r));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`

const PORTAL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform float uIntensity;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      sum += amp * valueNoise(p);
      p *= 2.03;
      amp *= 0.5;
    }
    return sum;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.02) discard;

    float angle = atan(p.y, p.x);

    // Swirling polar warp for hypnotic vortex arms
    float swirlTwist = 8.5 * pow(max(0.0, 1.0 - r * 0.65), 1.35);
    float t = uTime * 1.65;

    vec2 polarUv = vec2(angle * 0.95 + swirlTwist - t, r * 3.8 - t * 0.65);
    float n1 = fbm(polarUv * 1.35);
    float n2 = fbm(polarUv * 2.4 - vec2(t * 0.5, -t * 0.4));

    float arm1 = 0.5 + 0.5 * sin(angle * 3.0 + r * 11.5 - t * 2.3 + n1 * 3.4);
    float arm2 = 0.5 + 0.5 * sin(angle * 5.0 + r * 16.0 - t * 3.1 - n2 * 2.6);

    float spiralRibbon = pow(arm1, 2.2) * 0.72 + pow(arm2, 3.2) * 0.55;

    // Bright energy ring hugging the inner stone portal frame
    float outerHalo = smoothstep(0.58, 0.84, r) * smoothstep(1.0, 0.83, r);
    // Luminous vortex core with deep dimensional eye contrast
    float innerCore = exp(-r * 3.4) * 1.15;
    float midGlow = smoothstep(0.95, 0.15, r);

    vec3 baseMix = mix(uPrimaryColor, uSecondaryColor, clamp(spiralRibbon * 0.85 + r * 0.25, 0.0, 1.0));
    vec3 hotHighlights = vec3(1.0, 0.98, 0.94) * (pow(spiralRibbon, 2.6) * 0.75 + innerCore * 0.65 + outerHalo * 0.5);

    vec3 finalColor = (baseMix * (0.45 + spiralRibbon * 1.2 + outerHalo * 0.95) + hotHighlights) * uIntensity;
    finalColor *= (0.55 + 0.65 * midGlow + outerHalo * 0.8);

    float edgeAlpha = smoothstep(1.0, 0.80, r);
    float alpha = clamp(edgeAlpha * (0.68 + spiralRibbon * 0.32 + outerHalo * 0.4), 0.0, 1.0);

    gl_FragColor = vec4(finalColor, alpha);
  }
`

/**
 * Creates an HDR Bloom-compatible swirling galaxy/vortex portal ShaderMaterial.
 */
export function createPortalShaderMaterial(
  primaryColor: string,
  secondaryColor: string,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPrimaryColor: { value: new Color(primaryColor) },
      uSecondaryColor: { value: new Color(secondaryColor) },
      uIntensity: { value: 1.45 },
    },
    vertexShader: PORTAL_VERTEX_SHADER,
    fragmentShader: PORTAL_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  })
}

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 displaced = position;
    float wave = sin(uv.y * 16.0 - uTime * uFlowSpeed * 3.8) * 0.012
               + cos(uv.x * 12.0 + uTime * uFlowSpeed * 2.4) * 0.008;
    displaced += normal * wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFoamColor;
  uniform float uFlowSpeed;
  uniform float uFoamAmount;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    float flow = uTime * uFlowSpeed;

    // Dual-layer scrolling water ripples & caustics
    vec2 uvA = vec2(vUv.x * 4.2 + sin(vUv.y * 6.0 - flow * 1.6) * 0.14, vUv.y * 5.5 - flow * 1.9);
    vec2 uvB = vec2(vUv.x * 6.8 - cos(vUv.y * 8.0 - flow * 2.1) * 0.10, vUv.y * 8.5 - flow * 2.6);

    float nA = noise(uvA);
    float nB = noise(uvB);
    float ripple = nA * 0.58 + nB * 0.42;

    // Anisotropic elongated streaks for cascading waterfall/stream foam
    float streakNoise = noise(vec2(vUv.x * 11.0, vUv.y * 3.2 - flow * 2.8));
    float streaks = smoothstep(0.68 - uFoamAmount * 0.25, 0.88, streakNoise * 0.65 + ripple * 0.45);

    // Edge froth along river banks / waterfall sides
    float bankDist = min(vUv.x, 1.0 - vUv.x);
    float edgeWave = 0.08 + 0.045 * sin(vUv.y * 18.0 - flow * 3.5 + nA * 4.0);
    float edgeFoam = 1.0 - smoothstep(0.015, edgeWave, bankDist);

    // Crest & plunge froth near UV ends (great for waterfall lips and splash pools)
    float endFoam = (1.0 - smoothstep(0.0, 0.11, vUv.y)) * uFoamAmount * 0.85
                  + smoothstep(0.88, 1.0, vUv.y) * uFoamAmount * 0.65;

    float shallowBlend = smoothstep(0.28, 0.78, ripple + (1.0 - smoothstep(0.0, 0.35, bankDist)) * 0.25);
    vec3 waterCol = mix(uDeepColor, uShallowColor, shallowBlend);

    // Stylized caustic specular bands
    float caustic = smoothstep(0.74, 0.86, ripple);
    waterCol = mix(waterCol, uFoamColor, caustic * 0.32);

    float totalFoam = clamp(streaks * uFoamAmount + edgeFoam * 0.82 + endFoam, 0.0, 1.0);
    vec3 finalCol = mix(waterCol, uFoamColor, totalFoam);

    // Slight luminous lift so water glows richly like the hand-painted concept art
    finalCol *= 1.12;

    gl_FragColor = vec4(finalCol, uOpacity);
  }
`

/**
 * Creates an animated flowing stream / cascading waterfall ShaderMaterial.
 */
export function createWaterShaderMaterial(
  deepColor: string,
  shallowColor: string,
  foamColor: string,
  flowSpeed = 1.0,
  options?: WaterShaderOptions,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new Color(deepColor) },
      uShallowColor: { value: new Color(shallowColor) },
      uFoamColor: { value: new Color(foamColor) },
      uFlowSpeed: { value: flowSpeed },
      uFoamAmount: { value: options?.foamAmount ?? 0.48 },
      uOpacity: { value: options?.opacity ?? 0.93 },
    },
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    transparent: true,
    side: DoubleSide,
  })
}

const AURORA_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 displaced = position;
    float sway = sin(uv.x * 6.28318 * 1.5 + uTime * 0.42) * 1.8
               + cos(uv.x * 11.0 - uTime * 0.28) * 0.85;
    displaced.z += sway * (0.4 + uv.y * 0.6);
    displaced.x += sin(uv.y * 3.14159 + uTime * 0.35) * 0.55;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`

const AURORA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    // Vertical aurora curtain profile: crisp glowing lower edge fading gracefully upward
    float verticalFade = smoothstep(0.02, 0.24, vUv.y) * pow(1.0 - smoothstep(0.22, 0.98, vUv.y), 1.35);
    float horizontalFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

    // Shimmering vertical light pillars
    float raysA = 0.5 + 0.5 * sin(vUv.x * 34.0 + uTime * 0.85 + sin(vUv.x * 9.0 - uTime * 0.4) * 2.4);
    float raysB = 0.5 + 0.5 * sin(vUv.x * 58.0 - uTime * 1.15 + cos(vUv.y * 4.0 + uTime * 0.5) * 1.6);
    float rayMask = 0.42 + 0.58 * (pow(raysA, 1.7) * 0.65 + pow(raysB, 2.4) * 0.35);

    vec3 emeraldTeal = vec3(0.18, 0.92, 0.76);
    vec3 skyCyan = vec3(0.24, 0.78, 0.98);
    vec3 twilightViolet = vec3(0.72, 0.38, 0.96);

    vec3 lowerMix = mix(emeraldTeal, skyCyan, 0.5 + 0.5 * sin(vUv.x * 6.0 + uTime * 0.3));
    vec3 auroraColor = mix(lowerMix, twilightViolet, smoothstep(0.25, 0.82, vUv.y));

    float alpha = verticalFade * horizontalFade * rayMask * uOpacity;
    gl_FragColor = vec4(auroraColor * 1.35, alpha);
  }
`

/**
 * Creates a waving translucent Aurora Borealis sky ribbon ShaderMaterial for Winter Aurora.
 */
export function createAuroraShaderMaterial(opacity = 0.62): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: AURORA_VERTEX_SHADER,
    fragmentShader: AURORA_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
     fog: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  })
}

const FLAME_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 displaced = position;
    float heightFactor = clamp(uv.y, 0.0, 1.0);
    float t = uTime * 5.2 + uPhase;
    displaced.x += sin(t + heightFactor * 4.5) * 0.075 * heightFactor * heightFactor;
    displaced.z += cos(t * 1.18 + heightFactor * 3.8) * 0.065 * heightFactor * heightFactor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`

const FLAME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uFlameColor;
  varying vec2 vUv;

  void main() {
    float t = uTime * 6.0 + uPhase;
    float lick = 0.5 + 0.5 * sin(vUv.x * 18.849 + t) * cos(vUv.y * 8.0 - t * 1.3);
    float body = smoothstep(1.0, 0.12, vUv.y + lick * 0.18 * vUv.y);

    vec3 hotCore = vec3(1.0, 0.98, 0.88);
    vec3 col = mix(hotCore, uFlameColor * 1.65, smoothstep(0.08, 0.62, vUv.y));
    float alpha = clamp(body * (0.95 - vUv.y * 0.35), 0.0, 1.0);
    if (alpha < 0.03) discard;

    gl_FragColor = vec4(col * 1.5, alpha);
  }
`

/**
 * Creates a procedural swaying elemental flame ShaderMaterial for the 4 corner braziers.
 */
export function createFlameShaderMaterial(
  flameColor: string,
  phase = 0,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: phase },
      uFlameColor: { value: new Color(flameColor) },
    },
    vertexShader: FLAME_VERTEX_SHADER,
    fragmentShader: FLAME_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
  })
}
