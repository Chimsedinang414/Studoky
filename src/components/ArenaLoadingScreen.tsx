/**
 * ArenaLoadingScreen — AAA Storybook Loading Screen Overlay.
 *
 * Eliminates any black WebGL initialization / shader-compilation flash when entering
 * an arena. Displays the selected floating island artwork, ornate stained-glass emblem,
 * smooth animated loading progress bar with live stage captions, and rotating gameplay tips,
 * then cross-fades cleanly once the WebGL scene confirms its first frames are painted.
 */

import { useEffect, useState } from 'react'
import { Compass, Sparkles } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { DIFFICULTY_META, GAME_MODE_META, MAP_CATALOG, type MapId } from '../types/gameFlow'
import { GameModeIcon, MapIcon } from './ui/GameIcons'

const LOADING_TIPS: readonly string[] = [
  'Mẹo Pháo Thủ: Lăn con lăn chuột hoặc nhấn phím 1–9 để nạp nhanh đạn cổ ngữ.',
  'Mẹo Pháo Thủ: Nhấn chuột phải ở bất kỳ đâu để ẩn nhanh ổ xoay đạn hoặc xóa số trên ô.',
  'Mẹo Pháo Thủ: Hoàn thành 81 ô không sai phát nào để mở khóa tem Bách Phát Bách Trúng!',
  'Mẹo Pháo Thủ: Chuyển đổi giữa 2.5D Minh Họa Sắc Nét và 3D Diorama ngay trên góc phải màn hình.',
  'Mẹo Pháo Thủ: Sau khi giải xong, nhấn vào thẻ tem chiến lợi phẩm nổi trên đảo để đóng dấu vào Sổ Tem!',
]

function resolveStageLabel(progress: number): string {
  if (progress < 32) return 'Mở cổng không gian & ánh sáng đảo bay...'
  if (progress < 68) return 'Khắc họa cổ ngữ 9×9 & nạp đại bác...'
  if (progress < 96) return 'Hoàn thiện hiệu ứng thời tiết & mặt nước...'
  return 'Sẵn sàng khai hỏa!'
}

export interface ArenaLoadingScreenProps {
  mapId: MapId
  isSceneReady: boolean
}

export function ArenaLoadingScreen({ mapId, isSceneReady }: ArenaLoadingScreenProps) {
  const selectedMode = useAppStore((s) => s.selectedMode)
  const selectedDifficulty = useAppStore((s) => s.selectedDifficulty)
  const renderStyle = useAppStore((s) => s.settings.renderStyle)

  const [progress, setProgress] = useState(14)
  const [isFadingOut, setIsFadingOut] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)
  const [tipIndex] = useState(() => Math.floor(Math.random() * LOADING_TIPS.length))

  const mapMeta = MAP_CATALOG[mapId]
  const modeMeta = GAME_MODE_META[selectedMode]
  const diffMeta = DIFFICULTY_META[selectedDifficulty]

  // Advance progress smoothly up to 88% while WebGL initializes, then glide to 100% once ready
  useEffect(() => {
    const tick = window.setInterval(() => {
      setProgress((prev) => {
        if (isSceneReady) {
          return prev >= 100 ? 100 : Math.min(100, prev + 14)
        }
        // Asymptotically approach 88% while waiting for WebGL shaders & textures
        if (prev < 60) return prev + 9
        if (prev < 82) return prev + 4
        if (prev < 88) return prev + 1
        return prev
      })
    }, 65)

    return () => window.clearInterval(tick)
  }, [isSceneReady])

  // Trigger clean fade-out once progress hits 100%
  useEffect(() => {
    if (progress < 100 || isFadingOut) return
    const startFade = window.setTimeout(() => {
      setIsFadingOut(true)
    }, 180)
    const unmountTimer = window.setTimeout(() => {
      setIsDismissed(true)
    }, 660)
    return () => {
      window.clearTimeout(startFade)
      window.clearTimeout(unmountTimer)
    }
  }, [progress, isFadingOut])

  if (isDismissed) return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Đang tải bản đồ ${mapMeta.name}`}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden font-sans text-[#251f1c] select-none transition-opacity duration-500 ${
        isFadingOut ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
      }`}
      style={{
        background: 'linear-gradient(180deg, #e5d8b4 0%, #dfd2ac 50%, #c8b6a6 100%)',
      }}
    >
      {/* Full-Bleed Softened Map Backdrop (Zero Black Screen Ever!) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={mapMeta.previewImage}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover scale-110 blur-md brightness-[0.88] saturate-110"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 72% 78% at 50% 48%, rgba(253, 249, 240, 0.78) 0%, rgba(242, 234, 217, 0.56) 55%, rgba(30, 24, 20, 0.42) 100%)',
          }}
        />
      </div>

      {/* Center Storybook Loading Folio */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center px-5">
        <div
          className="w-full overflow-hidden border-2 border-[#26201d] bg-gradient-to-b from-[#fdf9f0]/96 via-[#f6eddc]/96 to-[#ede0c8]/96 shadow-[0_6px_0_rgba(38,32,29,0.22),0_28px_72px_rgba(30,22,16,0.34)] backdrop-blur-md"
          style={{ borderRadius: '14px 18px 16px 12px / 16px 12px 18px 14px' }}
        >
          {/* Framed Map Panorama Preview */}
          <div className="relative h-48 w-full overflow-hidden border-b-2 border-[#26201d]/25 sm:h-56">
            <img
              src={mapMeta.previewImage}
              alt={mapMeta.name}
              className="animate-artisan-breathe h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#fdf9f0] via-transparent to-[#1e1814]/25" />

            {/* Top Badges */}
            <div className="absolute inset-x-4 top-3.5 flex items-center justify-between gap-2">
              <span className="artisan-ribbon inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#221c18]">
                <MapIcon mapId={mapId} className="h-3.5 w-3.5 text-[#1f6f65]" />
                <span>{mapMeta.badge}</span>
              </span>
              <span className="artisan-ribbon inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-extrabold text-[#5c4f45]">
                <Sparkles className="h-3 w-3 text-[#b45309]" />
                <span>{renderStyle === 'illustrated25d' ? '2.5D Minh Họa' : '3D Diorama'}</span>
              </span>
            </div>

            {/* Center Overlapping Stained-Glass Diamond Emblem */}
            <div className="absolute inset-x-0 bottom-2 flex justify-center">
              <span className="flex h-12 w-12 rotate-45 items-center justify-center border-2 border-[#26201d] bg-gradient-to-br from-[#5eb878] via-[#2d8a7e] to-[#1f6f65] text-[#fffef5] shadow-md">
                <Compass className="h-6 w-6 -rotate-45 animate-spin" style={{ animationDuration: '5s' }} strokeWidth={2.2} />
              </span>
            </div>
          </div>

          {/* Map Title, Active Mode & Real Progress Bar */}
          <div className="px-6 pb-6 pt-3 text-center sm:px-8">
            <h1 className="font-storybook text-3xl font-bold leading-tight text-[#221c18] sm:text-4xl">
              {mapMeta.name}
            </h1>
            <p className="mt-1 text-xs font-semibold text-[#5e5147]">
              <span className="inline-flex items-center gap-1 text-[#1f6f65]">
                <GameModeIcon mode={selectedMode} className="h-3 w-3" />
                <span>{modeMeta.shortLabel}</span>
              </span>
              <span className="mx-1.5 text-[#a39484]">·</span>
              <span className="text-[#9a5b13]">{diffMeta.label}</span>
              <span className="mx-1.5 text-[#a39484]">·</span>
              <span>{mapMeta.weatherLabel}</span>
            </p>

            {/* Progress Bar Track */}
            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold">
                <span className="text-[#4a3e35]">{resolveStageLabel(progress)}</span>
                <span className="font-mono text-[#1f6f65]">{progress}%</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full border-[1.5px] border-[#26201d]/75 bg-[#e6dac4] p-0.5 shadow-inner">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1f6f65] via-[#34a889] to-[#d97706] transition-all duration-150 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Gameplay Tip */}
            <p className="mt-4 rounded-xl border border-[#2b2522]/15 bg-[#fffdf8]/80 px-3.5 py-2 text-[11px] font-medium leading-relaxed text-[#52463d]">
              {LOADING_TIPS[tipIndex]}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ArenaLoadingScreen
