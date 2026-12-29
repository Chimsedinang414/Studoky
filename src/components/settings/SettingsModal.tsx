/**
 * SettingsModal — Storybook Artisan Parchment Settings Folio
 * harmonized with "The Artisan of Glimmith" hand-inked ivory aesthetic.
 */

import { useState, type ReactNode } from 'react'
import {
  Check,
  Crosshair,
  Music,
  RotateCcw,
  Settings,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { useSudokuStore } from '../../store/useSudokuStore'
import {
  cycleNextBgmTrack,
  getActiveBgmTrackInfo,
  playSoundEffect,
  previewAmbienceTheme,
  previewBgmTheme,
  resolveBgmThemeForContext,
} from '../../services/soundService'
import type { GraphicsQuality } from '../../types/gameFlow'

const QUALITY_OPTIONS: readonly { id: GraphicsQuality; label: string; hint: string }[] = [
  { id: 'low', label: 'Thấp', hint: 'Ưu tiên FPS cao' },
  { id: 'medium', label: 'Trung bình', hint: 'Cân bằng đẹp & mượt' },
  { id: 'high', label: 'Cao', hint: 'Đầy đủ hiệu ứng' },
]

function SettingToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-[#2b2522]/25 bg-[#fffdf8]/80 px-4 py-2.5 text-left transition hover:border-[#2b2522]/65 hover:bg-white"
    >
      <div className="min-w-0">
        <p className="text-xs font-extrabold text-[#231d19] sm:text-sm">{label}</p>
        <p className="text-[11px] text-[#5e5147]">{description}</p>
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-[1.5px] transition-colors ${
          checked
            ? 'border-[#17594f] bg-[#1f6f65]'
            : 'border-[#2b2522]/40 bg-[#e5dac5]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full border border-[#2b2522]/50 bg-[#fffdf7] shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  )
}

function AudioChannelCard({
  icon,
  label,
  description,
  enabled,
  volume,
  ariaLabel,
  onToggle,
  onVolumeChange,
  onPreview,
}: {
  icon: ReactNode
  label: string
  description: string
  enabled: boolean
  volume: number
  ariaLabel: string
  onToggle: (next: boolean) => void
  onVolumeChange: (next: number) => void
  onPreview?: () => void
}) {
  const percent = Math.round(volume * 100)

  return (
    <div className="space-y-2 rounded-xl border border-[#2b2522]/25 bg-[#fffdf8]/85 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#2b2522]/25 bg-[#f4ead7] text-[#1f6f65]">
            {icon}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#231d19] sm:text-sm">{label}</p>
            <p className="text-[11px] text-[#5e5147]">{description}</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={`Bật hoặc tắt ${label}`}
          onClick={() => onToggle(!enabled)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-[1.5px] transition-colors ${
            enabled
              ? 'border-[#17594f] bg-[#1f6f65]'
              : 'border-[#2b2522]/40 bg-[#e5dac5]'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full border border-[#2b2522]/50 bg-[#fffdf7] shadow-sm transition-transform ${
              enabled ? 'translate-x-5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center gap-3 pt-0.5">
        <span className="text-[11px] font-bold text-[#5e5147]">Âm lượng</span>
        <input
          type="range"
          min={0}
          max={100}
          value={percent}
          disabled={!enabled}
          onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
          aria-label={ariaLabel}
          className="h-2 flex-1 cursor-pointer accent-[#1f6f65] disabled:opacity-40"
        />
        <span className="w-9 text-right font-mono text-xs font-extrabold text-[#1f6f65]">
          {percent}%
        </span>
        {onPreview && (
          <button
            type="button"
            disabled={!enabled}
            onClick={onPreview}
            className="artisan-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold disabled:opacity-40"
          >
            <Volume2 className="h-3 w-3 text-[#1f6f65]" strokeWidth={2.4} />
            <span>Thử</span>
          </button>
        )}
      </div>
    </div>
  )
}

export function SettingsModal() {
  const isSettingsOpen = useAppStore((s) => s.isSettingsOpen)
  const screen = useAppStore((s) => s.screen)
  const selectedMap = useAppStore((s) => s.selectedMap)
  const settings = useAppStore((s) => s.settings)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const applyGraphicsQuality = useAppStore((s) => s.applyGraphicsQuality)
  const resetSettings = useAppStore((s) => s.resetSettings)
  const isTimeCritical = useSudokuStore(
    (s) =>
      !s.isWon &&
      !s.isLost &&
      s.timeLimitSeconds !== null &&
      s.timeLimitSeconds - s.elapsedSeconds <= 60,
  )
  const [, setTrackRevision] = useState(0)

  if (!isSettingsOpen) return null

  const activeThemeId = resolveBgmThemeForContext(screen, selectedMap)
  const activeTrackInfo = getActiveBgmTrackInfo(
    activeThemeId,
    screen === 'game' && isTimeCritical,
  )
  const isAnyAudioEnabled =
    settings.bgmEnabled || settings.ambienceEnabled || settings.sfxEnabled

  const playUiClick = () => {
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
  }

  const updateToggleSetting = (patch: Partial<typeof settings>) => {
    playUiClick()
    updateSettings(patch)
  }

  const handleCycleTrack = () => {
    playUiClick()
    cycleNextBgmTrack(activeThemeId)
    setTrackRevision((rev) => rev + 1)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt hệ thống"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1e1814]/45 p-4 backdrop-blur-sm"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden border-2 border-[#26201d] bg-gradient-to-b from-[#fdf9f0] via-[#f7efe0] to-[#efe3cd] text-[#251f1c] shadow-[0_6px_0_rgba(38,32,29,0.22),0_28px_72px_rgba(30,22,16,0.38)]"
        style={{ borderRadius: '14px 18px 16px 12px / 16px 12px 18px 14px' }}
      >
        {/* Storybook Parchment Header */}
        <div className="flex items-center justify-between border-b border-[#2b2522]/18 bg-[#fffdf7]/70 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 rotate-45 items-center justify-center border-2 border-[#26201d] bg-gradient-to-br from-[#5eb878] via-[#2d8a7e] to-[#1f6f65] text-[#fffef5] shadow-sm">
              <Settings className="h-4.5 w-4.5 -rotate-45" strokeWidth={2.4} />
            </span>
            <div>
              <h2 className="font-storybook text-2xl font-bold leading-tight text-[#221c18]">
                Cài Đặt Hệ Thống
              </h2>
              <p className="text-[11px] font-medium text-[#5e5147]">
                Mọi thay đổi có hiệu lực ngay và được ghi nhớ tự động
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Đóng cài đặt"
            onClick={() => setSettingsOpen(false)}
            className="artisan-btn flex h-9 w-9 items-center justify-center"
          >
            <X className="h-4 w-4" strokeWidth={2.6} />
          </button>
        </div>

        {/* Scrollable Parchment Body */}
        <div className="space-y-5 overflow-y-auto px-6 py-5">
          {/* Graphics Section */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1f6f65]">
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2.4} />
              <span>Đồ Họa & Hiệu Năng</span>
            </h3>

            {/* Render Mode: 2.5D Illustrated Sharp vs 3D Diorama */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => updateToggleSetting({ renderStyle: 'illustrated25d' })}
                className={`rounded-xl border-[1.5px] px-3.5 py-2.5 text-left transition active:scale-[0.98] ${
                  settings.renderStyle === 'illustrated25d'
                    ? 'border-[#251f1c] bg-[#251f1c] text-[#faf5ea] shadow-[0_3px_0_rgba(37,31,28,0.2)]'
                    : 'border-[#2b2522]/30 bg-[#fffdf8]/85 text-[#251f1c] hover:border-[#251f1c]/70 hover:bg-white'
                }`}
              >
                <p className="text-xs font-extrabold">2.5D Minh Họa Sắc Nét</p>
                <p
                  className={`mt-0.5 text-[10px] ${
                    settings.renderStyle === 'illustrated25d' ? 'text-[#dfd2ba]' : 'text-[#63564b]'
                  }`}
                >
                  Tranh 2K sắc lẹm + Bàn cờ, Pháo & Cổng xoáy 3D
                </p>
              </button>
              <button
                type="button"
                onClick={() => updateToggleSetting({ renderStyle: 'diorama3d' })}
                className={`rounded-xl border-[1.5px] px-3.5 py-2.5 text-left transition active:scale-[0.98] ${
                  settings.renderStyle === 'diorama3d'
                    ? 'border-[#251f1c] bg-[#251f1c] text-[#faf5ea] shadow-[0_3px_0_rgba(37,31,28,0.2)]'
                    : 'border-[#2b2522]/30 bg-[#fffdf8]/85 text-[#251f1c] hover:border-[#251f1c]/70 hover:bg-white'
                }`}
              >
                <p className="text-xs font-extrabold">3D Diorama Toàn Cảnh</p>
                <p
                  className={`mt-0.5 text-[10px] ${
                    settings.renderStyle === 'diorama3d' ? 'text-[#dfd2ba]' : 'text-[#63564b]'
                  }`}
                >
                  Khối đảo 3D hoàn toàn + đổi góc Isometric / Trực diện
                </p>
              </button>
            </div>

            {/* Quality Presets */}
            <div className="grid grid-cols-3 gap-2">
              {QUALITY_OPTIONS.map((opt) => {
                const active = settings.graphicsQuality === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => applyGraphicsQuality(opt.id)}
                    className={`rounded-xl border-[1.5px] px-3 py-2 text-center transition active:scale-95 ${
                      active
                        ? 'border-[#17594f] bg-[#1f6f65] text-[#fffef5] shadow-[0_2px_0_rgba(23,89,79,0.3)]'
                        : 'border-[#2b2522]/30 bg-[#fffdf8]/80 text-[#251f1c] hover:border-[#2b2522]/70 hover:bg-white'
                    }`}
                  >
                    <p className="text-xs font-extrabold">{opt.label}</p>
                    <p
                      className={`mt-0.5 text-[10px] ${
                        active ? 'text-[#d7f3ec]' : 'text-[#63564b]'
                      }`}
                    >
                      {opt.hint}
                    </p>
                  </button>
                )
              })}
            </div>

            <div className="space-y-2">
              <SettingToggleRow
                label="Hiệu ứng Phát sáng & Hậu kỳ (Bloom)"
                description="Tạo hào quang cho cổng Portal, lửa đuốc và vòng cổ ngữ"
                checked={settings.enablePostProcessing}
                onChange={(val) => updateToggleSetting({ enablePostProcessing: val })}
              />
              <SettingToggleRow
                label="Hiệu ứng Thời tiết"
                description="Tuyết rơi, cực quang, đom đóm phép và lá phong bay"
                checked={settings.enableWeatherParticles}
                onChange={(val) => updateToggleSetting({ enableWeatherParticles: val })}
              />
              <SettingToggleRow
                label="Đổ bóng mềm (Soft Shadows)"
                description="Làm mượt viền bóng cây, cổng đá và pháo (chế độ 3D)"
                checked={settings.enableSoftShadows}
                onChange={(val) => updateToggleSetting({ enableSoftShadows: val })}
              />
            </div>
          </section>

          {/* Gameplay Assists Section */}
          <section className="space-y-2 border-t border-[#2b2522]/12 pt-4">
            <h3 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#9a5b13]">
              <Crosshair className="h-3.5 w-3.5" strokeWidth={2.4} />
              <span>Hỗ Trợ Lối Chơi</span>
            </h3>
            <SettingToggleRow
              label="Đường ngắm Parabol"
              description="Hiển thị quỹ đạo đạn bay từ nòng pháo tới ô đang rê chuột"
              checked={settings.showTrajectory}
              onChange={(val) => updateToggleSetting({ showTrajectory: val })}
            />
            <SettingToggleRow
              label="Tô sáng Hàng / Cột / Vùng 3×3"
              description="Giúp đọc lưới Sudoku nhanh hơn ở góc nhìn Isometric 45°"
              checked={settings.highlightPeers}
              onChange={(val) => updateToggleSetting({ highlightPeers: val })}
            />
            <SettingToggleRow
              label="Rung Camera khi khai hỏa"
              description="Tạo cảm giác giật mạnh mỗi khi pháo bắn đạn cổ ngữ"
              checked={settings.enableCameraShake}
              onChange={(val) => updateToggleSetting({ enableCameraShake: val })}
            />
          </section>

          {/* Audio Section — 3-Channel Hybrid Mixer (BGM · Ambience · SFX) */}
          <section className="space-y-2.5 border-t border-[#2b2522]/12 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#7c3aed]">
                {isAnyAudioEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={2.4} />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" strokeWidth={2.4} />
                )}
                <span>Âm Thanh & Nhạc Nền (3 Kênh)</span>
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full border border-[#2b2522]/20 bg-[#fffdf8] px-2.5 py-0.5 text-[10px] font-bold text-[#1f6f65]">
                  Đang phát: {activeTrackInfo.title}
                  {activeTrackInfo.trackCount > 1
                    ? ` (${activeTrackInfo.trackIndex + 1}/${activeTrackInfo.trackCount})`
                    : ''}
                </span>
                {activeTrackInfo.trackCount > 1 && !activeTrackInfo.isTimeAttack && (
                  <button
                    type="button"
                    disabled={!settings.bgmEnabled}
                    onClick={handleCycleTrack}
                    title="Chuyển sang bản nhạc tiếp theo của hòn đảo này"
                    className="artisan-btn inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold disabled:opacity-40"
                  >
                    <SkipForward className="h-2.5 w-2.5 text-[#1f6f65]" strokeWidth={2.5} />
                    <span>Đổi bài</span>
                  </button>
                )}
              </div>
            </div>

            <AudioChannelCard
              icon={<Music className="h-3.5 w-3.5" strokeWidth={2.4} />}
              label="Nhạc Nền (BGM)"
              description={`${activeTrackInfo.title} — ${activeTrackInfo.author} (${activeTrackInfo.license})`}
              enabled={settings.bgmEnabled}
              volume={settings.bgmVolume}
              ariaLabel="Âm lượng nhạc nền"
              onToggle={(val) => updateToggleSetting({ bgmEnabled: val })}
              onVolumeChange={(val) => updateSettings({ bgmVolume: val })}
              onPreview={() => previewBgmTheme(activeThemeId, settings.bgmVolume)}
            />

            <AudioChannelCard
              icon={<Wind className="h-3.5 w-3.5" strokeWidth={2.4} />}
              label="Âm Thanh Môi Trường (Ambience)"
              description="Gió mây, suối tre, bong bóng biển, lửa trại & tiếng đồng hồ cơ khí"
              enabled={settings.ambienceEnabled}
              volume={settings.ambienceVolume}
              ariaLabel="Âm lượng môi trường"
              onToggle={(val) => updateToggleSetting({ ambienceEnabled: val })}
              onVolumeChange={(val) => updateSettings({ ambienceVolume: val })}
              onPreview={() =>
                previewAmbienceTheme(activeThemeId, selectedMap, settings.ambienceVolume)
              }
            />

            <AudioChannelCard
              icon={<Volume2 className="h-3.5 w-3.5" strokeWidth={2.4} />}
              label="Hiệu Ứng Tương Tác & Súng Cối (SFX)"
              description="Xoay pháo, ngắm khóa mục tiêu, nạp đạn, khai hỏa vòng cung, combo cổ ngữ & đóng dấu tem"
              enabled={settings.sfxEnabled}
              volume={settings.sfxVolume}
              ariaLabel="Âm lượng hiệu ứng"
              onToggle={(val) => updateToggleSetting({ sfxEnabled: val })}
              onVolumeChange={(val) => updateSettings({ sfxVolume: val })}
              onPreview={() => playSoundEffect('fire', true, settings.sfxVolume)}
            />

            <p className="rounded-lg border border-[#2b2522]/15 bg-[#f4ead7]/60 px-3 py-2 text-[10px] leading-relaxed text-[#5e5147]">
              <strong className="text-[#251f1c]">Bản quyền âm thanh:</strong> Nhạc nền bởi Kevin
              MacLeod (incompetech.com — CC BY 4.0), OpenGameArt (CC BY 3.0), Freesound (CC0 / CC
              BY 4.0) &amp; hiệu ứng bởi Mixkit Free Sound Effects License.
            </p>
          </section>
        </div>

        {/* Parchment Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#2b2522]/18 bg-[#f4ead7]/85 px-6 py-3.5">
          <button
            type="button"
            onClick={resetSettings}
            className="artisan-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#5c4f45]" strokeWidth={2.4} />
            <span>Khôi phục mặc định</span>
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="artisan-btn-primary inline-flex items-center gap-1.5 px-6 py-2 text-xs font-extrabold"
          >
            <Check className="h-4 w-4 text-[#1f6f65]" strokeWidth={2.8} />
            <span>Hoàn tất</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default SettingsModal
