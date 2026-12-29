/**
 * Custom GLSL ShaderMaterial factories for both 2.5D Illustrated Arenas & 3D Floating Island Dioramas:
 * - Swirling Magic Portal Vortex (galaxy spiral arms, glowing core, Bloom-ready HDR)
 * - Animated Flowing Stream & Twin Cascading Waterfalls (Voronoi caustics, specular glints & edge froth)
 * - Volumetric 3D Brazier Flames (`createFlameShaderMaterial`) & Organic Teardrop 2.5D Billboard Flames
 *   (`createFlameBillboardShaderMaterial`) with multi-octave fBM licks & blackbody core-to-tip glow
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

    float outerHalo = smoothstep(0.58, 0.84, r) * smoothstep(1.0, 0.83, r);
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
    float wave = sin(uv.y * 16.0 - uTime * uFlowSpeed * 3.8) * 0.015
               + cos(uv.x * 13.0 + uTime * uFlowSpeed * 2.5) * 0.01;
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

  vec2 hash22(vec2 p) {
    float n = sin(dot(p, vec2(41.0, 289.0)));
    return fract(vec2(262144.0, 32768.0) * n);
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

  // Stylized cellular Voronoi caustic ridge web (luminous hand-painted water look)
  float voronoiCaustic(vec2 uv, float t) {
    vec2 g = floor(uv);
    vec2 f = fract(uv);
    float minDist = 1.0;
    float secondDist = 1.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 lattice = vec2(float(x), float(y));
        vec2 rnd = hash22(g + lattice);
        vec2 offset = 0.5 + 0.42 * sin(t + 6.2831 * rnd);
        float d = length(lattice + offset - f);
        if (d < minDist) {
          secondDist = minDist;
          minDist = d;
        } else if (d < secondDist) {
          secondDist = d;
        }
      }
    }
    return smoothstep(0.18, 0.0, secondDist - minDist);
  }

  void main() {
    float flow = uTime * uFlowSpeed;

    // Dual-layer scrolling water ripples
    vec2 uvA = vec2(vUv.x * 4.5 + sin(vUv.y * 6.0 - flow * 1.6) * 0.14, vUv.y * 5.8 - flow * 1.9);
    vec2 uvB = vec2(vUv.x * 7.2 - cos(vUv.y * 8.0 - flow * 2.1) * 0.10, vUv.y * 8.8 - flow * 2.7);
    float nA = noise(uvA);
    float nB = noise(uvB);
    float ripple = nA * 0.58 + nB * 0.42;

    // Dual-octave Voronoi sunlit caustic web drifting with the stream
    float c1 = voronoiCaustic(vec2(vUv.x * 4.2, vUv.y * 6.0 - flow * 1.4), flow * 1.35);
    float c2 = voronoiCaustic(vec2(vUv.x * 7.4 + 2.3, vUv.y * 10.5 - flow * 2.05), -flow * 1.1);
    float causticWeb = clamp(c1 * 0.65 + c2 * 0.48, 0.0, 1.0);

    // Anisotropic elongated whitewater ribbons for cascading waterfall/stream foam
    float streakA = noise(vec2(vUv.x * 11.5, vUv.y * 3.0 - flow * 3.1));
    float streakB = noise(vec2(vUv.x * 19.0 + 3.1, vUv.y * 4.2 - flow * 4.2));
    float streaks = smoothstep(
      0.66 - uFoamAmount * 0.28,
      0.86,
      streakA * 0.55 + streakB * 0.3 + ripple * 0.25
    );

    // Lively undulating edge froth along river banks / waterfall sides
    float bankDist = min(vUv.x, 1.0 - vUv.x);
    float edgeWave = 0.095 + 0.05 * sin(vUv.y * 20.0 - flow * 3.8 + nA * 4.5);
    float edgeFoam = 1.0 - smoothstep(0.015, edgeWave, bankDist);
    float innerShoreRipple = smoothstep(edgeWave + 0.06, edgeWave + 0.02, bankDist)
      * smoothstep(edgeWave - 0.01, edgeWave + 0.01, bankDist) * 0.45;

    // Crest & plunge froth near UV ends (waterfall lip & splash pool)
    float endFoam = (1.0 - smoothstep(0.0, 0.14, vUv.y)) * uFoamAmount * 0.92
                  + smoothstep(0.84, 1.0, vUv.y) * uFoamAmount * 0.78;

    // Rich deep-center to translucent-shallow-bank depth gradient
    float centerDepth = smoothstep(0.0, 0.36, bankDist);
    float shallowBlend = clamp(
      (1.0 - centerDepth) * 0.52 + smoothstep(0.26, 0.82, ripple) * 0.58,
      0.0,
      1.0
    );
    vec3 waterCol = mix(uDeepColor, uShallowColor, shallowBlend);

    // Sunlit caustic web & crisp sparkling water glints
    waterCol = mix(waterCol, uFoamColor, causticWeb * 0.42);
    float sparkle = pow(
      max(0.0, sin(vUv.x * 38.0 + flow * 1.9) * cos(vUv.y * 46.0 - flow * 2.8)),
      10.0
    );
    waterCol += uFoamColor * sparkle * 0.52;

    float totalFoam = clamp(
      streaks * uFoamAmount + edgeFoam * 0.86 + innerShoreRipple + endFoam,
      0.0,
      1.0
    );
    vec3 finalCol = mix(waterCol, uFoamColor, totalFoam);

    // Luminous painterly lift matching the hand-painted concept art
    finalCol *= 1.15;

    gl_FragColor = vec4(finalCol, uOpacity);
  }
`

/**
 * Creates an animated flowing stream / cascading waterfall ShaderMaterial with Voronoi caustics.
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
    float verticalFade = smoothstep(0.02, 0.24, vUv.y) * pow(1.0 - smoothstep(0.22, 0.98, vUv.y), 1.35);
    float horizontalFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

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
    float h = clamp(uv.y, 0.0, 1.0);
    float t = uTime * 5.6 + uPhase;
    displaced.x += (sin(t + h * 5.2) * 0.08 + sin(t * 1.9 + h * 9.0) * 0.03) * h * h;
    displaced.z += (cos(t * 1.18 + h * 4.4) * 0.07 + cos(t * 1.7 + h * 8.0) * 0.025) * h * h;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`

const FLAME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uFlameColor;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 19.19);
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
    float t = uTime * 3.8 + uPhase;
    // Rising turbulent fire wisps wrapped around the 3D cone
    float n1 = noise(vec2(vUv.x * 7.5 + sin(t * 0.7) * 0.4, vUv.y * 4.2 - t * 1.45));
    float n2 = noise(vec2(vUv.x * 14.0 - t * 0.4, vUv.y * 8.0 - t * 2.25));
    float turb = n1 * 0.65 + n2 * 0.35;

    float body = smoothstep(0.98, 0.12, vUv.y + (turb - 0.35) * 0.45 * vUv.y);
    float baseFade = smoothstep(0.0, 0.14, vUv.y);

    // 3-stop luminous blackbody gradient: incandescent white -> radiant gold -> colored flame tips
    vec3 hotCore = vec3(1.0, 0.99, 0.9);
    vec3 midGold = mix(vec3(1.0, 0.84, 0.32), uFlameColor, 0.32);
    vec3 col = mix(hotCore, midGold, smoothstep(0.06, 0.38, vUv.y));
    col = mix(col, uFlameColor * 1.35, smoothstep(0.36, 0.82, vUv.y));

    float alpha = clamp(body * baseFade * (0.96 - vUv.y * 0.28), 0.0, 1.0);
    if (alpha < 0.03) discard;

    gl_FragColor = vec4(col * 1.55, alpha);
  }
`

/**
 * Creates a procedural swaying elemental flame ShaderMaterial for 3D cone braziers.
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

const FLAME_BILLBOARD_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FLAME_BILLBOARD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uFlameColor;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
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

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.48;
    }
    return v;
  }

  void main() {
    float t = uTime * 3.1 + uPhase;
    vec2 uv = vUv;

    // Gentle organic wind sway stronger toward the tip
    float sway = (sin(t * 1.4 + uv.y * 4.2) * 0.08 + cos(t * 2.3 + uv.y * 7.5) * 0.035)
      * pow(uv.y, 1.35);

    // Teardrop signed distance profile (zero rectangular plane edges!)
    float dx = (uv.x - 0.5) - sway;
    float widthAtY = mix(0.36, 0.02, pow(clamp(uv.y, 0.0, 1.0), 0.82))
      * smoothstep(0.0, 0.18, uv.y);

    float n = fbm(vec2(uv.x * 4.2, uv.y * 3.8 - t * 1.25));
    float flameDist = abs(dx) / max(0.001, widthAtY) + (n - 0.48) * 0.65 * uv.y;

    float outerShape = smoothstep(1.05, 0.25, flameDist) * smoothstep(1.0, 0.72, uv.y) * smoothstep(0.0, 0.14, uv.y);
    float innerCore = smoothstep(0.62, 0.05, flameDist) * smoothstep(0.68, 0.12, uv.y) * smoothstep(0.02, 0.18, uv.y);

    // Soft radial ambient glow around the flame base
    float glowDist = length(vec2(dx * 1.35, (uv.y - 0.34) * 1.15));
    float halo = exp(-glowDist * 4.2) * (0.28 + 0.08 * sin(t * 3.4));

    vec3 whiteCore = vec3(1.0, 0.99, 0.92);
    vec3 warmMid = mix(vec3(1.0, 0.85, 0.35), uFlameColor, 0.35);
    vec3 flameCol = mix(uFlameColor * 1.35, warmMid, smoothstep(0.18, 0.65, outerShape));
    flameCol = mix(flameCol, whiteCore, innerCore * 0.9);

    vec3 finalCol = flameCol * outerShape * 1.38 + uFlameColor * halo * 1.1;
    float alpha = clamp(outerShape * 0.92 + halo * 0.65, 0.0, 1.0);
    if (alpha < 0.015) discard;

    gl_FragColor = vec4(finalCol, alpha);
  }
`

/**
 * Creates a teardrop-shaped organic 2.5D billboard flame ShaderMaterial (no rectangular edges!).
 * Uses AdditiveBlending for seamless luminous integration over hand-painted braziers & lanterns.
 */
export function createFlameBillboardShaderMaterial(
  flameColor: string,
  phase = 0,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: phase },
      uFlameColor: { value: new Color(flameColor) },
    },
    vertexShader: FLAME_BILLBOARD_VERTEX_SHADER,
    fragmentShader: FLAME_BILLBOARD_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    side: DoubleSide,
  })
}
