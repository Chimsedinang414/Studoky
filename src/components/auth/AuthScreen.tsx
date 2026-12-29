import { useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  KeyRound,
  Loader2,
  Sparkles,
  UserPlus,
  Zap,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { publicAssetUrl } from '../../utils/publicAssetUrl'
import { playSoundEffect } from '../../services/soundService'
import { AVATAR_OPTIONS, MAP_LIST, type AvatarId, type MapMetadata } from '../../types/gameFlow'
import { AvatarIcon, MapIcon } from '../ui/GameIcons'

type AuthMode = 'login' | 'register'

/** Stained-glass diamond crest shared with the Glimmith storybook identity */
function AuthStainedGlassCrest() {
  return (
    <svg
      viewBox="0 0 112 112"
      className="h-16 w-16 shrink-0 drop-shadow-[0_6px_14px_rgba(37,31,28,0.22)] sm:h-20 sm:w-20"
      aria-hidden="true"
    >
      <polygon points="56,4 108,56 56,108 4,56" fill="#faf5ea" stroke="#26201d" strokeWidth="3.2" />
      <polygon points="56,13 99,56 56,99 13,56" fill="#2d8a7e" fillOpacity="0.9" stroke="#26201d" strokeWidth="2.4" />
      <polygon points="56,24 88,56 56,88 24,56" fill="#5eb878" stroke="#26201d" strokeWidth="2" />
      <polygon points="56,36 76,56 56,76 36,56" fill="#f0d85a" stroke="#26201d" strokeWidth="1.8" />
      <line x1="56" y1="13" x2="56" y2="99" stroke="#26201d" strokeWidth="1.6" />
      <line x1="13" y1="56" x2="99" y2="56" stroke="#26201d" strokeWidth="1.6" />
      <polygon points="56,48 64,56 56,64 48,56" fill="#fffef5" stroke="#26201d" strokeWidth="1.4" />
    </svg>
  )
}

/** Mini storybook parchment island vignette card */
function HeroIslandThumb({ map }: { map: MapMetadata }) {
  return (
    <div
      className="group relative overflow-hidden border-[1.5px] border-[#26201d]/65 bg-[#fcf8ef] shadow-[0_3px_0_rgba(38,32,29,0.14)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#26201d]"
      style={{ borderRadius: '9px 11px 10px 8px / 10px 8px 11px 9px' }}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <img
          src={map.previewImage}
          alt={map.name}
          className="h-full w-full object-cover scale-[1.08] transition-transform duration-500 group-hover:scale-[1.15]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1e1814]/85 via-transparent to-transparent" />
        <span className="absolute bottom-1.5 left-2 inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider text-[#faf4e8] drop-shadow">
          <MapIcon mapId={map.id} className="h-2.5 w-2.5" />
          <span className="truncate">{map.name}</span>
        </span>
      </div>
    </div>
  )
}

/** Avatar mascot selector grid shown in the Registration tab */
function AvatarSelector({
  selectedAvatar,
  onSelect,
}: {
  selectedAvatar: AvatarId
  onSelect: (avatarId: AvatarId) => void
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-[#5c4f45]">
        Chọn Linh Thú Đồng Hành
      </label>
      <div className="grid grid-cols-2 gap-2">
        {AVATAR_OPTIONS.map((option) => {
          const isSelected = option.id === selectedAvatar
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(option.id)}
              className={`flex items-center gap-2 rounded-xl border-[1.5px] px-2.5 py-2 text-left transition-all ${
                isSelected
                  ? 'border-[#251f1c] bg-[#251f1c] text-[#faf5ea] shadow-[0_2px_0_rgba(37,31,28,0.2)]'
                  : 'border-[#2b2522]/30 bg-[#fffdf8]/85 text-[#251f1c] hover:border-[#2b2522]/70 hover:bg-white'
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  backgroundColor: isSelected ? 'rgba(255,255,255,0.12)' : `${option.accent}24`,
                  borderColor: isSelected ? option.accent : 'rgba(43,37,34,0.2)',
                  color: isSelected ? option.accent : '#251f1c',
                }}
              >
                <AvatarIcon avatarId={option.id} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold">{option.label}</p>
                <p
                  className={`text-[10px] ${
                    isSelected ? 'text-[#dfd2ba]' : 'text-[#6e6054]'
                  }`}
                >
                  {isSelected ? 'Đang chọn' : 'Linh thú hộ vệ'}
                </p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * AuthScreen — Sunlit Storybook Artisan Login & Registration Gate
 * harmonized with "The Artisan of Glimmith" hand-inked ivory parchment style.
 */
export function AuthScreen() {
  const login = useAppStore((s) => s.login)
  const register = useAppStore((s) => s.register)
  const loginAsGuest = useAppStore((s) => s.loginAsGuest)
  const settings = useAppStore((s) => s.settings)
  const authError = useAppStore((s) => s.authError)
  const clearAuthError = useAppStore((s) => s.clearAuthError)

  const [mode, setMode] = useState<AuthMode>('login')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [avatarId, setAvatarId] = useState<AvatarId>(AVATAR_OPTIONS[0].id)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleModeSwitch = (nextMode: AuthMode) => {
    if (nextMode === mode) return
    playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    setMode(nextMode)
    if (authError) clearAuthError()
  }

  const handleAvatarSelect = (nextAvatar: AvatarId) => {
    if (nextAvatar !== avatarId) {
      playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
    }
    setAvatarId(nextAvatar)
  }

  const handleFieldChange = (setter: (value: string) => void, value: string) => {
    setter(value)
    if (authError) clearAuthError()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    setIsSubmitting(true)
    try {
      if (mode === 'login') {
        await login(username.trim(), password)
      } else {
        await register({
          username: username.trim(),
          displayName: displayName.trim(),
          password,
          avatarId,
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGuestQuickPlay = () => {
    if (authError) clearAuthError()
    loginAsGuest()
  }

  return (
    <div
      className="relative h-full w-full overflow-y-auto overflow-x-hidden font-sans text-[#251f1c] select-none"
      style={{
        background: 'linear-gradient(180deg, #e5d8b4 0%, #dfd2ac 48%, #c2afa4 100%)',
      }}
    >
      {/* Seamless Full-Bleed Sunlit Floating Village Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src={publicAssetUrl('maps/concepts/vietnam-village.jpg')}
          alt=""
          aria-hidden="true"
          className="animate-artisan-breathe h-full w-full object-cover opacity-55 blur-[2px] saturate-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 85% at 28% 45%, rgba(253, 249, 240, 0.9) 0%, rgba(246, 238, 220, 0.72) 50%, rgba(232, 220, 196, 0.42) 100%)',
          }}
        />
      </div>

      {/* Foreground Storybook Content Grid */}
      <div className="relative z-10 mx-auto grid min-h-full max-w-6xl grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left / Storybook Hero Branding Column */}
        <div className="flex flex-col justify-center lg:col-span-7">
          <div className="artisan-ribbon inline-flex w-fit items-center gap-2 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1f6f65]">
            <Sparkles className="h-3.5 w-3.5 text-[#b45309]" strokeWidth={2.3} />
            <span>Biên Niên Sử Đảo Pháo Cổ Ngữ</span>
          </div>

          {/* STUDOKU Storybook Title & Stained-Glass Crest */}
          <div className="mt-5 flex items-center gap-4">
            <AuthStainedGlassCrest />
            <div>
              <h1 className="font-storybook text-5xl font-bold tracking-tight text-[#221c18] drop-shadow-[0_2px_10px_rgba(255,252,245,0.9)] sm:text-6xl">
                Studoku
              </h1>
              <p className="font-storybook -mt-1 text-xl font-semibold italic text-[#4a3e35] sm:text-2xl">
                Ngắm Bắn Cổ Ngữ · Khôi Phục Quần Đảo Bay
              </p>
            </div>
          </div>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#3f352e] sm:text-base">
            Bước lên những hòn đảo vẽ tay lơ lửng giữa tầng mây, nạp đạn cổ ngữ từ{' '}
            <strong className="font-extrabold text-[#1f6f65]">1–9</strong> và khai hỏa chuẩn xác
            để đánh thức cổng phép, sưu tầm bộ tem phong cảnh quý giá.
          </p>

          {/* 5 Playable Floating Islands Showcase Strip */}
          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#5c4f45]">
                {MAP_LIST.length} Đảo Bay Đang Chờ Khai Phá
              </span>
              <span className="text-[11px] font-bold text-[#1f6f65]">
                2.5D Minh Họa & 3D Diorama
              </span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {MAP_LIST.map((map) => (
                <div key={map.id} className="w-28 shrink-0">
                  <HeroIslandThumb map={map} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right / Hand-Inked Ivory Parchment Auth Ledger */}
        <div className="lg:col-span-5">
          <div
            className="relative overflow-hidden border-2 border-[#26201d] bg-gradient-to-b from-[#fdf9f0] via-[#f7efe0] to-[#efe3cd] p-6 shadow-[0_6px_0_rgba(38,32,29,0.2),0_24px_60px_rgba(38,30,22,0.22)] sm:p-7"
            style={{ borderRadius: '14px 18px 16px 12px / 16px 12px 18px 14px' }}
          >
            {/* Mode Tabs: Login vs Register */}
            <div
              role="tablist"
              aria-label="Chế độ xác thực"
              className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#2b2522]/25 bg-[#e8dcc6]/70 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => handleModeSwitch('login')}
                className={`rounded-lg py-2 text-xs font-extrabold transition-all sm:text-sm ${
                  mode === 'login'
                    ? 'bg-[#251f1c] text-[#faf5ea] shadow-sm'
                    : 'text-[#52463d] hover:bg-white/60 hover:text-[#251f1c]'
                }`}
              >
                Đăng Nhập
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => handleModeSwitch('register')}
                className={`rounded-lg py-2 text-xs font-extrabold transition-all sm:text-sm ${
                  mode === 'register'
                    ? 'bg-[#251f1c] text-[#faf5ea] shadow-sm'
                    : 'text-[#52463d] hover:bg-white/60 hover:text-[#251f1c]'
                }`}
              >
                Đăng Ký Tài Khoản
              </button>
            </div>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="auth-username"
                  className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[#5c4f45]"
                >
                  Tên tài khoản
                </label>
                <input
                  id="auth-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => handleFieldChange(setUsername, e.target.value)}
                  placeholder="Ví dụ: phao_thu_01"
                  className="w-full select-text rounded-xl border-[1.5px] border-[#2b2522]/35 bg-[#fffdf8] px-3.5 py-2.5 text-sm font-medium text-[#251f1c] placeholder-[#9c8c7b] transition-colors focus:border-[#1f6f65] focus:outline-none focus:ring-2 focus:ring-[#1f6f65]/20"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-display-name"
                    className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[#5c4f45]"
                  >
                    Tên hiển thị
                  </label>
                  <input
                    id="auth-display-name"
                    type="text"
                    required
                    autoComplete="nickname"
                    value={displayName}
                    onChange={(e) => handleFieldChange(setDisplayName, e.target.value)}
                    placeholder="Ví dụ: Pháp Sư Làng Sen"
                    className="w-full select-text rounded-xl border-[1.5px] border-[#2b2522]/35 bg-[#fffdf8] px-3.5 py-2.5 text-sm font-medium text-[#251f1c] placeholder-[#9c8c7b] transition-colors focus:border-[#1f6f65] focus:outline-none focus:ring-2 focus:ring-[#1f6f65]/20"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[#5c4f45]"
                >
                  Mật khẩu
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => handleFieldChange(setPassword, e.target.value)}
                  placeholder="Nhập mật khẩu (tối thiểu 4 ký tự)"
                  className="w-full select-text rounded-xl border-[1.5px] border-[#2b2522]/35 bg-[#fffdf8] px-3.5 py-2.5 text-sm font-medium text-[#251f1c] placeholder-[#9c8c7b] transition-colors focus:border-[#1f6f65] focus:outline-none focus:ring-2 focus:ring-[#1f6f65]/20"
                />
              </div>

              {mode === 'register' && (
                <AvatarSelector selectedAvatar={avatarId} onSelect={handleAvatarSelect} />
              )}

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-700/40 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-900"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" strokeWidth={2.3} />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="artisan-btn-primary flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold tracking-wide disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#1f6f65]" strokeWidth={2.5} />
                    <span>Đang xác thực cổ ngữ...</span>
                  </>
                ) : mode === 'login' ? (
                  <>
                    <KeyRound className="h-4 w-4 text-[#1f6f65]" strokeWidth={2.5} />
                    <span>Đăng Nhập Vào Sảnh</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 text-[#1f6f65]" strokeWidth={2.5} />
                    <span>Tạo Tài Khoản & Vào Sảnh</span>
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#2b2522]/18" />
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#7a6b5d]">
                Hoặc vào sảnh ngay
              </span>
              <div className="h-px flex-1 bg-[#2b2522]/18" />
            </div>

            {/* 1-Click Guest Quick-Play Button */}
            <button
              type="button"
              onClick={handleGuestQuickPlay}
              className="artisan-btn group flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold tracking-wide"
            >
              <Zap className="h-4 w-4 text-[#b45309] transition-transform group-hover:scale-115" strokeWidth={2.4} />
              <span>Chơi Nhanh (Tài Khoản Khách)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthScreen
