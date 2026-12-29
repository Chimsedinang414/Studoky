import { useEffect, useRef, useState } from 'react'
import {
  Award,
  Box,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  Settings,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { preloadGameCanvas } from '../../App'
import { preloadSeasonalMap } from '../../game/maps/MapRenderer3D'
import lobbyIntroVideoUrl from '../../services/introdu/merged_intro.mp4?url'
import { playSoundEffect } from '../../services/soundService'
import { useAppStore } from '../../store/useAppStore'
import { RELIC_CATALOG } from '../../types/collection'
import {
  AVATAR_OPTIONS,
  DIFFICULTY_META,
  GAME_MODE_META,
  MAP_CATALOG,
  MAP_LIST,
  type CameraMode,
  type Difficulty,
  type GameMode,
  type MapId,
  type UserProfile,
} from '../../types/gameFlow'
import SettingsModal from '../settings/SettingsModal'
import TrophyVaultModal from '../vault/TrophyVaultModal'
import { AvatarIcon, GameModeIcon, MapIcon } from '../ui/GameIcons'
import MapPreviewCard from './MapPreviewCard'

const DIFFICULTY_ORDER: readonly Difficulty[] = ['easy', 'medium', 'hard']
const GAME_MODE_ORDER: readonly GameMode[] = ['classic', 'survival', 'time_attack']

const DIFFICULTY_SHORT: Record<Difficulty, { shortLabel: string; clues: string }> = {
  easy: { shortLabel: 'Dễ', clues: '43 ô' },
  medium: { shortLabel: 'Vừa', clues: '34 ô' },
  hard: { shortLabel: 'Khó', clues: '27 ô' },
}

const CAMERA_MODE_OPTIONS: readonly {
  id: CameraMode
  label: string
}[] = [
  { id: 'isometric', label: 'Isometric 45°' },
  { id: 'classic', label: 'Trực diện' },
] as const

/** Exact pixel-sampled sky extensions harmonized 1:1 with each map's outer edge colors */
const SKY_THEME_BY_MAP: Record<
  MapId,
  {
    skyGradient: string
    leftMistVeil: string
    crestOuter: string
    crestMid: string
    crestCenter: string
    wingAccent: string
  }
> = {
  winter: {
    skyGradient:
      'linear-gradient(180deg, #4d6897 0%, #7d90b3 38%, #c7bbb7 62%, #96b2ca 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 56% 78% at 15% 44%, rgba(242, 246, 255, 0.88) 0%, rgba(226, 234, 248, 0.62) 44%, rgba(208, 220, 238, 0.16) 72%, transparent 100%)',
    crestOuter: '#3b82f6',
    crestMid: '#38bdf8',
    crestCenter: '#fef08a',
    wingAccent: '#7dd3fc',
  },
  spring: {
    skyGradient:
      'linear-gradient(180deg, #d5d8c0 0%, #c5d4c1 48%, #beb1b1 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 54% 76% at 15% 44%, rgba(252, 249, 240, 0.72) 0%, rgba(242, 240, 226, 0.36) 48%, transparent 86%)',
    crestOuter: '#2d8a7e',
    crestMid: '#5eb878',
    crestCenter: '#f0d85a',
    wingAccent: '#6ee7b7',
  },
  autumn: {
    skyGradient:
      'linear-gradient(180deg, #edce8b 0%, #e5c686 48%, #d1985e 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 54% 76% at 15% 44%, rgba(255, 248, 232, 0.72) 0%, rgba(248, 232, 198, 0.34) 48%, transparent 86%)',
    crestOuter: '#c2410c',
    crestMid: '#ea580c',
    crestCenter: '#fde047',
    wingAccent: '#fdba74',
  },
  vietnam: {
    skyGradient:
      'linear-gradient(180deg, #e5d8b4 0%, #dfd2ac 48%, #c2afa4 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 54% 76% at 15% 44%, rgba(255, 250, 236, 0.76) 0%, rgba(246, 236, 208, 0.38) 48%, transparent 86%)',
    crestOuter: '#b91c1c',
    crestMid: '#d97706',
    crestCenter: '#fde047',
    wingAccent: '#fcd34d',
  },
  ocean: {
    skyGradient:
      'linear-gradient(180deg, #25859e 0%, #16526c 52%, #0d314b 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 56% 80% at 15% 44%, rgba(236, 252, 255, 0.9) 0%, rgba(196, 238, 248, 0.68) 44%, rgba(120, 200, 224, 0.18) 74%, transparent 100%)',
    crestOuter: '#0e7490',
    crestMid: '#06b6d4',
    crestCenter: '#a5f3fc',
    wingAccent: '#67e8f9',
  },
  garden: {
    skyGradient:
      'linear-gradient(180deg, #9ec8d5 0%, #c6ded5 48%, #bfc9ca 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 54% 76% at 15% 44%, rgba(252, 253, 244, 0.78) 0%, rgba(234, 244, 232, 0.42) 48%, transparent 86%)',
    crestOuter: '#15803d',
    crestMid: '#4ade80',
    crestCenter: '#fef08a',
    wingAccent: '#86efac',
  },
  candy: {
    skyGradient:
      'linear-gradient(180deg, #e4b1b8 0%, #f4d3be 50%, #d8c1d0 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 54% 76% at 15% 44%, rgba(255, 249, 250, 0.78) 0%, rgba(252, 234, 238, 0.42) 48%, transparent 86%)',
    crestOuter: '#be185d',
    crestMid: '#f472b6',
    crestCenter: '#fef08a',
    wingAccent: '#f9a8d4',
  },
  toy: {
    skyGradient:
      'linear-gradient(180deg, #c1d8d2 0%, #dfd9be 48%, #d4b9bf 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 54% 76% at 15% 44%, rgba(255, 252, 242, 0.76) 0%, rgba(246, 240, 222, 0.38) 48%, transparent 86%)',
    crestOuter: '#ea580c',
    crestMid: '#38bdf8',
    crestCenter: '#fde047',
    wingAccent: '#93c5fd',
  },
  prehistoric: {
    skyGradient:
      'linear-gradient(180deg, #c4915f 0%, #ca9a5c 48%, #986042 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 54% 78% at 15% 44%, rgba(255, 246, 232, 0.84) 0%, rgba(246, 224, 192, 0.52) 48%, transparent 86%)',
    crestOuter: '#b91c1c',
    crestMid: '#f97316',
    crestCenter: '#fde047',
    wingAccent: '#fdba74',
  },
  planets: {
    skyGradient:
      'linear-gradient(180deg, #1c1d3b 0%, #252a54 50%, #322f5c 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 56% 80% at 15% 44%, rgba(242, 240, 255, 0.92) 0%, rgba(214, 210, 248, 0.72) 44%, rgba(152, 146, 224, 0.22) 74%, transparent 100%)',
    crestOuter: '#6d28d9',
    crestMid: '#38bdf8',
    crestCenter: '#fde047',
    wingAccent: '#c4b5fd',
  },
  clockwork: {
    skyGradient:
      'linear-gradient(180deg, #e0bd82 0%, #e5c588 48%, #d29b61 100%)',
    leftMistVeil:
      'radial-gradient(ellipse 54% 76% at 15% 44%, rgba(255, 249, 236, 0.76) 0%, rgba(248, 234, 204, 0.38) 48%, transparent 86%)',
    crestOuter: '#92400e',
    crestMid: '#d97706',
    crestCenter: '#67e8f9',
    wingAccent: '#fcd34d',
  },
}

function formatBestTime(seconds: number | null): string {
  if (seconds === null || seconds < 0) return '--:--'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function resolveDisplayedBestTime(
  user: UserProfile | null,
  selectedDifficulty: Difficulty,
): string {
  if (!user) return '--:--'
  const byDifficulty = user.stats.bestTimeSeconds[selectedDifficulty]
  if (byDifficulty !== null) return formatBestTime(byDifficulty)
  const allRecords = Object.values(user.stats.bestTimeSeconds).filter(
    (val): val is number => val !== null,
  )
  return allRecords.length === 0 ? '--:--' : formatBestTime(Math.min(...allRecords))
}

/** Signature Stained-Glass Diamond Emblem inspired by "The Artisan of Glimmith" */
function StainedGlassCrest({
  outerColor,
  midColor,
  centerColor,
}: {
  outerColor: string
  midColor: string
  centerColor: string
}) {
  return (
    <svg
      viewBox="0 0 112 112"
      className="h-20 w-20 shrink-0 drop-shadow-[0_6px_14px_rgba(37,31,28,0.22)] sm:h-24 sm:w-24"
      aria-hidden="true"
    >
      {/* Outer leaded diamond frame */}
      <polygon
        points="56,4 108,56 56,108 4,56"
        fill="#faf5ea"
        stroke="#26201d"
        strokeWidth="3.2"
      />
      {/* Filigree corner lace */}
      <polygon
        points="56,13 99,56 56,99 13,56"
        fill={outerColor}
        fillOpacity="0.88"
        stroke="#26201d"
        strokeWidth="2.4"
      />
      {/* Mid stained-glass petals */}
      <polygon
        points="56,24 88,56 56,88 24,56"
        fill={midColor}
        stroke="#26201d"
        strokeWidth="2"
      />
      {/* Inner sunlit diamond mosaic */}
      <polygon
        points="56,36 76,56 56,76 36,56"
        fill={centerColor}
        stroke="#26201d"
        strokeWidth="1.8"
      />
      {/* Leaded glass lattice cross-lines (Sudoku 3x3 rune echo) */}
      <line x1="56" y1="13" x2="56" y2="99" stroke="#26201d" strokeWidth="1.6" />
      <line x1="13" y1="56" x2="99" y2="56" stroke="#26201d" strokeWidth="1.6" />
      <line x1="34" y1="34" x2="78" y2="78" stroke="#26201d" strokeWidth="1.2" opacity="0.7" />
      <line x1="78" y1="34" x2="34" y2="78" stroke="#26201d" strokeWidth="1.2" opacity="0.7" />
      {/* Center radiant jewel */}
      <polygon
        points="56,48 64,56 56,64 48,56"
        fill="#fffef5"
        stroke="#26201d"
        strokeWidth="1.4"
      />
    </svg>
  )
}

/** Ornate stained-glass wing flourish for ribbon edges */
function FiligreeWing({ color, flip = false }: { color: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 36 28"
      className={`pointer-events-none hidden h-7 w-9 shrink-0 sm:block ${flip ? '-scale-x-100' : ''}`}
      aria-hidden="true"
    >
      <path
        d="M34 14 C25 6, 14 4, 3 14 C14 24, 25 22, 34 14 Z"
        fill={color}
        fillOpacity="0.65"
        stroke="#2b2522"
        strokeWidth="1.6"
      />
      <path
        d="M32 14 C24 11, 16 11, 8 14"
        fill="none"
        stroke="#2b2522"
        strokeWidth="1.2"
      />
      <circle cx="23" cy="14" r="2.2" fill="#fcf8ef" stroke="#2b2522" strokeWidth="1.1" />
    </svg>
  )
}

/**
 * Full-bleed looping intro video backdrop for the Main Lobby.
 * - Muted + playsInline + autoPlay guarantees instant playback without clashing with our 3-channel BGM mixer.
 * - Applies a dreamy sunlit cloud dissolve across the loop seam (18.42s -> 0.00s) so the pan
 *   from Toy World back to Vietnam Village repeats seamlessly with zero jarring jump cut.
 */
function LobbyIntroVideoBackdrop({
  isActive,
  posterUrl,
  onFallbackToImage,
}: {
  isActive: boolean
  posterUrl: string
  onFallbackToImage: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isReady, setIsReady] = useState(false)
  const [isNearLoopSeam, setIsNearLoopSeam] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (isActive) {
      video.muted = true
      void video.play().catch(() => {
        // Autoplay fallback handled gracefully via poster image
      })
    } else {
      video.pause()
    }
  }, [isActive])

  const handleTimeUpdate = () => {
    const video = videoRef.current
    if (!video || !Number.isFinite(video.duration) || video.duration <= 2) return
    const nearEnd = video.duration - video.currentTime < 0.72
    const nearStart = video.currentTime < 0.55
    const nextSeam = nearEnd || nearStart
    if (nextSeam !== isNearLoopSeam) {
      setIsNearLoopSeam(nextSeam)
    }
  }

  return (
    <div
      className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${
        isActive ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <video
        ref={videoRef}
        src={lobbyIntroVideoUrl}
        poster={posterUrl}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onCanPlay={() => setIsReady(true)}
        onTimeUpdate={handleTimeUpdate}
        onError={onFallbackToImage}
        aria-hidden="true"
        className={`h-full w-full object-cover object-center transition-opacity duration-700 ${
          isReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {/* Gentle pastel cloud kiss masking the end->start loop wrap */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          isNearLoopSeam ? 'opacity-70' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 90% 85% at 55% 48%, rgba(254, 248, 236, 0.85) 0%, rgba(244, 231, 212, 0.78) 55%, rgba(226, 212, 200, 0.72) 100%)',
        }}
      />
      {/* Soft warm morning-cloud readability veil ONLY behind left storybook menu */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 52% 84% at 15% 44%, rgba(253, 249, 240, 0.86) 0%, rgba(248, 240, 224, 0.56) 44%, rgba(242, 232, 212, 0.14) 72%, transparent 100%)',
        }}
      />
    </div>
  )
}

/**
 * MainLobbyScreen — Sunlit Storybook Floating-Island Title Screen
 * inspired by "The Artisan of Glimmith", featuring a looping full-bleed intro video
 * backdrop while preserving all gameplay controls in an airy zero-overflow layout.
 */
export function MainLobbyScreen() {
  const currentUser = useAppStore((s) => s.currentUser)
  const selectedMap = useAppStore((s) => s.selectedMap)
  const selectedDifficulty = useAppStore((s) => s.selectedDifficulty)
  const selectedMode = useAppStore((s) => s.selectedMode)
  const cameraMode = useAppStore((s) => s.cameraMode)
  const settings = useAppStore((s) => s.settings)
  const renderStyle = settings.renderStyle
  const isAnyAudioEnabled =
    settings.bgmEnabled || settings.ambienceEnabled || settings.sfxEnabled
  const selectMap = useAppStore((s) => s.selectMap)
  const selectDifficulty = useAppStore((s) => s.selectDifficulty)
  const selectMode = useAppStore((s) => s.selectMode)
  const setCameraMode = useAppStore((s) => s.setCameraMode)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const setVaultOpen = useAppStore((s) => s.setVaultOpen)
  const collectedStamps = useAppStore((s) => s.collectedStamps)
  const startGame = useAppStore((s) => s.startGame)
  const logout = useAppStore((s) => s.logout)

  const [useVideoBackdrop, setUseVideoBackdrop] = useState(true)
  const [videoFailed, setVideoFailed] = useState(false)
  const isIntroVideoShown = useVideoBackdrop && !videoFailed

  const activeMap = MAP_CATALOG[selectedMap]
  const activeDifficultyMeta = DIFFICULTY_META[selectedDifficulty]
  const activeModeMeta = GAME_MODE_META[selectedMode]
  const skyTheme = SKY_THEME_BY_MAP[selectedMap]
  const mapStripRef = useRef<HTMLDivElement>(null)

  const handleSelectMap = (mapId: MapId) => {
    if (mapId === selectedMap && isIntroVideoShown) {
      playSoundEffect('mapSwitch', settings.sfxEnabled, settings.sfxVolume)
    }
    selectMap(mapId)
    setUseVideoBackdrop(false)
  }

  const scrollMapStrip = (direction: -1 | 1) => {
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    mapStripRef.current?.scrollBy({ left: direction * 220, behavior: 'smooth' })
  }

  // Silently preload 3D engine & currently selected seasonal map while player is in Lobby
  useEffect(() => {
    const timer = window.setTimeout(() => {
      preloadGameCanvas()
      preloadSeasonalMap(selectedMap)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [selectedMap])

  const avatar =
    AVATAR_OPTIONS.find((item) => item.id === currentUser?.avatarId) ?? AVATAR_OPTIONS[0]
  const gamesWon = currentUser?.stats.gamesWon ?? 0
  const gamesPlayed = currentUser?.stats.gamesPlayed ?? 0
  const bestTimeLabel = resolveDisplayedBestTime(currentUser, selectedDifficulty)

  return (
    <div
      className="relative h-full w-full overflow-y-auto overflow-x-hidden font-sans text-[#251f1c] select-none transition-colors duration-700 lg:h-screen lg:overflow-hidden"
      style={{ background: skyTheme.skyGradient }}
    >
      {/* ── Layer 1 & 2: Selected Island Painting (always ready underneath) + Looping Intro Video Overlay ── */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Mirrored blurred sky extension on the left using the exact pigments of the active artwork */}
        {MAP_LIST.map((map) => (
          <img
            key={`sky-ext-${map.id}`}
            src={map.previewImage}
            alt=""
            aria-hidden="true"
            className={`absolute inset-[-8%] h-[116%] w-[116%] -scale-x-100 object-cover object-left blur-3xl saturate-105 transition-opacity duration-700 ${
              map.id === selectedMap ? 'opacity-90' : 'opacity-0'
            }`}
          />
        ))}

        {/* Full-height sharp island canvas anchored right with a wide 45% seamless left dissolve */}
        <div className="artisan-seamless-right absolute inset-y-[-2%] right-0 hidden h-[104%] w-[86vw] overflow-hidden lg:block">
          {MAP_LIST.map((map) => (
            <img
              key={map.id}
              src={map.previewImage}
              alt={map.name}
              className={`animate-artisan-breathe absolute inset-0 h-full w-full object-cover object-[58%_46%] transition-opacity duration-700 ${
                map.id === selectedMap ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
        </div>

        {/* Soft atmospheric morning-cloud veil ONLY behind left storybook typography */}
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{ background: skyTheme.leftMistVeil }}
        />

        {/* Full-bleed looping intro video on top by default; dissolves smoothly into map art on map click */}
        {!videoFailed && (
          <LobbyIntroVideoBackdrop
            isActive={isIntroVideoShown}
            posterUrl="/maps/concepts/vietnam-village.jpg"
            onFallbackToImage={() => setVideoFailed(true)}
          />
        )}

        {/* Delicate floating stone shards echoing Glimmith's drifting islands */}
        <svg
          viewBox="0 0 1200 720"
          className="absolute inset-0 h-full w-full opacity-45"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <g className="animate-artisan-drift" fill="#8b8378" stroke="#362f2a" strokeWidth="1.4">
            <polygon points="48,470 72,462 84,484 62,508 42,492" opacity="0.85" />
            <polygon points="458,340 472,334 478,348 464,358" opacity="0.72" />
            <polygon points="422,418 440,410 448,426 432,438" opacity="0.65" />
            <polygon points="122,638 148,628 158,654 134,672 114,656" opacity="0.75" />
          </g>
        </svg>
      </div>

      {/* ── Layer 3: Foreground Interactive Storybook Layout (Zero Overflow) ── */}
      <div className="relative z-10 mx-auto flex min-h-full max-w-[1480px] flex-col justify-between gap-4 px-5 py-5 sm:px-8 lg:h-full lg:px-12 lg:py-6">
        {/* Top Row: Top-Right Winged Filigree Player Profile Pill */}
        <header className="flex shrink-0 items-center justify-end">
          <div className="flex items-center">
            <FiligreeWing color={skyTheme.wingAccent} />
            <div className="artisan-ribbon flex flex-wrap items-center gap-2.5 px-4 py-1.5">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#2b2522]/60"
                style={{
                  backgroundColor: `${avatar.accent}28`,
                  color: '#251f1c',
                }}
              >
                <AvatarIcon avatarId={avatar.id} className="h-4 w-4" />
              </span>
              <span className="text-xs font-extrabold text-[#231d19]">
                {currentUser?.displayName ?? 'Lữ Khách'}
              </span>
              <span className="h-3.5 w-px bg-[#2b2522]/25" />
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1f6f65]">
                <Trophy className="h-3.5 w-3.5" strokeWidth={2.3} />
                <span>
                  {gamesWon}/{gamesPlayed}
                </span>
              </span>
              <span className="hidden items-center gap-1 text-[11px] font-bold text-[#9a5b13] tabular-nums sm:inline-flex">
                <Timer className="h-3.5 w-3.5" strokeWidth={2.3} />
                <span>{bestTimeLabel}</span>
              </span>
              <span className="h-3.5 w-px bg-[#2b2522]/25" />
              {!videoFailed && (
                <button
                  type="button"
                  onClick={() => {
                    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
                    setUseVideoBackdrop((prev) => !prev)
                  }}
                  title={
                    useVideoBackdrop
                      ? 'Đang phát Video Intro lặp lại (nhấn để xem ảnh đảo đang chọn)'
                      : 'Đang xem ảnh đảo tĩnh (nhấn để bật lại Video Intro lặp lại)'
                  }
                  aria-label={
                    useVideoBackdrop ? 'Chuyển sang ảnh nền đảo tĩnh' : 'Bật lại video nền intro'
                  }
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2b2522]/25 bg-white/80 transition hover:border-[#2b2522] hover:bg-white"
                >
                  {useVideoBackdrop ? (
                    <Film className="h-3.5 w-3.5 text-[#1f6f65]" strokeWidth={2.4} />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5 text-[#9a5b13]" strokeWidth={2.4} />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const next = !isAnyAudioEnabled
                  updateSettings({
                    bgmEnabled: next,
                    ambienceEnabled: next,
                    sfxEnabled: next,
                  })
                }}
                title={isAnyAudioEnabled ? 'Tắt nhanh toàn bộ âm thanh' : 'Bật lại âm thanh'}
                aria-label={isAnyAudioEnabled ? 'Tắt toàn bộ âm thanh' : 'Bật toàn bộ âm thanh'}
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2b2522]/25 bg-white/80 transition hover:border-[#2b2522] hover:bg-white"
              >
                {isAnyAudioEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#1f6f65]" strokeWidth={2.4} />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-rose-700" strokeWidth={2.4} />
                )}
              </button>
            </div>
            <FiligreeWing color={skyTheme.wingAccent} flip />
          </div>
        </header>

        {/* Middle Row: Left Classic Glimmith Logo + Vertical Hand-Inked Parchment Menu */}
        <main className="flex flex-1 flex-col justify-center gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Left Column: Title Lockup + 2 Big Buttons + 3 Compact Buttons */}
          <section className="flex w-full max-w-[360px] flex-col items-center lg:items-start">
            {/* Storybook Title + Stained-Glass Diamond Crest */}
            <div className="flex items-center gap-3.5">
              <div className="text-center lg:text-left">
                <p className="font-storybook text-lg font-semibold italic tracking-wide text-[#433932]">
                  Biên Niên Sử
                </p>
                <h1 className="font-storybook -mt-1 text-5xl font-bold tracking-tight text-[#221c18] drop-shadow-[0_2px_10px_rgba(255,252,245,0.85)] sm:text-6xl">
                  Studoku
                </h1>
                <p className="font-storybook -mt-0.5 text-xl font-semibold tracking-wide text-[#3d332c]">
                  Đảo Pháo Cổ Ngữ
                </p>
              </div>
              <StainedGlassCrest
                outerColor={skyTheme.crestOuter}
                midColor={skyTheme.crestMid}
                centerColor={skyTheme.crestCenter}
              />
            </div>

            {/* Mobile/Tablet Island Preview (shown cleanly when < lg) */}
            <div className="relative mt-4 h-48 w-full overflow-hidden rounded-2xl border-2 border-[#2b2522]/75 shadow-lg lg:hidden">
              <img
                src={activeMap.previewImage}
                alt={activeMap.name}
                className="h-full w-full object-cover scale-[1.06]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1e1916]/85 via-transparent to-transparent" />
              <div className="absolute inset-x-3 bottom-2.5 text-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#f5ecd9]">
                  {activeMap.badge} · {activeMap.weatherLabel}
                </p>
                <h2 className="font-storybook text-xl font-bold">{activeMap.name}</h2>
              </div>
            </div>

            {/* Signature Glimmith Vertical Parchment Menu Stack */}
            <nav
              aria-label="Menu sảnh chính"
              className="mt-7 flex w-full max-w-[290px] flex-col items-center gap-3"
            >
              {/* 2 Prominent Primary Buttons (Play + Trophy Vault) */}
              <button
                type="button"
                onClick={startGame}
                className="artisan-btn-primary group flex w-full items-center justify-center gap-2.5 px-6 py-3.5 text-base font-extrabold tracking-wide"
              >
                <Swords
                  className="h-4 w-4 text-[#1f6f65] transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110"
                  strokeWidth={2.5}
                />
                <span>Vào Đấu Trường</span>
              </button>

              <button
                type="button"
                onClick={() => setVaultOpen(true)}
                className="artisan-btn-primary group flex w-full items-center justify-center gap-2.5 px-6 py-3 text-[15px] font-extrabold tracking-wide"
              >
                <Award className="h-4 w-4 text-[#a16207]" strokeWidth={2.4} />
                <span>Kho Chiến Tích</span>
                <span className="rounded-full border border-[#2b2522]/35 bg-[#e6f4f1] px-2 py-0.5 font-mono text-[11px] font-black text-[#17594f]">
                  {collectedStamps.length}/{RELIC_CATALOG.length}
                </span>
              </button>

              {/* 3 Narrower Secondary Buttons (exact Glimmith visual proportion) */}
              <div className="mt-2.5 flex w-[80%] flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
                    updateSettings({
                      renderStyle:
                        renderStyle === 'illustrated25d' ? 'diorama3d' : 'illustrated25d',
                    })
                  }}
                  title="Chuyển nhanh giữa 2.5D Minh Họa Sắc Nét và 3D Diorama"
                  className="artisan-btn flex w-full items-center justify-center gap-2 px-4 py-2 text-xs font-extrabold tracking-wide"
                >
                  {renderStyle === 'illustrated25d' ? (
                    <ImageIcon className="h-3.5 w-3.5 text-[#1f6f65]" strokeWidth={2.4} />
                  ) : (
                    <Box className="h-3.5 w-3.5 text-[#0369a1]" strokeWidth={2.4} />
                  )}
                  <span>
                    {renderStyle === 'illustrated25d' ? 'Đồ Họa: 2.5D Sắc Nét' : 'Đồ Họa: 3D Diorama'}
                  </span>
                </button>

                {/* Compact Camera Perspective toggle when 3D Diorama is chosen */}
                {renderStyle === 'diorama3d' && (
                  <div className="flex w-full gap-1.5">
                    {CAMERA_MODE_OPTIONS.map((option) => {
                      const isSelected = cameraMode === option.id
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setCameraMode(option.id)}
                          className={`flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-extrabold transition ${
                            isSelected
                              ? 'border-[#251f1c] bg-[#251f1c] text-[#faf5ea]'
                              : 'border-[#251f1c]/45 bg-[#fcf8ef]/85 text-[#3f362f] hover:border-[#251f1c]'
                          }`}
                        >
                          {option.id === 'isometric' ? (
                            <Box className="h-3 w-3" strokeWidth={2.2} />
                          ) : (
                            <LayoutGrid className="h-3 w-3" strokeWidth={2.2} />
                          )}
                          <span>{option.label}</span>
                        </button>
                      )
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="artisan-btn flex w-full items-center justify-center gap-2 px-4 py-2 text-xs font-extrabold tracking-wide"
                >
                  <Settings className="h-3.5 w-3.5 text-[#5c4f45]" strokeWidth={2.4} />
                  <span>Cài Đặt</span>
                </button>

                <button
                  type="button"
                  onClick={logout}
                  className="artisan-btn flex w-full items-center justify-center gap-2 px-4 py-2 text-xs font-extrabold tracking-wide text-[#7f1d1d] hover:text-[#991b1b]"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={2.4} />
                  <span>Đăng Xuất</span>
                </button>
              </div>
            </nav>
          </section>
        </main>

        {/* Bottom Row: Winged Filigree Artisan Dock (3 Maps · 3 Modes · 3 Difficulties · Controls) */}
        <footer className="flex shrink-0 items-end justify-center lg:justify-end">
          <div className="flex w-full max-w-[920px] items-center">
            <FiligreeWing color={skyTheme.wingAccent} />

            <div className="artisan-ribbon w-full px-4 py-3 sm:px-5">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
                {/* 1. Multi-World Scrollable Map Selector Strip (5 cols) */}
                <div className="md:col-span-5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5c4f45]">
                      Đảo Đấu Trường ({MAP_LIST.length})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="max-w-[140px] truncate text-[10px] font-bold text-[#1f6f65]">
                        {activeMap.name}
                      </span>
                      <button
                        type="button"
                        aria-label="Cuộn danh sách đảo sang trái"
                        onClick={() => scrollMapStrip(-1)}
                        className="flex h-5 w-5 items-center justify-center rounded border border-[#2b2522]/35 bg-white/80 text-[#251f1c] transition hover:border-[#251f1c] hover:bg-white"
                      >
                        <ChevronLeft className="h-3 w-3" strokeWidth={2.6} />
                      </button>
                      <button
                        type="button"
                        aria-label="Cuộn danh sách đảo sang phải"
                        onClick={() => scrollMapStrip(1)}
                        className="flex h-5 w-5 items-center justify-center rounded border border-[#2b2522]/35 bg-white/80 text-[#251f1c] transition hover:border-[#251f1c] hover:bg-white"
                      >
                        <ChevronRight className="h-3 w-3" strokeWidth={2.6} />
                      </button>
                    </div>
                  </div>
                  <div
                    ref={mapStripRef}
                    className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1"
                  >
                    {MAP_LIST.map((map) => (
                      <div key={map.id} className="w-[108px] shrink-0 snap-start">
                        <MapPreviewCard
                          map={map}
                          isSelected={map.id === selectedMap}
                          onSelect={handleSelectMap}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Game Mode Selector (4 cols) */}
                <div className="md:col-span-4 md:border-l md:border-[#2b2522]/15 md:pl-3.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5c4f45]">
                      Chế Độ Chơi
                    </span>
                    <span className="text-[10px] font-bold text-[#8a4b08]">
                      {activeModeMeta.ruleTag}
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Chọn chế độ chơi"
                    className="grid grid-cols-3 gap-1.5"
                  >
                    {GAME_MODE_ORDER.map((modeKey) => {
                      const meta = GAME_MODE_META[modeKey]
                      const isSelected = selectedMode === modeKey
                      return (
                        <button
                          key={modeKey}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => selectMode(modeKey)}
                          className={`flex flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center transition active:scale-95 ${
                            isSelected
                              ? 'border-[#251f1c] bg-[#251f1c] text-[#faf5ea] shadow-sm'
                              : 'border-[#251f1c]/30 bg-white/60 text-[#3e352e] hover:border-[#251f1c]/70 hover:bg-white/90'
                          }`}
                        >
                          <GameModeIcon
                            mode={modeKey}
                            className={`h-3.5 w-3.5 ${isSelected ? 'text-[#f6d978]' : 'text-[#5c4f45]'}`}
                          />
                          <span className="mt-1 text-[10px] font-extrabold leading-none">
                            {meta.shortLabel}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 3. Difficulty Selector (3 cols) */}
                <div className="md:col-span-3 md:border-l md:border-[#2b2522]/15 md:pl-3.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5c4f45]">
                      Độ Khó
                    </span>
                    <span className="text-[10px] font-bold text-[#5c4f45]">
                      {activeDifficultyMeta.clueRange}
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Chọn độ khó Sudoku"
                    className="grid grid-cols-3 gap-1.5"
                  >
                    {DIFFICULTY_ORDER.map((diffKey) => {
                      const compact = DIFFICULTY_SHORT[diffKey]
                      const isSelected = selectedDifficulty === diffKey
                      return (
                        <button
                          key={diffKey}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => selectDifficulty(diffKey)}
                          className={`flex flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center transition active:scale-95 ${
                            isSelected
                              ? 'border-[#251f1c] bg-[#251f1c] text-[#faf5ea] shadow-sm'
                              : 'border-[#251f1c]/30 bg-white/60 text-[#3e352e] hover:border-[#251f1c]/70 hover:bg-white/90'
                          }`}
                        >
                          <span className="text-[11px] font-black leading-none">
                            {compact.shortLabel}
                          </span>
                          <span
                            className={`mt-1 text-[9px] font-semibold leading-none ${
                              isSelected ? 'text-[#e6d5b8]' : 'text-[#6e6054]'
                            }`}
                          >
                            {compact.clues}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Subtle 1-line map atmosphere + highlights & controls legend */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#2b2522]/12 pt-1.5 text-[10px] font-medium text-[#5c4f45]">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <MapIcon mapId={activeMap.id} className="h-3 w-3 text-[#1f6f65]" />
                  <strong className="text-[#251f1c]">{activeMap.badge}</strong>
                  <span className="text-[#a39484]">·</span>
                  <Sparkles className="h-3 w-3 text-[#b45309]" />
                  <span>{activeMap.weatherLabel}</span>
                  <span className="hidden text-[#a39484] sm:inline">·</span>
                  <span className="hidden sm:inline">
                    Chuột trái bắn · <strong className="text-[#251f1c]">1–9</strong> đổi đạn · Chuột phải xóa
                  </span>
                </span>
                <span className="font-bold text-[#1f6f65]">
                  {activeModeMeta.shortLabel} · {DIFFICULTY_SHORT[selectedDifficulty].shortLabel} ·{' '}
                  {renderStyle === 'illustrated25d' ? '2.5D Minh Họa' : '3D Diorama'}
                </span>
              </div>
            </div>

            <FiligreeWing color={skyTheme.wingAccent} flip />
          </div>
        </footer>
      </div>

      <SettingsModal />
      <TrophyVaultModal />
    </div>
  )
}

export default MainLobbyScreen
