// src/game/arena/Arena3D.tsx
// Map Studoku theo ảnh concept: đảo nổi, bàn đá đen xám 9x9, cờ xanh huy hiệu vàng,
// đèn lồng, bệ pháo có vòng rune xanh, nền trời với các đảo nổi xa.
// Dựng hoàn toàn bằng code (không cần file .glb). Mặt trên bàn cờ nằm ở y = 0.
//
// Cách dùng:
//   <Canvas shadows camera={{ position: [3, 13, 17], fov: 42, far: 300 }}>
//     <Environment preset="sunset" />
//     <ArenaLights />
//     <SkyBackdrop />
//     <Arena3D values={grid} givens={givenMask} selected={{ row: 3, col: 6 }} />
//     <Cannon3D position={ARENA_CANNON_POSITION} yaw={ARENA_CANNON_YAW} ammo={6} />
//   </Canvas>

import { useMemo, useRef } from 'react'
import type { ReactElement } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/* ------------------------------------------------------------------ */
/* Cấu hình + hàm toạ độ (để logic game khớp hình 3D)                  */
/* ------------------------------------------------------------------ */

export const BOARD = {
  size: 9,
  cellSize: 1,
  cellHeight: 0.1,
} as const

/** Pháo đặt ở góc trái phía trước bàn, như trong ảnh */
export const ARENA_CANNON_POSITION: [number, number, number] = [-8.3, 0, 3.6]
/** Yaw mặc định để nòng chĩa về +X (hướng vào bàn cờ) */
export const ARENA_CANNON_YAW = -Math.PI / 2

/** Tâm ô (row, col) trong toạ độ thế giới. row 0 = hàng xa nhất (-Z). */
export function cellCenter(row: number, col: number): [number, number, number] {
  const half = (BOARD.size - 1) / 2
  return [(col - half) * BOARD.cellSize, BOARD.cellHeight, (row - half) * BOARD.cellSize]
}

/** Toạ độ thế giới (x, z) -> ô. Null nếu ngoài bàn. */
export function worldToCell(x: number, z: number): { row: number; col: number } | null {
  const half = (BOARD.size - 1) / 2
  const col = Math.round(x / BOARD.cellSize + half)
  const row = Math.round(z / BOARD.cellSize + half)
  if (row < 0 || row >= BOARD.size || col < 0 || col >= BOARD.size) return null
  return { row, col }
}

/* ------------------------------------------------------------------ */
/* Bảng màu (lấy theo ảnh)                                             */
/* ------------------------------------------------------------------ */

const C = {
  slateA: '#2b3140',
  slateB: '#343b4d',
  slateLine: '#12151d',
  regionBar: '#5a6478',
  stone: '#7d8494',
  stoneLight: '#9aa1b2',
  stoneDark: '#4b5160',
  stoneWarm: '#6f6a66',
  gold: '#c99a3b',
  grass: '#5c9a45',
  grassDark: '#3f7632',
  rock: '#5d544f',
  rockDark: '#3e3733',
  cyan: '#5fd8ff',
  wood: '#4a2e1c',
  bannerA: '#244aa6',
  bannerB: '#142a66',
}

const hash = (r: number, c: number) => ((r * 37 + c * 17 + r * c * 13) % 10) / 10

/* ------------------------------------------------------------------ */
/* Texture vẽ bằng canvas                                              */
/* ------------------------------------------------------------------ */

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeDigitTexture(n: number, color: string) {
  return canvasTexture(128, 128, (ctx) => {
    ctx.font = '600 92px "Trebuchet MS", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = color
    ctx.shadowBlur = 8
    ctx.fillStyle = color
    ctx.fillText(String(n), 64, 70)
  })
}

function makeBannerTexture() {
  return canvasTexture(256, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, C.bannerA)
    g.addColorStop(1, C.bannerB)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 512)
    // viền vàng
    ctx.strokeStyle = C.gold
    ctx.lineWidth = 12
    ctx.strokeRect(10, 10, 236, 492)
    ctx.lineWidth = 3
    ctx.strokeRect(24, 24, 208, 464)
    // huy hiệu hình thoi + sao
    ctx.save()
    ctx.translate(128, 230)
    ctx.fillStyle = '#e8c97a'
    ctx.beginPath()
    ctx.moveTo(0, -80)
    ctx.lineTo(55, 0)
    ctx.lineTo(0, 80)
    ctx.lineTo(-55, 0)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#1b3b8c'
    ctx.beginPath()
    ctx.moveTo(0, -58)
    ctx.lineTo(38, 0)
    ctx.lineTo(0, 58)
    ctx.lineTo(-38, 0)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#9fe6ff'
    ctx.shadowColor = '#9fe6ff'
    ctx.shadowBlur = 14
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      const r = i % 2 === 0 ? 30 : 9
      ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    // đuôi cờ
    ctx.fillStyle = '#0d1d4d'
    ctx.beginPath()
    ctx.moveTo(0, 512)
    ctx.lineTo(128, 440)
    ctx.lineTo(256, 512)
    ctx.closePath()
    ctx.fill()
  })
}

function makeSkyTexture() {
  return canvasTexture(16, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#2f5bc8')
    g.addColorStop(0.35, '#6f7fe0')
    g.addColorStop(0.6, '#b5a0e6')
    g.addColorStop(0.75, '#f2bcb4')
    g.addColorStop(1, '#6a86c8')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 16, 512)
  })
}

function makeCloudTexture() {
  return canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.5, 'rgba(255,240,250,0.45)')
    g.addColorStop(1, 'rgba(255,240,250,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
}

/* ------------------------------------------------------------------ */
/* Ánh sáng                                                            */
/* ------------------------------------------------------------------ */

export function ArenaLights() {
  return (
    <>
      <hemisphereLight args={['#a9c4ff', '#4a4256', 0.9]} />
      <directionalLight
        position={[10, 16, 8]}
        intensity={2.0}
        color="#ffe6c4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0004}
      />
      {/* rim light lạnh tím-xanh phía sau, như ánh trời trong concept */}
      <directionalLight position={[-10, 8, -12]} intensity={0.9} color="#9aa8ff" />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Nền trời + đảo nổi xa + mây                                         */
/* ------------------------------------------------------------------ */

function DistantIsland({
  position,
  scale = 1,
  seed = 0,
}: {
  position: [number, number, number]
  scale?: number
  seed?: number
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.5 + seed) * 0.5
  })
  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh position={[0, -3.4, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[5, 7, 7]} />
        <meshStandardMaterial color={C.rock} roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[5.2, 5, 0.6, 12]} />
        <meshStandardMaterial color={C.grass} roughness={1} flatShading />
      </mesh>
      {[
        [-1.5, 0.5, 0.8],
        [1.6, -0.4, 1.0],
        [0.2, 1.8, 0.8],
      ].map(([x, z, s], i) => (
        <group key={i} position={[x, 0.5, z]} scale={s}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.1, 0.14, 1, 6]} />
            <meshStandardMaterial color={C.wood} />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <coneGeometry args={[0.8, 1.8, 7]} />
            <meshStandardMaterial color={C.grassDark} roughness={1} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function SkyBackdrop() {
  const sky = useMemo(makeSkyTexture, [])
  const cloud = useMemo(makeCloudTexture, [])
  const clouds = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.2
        const r = 45 + (i % 4) * 8
        return {
          pos: [Math.cos(a) * r, -6 + (i % 5) * 4, Math.sin(a) * r - 10] as [number, number, number],
          s: 22 + (i % 3) * 8,
        }
      }),
    [],
  )
  return (
    <group>
      <mesh>
        <sphereGeometry args={[140, 24, 24]} />
        <meshBasicMaterial map={sky} side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>
      {clouds.map((c, i) => (
        <sprite key={i} position={c.pos} scale={[c.s, c.s * 0.5, 1]}>
          <spriteMaterial map={cloud} transparent opacity={0.7} depthWrite={false} />
        </sprite>
      ))}
      <DistantIsland position={[-36, 2, -30]} scale={1.2} seed={0} />
      <DistantIsland position={[-22, 8, -50]} scale={1.6} seed={1} />
      <DistantIsland position={[32, 5, -40]} scale={1.4} seed={2} />
      <DistantIsland position={[46, -3, -8]} scale={1.1} seed={3} />
      <DistantIsland position={[-48, -5, 0]} scale={1.3} seed={4} />
      <DistantIsland position={[8, 12, -62]} scale={2} seed={5} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Bàn cờ: ô, số, vạch vùng, ô được chọn                               */
/* ------------------------------------------------------------------ */

function Cells() {
  const s = BOARD.cellSize * 0.96
  const cells = useMemo(() => {
    const out: { key: string; pos: [number, number, number]; color: THREE.Color }[] = []
    const a = new THREE.Color(C.slateA)
    const b = new THREE.Color(C.slateB)
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const [x, , z] = cellCenter(r, c)
        out.push({
          key: `${r}-${c}`,
          pos: [x, BOARD.cellHeight / 2, z],
          color: a.clone().lerp(b, hash(r, c)),
        })
      }
    }
    return out
  }, [])
  return (
    <group>
      {/* tấm nền tối, lộ ra thành khe giữa các ô */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[9.1, 0.04, 9.1]} />
        <meshStandardMaterial color={C.slateLine} roughness={0.9} />
      </mesh>
      {cells.map((cell) => (
        <mesh key={cell.key} position={cell.pos} receiveShadow castShadow>
          <boxGeometry args={[s, BOARD.cellHeight, s]} />
          <meshStandardMaterial color={cell.color} roughness={0.7} metalness={0.12} />
        </mesh>
      ))}
    </group>
  )
}

function RegionDividers() {
  const len = 9.1
  const off = 1.5
  const mat = <meshStandardMaterial color={C.regionBar} roughness={0.5} metalness={0.5} />
  return (
    <group position={[0, 0.07, 0]}>
      {[-off, off].map((v) => (
        <group key={v}>
          <mesh position={[v, 0, 0]} castShadow>
            <boxGeometry args={[0.07, 0.1, len]} />
            {mat}
          </mesh>
          <mesh position={[0, 0, v]} castShadow>
            <boxGeometry args={[len, 0.1, 0.07]} />
            {mat}
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Hiển thị các số trên bàn. 0 = ô trống. givens: true = số có sẵn, false = người chơi điền. */
function CellNumbers({ values, givens }: { values?: number[][]; givens?: boolean[][] }) {
  const tex = useMemo(() => {
    const given = Array.from({ length: 10 }, (_, n) => (n ? makeDigitTexture(n, '#d5dbe8') : null))
    const player = Array.from({ length: 10 }, (_, n) => (n ? makeDigitTexture(n, '#7fd6ff') : null))
    return { given, player }
  }, [])
  if (!values) return null
  const items: ReactElement[] = []
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const n = values[r]?.[c] ?? 0
      if (!n) continue
      const isGiven = givens ? givens[r]?.[c] : true
      const map = (isGiven ? tex.given : tex.player)[n]
      const [x, , z] = cellCenter(r, c)
      items.push(
        <mesh key={`${r}-${c}`} position={[x, BOARD.cellHeight + 0.012, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 0.7]} />
          <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
        </mesh>,
      )
    }
  }
  return <group>{items}</group>
}

/** Khung sáng xanh quanh ô đang chọn / ô đạn trúng */
export function CellHighlight({ row, col }: { row: number; col: number }) {
  const ref = useRef<THREE.Group>(null)
  const [x, , z] = cellCenter(row, col)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 4) * 0.025)
  })
  const bar = (px: number, pz: number, w: number, d: number) => (
    <mesh position={[px, 0, pz]}>
      <boxGeometry args={[w, 0.03, d]} />
      <meshBasicMaterial color={C.cyan} toneMapped={false} />
    </mesh>
  )
  return (
    <group ref={ref} position={[x, BOARD.cellHeight + 0.03, z]}>
      {bar(0, -0.46, 0.96, 0.05)}
      {bar(0, 0.46, 0.96, 0.05)}
      {bar(-0.46, 0, 0.05, 0.96)}
      {bar(0.46, 0, 0.05, 0.96)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshBasicMaterial color={C.cyan} transparent opacity={0.22} toneMapped={false} depthWrite={false} />
      </mesh>
      <pointLight color={C.cyan} intensity={1.2} distance={3} position={[0, 0.5, 0]} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Bệ đá + khung viền                                                  */
/* ------------------------------------------------------------------ */

function Platform() {
  const frameH = 0.32
  const inner = 4.75 // nửa cạnh trong của khung
  const outer = 5.75 // nửa cạnh ngoài của khung
  const w = outer - inner
  const mid = (outer + inner) / 2
  const frameMat = <meshStandardMaterial color={C.stoneLight} roughness={0.85} metalness={0.05} />
  return (
    <group>
      {/* thân bệ nhiều tầng */}
      <mesh position={[0, -0.45, 0]} receiveShadow castShadow>
        <boxGeometry args={[12.4, 0.9, 12.4]} />
        <meshStandardMaterial color={C.stone} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.92, 0]} receiveShadow>
        <boxGeometry args={[12.9, 0.3, 12.9]} />
        <meshStandardMaterial color={C.stoneDark} roughness={1} />
      </mesh>
      {/* mặt bệ lát đá sáng bao quanh khung */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[12.2, 0.04, 12.2]} />
        <meshStandardMaterial color={C.stoneWarm} roughness={0.95} />
      </mesh>
      {/* khung đá nổi quanh bàn */}
      <group position={[0, frameH / 2, 0]}>
        <mesh position={[0, 0, -mid]} castShadow receiveShadow>
          <boxGeometry args={[outer * 2, frameH, w]} />
          {frameMat}
        </mesh>
        <mesh position={[0, 0, mid]} castShadow receiveShadow>
          <boxGeometry args={[outer * 2, frameH, w]} />
          {frameMat}
        </mesh>
        <mesh position={[-mid, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, frameH, inner * 2]} />
          {frameMat}
        </mesh>
        <mesh position={[mid, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, frameH, inner * 2]} />
          {frameMat}
        </mesh>
      </group>
      {/* đường chỉ vàng mảnh ở mép trong khung */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[inner * 2 + 0.05, 0.04, inner * 2 + 0.05]} />
        <meshStandardMaterial color={C.gold} metalness={0.9} roughness={0.35} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Đảo nổi dưới chân bệ                                                */
/* ------------------------------------------------------------------ */

function Bush({ position, s }: { position: [number, number, number]; s: number }) {
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <icosahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial color={C.grassDark} roughness={1} flatShading />
      </mesh>
      <mesh position={[0.35, 0.18, 0.1]} castShadow>
        <icosahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial color={C.grass} roughness={1} flatShading />
      </mesh>
    </group>
  )
}

function FloatingIsland() {
  const rockRef = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (rockRef.current) rockRef.current.position.y = Math.sin(clock.elapsedTime * 0.8) * 0.07
  })

  const bushes = useMemo(() => {
    const [cx, , cz] = ARENA_CANNON_POSITION
    const out: { pos: [number, number, number]; s: number }[] = []
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2
      const r = 9.6 + (i % 3) * 0.4
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      if (Math.hypot(x - cx, z - cz) < 3.2) continue
      out.push({ pos: [x, -0.45, z], s: 0.8 + (i % 4) * 0.25 })
    }
    return out
  }, [])

  return (
    <group>
      <mesh position={[0, -0.7, 0]} receiveShadow>
        <cylinderGeometry args={[11, 11, 0.3, 28]} />
        <meshStandardMaterial color={C.grass} roughness={1} flatShading />
      </mesh>
      <mesh position={[0, -1.05, 0]} receiveShadow>
        <cylinderGeometry args={[11, 10.2, 0.45, 28]} />
        <meshStandardMaterial color={C.grassDark} roughness={1} flatShading />
      </mesh>
      <group ref={rockRef}>
        <mesh position={[0, -4.6, 0]} castShadow>
          <cylinderGeometry args={[10.2, 1.4, 7, 10]} />
          <meshStandardMaterial color={C.rock} roughness={1} flatShading />
        </mesh>
        <mesh position={[2, -9, -0.5]} castShadow>
          <coneGeometry args={[2.6, 4, 7]} />
          <meshStandardMaterial color={C.rockDark} roughness={1} flatShading />
        </mesh>
        <mesh position={[-2.6, -7.6, 1.5]} rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[1.6, 2.8, 6]} />
          <meshStandardMaterial color={C.rockDark} roughness={1} flatShading />
        </mesh>
      </group>
      {bushes.map((b, i) => (
        <Bush key={i} position={b.pos} s={b.s} />
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Đèn lồng trên trụ đá                                                */
/* ------------------------------------------------------------------ */

function Lantern({ position, seed = 0 }: { position: [number, number, number]; seed?: number }) {
  const glow = useRef<THREE.Mesh>(null)
  const light = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 3 + seed * 5
    const f = 1 + Math.sin(t) * 0.08 + Math.sin(t * 2.7) * 0.05
    if (glow.current) (glow.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.4 * f
    if (light.current) light.current.intensity = 2.6 * f
  })
  const gold = <meshStandardMaterial color={C.gold} metalness={0.9} roughness={0.35} />
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 1, 0.7]} />
        <meshStandardMaterial color={C.stone} roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.06, 0]} castShadow>
        <boxGeometry args={[0.85, 0.12, 0.85]} />
        <meshStandardMaterial color={C.stoneLight} roughness={0.9} />
      </mesh>
      {/* thân đèn */}
      <mesh ref={glow} position={[0, 1.4, 0]}>
        <boxGeometry args={[0.36, 0.52, 0.36]} />
        <meshStandardMaterial
          color="#ffd89a"
          emissive="#ffa83a"
          emissiveIntensity={2.4}
          toneMapped={false}
        />
      </mesh>
      {/* khung đồng */}
      {[
        [-0.19, -0.19],
        [0.19, -0.19],
        [-0.19, 0.19],
        [0.19, 0.19],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.4, z]} castShadow>
          <boxGeometry args={[0.05, 0.56, 0.05]} />
          {gold}
        </mesh>
      ))}
      <mesh position={[0, 1.72, 0]} castShadow>
        <coneGeometry args={[0.32, 0.22, 4]} />
        {gold}
      </mesh>
      <pointLight ref={light} position={[0, 1.45, 0]} color="#ffa94d" distance={7} decay={2} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Cờ xanh huy hiệu vàng                                               */
/* ------------------------------------------------------------------ */

function Banner({
  position,
  rotationY = 0,
  tex,
  seed = 0,
}: {
  position: [number, number, number]
  rotationY?: number
  tex: THREE.Texture
  seed?: number
}) {
  const cloth = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (cloth.current) cloth.current.rotation.y = Math.sin(clock.elapsedTime * 1.3 + seed) * 0.06
  })
  const gold = <meshStandardMaterial color={C.gold} metalness={0.9} roughness={0.3} />
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 4.2, 8]} />
        <meshStandardMaterial color={C.wood} roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.25, 0]} castShadow>
        <octahedronGeometry args={[0.16, 0]} />
        {gold}
      </mesh>
      {/* thanh ngang */}
      <mesh position={[0, 3.85, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 1.3, 8]} />
        {gold}
      </mesh>
      <mesh ref={cloth} position={[0, 2.85, 0.03]} castShadow>
        <planeGeometry args={[1.1, 2.1]} />
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Bệ pháo tròn có vòng rune xanh                                      */
/* ------------------------------------------------------------------ */

function CannonPedestal() {
  const ring = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (ring.current) {
      const mat = ring.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 1.8 + Math.sin(clock.elapsedTime * 2.2) * 0.5
    }
  })
  const [x, , z] = ARENA_CANNON_POSITION
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, -0.375, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.5, 2.7, 0.35, 28]} />
        <meshStandardMaterial color={C.stoneDark} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.0, 2.2, 0.2, 28]} />
        <meshStandardMaterial color={C.stone} roughness={0.9} />
      </mesh>
      {/* vòng rune phát sáng */}
      <mesh ref={ring} position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.62, 48]} />
        <meshStandardMaterial
          color={C.cyan}
          emissive={C.cyan}
          emissiveIntensity={2}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* các vạch rune */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.85, 0.006, Math.sin(a) * 1.85]}
            rotation={[-Math.PI / 2, 0, -a]}
          >
            <planeGeometry args={[0.22, 0.05]} />
            <meshBasicMaterial color={C.cyan} toneMapped={false} />
          </mesh>
        )
      })}
      <pointLight position={[0, 0.4, 0]} color={C.cyan} intensity={1.4} distance={5} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Component chính                                                     */
/* ------------------------------------------------------------------ */

export interface Arena3DProps {
  /** Lưới 9x9, 0 = ô trống */
  values?: number[][]
  /** true = số có sẵn của đề, false = số người chơi điền */
  givens?: boolean[][]
  /** Ô đang chọn */
  selected?: { row: number; col: number } | null
}

export default function Arena3D({ values, givens, selected }: Arena3DProps) {
  const banner = useMemo(makeBannerTexture, [])
  const e = 6.0

  return (
    <group>
      <FloatingIsland />
      <Platform />
      <Cells />
      <RegionDividers />
      <CellNumbers values={values} givens={givens} />
      {selected && <CellHighlight row={selected.row} col={selected.col} />}
      <CannonPedestal />

      {/* đèn lồng ở 4 góc bệ + 2 đèn gần pháo */}
      <Lantern position={[-e, 0, -e]} seed={0} />
      <Lantern position={[e, 0, -e]} seed={1} />
      <Lantern position={[-e, 0, e]} seed={2} />
      <Lantern position={[e, 0, e]} seed={3} />

      {/* cờ xanh dọc mép trái và mép sau */}
      <Banner position={[-e - 0.9, 0, -2.6]} rotationY={Math.PI / 2} tex={banner} seed={0.3} />
      <Banner position={[-2.8, 0, -e - 0.9]} tex={banner} seed={1.4} />
      <Banner position={[2.8, 0, -e - 0.9]} tex={banner} seed={2.2} />
      <Banner position={[e + 0.9, 0, -2.6]} rotationY={-Math.PI / 2} tex={banner} seed={3.1} />
    </group>
  )
}
