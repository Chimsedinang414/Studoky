import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Box,
  Check,
  Crosshair,
  Eraser,
  Eye,
  Gift,
  Heart,
  HeartCrack,
  Home,
  Hourglass,
  Image as ImageIcon,
  LayoutGrid,
  RotateCcw,
  Settings,
  Sparkles,
  Stamp,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useSudokuStore } from '../store/useSudokuStore'
import { useAppStore } from '../store/useAppStore'
import { playSoundEffect } from '../services/soundService'
import { RARITY_META } from '../types/collection'
import { DIFFICULTY_META, GAME_MODE_META, MAP_CATALOG } from '../types/gameFlow'
import SettingsModal from './settings/SettingsModal'
import TrophyVaultModal from './vault/TrophyVaultModal'
import { GameModeIcon, MapIcon, RelicIcon } from './ui/GameIcons'
import type { CellValue, SudokuBoard } from '../game/sudoku/types'

const TOTAL_SUDOKU_CELLS = 81
const WHEEL_STEP_DEGREES = 40
const TIMER_INTERVAL_MS = 1000

const ORB_COLORS: readonly string[] = [
  '#2f6bff',
  '#ff8a1f',
  '#eab308',
  '#2ea843',
  '#dc2626',
  '#8a4bff',
  '#0891b2',
  '#c026d3',
  '#4f46e5',
]

function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safeSeconds / 60)
  const secs = safeSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function countFilledCells(board: SudokuBoard): number {
  let count = 0
  for (const row of board) {
    for (const cell of row) {
      if (cell.value !== null) count += 1
    }
  }
  return count
}

/**
 * Storybook Artisan radial revolver ammo selector wheel for numbers 1..9.
 */
function AmmoWheel({
  selectedNumber,
  completedNumbers,
  onSelect,
  onClose,
}: {
  selectedNumber: CellValue
  completedNumbers: readonly number[]
  onSelect: (value: CellValue) => void
  onClose: () => void
}) {
  const selectedIndex = (selectedNumber || 1) - 1
  const wheelRotation = -selectedIndex * WHEEL_STEP_DEGREES

  return (
    <div className="pointer-events-auto absolute bottom-28 left-1/2 z-30 -translate-x-1/2 sm:bottom-32">
      <div className="relative h-56 w-56 rounded-full border-2 border-[#26201d] bg-gradient-to-b from-[#fdf9f0] to-[#eee2cc] shadow-[0_14px_40px_rgba(30,22,16,0.35)] [--wheel-r:78px] sm:h-64 sm:w-64 sm:[--wheel-r:92px]">
        <div className="absolute inset-3 rounded-full border border-dashed border-[#2b2522]/25" />
        <div className="absolute left-1/2 top-1 -translate-x-1/2 text-base leading-none text-[#1f6f65]">
          ▼
        </div>

        <div
          className="absolute inset-0 transition-transform duration-300 ease-out"
          style={{ transform: `rotate(${wheelRotation}deg)` }}
        >
          {ORB_COLORS.map((color, index) => {
            const digit = index + 1
            const angle = index * WHEEL_STEP_DEGREES
            const isSelected = index === selectedIndex
            const isCompleted = completedNumbers.includes(digit)

            return (
              <button
                key={digit}
                type="button"
                aria-label={`Chọn số ${digit}`}
                aria-pressed={isSelected}
                onClick={() => onSelect(digit as CellValue)}
                className={`absolute left-1/2 top-1/2 flex h-10 w-10 items-center justify-center rounded-full border-2 font-black text-white shadow-md transition-[box-shadow,scale] duration-200 sm:h-11 sm:w-11 ${
                  isSelected
                    ? 'z-10 scale-125 border-[#251f1c] shadow-[0_0_0_3px_#fffdf7,0_6px_16px_rgba(37,31,28,0.35)]'
                    : isCompleted
                      ? 'border-emerald-700/80 opacity-75 hover:scale-110'
                      : 'border-[#251f1c]/45 hover:scale-110 hover:border-[#251f1c]'
                }`}
                style={{
                  backgroundColor: color,
                  transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(calc(var(--wheel-r) * -1)) rotate(${-angle - wheelRotation}deg)`,
                }}
              >
                <span>{digit}</span>
                {isCompleted && (
                  <span
                    title="Đã đủ 9/9 ô"
                    className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-emerald-600 text-white shadow"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="absolute inset-0 m-auto flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-[#26201d] bg-[#fffdf8] shadow-inner sm:h-28 sm:w-28">
          <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#6e6054]">
            Đang nạp
          </span>
          <span className="font-storybook text-4xl font-bold leading-none text-[#221c18] sm:text-5xl">
            {selectedNumber}
          </span>
          {selectedNumber !== null && completedNumbers.includes(selectedNumber) && (
            <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold text-emerald-800">
              <Check className="h-2.5 w-2.5" strokeWidth={3} />
              <span>Đủ 9/9</span>
            </span>
          )}
        </div>

        <button
          type="button"
          aria-label="Đóng ổ xoay đạn"
          onClick={onClose}
          className="artisan-btn absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full"
        >
          <X className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </div>
      <div className="artisan-ribbon mt-2 px-3 py-1 text-center text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#3f352e]">
        Chọn đạn cổ ngữ · Lăn chuột / Phím 1–9 · Chuột phải ẩn
      </div>
    </div>
  )
}

/**
 * SudokuHUD — Unified Storybook Artisan In-Game Heads-Up Display.
 * Note: Mid-match map switching is intentionally omitted to guarantee smooth 60 FPS
 * gameplay without GPU texture/mesh reallocation stalls.
 */
export function SudokuHUD() {
  const board = useSudokuStore((s) => s.board)
  const isWon = useSudokuStore((s) => s.isWon)
  const isLost = useSudokuStore((s) => s.isLost)
  const lossReason = useSudokuStore((s) => s.lossReason)
  const initBoard = useSudokuStore((s) => s.initBoard)
  const errorMsg = useSudokuStore((s) => s.errorMsg)
  const selectedNumber = useSudokuStore((s) => s.selectedNumber)
  const selectNumber = useSudokuStore((s) => s.selectNumber)
  const isAmmoWheelOpen = useSudokuStore((s) => s.isAmmoWheelOpen)
  const toggleAmmoWheel = useSudokuStore((s) => s.toggleAmmoWheel)
  const setAmmoWheelOpen = useSudokuStore((s) => s.setAmmoWheelOpen)
  const fire = useSudokuStore((s) => s.fire)
  const placeNumber = useSudokuStore((s) => s.placeNumber)
  const clearError = useSudokuStore((s) => s.clearError)
  const selectedCell = useSudokuStore((s) => s.selectedCell)
  const hoveredCell = useSudokuStore((s) => s.hoveredCell)
  const difficulty = useSudokuStore((s) => s.difficulty)
  const gameMode = useSudokuStore((s) => s.gameMode)
  const elapsedSeconds = useSudokuStore((s) => s.elapsedSeconds)
  const timeLimitSeconds = useSudokuStore((s) => s.timeLimitSeconds)
  const mistakesCount = useSudokuStore((s) => s.mistakesCount)
  const maxMistakes = useSudokuStore((s) => s.maxMistakes)
  const completedNumbers = useSudokuStore((s) => s.completedNumbers)
  const tickTimer = useSudokuStore((s) => s.tickTimer)

  const selectedMap = useAppStore((s) => s.selectedMap)
  const cameraMode = useAppStore((s) => s.cameraMode)
  const toggleCameraMode = useAppStore((s) => s.toggleCameraMode)
  const settings = useAppStore((s) => s.settings)
  const renderStyle = settings.renderStyle
  const updateSettings = useAppStore((s) => s.updateSettings)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const setVaultOpen = useAppStore((s) => s.setVaultOpen)
  const pendingReward = useAppStore((s) => s.pendingReward)
  const lastClaimedReward = useAppStore((s) => s.lastClaimedReward)
  const prepareVictoryReward = useAppStore((s) => s.prepareVictoryReward)
  const claimPendingReward = useAppStore((s) => s.claimPendingReward)
  const clearVictoryRewards = useAppStore((s) => s.clearVictoryRewards)
  const returnToLobby = useAppStore((s) => s.returnToLobby)
  const recordMatchResult = useAppStore((s) => s.recordMatchResult)

  const activeMap = MAP_CATALOG[selectedMap]
  const difficultyMeta = DIFFICULTY_META[difficulty]
  const modeMeta = GAME_MODE_META[gameMode]
  const isMatchEnded = isWon || isLost
  const remainingSeconds =
    timeLimitSeconds !== null ? Math.max(0, timeLimitSeconds - elapsedSeconds) : null
  const isTimeCritical = remainingSeconds !== null && remainingSeconds <= 60
  const displayedSeconds = remainingSeconds !== null ? remainingSeconds : elapsedSeconds
  const activeTarget = hoveredCell || selectedCell

  const currentDigit = selectedNumber ?? 1
  const currentOrbColor = ORB_COLORS[(currentDigit - 1 + ORB_COLORS.length) % ORB_COLORS.length]
  const isCurrentDigitCompleted = completedNumbers.includes(currentDigit)

  const filledCellsCount = useMemo(() => countFilledCells(board), [board])
  const progressPercent = Math.round((filledCellsCount / TOTAL_SUDOKU_CELLS) * 100)

  useEffect(() => {
    if (isMatchEnded) return
    const intervalId = window.setInterval(() => {
      tickTimer()
    }, TIMER_INTERVAL_MS)
    return () => window.clearInterval(intervalId)
  }, [isMatchEnded, tickTimer])

  const [isRewardReady, setIsRewardReady] = useState(false)
  const [isInspectingIsland, setIsInspectingIsland] = useState(false)

  useEffect(() => {
    if (!isWon) {
      setIsRewardReady(false)
      setIsInspectingIsland(false)
      return
    }
    const timerId = window.setTimeout(() => {
      setIsRewardReady(true)
    }, 1600)
    return () => window.clearTimeout(timerId)
  }, [isWon])

  // Play sparkling stamp-drop chime once when Phase 2 PvZ collectible card appears
  useEffect(() => {
    if (isWon && isRewardReady && pendingReward && !isInspectingIsland) {
      playSoundEffect('stampDrop', settings.sfxEnabled, settings.sfxVolume)
    }
  }, [
    isWon,
    isRewardReady,
    pendingReward,
    isInspectingIsland,
    settings.sfxEnabled,
    settings.sfxVolume,
  ])

  const hasRecordedResultRef = useRef(false)
  useEffect(() => {
    if (isWon && !hasRecordedResultRef.current) {
      hasRecordedResultRef.current = true
      recordMatchResult(true, elapsedSeconds)
      prepareVictoryReward(mistakesCount, elapsedSeconds)
    } else if (isLost && !hasRecordedResultRef.current) {
      hasRecordedResultRef.current = true
      recordMatchResult(false, elapsedSeconds)
    } else if (!isMatchEnded) {
      hasRecordedResultRef.current = false
    }
  }, [
    isWon,
    isLost,
    isMatchEnded,
    elapsedSeconds,
    mistakesCount,
    recordMatchResult,
    prepareVictoryReward,
  ])

  useEffect(() => {
    if (!errorMsg) return
    const timeoutId = window.setTimeout(() => {
      clearError()
    }, 3200)
    return () => window.clearTimeout(timeoutId)
  }, [errorMsg, clearError])

  useEffect(() => {
    if (!isAmmoWheelOpen) return
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault()
      setAmmoWheelOpen(false)
    }
    window.addEventListener('contextmenu', handleContextMenu)
    return () => window.removeEventListener('contextmenu', handleContextMenu)
  }, [isAmmoWheelOpen, setAmmoWheelOpen])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isMatchEnded || !selectedCell) return
      if (event.key === 'Backspace' || event.key === 'Delete') {
        placeNumber(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMatchEnded, selectedCell, placeNumber])

  const handleFireClick = () => {
    setAmmoWheelOpen(false)
    if (activeTarget) {
      fire(activeTarget)
    }
  }

  const handleEraseClick = () => {
    if (selectedCell) {
      placeNumber(null)
    }
  }

  const handleNewPuzzleClick = () => {
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    clearVictoryRewards()
    initBoard()
  }

  const isAnyAudioEnabled =
    settings.bgmEnabled || settings.ambienceEnabled || settings.sfxEnabled

  const handleQuickMuteToggle = () => {
    const nextEnabled = !isAnyAudioEnabled
    updateSettings({
      bgmEnabled: nextEnabled,
      ambienceEnabled: nextEnabled,
      sfxEnabled: nextEnabled,
    })
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between overflow-hidden px-3 py-3 font-sans text-[#251f1c] select-none sm:px-5">
      {/* Top HUD Bar — Artisan Storybook Parchment Ribbons */}
      <div className="grid grid-cols-1 items-start gap-2 lg:grid-cols-[1fr_auto_1fr]">
        {/* Top-Left: Return to Lobby */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={returnToLobby}
            className="artisan-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold tracking-wide"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#1f6f65]" strokeWidth={2.5} />
            <span>Sảnh Chính</span>
          </button>
        </div>

        {/* Top-Center: Artisan Stage Tracker Ribbon */}
        <div className="artisan-ribbon pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-3 px-5 py-2">
          {/* Active Map & Mode */}
          <div className="flex items-center gap-2 border-r border-[#2b2522]/18 pr-3">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#2b2522]/40"
              style={{
                backgroundColor: `${activeMap.accentHex}24`,
                color: '#251f1c',
              }}
            >
              <MapIcon mapId={selectedMap} className="h-3.5 w-3.5" />
            </span>
            <div className="leading-tight">
              <p className="font-storybook text-base font-bold leading-none text-[#221c18]">
                {activeMap.name}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-extrabold text-[#5c4f45]">
                <span className="inline-flex items-center gap-1 text-[#1f6f65]">
                  <GameModeIcon mode={gameMode} className="h-2.5 w-2.5" />
                  <span>{modeMeta.shortLabel}</span>
                </span>
                <span className="text-[#a39484]">·</span>
                <span>{difficultyMeta.label}</span>
              </p>
            </div>
          </div>

          {/* Timer / Countdown */}
          <div className="flex items-center gap-1.5 border-r border-[#2b2522]/18 pr-3">
            {remainingSeconds !== null ? (
              <Hourglass className="h-3.5 w-3.5 text-[#9a5b13]" strokeWidth={2.4} />
            ) : (
              <Timer className="h-3.5 w-3.5 text-[#9a5b13]" strokeWidth={2.4} />
            )}
            <span
              className={`text-xs font-black tabular-nums sm:text-sm ${
                isTimeCritical ? 'text-rose-700 animate-pulse' : 'text-[#221c18]'
              }`}
            >
              {formatDuration(displayedSeconds)}
            </span>
          </div>

          {/* 3 Hearts (Survival) or Mistakes */}
          <div className="flex items-center gap-1.5 border-r border-[#2b2522]/18 pr-3">
            {maxMistakes !== null ? (
              <div
                title={`Sinh tồn: còn ${Math.max(0, maxMistakes - mistakesCount)}/${maxMistakes} tim`}
                className="flex items-center gap-1"
              >
                {Array.from({ length: maxMistakes }, (_, idx) => {
                  const isAlive = idx < maxMistakes - mistakesCount
                  return (
                    <Heart
                      key={idx}
                      className={`h-3.5 w-3.5 transition-all ${
                        isAlive ? 'fill-rose-600 text-rose-700' : 'text-[#b5a795]'
                      }`}
                      strokeWidth={2.2}
                    />
                  )
                })}
              </div>
            ) : (
              <>
                <AlertTriangle
                  className={`h-3.5 w-3.5 ${mistakesCount > 0 ? 'text-rose-600' : 'text-[#7a6b5d]'}`}
                  strokeWidth={2.3}
                />
                <span
                  className={`text-xs font-extrabold tabular-nums ${
                    mistakesCount > 0 ? 'text-rose-700' : 'text-[#221c18]'
                  }`}
                >
                  {mistakesCount}
                </span>
              </>
            )}
          </div>

          {/* Progress */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-[#1f6f65] tabular-nums">
              {filledCellsCount}/{TOTAL_SUDOKU_CELLS}
            </span>
            <div className="hidden h-2 w-14 overflow-hidden rounded-full border border-[#2b2522]/25 bg-[#e2d4bc] sm:block">
              <div
                className="h-full bg-gradient-to-r from-[#1f6f65] to-[#d97706] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Top-Right: Render Style + Camera (3D only) + Settings (No mid-match map switch to prevent lag) */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
              updateSettings({
                renderStyle: renderStyle === 'illustrated25d' ? 'diorama3d' : 'illustrated25d',
              })
            }}
            title="Chuyển nhanh giữa 2.5D Minh Họa Sắc Nét và 3D Diorama"
            className="artisan-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold"
          >
            {renderStyle === 'illustrated25d' ? (
              <ImageIcon className="h-3.5 w-3.5 text-[#1f6f65]" strokeWidth={2.3} />
            ) : (
              <Box className="h-3.5 w-3.5 text-[#0369a1]" strokeWidth={2.3} />
            )}
            <span className="hidden xl:inline">
              {renderStyle === 'illustrated25d' ? '2.5D Sắc Nét' : '3D Diorama'}
            </span>
          </button>

          {renderStyle === 'diorama3d' && (
            <button
              type="button"
              onClick={toggleCameraMode}
              title="Chuyển đổi góc nhìn 3D Isometric 45° và Trực diện"
              className="artisan-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold"
            >
              {cameraMode === 'isometric' ? (
                <Box className="h-3.5 w-3.5 text-[#1f6f65]" strokeWidth={2.3} />
              ) : (
                <LayoutGrid className="h-3.5 w-3.5 text-[#1f6f65]" strokeWidth={2.3} />
              )}
              <span className="hidden xl:inline">
                {cameraMode === 'isometric' ? 'Isometric' : 'Trực diện'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleQuickMuteToggle}
            title={isAnyAudioEnabled ? 'Tắt nhanh toàn bộ âm thanh' : 'Bật lại âm thanh'}
            aria-label={isAnyAudioEnabled ? 'Tắt toàn bộ âm thanh' : 'Bật toàn bộ âm thanh'}
            className="artisan-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold"
          >
            {isAnyAudioEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#1f6f65]" strokeWidth={2.3} />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-rose-700" strokeWidth={2.3} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Mở Cài đặt Đồ họa, Gameplay & Âm thanh"
            aria-label="Mở cài đặt hệ thống"
            className="artisan-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold"
          >
            <Settings className="h-3.5 w-3.5 text-[#5c4f45]" strokeWidth={2.3} />
          </button>
        </div>
      </div>

      {/* Revolver Ammo Wheel Popup */}
      {isAmmoWheelOpen && !isMatchEnded && (
        <AmmoWheel
          selectedNumber={selectedNumber}
          completedNumbers={completedNumbers}
          onSelect={selectNumber}
          onClose={() => setAmmoWheelOpen(false)}
        />
      )}

      {/* Error Message Toast */}
      {errorMsg && (
        <div
          role="status"
          className="pointer-events-auto inline-flex items-center gap-2 self-center rounded-full border-2 border-rose-700 bg-rose-50 px-5 py-2 text-xs font-extrabold text-rose-900 shadow-xl animate-bounce sm:text-sm"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" strokeWidth={2.4} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Phase 1 (0–1.6s) or Inspecting Mode: Island Ascension Banner */}
      {isWon && (!isRewardReady || isInspectingIsland) && (
        <div className="pointer-events-auto self-center">
          <div className="artisan-ribbon flex items-center gap-3 px-6 py-3">
            <Sparkles className="h-5 w-5 animate-pulse text-[#b45309]" strokeWidth={2.4} />
            <div className="text-left">
              <p className="font-storybook text-xl font-bold leading-tight text-[#221c18]">
                Hòn Đảo Đang Nổi Lên Khôi Phục!
              </p>
              <p className="text-xs font-semibold text-[#1f6f65]">
                {activeMap.name} đã bừng sáng toàn bộ 9 cổ ngữ
              </p>
            </div>
            {isRewardReady && isInspectingIsland && (
              <button
                type="button"
                onClick={() => {
                  playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
                  setIsInspectingIsland(false)
                }}
                className="artisan-btn-primary ml-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold"
              >
                <Trophy className="h-3.5 w-3.5 text-[#b45309]" />
                <span>Xem Kết Quả</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Phase 2 (PvZ Collectible Drop!): Perforated Postage Stamp floating over the risen island */}
      {isWon && isRewardReady && pendingReward && !isInspectingIsland && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#1e1814]/35 p-4">
          <button
            type="button"
            onClick={claimPendingReward}
            className="group relative flex flex-col items-center focus:outline-none"
          >
            <div
              className="pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-70 transition-opacity group-hover:opacity-95"
              style={{
                background: `radial-gradient(circle, ${pendingReward.relic.accentHex} 0%, rgba(250,244,232,0.55) 48%, transparent 74%)`,
              }}
            />

            <div
              className="stamp-perforated relative w-72 p-3 shadow-2xl transition-transform duration-300 group-hover:scale-105 active:scale-95 animate-bounce"
              style={{
                background: 'linear-gradient(145deg, #fffdf8 0%, #eadbc0 100%)',
              }}
            >
              <div className="flex flex-col items-center border-2 border-[#26201d] bg-[#fdf9f0] p-4 text-center">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#2b2522]/25 bg-[#e6f4f1] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#17594f]">
                  <Gift className="h-3 w-3" />
                  <span>{pendingReward.isNew ? 'Tem Mới Mở Khóa!' : 'Chiến Lợi Phẩm!'}</span>
                </span>

                <div
                  className="my-3.5 flex h-18 w-18 items-center justify-center rounded-2xl border-2 border-[#26201d] bg-[#fffdf8] shadow-md"
                  style={{ color: pendingReward.relic.accentHex }}
                >
                  <RelicIcon iconId={pendingReward.relic.iconId} className="h-9 w-9" />
                </div>

                <p className="font-mono text-[10px] font-bold tracking-widest text-[#6e6054]">
                  #{pendingReward.relic.stampCode} · {RARITY_META[pendingReward.relic.rarity].label}
                </p>
                <h3 className="font-storybook mt-0.5 text-2xl font-bold text-[#221c18]">
                  {pendingReward.relic.name}
                </h3>

                <span className="artisan-btn-primary mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold">
                  <Stamp className="h-3.5 w-3.5 text-[#1f6f65]" />
                  <span>Nhấn Thu Thập Tem</span>
                </span>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Phase 3: Storybook Victory Folio Modal */}
      {isWon && isRewardReady && !pendingReward && !isInspectingIsland && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-[#1e1814]/52 p-4 backdrop-blur-sm">
          <div
            className="relative w-full max-w-lg overflow-hidden border-2 border-[#26201d] bg-gradient-to-b from-[#fdf9f0] via-[#f6eddc] to-[#ede0c8] text-[#251f1c] shadow-[0_6px_0_rgba(38,32,29,0.22),0_28px_72px_rgba(30,22,16,0.42)]"
            style={{ borderRadius: '14px 18px 16px 12px / 16px 12px 18px 14px' }}
          >
            {/* Restored Island Banner */}
            <div className="relative h-40 w-full overflow-hidden border-b border-[#26201d]/25">
              <img
                src={activeMap.previewImage}
                alt={activeMap.name}
                className="h-full w-full object-cover scale-[1.06]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#fdf9f0] via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-2 flex flex-col items-center">
                <div className="flex h-14 w-14 rotate-45 items-center justify-center border-2 border-[#26201d] bg-gradient-to-br from-[#fef08a] via-[#f59e0b] to-[#b45309] text-[#251f1c] shadow-lg">
                  <Trophy className="h-7 w-7 -rotate-45" strokeWidth={2.5} />
                </div>
              </div>
            </div>

            <div className="px-6 pb-6 pt-3 text-center sm:px-8">
              <span className="inline-block rounded-full border border-[#2b2522]/25 bg-[#e6f4f1] px-3 py-0.5 text-[11px] font-extrabold text-[#17594f]">
                {activeMap.badge}
              </span>
              <h2 className="font-storybook mt-2 text-3xl font-bold leading-tight text-[#221c18]">
                Đã Khôi Phục {activeMap.name}!
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5e5147] sm:text-sm">
                Chúc mừng pháo thủ! Toàn bộ trận pháp cổ ngữ trên{' '}
                <strong className="text-[#221c18]">{activeMap.name}</strong> đã bừng sáng trở lại.
              </p>

              {lastClaimedReward && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#2b2522]/45 bg-[#fffdf8] px-4 py-2.5 text-left">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#26201d]/40 bg-[#f7efe0]"
                      style={{ color: lastClaimedReward.relic.accentHex }}
                    >
                      <RelicIcon iconId={lastClaimedReward.relic.iconId} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1f6f65]">
                        {lastClaimedReward.isNew ? 'Đã Đóng Dấu Tem Mới!' : 'Đã Lưu Vào Kho Tem'}
                      </p>
                      <p className="truncate text-sm font-extrabold text-[#221c18]">
                        {lastClaimedReward.relic.name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVaultOpen(true)}
                    className="artisan-btn shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold"
                  >
                    <Award className="h-3.5 w-3.5 text-[#b45309]" />
                    <span>Kho Tem</span>
                  </button>
                </div>
              )}

              {/* Match Stats Summary */}
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#2b2522]/20 bg-[#fffdf8]/85 p-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6e6054]">
                    Thời gian
                  </p>
                  <p className="mt-0.5 text-lg font-black text-[#1f6f65] tabular-nums">
                    {formatDuration(elapsedSeconds)}
                  </p>
                </div>
                <div className="border-x border-[#2b2522]/15">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6e6054]">
                    Số lỗi
                  </p>
                  <p className="mt-0.5 text-lg font-black text-[#221c18] tabular-nums">
                    {mistakesCount}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6e6054]">
                    Độ khó
                  </p>
                  <p className="mt-1 truncate text-xs font-extrabold text-[#9a5b13] sm:text-sm">
                    {difficultyMeta.label}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleNewPuzzleClick}
                  className="artisan-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-extrabold sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4 text-[#1f6f65]" strokeWidth={2.5} />
                  <span>Ván Mới</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
                    setIsInspectingIsland(true)
                  }}
                  className="artisan-btn inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-extrabold sm:text-sm"
                >
                  <Eye className="h-4 w-4 text-[#9a5b13]" strokeWidth={2.4} />
                  <span>Ngắm Đảo</span>
                </button>
                <button
                  type="button"
                  onClick={returnToLobby}
                  className="artisan-btn inline-flex flex-1 items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-extrabold sm:text-sm"
                >
                  <Home className="h-4 w-4 text-[#5c4f45]" strokeWidth={2.4} />
                  <span>Về Sảnh</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Defeat Modal (Storybook Parchment Folio) */}
      {isLost && !isWon && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-[#1e1814]/52 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-md overflow-hidden border-2 border-[#26201d] bg-gradient-to-b from-[#fdf9f0] via-[#f6eddc] to-[#ede0c8] p-6 text-center text-[#251f1c] shadow-[0_6px_0_rgba(38,32,29,0.22),0_28px_72px_rgba(30,22,16,0.42)] sm:p-7"
            style={{ borderRadius: '14px 18px 16px 12px / 16px 12px 18px 14px' }}
          >
            <div className="mx-auto flex h-14 w-14 rotate-45 items-center justify-center border-2 border-[#26201d] bg-rose-600 text-white shadow-md">
              {lossReason === 'timeout' ? (
                <Hourglass className="h-7 w-7 -rotate-45" strokeWidth={2.4} />
              ) : (
                <HeartCrack className="h-7 w-7 -rotate-45" strokeWidth={2.4} />
              )}
            </div>
            <h2 className="font-storybook mt-4 text-3xl font-bold text-rose-800">
              {lossReason === 'timeout' ? 'Hết Thời Gian!' : 'Hòn Đảo Sụp Đổ!'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#5e5147] sm:text-sm">
              {lossReason === 'timeout'
                ? `Đồng hồ chế độ ${modeMeta.label} đã về 00:00 trước khi bạn khôi phục xong ${activeMap.name}.`
                : `Bạn đã bắn sai đủ ${maxMistakes ?? 3} lần trong chế độ ${modeMeta.label}.`}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-xl border border-[#2b2522]/20 bg-[#fffdf8]/85 p-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6e6054]">
                  Tiến độ
                </p>
                <p className="mt-0.5 text-lg font-black text-[#1f6f65] tabular-nums">
                  {filledCellsCount}/{TOTAL_SUDOKU_CELLS} ô
                </p>
              </div>
              <div className="border-l border-[#2b2522]/15">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6e6054]">
                  Thời gian
                </p>
                <p className="mt-0.5 text-lg font-black text-[#9a5b13] tabular-nums">
                  {formatDuration(elapsedSeconds)}
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleNewPuzzleClick}
                className="artisan-btn-primary inline-flex flex-1 items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold"
              >
                <RotateCcw className="h-4 w-4 text-[#1f6f65]" strokeWidth={2.6} />
                <span>Thử Lại Ngay</span>
              </button>
              <button
                type="button"
                onClick={returnToLobby}
                className="artisan-btn inline-flex flex-1 items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold"
              >
                <Home className="h-4 w-4 text-[#5c4f45]" strokeWidth={2.4} />
                <span>Về Sảnh Chính</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Center: Artisan Storybook Parchment Command Tray */}
      <div className="flex justify-center">
        <div className="artisan-ribbon pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 px-4 py-2 sm:gap-3.5 sm:px-5">
          {/* Active Loaded Ammo Orb (opens radial AmmoWheel) */}
          <button
            type="button"
            aria-expanded={isAmmoWheelOpen}
            onClick={toggleAmmoWheel}
            title="Nhấn để mở ổ xoay đạn"
            className="group flex items-center gap-2.5 border-r border-[#2b2522]/18 pr-3 text-left transition hover:opacity-90"
          >
            <div
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#26201d] text-base font-black text-white shadow-md transition-transform group-hover:scale-105"
              style={{ backgroundColor: currentOrbColor }}
            >
              <span>{currentDigit}</span>
              {isCurrentDigitCompleted && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-emerald-600 text-white shadow">
                  <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
                </span>
              )}
            </div>
            <div className="hidden leading-tight sm:block">
              <p className="text-[11px] font-extrabold text-[#221c18]">Ổ Đạn #{currentDigit}</p>
              <p className="text-[10px] font-medium text-[#6e6054]">
                {isAmmoWheelOpen ? 'Đóng ổ xoay' : 'Mở ổ xoay'}
              </p>
            </div>
          </button>

          {/* 9 Tactile Quick Ammo Orbs (1–9) */}
          <div
            role="group"
            aria-label="Chọn nhanh đạn 1 đến 9"
            className="hidden items-center gap-1.5 border-r border-[#2b2522]/18 pr-3 md:flex"
          >
            {ORB_COLORS.map((color, index) => {
              const digit = index + 1
              const isSelected = currentDigit === digit
              const isCompleted = completedNumbers.includes(digit)
              return (
                <button
                  key={digit}
                  type="button"
                  aria-label={`Nạp đạn số ${digit}`}
                  aria-pressed={isSelected}
                  onClick={() => selectNumber(digit as CellValue)}
                  className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-black text-white transition-all ${
                    isSelected
                      ? 'scale-115 border-[#251f1c] shadow-[0_0_0_2px_#fffdf7,0_4px_10px_rgba(37,31,28,0.3)]'
                      : isCompleted
                        ? 'border-emerald-700/70 opacity-60 hover:scale-105 hover:opacity-100'
                        : 'border-[#251f1c]/40 opacity-90 hover:scale-110 hover:border-[#251f1c] hover:opacity-100'
                  }`}
                  style={{ backgroundColor: color }}
                >
                  <span>{digit}</span>
                  {isCompleted && (
                    <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white bg-emerald-600 text-white">
                      <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Combat Action Controls: Erase · FIRE · New Puzzle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleEraseClick}
              disabled={!selectedCell}
              className="artisan-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-rose-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Eraser className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>Xóa</span>
            </button>

            <button
              type="button"
              onClick={handleFireClick}
              disabled={!activeTarget}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-black uppercase tracking-wider transition-all sm:text-sm ${
                activeTarget
                  ? 'artisan-btn-primary text-[#17594f]'
                  : 'cursor-not-allowed rounded-lg border border-[#2b2522]/25 bg-[#e6dac4] text-[#8a7c6e] opacity-65'
              }`}
            >
              <Crosshair className="h-4 w-4" strokeWidth={2.6} />
              <span>Khai Hỏa</span>
            </button>

            <button
              type="button"
              onClick={handleNewPuzzleClick}
              title="Tạo ván Sudoku mới"
              className="artisan-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#5c4f45]" strokeWidth={2.3} />
              <span className="hidden sm:inline">Ván Mới</span>
            </button>
          </div>
        </div>
      </div>

      <SettingsModal />
      <TrophyVaultModal />
    </div>
  )
}

export default SudokuHUD
