/**
 * LayeredSpriteActors25D — Animated cut-out sprites re-inserted over a clean-plate backdrop.
 *
 * Mounted INSIDE the backdrop plane's local frame (same as the portal/brazier overlays), so every
 * actor stays pixel-locked to the painting. Each sprite is a subdivided quad whose vertex shader
 * performs idle deformation (breathing, head grazing/pecking, tail swish); wander paths, waddle
 * rocking and facing flips are driven per-frame from `computeWanderPose`.
 *
 * Why sprites instead of 3D primitives: the animals come from the same painted style as the map,
 * and the baked originals are removed from the clean plate, so nothing is drawn twice.
 */

import { useEffect, useMemo, useRef } from 'react'
import {
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  SRGBColorSpace,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
} from 'three'
import { useFrame, useLoader } from '@react-three/fiber'
import type { SpriteActorLayer } from './mapLayerConfig'
import {
  computeWanderPose,
  sourcePxToPlaneLength,
  sourcePxToPlaneLocal,
  type ArtFrame,
} from './spriteMotion'

/** Subdivisions so the vertex shader can bend the head/tail smoothly. */
const SPRITE_SEGMENTS = 12
/** Lifts actors slightly toward the camera so they sit above the backdrop & landmark overlays. */
const ACTOR_PLANE_Z = 0.06
const SHADOW_PLANE_Z = 0.05
const SHADOW_RENDER_ORDER = -8
const ACTOR_BASE_RENDER_ORDER = -7
/** Actors higher on screen are further back → drawn first. */
const DEPTH_SORT_FACTOR = 0.01
const WADDLE_FREQUENCY = 9
const WADDLE_BOB_RATIO = 0.04
const SHADOW_WIDTH_RATIO = 0.8
const SHADOW_HEIGHT_RATIO = 0.22

function createSpriteMaterial(texture: Texture, actor: SpriteActorLayer, size: Vector2): ShaderMaterial {
  const { idle } = actor
  return new ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uSize: { value: size },
      uHeadLeft: { value: idle.headSide === 'left' ? 1 : 0 },
      uNeck: { value: new Vector2(idle.neckRatio, idle.neckHeightRatio) },
      uBreath: { value: idle.breathAmount },
      uGrazeAngle: { value: idle.grazeAngle },
      uGrazeSpeed: { value: idle.grazeSpeed },
      uTail: { value: idle.tailAmount },
      uSquish: { value: idle.squishAmp ?? 0 },
      uPhase: { value: idle.phase ?? 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uSize;
      uniform float uHeadLeft;
      uniform vec2 uNeck;
      uniform float uBreath;
      uniform float uGrazeAngle;
      uniform float uGrazeSpeed;
      uniform float uTail;
      uniform float uSquish;
      uniform float uPhase;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 p = position; // origin at bottom-center (feet)
        float t = uTime + uPhase;

        // 0 at the head tip, 1 at the rear
        float s = uHeadLeft > 0.5 ? uv.x : 1.0 - uv.x;

        // Breathing: torso swells upward, feet stay planted
        float torso = smoothstep(0.12, 0.45, uv.y);
        p.y += uBreath * uSize.y * uv.y * torso * sin(t * 2.1);

        // Cartoon squash-and-stretch (for bouncy/floating creatures)
        float sq = sin(t * 2.8) * uSquish * torso;
        p.y += sq * uSize.y * uv.y;
        p.x *= 1.0 - sq * 0.65;

        // Grazing / pecking: rotate the head region around the neck pivot
        float headW = 1.0 - smoothstep(uNeck.x - 0.1, uNeck.x + 0.1, s);
        float cycle = sin(t * uGrazeSpeed);
        float graze = max(0.0, cycle - 0.2) / 0.8;
        float dir = uHeadLeft > 0.5 ? 1.0 : -1.0;
        float ang = dir * graze * uGrazeAngle * headW;
        float pivotX = (uHeadLeft > 0.5 ? uNeck.x : 1.0 - uNeck.x) - 0.5;
        vec2 pivot = vec2(pivotX * uSize.x, uNeck.y * uSize.y);
        vec2 rel = p.xy - pivot;
        float c = cos(ang);
        float sn = sin(ang);
        p.xy = pivot + vec2(rel.x * c - rel.y * sn, rel.x * sn + rel.y * c);

        // Tail / wing flutter at the rear, upper half
        float tailW = smoothstep(0.82, 1.0, s) * smoothstep(0.45, 0.75, uv.y);
        p.x += sin(t * 3.4) * uTail * uSize.x * tailW;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    // Same raw output path as the backdrop shader so sprite colours match the clean plate exactly.
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        vec4 col = texture2D(uMap, vUv);
        if (col.a < 0.02) discard;
        gl_FragColor = col;
      }
    `,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  })
}

function configureSpriteTexture(texture: Texture): Texture {
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 16
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

interface SpriteActorProps {
  actor: SpriteActorLayer
  frame: ArtFrame
  shadowTexture: Texture
}

function SpriteActor({ actor, frame, shadowTexture }: SpriteActorProps) {
  const rawTexture = useLoader(TextureLoader, actor.src)
  const texture = useMemo(() => configureSpriteTexture(rawTexture), [rawTexture])
  const actorRef = useRef<Mesh>(null)
  const shadowRef = useRef<Mesh>(null)

  const image = texture.image as { width: number; height: number }
  const height = sourcePxToPlaneLength(actor.heightPx, frame)
  const width = height * (image.width / image.height)
  const size = useMemo(() => new Vector2(width, height), [width, height])
  const [anchorX, anchorY] = useMemo(() => sourcePxToPlaneLocal(actor.feetPx, frame), [actor.feetPx, frame])
  const pxToUnits = frame.artH / frame.texelH

  const geometry = useMemo(() => {
    const geom = new PlaneGeometry(width, height, SPRITE_SEGMENTS, SPRITE_SEGMENTS)
    geom.translate(0, height / 2, 0)
    return geom
  }, [width, height])
  const material = useMemo(() => createSpriteMaterial(texture, actor, size), [texture, actor, size])

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const mesh = actorRef.current
    if (!mesh) return
    // Mutate through the mesh ref (not the memoised value) to stay React-Compiler friendly
    ;(mesh.material as ShaderMaterial).uniforms.uTime.value = t

    const phase = actor.idle.phase ?? 0
    let x = anchorX
    let y = anchorY
    let facing: 1 | -1 = 1
    let rock = actor.idle.tiltAmp
      ? Math.sin(t * (actor.idle.tiltSpeed ?? 1.8) + phase) * actor.idle.tiltAmp
      : 0
    let bob = actor.idle.floatAmp
      ? (0.5 + 0.5 * Math.sin(t * (actor.idle.floatSpeed ?? 2.2) + phase)) * actor.idle.floatAmp * height
      : 0
    if (actor.wander) {
      const pose = computeWanderPose(actor.wander, t)
      x += pose.offsetPx[0] * pxToUnits
      y -= pose.offsetPx[1] * pxToUnits
      facing = pose.facingSign
      rock += Math.sin(t * WADDLE_FREQUENCY) * actor.wander.waddleAngle * pose.walkFactor
      bob += Math.abs(Math.sin(t * WADDLE_FREQUENCY)) * WADDLE_BOB_RATIO * height * pose.walkFactor
    }

    mesh.position.set(x, y + bob, ACTOR_PLANE_Z)
    mesh.scale.set(facing, 1, 1)
    mesh.rotation.z = rock
    mesh.renderOrder = ACTOR_BASE_RENDER_ORDER - y * DEPTH_SORT_FACTOR
    shadowRef.current?.position.set(x, y, SHADOW_PLANE_Z)
    if (shadowRef.current && actor.idle.floatAmp) {
      const shadowScale = 1 - (bob / (height * Math.max(0.01, actor.idle.floatAmp))) * 0.16
      shadowRef.current.scale.set(shadowScale, shadowScale, 1)
    }
  })

  return (
    <group>
      <mesh ref={shadowRef} position={[anchorX, anchorY, SHADOW_PLANE_Z]} renderOrder={SHADOW_RENDER_ORDER}>
        <planeGeometry args={[width * SHADOW_WIDTH_RATIO, width * SHADOW_HEIGHT_RATIO]} />
        <meshBasicMaterial map={shadowTexture} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh ref={actorRef} geometry={geometry} material={material} position={[anchorX, anchorY, ACTOR_PLANE_Z]} />
    </group>
  )
}

export interface LayeredSpriteActors25DProps {
  actors: readonly SpriteActorLayer[]
  frame: ArtFrame
  /** Soft radial contact-shadow texture shared with the cannon shadow. */
  shadowTexture: Texture
}

/** Renders every sprite actor of a layered map inside the backdrop plane's local frame. */
export default function LayeredSpriteActors25D({ actors, frame, shadowTexture }: LayeredSpriteActors25DProps) {
  return (
    <group>
      {actors.map((actor) => (
        <SpriteActor key={actor.id} actor={actor} frame={frame} shadowTexture={shadowTexture} />
      ))}
    </group>
  )
}
