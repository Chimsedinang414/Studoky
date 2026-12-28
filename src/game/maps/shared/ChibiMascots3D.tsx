/**
 * Animated stylized 3D Chibi Mascots for the 3 Seasonal Isometric Maps:
 * - Winter Aurora: `WinterYetiMascot` & `BabyIceDragonMascot` (with 6-snowball pyramid)
 * - Spring Sanctuary: `SpringFluffyRam` & `BabySpringDragon`
 * - Autumn Amber: `AutumnScarfedRam` & `BabyAmberDragon`
 *
 * Each mascot uses lightweight procedural primitives and smooth `useFrame`
 * idle breathing, hopping, wing-fluttering, and tail-wagging animations.
 */

import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { useFrame } from '@react-three/fiber'
import { getPlushGradientTexture } from '../textures/stylizedTextures'

export interface MascotTransformProps {
  position?: readonly [number, number, number]
  rotation?: readonly [number, number, number]
  scale?: number
  /** Phase offset (radians) so neighboring mascots animate out of sync */
  phaseOffset?: number
}

export interface BabyIceDragonProps extends MascotTransformProps {
  /** Renders the pyramid of 6 white snowballs next to the baby ice dragon */
  withSnowballPile?: boolean
  /** Local offset for the 6-snowball pyramid */
  snowballOffset?: readonly [number, number, number]
}

const IDLE_BOB_SPEED = 2.6
const WING_FLAP_SPEED = 6.2

/** Shared glossy kawaii eyes with dual white catchlights and rosy blush cheeks */
function KawaiiFace({
  eyeSpread = 0.13,
  eyeY = 0.04,
  eyeZ = 0.25,
  eyeRadius = 0.042,
  blushColor = '#fda4af',
}: {
  eyeSpread?: number
  eyeY?: number
  eyeZ?: number
  eyeRadius?: number
  blushColor?: string
}) {
  return (
    <group>
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * eyeSpread, eyeY, eyeZ]}>
          {/* Dark glossy pupil */}
          <mesh>
            <sphereGeometry args={[eyeRadius, 14, 14]} />
            <meshStandardMaterial color="#171524" roughness={0.12} metalness={0.1} />
          </mesh>
          {/* Main upper catchlight sparkle */}
          <mesh position={[side * 0.012, eyeRadius * 0.36, eyeRadius * 0.78]}>
            <sphereGeometry args={[eyeRadius * 0.34, 8, 8]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={0.65}
            />
          </mesh>
          {/* Tiny lower catchlight */}
          <mesh position={[-side * 0.01, -eyeRadius * 0.28, eyeRadius * 0.8]}>
            <sphereGeometry args={[eyeRadius * 0.16, 6, 6]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          {/* Rosy blush oval */}
          <mesh
            position={[side * 0.045, -eyeRadius * 1.15, -0.01]}
            scale={[1.35, 0.75, 0.45]}
          >
            <sphereGeometry args={[eyeRadius * 0.72, 10, 10]} />
            <meshStandardMaterial color={blushColor} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Curved multi-segment horn helper */
function CurvedHorn({
  side,
  color,
  emissive,
  emissiveIntensity = 0,
  baseRadius = 0.042,
}: {
  side: -1 | 1
  color: string
  emissive?: string
  emissiveIntensity?: number
  baseRadius?: number
}) {
  return (
    <group
      position={[side * 0.17, 0.2, -0.02]}
      rotation={[-0.2, 0, -side * 0.55]}
    >
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[baseRadius * 0.72, baseRadius, 0.13, 10]} />
        <meshStandardMaterial
          color={color}
          emissive={emissive ?? '#000000'}
          emissiveIntensity={emissiveIntensity}
          roughness={0.45}
        />
      </mesh>
      <mesh
        position={[side * 0.035, 0.14, 0.015]}
        rotation={[0.25, 0, -side * 0.52]}
        castShadow
      >
        <coneGeometry args={[baseRadius * 0.72, 0.15, 10]} />
        <meshStandardMaterial
          color={color}
          emissive={emissive ?? '#000000'}
          emissiveIntensity={emissiveIntensity}
          roughness={0.4}
        />
      </mesh>
    </group>
  )
}

/**
 * Chubby white snow-puff Yeti creature wearing a festive red Santa hat
 * with white fur trim/pom-pom and a cozy red-and-white scarf.
 */
export function WinterYetiMascot({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  phaseOffset = 0,
}: MascotTransformProps) {
  const bodyRef = useRef<Group>(null)
  const leftArmRef = useRef<Group>(null)
  const rightArmRef = useRef<Group>(null)
  const hatTipRef = useRef<Group>(null)
  const snowPlushTex = useMemo(() => getPlushGradientTexture('#ffffff', '#cfe4fa'), [])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * IDLE_BOB_SPEED + phaseOffset
    const hop = Math.max(0, Math.sin(t)) * 0.075
    const squash = 1 + Math.sin(t * 2) * 0.035

    if (bodyRef.current) {
      bodyRef.current.position.y = hop
      bodyRef.current.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash))
      bodyRef.current.rotation.z = Math.sin(t * 0.5) * 0.05
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.z = 0.55 + Math.sin(t * 1.5) * 0.22
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.z = -0.55 - Math.cos(t * 1.5) * 0.22
    }
    if (hatTipRef.current) {
      hatTipRef.current.rotation.z = -0.38 + Math.sin(t) * 0.08
    }
  })

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scale}
    >
      <group ref={bodyRef}>
        {/* Stubby snow feet */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            position={[side * 0.14, 0.08, 0.06]}
            scale={[1, 0.65, 1.3]}
            castShadow
          >
            <sphereGeometry args={[0.11, 12, 12]} />
            <meshStandardMaterial color="#e2eefc" roughness={0.85} />
          </mesh>
        ))}

        {/* Chubby pear-shaped white snow body */}
        <mesh position={[0, 0.36, 0]} scale={[1.08, 0.96, 1.02]} castShadow receiveShadow>
          <sphereGeometry args={[0.34, 20, 20]} />
          <meshStandardMaterial map={snowPlushTex} color="#ffffff" roughness={0.95} metalness={0} />
        </mesh>

        {/* Soft tummy snow puff */}
        <mesh position={[0, 0.32, 0.16]} scale={[0.85, 0.8, 0.6]}>
          <sphereGeometry args={[0.25, 16, 16]} />
          <meshStandardMaterial map={snowPlushTex} color="#ffffff" roughness={0.96} metalness={0} />
        </mesh>

        {/* Round chibi head */}
        <group position={[0, 0.68, 0.02]}>
          <mesh scale={[1.08, 0.95, 1.02]} castShadow>
            <sphereGeometry args={[0.29, 20, 20]} />
            <meshStandardMaterial map={snowPlushTex} color="#ffffff" roughness={0.95} metalness={0} />
          </mesh>

          {/* Fluffy cheek fur puffs */}
          {([-1, 1] as const).map((side) => (
            <mesh key={side} position={[side * 0.26, -0.05, 0.05]} castShadow>
              <sphereGeometry args={[0.095, 10, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.88} />
            </mesh>
          ))}

          {/* Tiny cute ice-cream horns peeking beneath Santa hat */}
          <CurvedHorn side={-1} color="#dbeafe" baseRadius={0.034} />
          <CurvedHorn side={1} color="#dbeafe" baseRadius={0.034} />

          {/* Kawaii eyes + rosy cheeks */}
          <KawaiiFace eyeSpread={0.12} eyeY={0.01} eyeZ={0.255} eyeRadius={0.04} />

          {/* Happy tiny mouth */}
          <mesh position={[0, -0.045, 0.278]} rotation={[0.2, 0, Math.PI]}>
            <torusGeometry args={[0.03, 0.009, 8, 12, Math.PI]} />
            <meshStandardMaterial color="#475569" roughness={0.6} />
          </mesh>

          {/* Red Santa Hat with fluffy white fur brim & pom-pom */}
          <group position={[0, 0.18, -0.01]} rotation={[-0.08, 0, -0.14]}>
            {/* Fluffy white fur brim */}
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.24, 0.068, 12, 24]} />
              <meshStandardMaterial color="#ffffff" roughness={0.92} />
            </mesh>
            {/* Red velvet lower cap */}
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.23, 0.24, 16]} />
              <meshStandardMaterial color="#dc2626" roughness={0.72} />
            </mesh>
            {/* Drooping upper cap & white pom-pom */}
            <group ref={hatTipRef} position={[-0.03, 0.24, -0.02]} rotation={[0, 0, -0.38]}>
              <mesh position={[0, 0.13, 0]} castShadow>
                <coneGeometry args={[0.155, 0.3, 14]} />
                <meshStandardMaterial color="#dc2626" roughness={0.72} />
              </mesh>
              <mesh position={[0.02, 0.28, 0]} castShadow>
                <sphereGeometry args={[0.078, 12, 12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Cozy Red-and-White Scarf */}
        <group position={[0, 0.51, 0.02]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.235, 0.062, 12, 22]} />
            <meshStandardMaterial color="#dc2626" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.242, 0.022, 8, 22]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.85} />
          </mesh>
          {/* Hanging scarf tails with white stripe trim */}
          <group position={[-0.1, -0.1, 0.23]} rotation={[-0.18, 0, -0.15]}>
            <mesh castShadow>
              <boxGeometry args={[0.1, 0.22, 0.045]} />
              <meshStandardMaterial color="#dc2626" roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.08, 0.003]}>
              <boxGeometry args={[0.104, 0.04, 0.048]} />
              <meshStandardMaterial color="#ffffff" roughness={0.88} />
            </mesh>
          </group>
          <group position={[-0.19, -0.08, 0.2]} rotation={[-0.14, 0, -0.35]}>
            <mesh castShadow>
              <boxGeometry args={[0.085, 0.17, 0.04]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.06, 0.003]}>
              <boxGeometry args={[0.088, 0.035, 0.044]} />
              <meshStandardMaterial color="#ffffff" roughness={0.88} />
            </mesh>
          </group>
        </group>

        {/* Chubby waving arms */}
        <group ref={leftArmRef} position={[-0.31, 0.42, 0.04]} rotation={[0, 0, 0.55]}>
          <mesh position={[-0.08, 0, 0]} scale={[1.35, 0.85, 0.85]} castShadow>
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshStandardMaterial color="#f8fbff" roughness={0.82} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[0.31, 0.42, 0.04]} rotation={[0, 0, -0.55]}>
          <mesh position={[0.08, 0, 0]} scale={[1.35, 0.85, 0.85]} castShadow>
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshStandardMaterial color="#f8fbff" roughness={0.82} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Pyramid of 6 white snowballs (3 base + 2 middle + 1 top) */
function SnowballPyramid({ position }: { position: readonly [number, number, number] }) {
  const balls: readonly [number, number, number, number][] = [
    [-0.11, 0.085, 0.05, 0.09],
    [0.0, 0.085, -0.06, 0.09],
    [0.11, 0.085, 0.05, 0.09],
    [-0.055, 0.21, 0.01, 0.082],
    [0.058, 0.21, 0.01, 0.082],
    [0.0, 0.33, 0.01, 0.076],
  ]

  return (
    <group position={[position[0], position[1], position[2]]}>
      {balls.map(([bx, by, bz, r], idx) => (
        <mesh key={idx} position={[bx, by, bz]} castShadow receiveShadow>
          <sphereGeometry args={[r, 12, 12]} />
          <meshStandardMaterial color="#f4f9ff" roughness={0.82} />
        </mesh>
      ))}
    </group>
  )
}

/** Shared stylized chibi dragon wing */
function ChibiDragonWing({
  side,
  boneColor,
  membraneColor,
}: {
  side: -1 | 1
  boneColor: string
  membraneColor: string
}) {
  return (
    <group>
      {/* Upper wing spar */}
      <mesh
        position={[side * 0.13, 0.08, 0]}
        rotation={[0, 0, -side * 1.05]}
        castShadow
      >
        <cylinderGeometry args={[0.018, 0.026, 0.26, 8]} />
        <meshStandardMaterial color={boneColor} roughness={0.5} />
      </mesh>
      {/* Wing membrane */}
      <mesh
        position={[side * 0.16, 0.01, -0.01]}
        rotation={[0.1, 0, -side * 0.35]}
        scale={[1.25, 0.9, 0.18]}
        castShadow
      >
        <coneGeometry args={[0.14, 0.24, 5]} />
        <meshStandardMaterial color={membraneColor} roughness={0.55} />
      </mesh>
    </group>
  )
}

/**
 * Cute sky-blue Baby Ice Dragon with little wings, icy horns, tail fin,
 * frost-breath sparkle, and a pyramid of 6 white snowballs!
 */
export function BabyIceDragonMascot({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  phaseOffset = 1.1,
  withSnowballPile = true,
  snowballOffset = [-0.56, 0, 0.16],
}: BabyIceDragonProps) {
  const dragonRef = useRef<Group>(null)
  const leftWingRef = useRef<Group>(null)
  const rightWingRef = useRef<Group>(null)
  const tailRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const bob = Math.abs(Math.sin(t * IDLE_BOB_SPEED + phaseOffset)) * 0.065
    const flap = Math.sin(t * WING_FLAP_SPEED + phaseOffset) * 0.35

    if (dragonRef.current) {
      dragonRef.current.position.y = bob
      dragonRef.current.rotation.y = Math.sin(t * 1.4 + phaseOffset) * 0.08
    }
    if (leftWingRef.current) {
      leftWingRef.current.rotation.y = -0.35 - flap
    }
    if (rightWingRef.current) {
      rightWingRef.current.rotation.y = 0.35 + flap
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 3.4 + phaseOffset) * 0.25
    }
  })

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scale}
    >
      {withSnowballPile && <SnowballPyramid position={snowballOffset} />}

      <group ref={dragonRef}>
        {/* Feet */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            position={[side * 0.12, 0.07, 0.05]}
            scale={[0.95, 0.65, 1.35]}
            castShadow
          >
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color="#3b82f6" roughness={0.65} />
          </mesh>
        ))}

        {/* Chubby upright dragon torso */}
        <mesh position={[0, 0.3, 0]} scale={[0.96, 1.08, 0.94]} castShadow receiveShadow>
          <sphereGeometry args={[0.25, 18, 18]} />
          <meshStandardMaterial
            map={getPlushGradientTexture('#7dd3fc', '#2563eb')}
            color="#ffffff"
            roughness={0.9}
            metalness={0}
          />
        </mesh>

        {/* Pale ice-blue belly */}
        <mesh position={[0, 0.28, 0.13]} scale={[0.78, 0.92, 0.55]}>
          <sphereGeometry args={[0.21, 14, 14]} />
          <meshStandardMaterial color="#e0f2fe" roughness={0.94} metalness={0} />
        </mesh>

        {/* Cute little arms */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            position={[side * 0.23, 0.35, 0.09]}
            rotation={[0.4, 0, -side * 0.45]}
            scale={[0.75, 1.25, 0.75]}
            castShadow
          >
            <sphereGeometry args={[0.068, 10, 10]} />
            <meshStandardMaterial color="#60a5fa" roughness={0.6} />
          </mesh>
        ))}

        {/* Flapping miniature wings */}
        <group ref={leftWingRef} position={[-0.08, 0.38, -0.17]}>
          <ChibiDragonWing side={-1} boneColor="#2563eb" membraneColor="#bae6fd" />
        </group>
        <group ref={rightWingRef} position={[0.08, 0.38, -0.17]}>
          <ChibiDragonWing side={1} boneColor="#2563eb" membraneColor="#bae6fd" />
        </group>

        {/* Wagging tail with icy crystal spade */}
        <group ref={tailRef} position={[0, 0.17, -0.18]}>
          <mesh position={[0, -0.01, -0.13]} rotation={[-1.15, 0, 0]} castShadow>
            <coneGeometry args={[0.095, 0.3, 10]} />
            <meshStandardMaterial color="#60a5fa" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.06, -0.28]} rotation={[0.4, 0, 0]}>
            <octahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial
              color="#bae6fd"
              emissive="#38bdf8"
              emissiveIntensity={0.6}
              roughness={0.3}
            />
          </mesh>
        </group>

        {/* Oversized chibi dragon head */}
        <group position={[0, 0.61, 0.04]}>
          <mesh scale={[1.05, 0.96, 1.08]} castShadow>
            <sphereGeometry args={[0.25, 18, 18]} />
            <meshStandardMaterial color="#60a5fa" roughness={0.58} />
          </mesh>
          {/* Cute rounded snout */}
          <mesh position={[0, -0.055, 0.2]} scale={[0.85, 0.68, 0.85]} castShadow>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshStandardMaterial color="#93c5fd" roughness={0.62} />
          </mesh>

          <KawaiiFace
            eyeSpread={0.125}
            eyeY={0.025}
            eyeZ={0.22}
            eyeRadius={0.042}
            blushColor="#f9a8d4"
          />

          {/* Icy horns & head crest spines */}
          <CurvedHorn
            side={-1}
            color="#e0f2fe"
            emissive="#38bdf8"
            emissiveIntensity={0.35}
            baseRadius={0.04}
          />
          <CurvedHorn
            side={1}
            color="#e0f2fe"
            emissive="#38bdf8"
            emissiveIntensity={0.35}
            baseRadius={0.04}
          />
          {[0, 1, 2].map((idx) => (
            <mesh
              key={idx}
              position={[0, 0.24 - idx * 0.07, -0.02 - idx * 0.09]}
              rotation={[-0.35 - idx * 0.25, 0, 0]}
            >
              <coneGeometry args={[0.036, 0.11, 6]} />
              <meshStandardMaterial
                color="#bae6fd"
                emissive="#38bdf8"
                emissiveIntensity={0.3}
                roughness={0.35}
              />
            </mesh>
          ))}
          {/* Side ear frills */}
          {([-1, 1] as const).map((side) => (
            <mesh
              key={side}
              position={[side * 0.25, 0.03, 0]}
              rotation={[0, 0, -side * 1.15]}
            >
              <coneGeometry args={[0.055, 0.14, 5]} />
              <meshStandardMaterial color="#93c5fd" roughness={0.55} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

/**
 * Cute cream-white round wooly creature with curved brown ram horns & pink ears,
 * seen strolling along the front-left stone path of Spring Sanctuary.
 */
export function SpringFluffyRam({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  phaseOffset = 0,
}: MascotTransformProps) {
  const rootRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * 3.1 + phaseOffset
    if (rootRef.current) {
      rootRef.current.position.y = Math.abs(Math.sin(t)) * 0.055
      rootRef.current.rotation.z = Math.sin(t) * 0.045
    }
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 2) * 0.06
    }
  })

  const woolPuffs: readonly [number, number, number, number][] = [
    [0, 0.34, 0, 0.27],
    [-0.13, 0.37, 0.05, 0.18],
    [0.13, 0.37, 0.05, 0.18],
    [-0.11, 0.35, -0.12, 0.18],
    [0.11, 0.35, -0.12, 0.18],
    [0, 0.42, -0.06, 0.19],
  ]

  const legOffsets: readonly [number, number][] = [
    [-0.12, 0.13],
    [0.12, 0.13],
    [-0.12, -0.13],
    [0.12, -0.13],
  ]

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scale}
    >
      <group ref={rootRef}>
        {/* 4 stubby brown-hoofed legs */}
        {legOffsets.map(([lx, lz], idx) => (
          <group key={idx} position={[lx, 0.09, lz]}>
            <mesh position={[0, 0.03, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.046, 0.14, 10]} />
              <meshStandardMaterial color="#fef3c7" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.046, 0.048, 0.05, 10]} />
              <meshStandardMaterial color="#6b3e26" roughness={0.75} />
            </mesh>
          </group>
        ))}

        {/* Fluffy cloud-like wool body puffs */}
        {woolPuffs.map(([px, py, pz, r], idx) => (
          <mesh key={idx} position={[px, py, pz]} castShadow receiveShadow>
            <sphereGeometry args={[r, 16, 16]} />
            <meshStandardMaterial
              map={getPlushGradientTexture('#fffbeb', '#e7dec5')}
              color="#ffffff"
              roughness={0.96}
              metalness={0}
            />
          </mesh>
        ))}

        {/* Fluffy little tail puff */}
        <mesh position={[0, 0.36, -0.3]} castShadow>
          <sphereGeometry args={[0.095, 10, 10]} />
          <meshStandardMaterial color="#fef9c3" roughness={0.9} />
        </mesh>

        {/* Expressive horned head */}
        <group ref={headRef} position={[0, 0.46, 0.25]}>
          <mesh scale={[1.05, 0.96, 1.0]} castShadow>
            <sphereGeometry args={[0.21, 18, 18]} />
            <meshStandardMaterial color="#fff7ed" roughness={0.82} />
          </mesh>
          {/* Fluffy top forehead wool tuft */}
          <mesh position={[0, 0.16, 0.04]} castShadow>
            <sphereGeometry args={[0.105, 12, 12]} />
            <meshStandardMaterial color="#fffbeb" roughness={0.9} />
          </mesh>

          {/* Kawaii eyes & rosy pink nose */}
          <KawaiiFace
            eyeSpread={0.1}
            eyeY={0.01}
            eyeZ={0.185}
            eyeRadius={0.034}
            blushColor="#fb7185"
          />
          <mesh position={[0, -0.03, 0.21]} scale={[1.2, 0.85, 0.8]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial color="#f43f5e" roughness={0.6} />
          </mesh>

          {/* Outward pink-lined ears */}
          {([-1, 1] as const).map((side) => (
            <group
              key={side}
              position={[side * 0.2, 0.03, -0.01]}
              rotation={[0, 0, -side * 1.15]}
            >
              <mesh scale={[0.7, 1.25, 0.38]} castShadow>
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshStandardMaterial color="#fef3c7" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0, 0.018]} scale={[0.45, 0.95, 0.2]}>
                <sphereGeometry args={[0.068, 8, 8]} />
                <meshStandardMaterial color="#fda4af" roughness={0.75} />
              </mesh>
            </group>
          ))}

          {/* Curved warm-brown ram horns */}
          {([-1, 1] as const).map((side) => (
            <group
              key={side}
              position={[side * 0.14, 0.14, -0.02]}
              rotation={[0.25, side * 0.25, -side * 0.45]}
            >
              <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
                <torusGeometry args={[0.085, 0.034, 10, 16, Math.PI * 1.25]} />
                <meshStandardMaterial color="#78350f" roughness={0.65} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}

/**
 * Mint-white Baby Spring Dragon with soft teal-emerald wings, golden horns,
 * and a cheerful strolling hop.
 */
export function BabySpringDragon({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  phaseOffset = 2.0,
}: MascotTransformProps) {
  const dragonRef = useRef<Group>(null)
  const leftWingRef = useRef<Group>(null)
  const rightWingRef = useRef<Group>(null)
  const tailRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const bob = Math.abs(Math.sin(t * 3.0 + phaseOffset)) * 0.065
    const flap = Math.sin(t * WING_FLAP_SPEED + phaseOffset) * 0.34

    if (dragonRef.current) {
      dragonRef.current.position.y = bob
      dragonRef.current.rotation.z = Math.sin(t * 3.0 + phaseOffset) * 0.05
    }
    if (leftWingRef.current) leftWingRef.current.rotation.y = -0.32 - flap
    if (rightWingRef.current) rightWingRef.current.rotation.y = 0.32 + flap
    if (tailRef.current) tailRef.current.rotation.y = Math.sin(t * 3.6 + phaseOffset) * 0.26
  })

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scale}
    >
      <group ref={dragonRef}>
        {/* Mint-pearl feet */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            position={[side * 0.11, 0.065, 0.05]}
            scale={[0.9, 0.65, 1.3]}
            castShadow
          >
            <sphereGeometry args={[0.088, 10, 10]} />
            <meshStandardMaterial color="#a7f3d0" roughness={0.7} />
          </mesh>
        ))}

        {/* Body */}
        <mesh position={[0, 0.29, 0]} scale={[0.95, 1.06, 0.92]} castShadow receiveShadow>
          <sphereGeometry args={[0.235, 18, 18]} />
          <meshStandardMaterial color="#ecfdf5" roughness={0.68} />
        </mesh>
        {/* Warm cream belly */}
        <mesh position={[0, 0.27, 0.12]} scale={[0.76, 0.9, 0.55]}>
          <sphereGeometry args={[0.2, 14, 14]} />
          <meshStandardMaterial color="#fffbeb" roughness={0.8} />
        </mesh>

        {/* Little arms */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            position={[side * 0.21, 0.33, 0.09]}
            rotation={[0.45, 0, -side * 0.4]}
            scale={[0.7, 1.2, 0.7]}
            castShadow
          >
            <sphereGeometry args={[0.064, 10, 10]} />
            <meshStandardMaterial color="#ecfdf5" roughness={0.7} />
          </mesh>
        ))}

        {/* Mint-teal wings */}
        <group ref={leftWingRef} position={[-0.08, 0.36, -0.16]}>
          <ChibiDragonWing side={-1} boneColor="#14b8a6" membraneColor="#99f6e4" />
        </group>
        <group ref={rightWingRef} position={[0.08, 0.36, -0.16]}>
          <ChibiDragonWing side={1} boneColor="#14b8a6" membraneColor="#99f6e4" />
        </group>

        {/* Tail with leaf spade */}
        <group ref={tailRef} position={[0, 0.17, -0.17]}>
          <mesh position={[0, -0.01, -0.13]} rotation={[-1.15, 0, 0]} castShadow>
            <coneGeometry args={[0.088, 0.28, 10]} />
            <meshStandardMaterial color="#d1fae5" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.05, -0.27]} scale={[0.8, 1.1, 0.4]}>
            <octahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial
              color="#2dd4bf"
              emissive="#14b8a6"
              emissiveIntensity={0.45}
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* Head */}
        <group position={[0, 0.58, 0.04]}>
          <mesh scale={[1.04, 0.95, 1.06]} castShadow>
            <sphereGeometry args={[0.235, 18, 18]} />
            <meshStandardMaterial color="#ecfdf5" roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.05, 0.185]} scale={[0.82, 0.66, 0.82]} castShadow>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial color="#f0fdfa" roughness={0.72} />
          </mesh>
          <KawaiiFace
            eyeSpread={0.115}
            eyeY={0.02}
            eyeZ={0.205}
            eyeRadius={0.039}
            blushColor="#fda4af"
          />
          <CurvedHorn side={-1} color="#f59e0b" baseRadius={0.036} />
          <CurvedHorn side={1} color="#f59e0b" baseRadius={0.036} />
          {/* Mint head sprout crest */}
          {[0, 1].map((idx) => (
            <mesh
              key={idx}
              position={[0, 0.23 - idx * 0.06, -0.01 - idx * 0.08]}
              rotation={[-0.3 - idx * 0.25, 0, 0]}
            >
              <coneGeometry args={[0.035, 0.11, 6]} />
              <meshStandardMaterial color="#2dd4bf" roughness={0.45} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

/**
 * Cream-furred horned autumn mascot wearing a cozy striped amber-and-brown
 * knitted scarf, seated cheerfully on the Golden Autumn island plaza.
 */
export function AutumnScarfedRam({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  phaseOffset = 0.4,
}: MascotTransformProps) {
  const bodyRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const tailRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * IDLE_BOB_SPEED + phaseOffset
    const breathe = 1 + Math.sin(t) * 0.035
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.max(0, Math.sin(t)) * 0.055
      bodyRef.current.scale.set(1 / Math.sqrt(breathe), breathe, 1 / Math.sqrt(breathe))
    }
    if (headRef.current) {
      headRef.current.rotation.z = Math.sin(t * 0.7) * 0.07
    }
    if (tailRef.current) {
      tailRef.current.rotation.z = 0.35 + Math.sin(t * 1.6) * 0.2
    }
  })

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scale}
    >
      <group ref={bodyRef}>
        {/* Cozy seated hind & front paws */}
        {([-1, 1] as const).map((side) => (
          <group key={side}>
            <mesh
              position={[side * 0.16, 0.08, 0.08]}
              scale={[0.95, 0.7, 1.25]}
              castShadow
            >
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshStandardMaterial color="#92400e" roughness={0.78} />
            </mesh>
            <mesh
              position={[side * 0.11, 0.13, 0.22]}
              scale={[0.8, 1.15, 0.85]}
              castShadow
            >
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#b45309" roughness={0.78} />
            </mesh>
          </group>
        ))}

        {/* Plump cream torso */}
        <mesh position={[0, 0.31, 0]} scale={[1.05, 0.98, 1.0]} castShadow receiveShadow>
          <sphereGeometry args={[0.29, 18, 18]} />
          <meshStandardMaterial
            map={getPlushGradientTexture('#fef3c7', '#d6be8a')}
            color="#ffffff"
            roughness={0.95}
            metalness={0}
          />
        </mesh>

        {/* Fluffy curved tail */}
        <group ref={tailRef} position={[-0.2, 0.2, -0.18]} rotation={[0.2, -0.4, 0.35]}>
          <mesh position={[-0.08, 0.09, -0.05]} scale={[0.85, 1.3, 0.85]} castShadow>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#fde68a" roughness={0.85} />
          </mesh>
          <mesh position={[-0.12, 0.2, -0.07]} castShadow>
            <sphereGeometry args={[0.068, 8, 8]} />
            <meshStandardMaterial color="#d97706" roughness={0.8} />
          </mesh>
        </group>

        {/* Striped Amber-and-Brown Knitted Scarf */}
        <group position={[0, 0.48, 0.03]}>
          {Array.from({ length: 12 }, (_, idx) => {
            const angle = (idx / 12) * Math.PI * 2
            const isAmber = idx % 2 === 0
            return (
              <mesh
                key={idx}
                position={[Math.cos(angle) * 0.21, 0, Math.sin(angle) * 0.21]}
                castShadow
              >
                <sphereGeometry args={[0.072, 10, 10]} />
                <meshStandardMaterial
                  color={isAmber ? '#f59e0b' : '#78350f'}
                  roughness={0.82}
                />
              </mesh>
            )
          })}
          {/* Striped hanging scarf tail */}
          <group position={[0.1, -0.11, 0.21]} rotation={[-0.15, 0, 0.16]}>
            {[0, 1, 2].map((seg) => (
              <mesh key={seg} position={[0, -seg * 0.055, 0]} castShadow>
                <boxGeometry args={[0.095, 0.055, 0.048]} />
                <meshStandardMaterial
                  color={seg % 2 === 0 ? '#f59e0b' : '#78350f'}
                  roughness={0.84}
                />
              </mesh>
            ))}
          </group>
        </group>

        {/* Expressive cream head with curved dark-brown horns */}
        <group ref={headRef} position={[0, 0.67, 0.04]}>
          <mesh scale={[1.08, 0.96, 1.02]} castShadow>
            <sphereGeometry args={[0.25, 18, 18]} />
            <meshStandardMaterial color="#fffbeb" roughness={0.8} />
          </mesh>
          {/* Forehead fluff */}
          <mesh position={[0, 0.18, 0.07]} castShadow>
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.88} />
          </mesh>

          <KawaiiFace
            eyeSpread={0.115}
            eyeY={0.01}
            eyeZ={0.22}
            eyeRadius={0.039}
            blushColor="#fb923c"
          />

          {/* Tiny happy cat-like nose */}
          <mesh position={[0, -0.03, 0.245]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#78350f" roughness={0.6} />
          </mesh>

          {/* Pointed ears */}
          {([-1, 1] as const).map((side) => (
            <mesh
              key={side}
              position={[side * 0.25, 0.05, 0]}
              rotation={[0, 0, -side * 1.1]}
              castShadow
            >
              <coneGeometry args={[0.068, 0.17, 10]} />
              <meshStandardMaterial color="#fde68a" roughness={0.82} />
            </mesh>
          ))}

          {/* Curved dark-brown horns */}
          <CurvedHorn side={-1} color="#451a03" baseRadius={0.046} />
          <CurvedHorn side={1} color="#451a03" baseRadius={0.046} />
        </group>
      </group>
    </group>
  )
}

/**
 * Vibrant tangerine-orange Baby Amber Fire Dragon with golden horns,
 * golden-orange wings, and a glowing flame-tipped tail.
 */
export function BabyAmberDragon({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  phaseOffset = 1.6,
}: MascotTransformProps) {
  const dragonRef = useRef<Group>(null)
  const leftWingRef = useRef<Group>(null)
  const rightWingRef = useRef<Group>(null)
  const tailRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const bob = Math.abs(Math.sin(t * IDLE_BOB_SPEED + phaseOffset)) * 0.07
    const flap = Math.sin(t * WING_FLAP_SPEED + phaseOffset) * 0.38

    if (dragonRef.current) {
      dragonRef.current.position.y = bob
      dragonRef.current.rotation.y = Math.sin(t * 1.5 + phaseOffset) * 0.09
    }
    if (leftWingRef.current) leftWingRef.current.rotation.y = -0.35 - flap
    if (rightWingRef.current) rightWingRef.current.rotation.y = 0.35 + flap
    if (tailRef.current) tailRef.current.rotation.y = Math.sin(t * 3.8 + phaseOffset) * 0.28
  })

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scale}
    >
      <group ref={dragonRef}>
        {/* Feet */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            position={[side * 0.12, 0.07, 0.05]}
            scale={[0.95, 0.65, 1.35]}
            castShadow
          >
            <sphereGeometry args={[0.095, 10, 10]} />
            <meshStandardMaterial color="#ea580c" roughness={0.65} />
          </mesh>
        ))}

        {/* Vibrant orange dragon torso */}
        <mesh position={[0, 0.3, 0]} scale={[0.96, 1.08, 0.94]} castShadow receiveShadow>
          <sphereGeometry args={[0.25, 18, 18]} />
          <meshStandardMaterial color="#f97316" roughness={0.58} />
        </mesh>

        {/* Warm honey-cream belly */}
        <mesh position={[0, 0.28, 0.13]} scale={[0.78, 0.92, 0.55]}>
          <sphereGeometry args={[0.21, 14, 14]} />
          <meshStandardMaterial color="#fde68a" roughness={0.75} />
        </mesh>

        {/* Cute little arms */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            position={[side * 0.23, 0.35, 0.09]}
            rotation={[0.4, 0, -side * 0.45]}
            scale={[0.75, 1.25, 0.75]}
            castShadow
          >
            <sphereGeometry args={[0.068, 10, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.6} />
          </mesh>
        ))}

        {/* Golden-amber wings */}
        <group ref={leftWingRef} position={[-0.08, 0.38, -0.17]}>
          <ChibiDragonWing side={-1} boneColor="#c2410c" membraneColor="#fbbf24" />
        </group>
        <group ref={rightWingRef} position={[0.08, 0.38, -0.17]}>
          <ChibiDragonWing side={1} boneColor="#c2410c" membraneColor="#fbbf24" />
        </group>

        {/* Curling tail with glowing flame tip */}
        <group ref={tailRef} position={[0, 0.17, -0.18]}>
          <mesh position={[0, -0.01, -0.13]} rotation={[-1.15, 0, 0]} castShadow>
            <coneGeometry args={[0.095, 0.3, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.07, -0.28]} rotation={[0.35, 0, 0]}>
            <coneGeometry args={[0.065, 0.16, 8]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#f59e0b"
              emissiveIntensity={1.8}
              toneMapped={false}
              roughness={0.2}
            />
          </mesh>
        </group>

        {/* Chibi head */}
        <group position={[0, 0.61, 0.04]}>
          <mesh scale={[1.05, 0.96, 1.08]} castShadow>
            <sphereGeometry args={[0.25, 18, 18]} />
            <meshStandardMaterial color="#f97316" roughness={0.56} />
          </mesh>
          <mesh position={[0, -0.055, 0.2]} scale={[0.85, 0.68, 0.85]} castShadow>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshStandardMaterial color="#fb923c" roughness={0.6} />
          </mesh>

          <KawaiiFace
            eyeSpread={0.125}
            eyeY={0.025}
            eyeZ={0.22}
            eyeRadius={0.042}
            blushColor="#fda4af"
          />

          {/* Golden horns & fiery crest */}
          <CurvedHorn
            side={-1}
            color="#fbbf24"
            emissive="#d97706"
            emissiveIntensity={0.35}
            baseRadius={0.042}
          />
          <CurvedHorn
            side={1}
            color="#fbbf24"
            emissive="#d97706"
            emissiveIntensity={0.35}
            baseRadius={0.042}
          />
          {[0, 1, 2].map((idx) => (
            <mesh
              key={idx}
              position={[0, 0.24 - idx * 0.07, -0.02 - idx * 0.09]}
              rotation={[-0.35 - idx * 0.25, 0, 0]}
            >
              <coneGeometry args={[0.038, 0.115, 6]} />
              <meshStandardMaterial
                color="#fde047"
                emissive="#f59e0b"
                emissiveIntensity={0.5}
                roughness={0.35}
              />
            </mesh>
          ))}
          {/* Ear fins */}
          {([-1, 1] as const).map((side) => (
            <mesh
              key={side}
              position={[side * 0.25, 0.03, 0]}
              rotation={[0, 0, -side * 1.15]}
            >
              <coneGeometry args={[0.055, 0.14, 5]} />
              <meshStandardMaterial color="#fbbf24" roughness={0.5} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}
