/**
 * TrophyVaultModal — Storybook Artisan Collector's Stamp Album
 * ("Sổ Tem Phong Cảnh · Kho Chiến Tích")
 *
 * Houses all 36 perforated scenic mini-map landscape stamps across all 11 playable
 * worlds + 3 Mastery achievement stamps, complete with circular postal cancellation seals.
 */

import { useMemo, useState } from 'react'
import { Award, Lock, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { playSoundEffect } from '../../services/soundService'
import {
  CATEGORY_LABELS,
  RARITY_META,
  RELIC_CATALOG,
  type CollectedStamp,
  type RelicCategory,
  type RelicDefinition,
  type RelicRarity,
} from '../../types/collection'
import { MAP_CATALOG, type MapId } from '../../types/gameFlow'
import { RelicIcon } from '../ui/GameIcons'

type VaultTab = RelicCategory | 'all'

const FILTER_TABS: readonly { id: VaultTab; label: string }[] = [
  { id: 'all', label: CATEGORY_LABELS.all },
  { id: 'vietnam', label: CATEGORY_LABELS.vietnam },
  { id: 'ocean', label: CATEGORY_LABELS.ocean },
  { id: 'garden', label: CATEGORY_LABELS.garden },
  { id: 'candy', label: CATEGORY_LABELS.candy },
  { id: 'toy', label: CATEGORY_LABELS.toy },
  { id: 'prehistoric', label: CATEGORY_LABELS.prehistoric },
  { id: 'planets', label: CATEGORY_LABELS.planets },
  { id: 'clockwork', label: CATEGORY_LABELS.clockwork },
  { id: 'winter', label: CATEGORY_LABELS.winter },
  { id: 'spring', label: CATEGORY_LABELS.spring },
  { id: 'autumn', label: CATEGORY_LABELS.autumn },
  { id: 'mastery', label: CATEGORY_LABELS.mastery },
]

/** Maps each relic to its scenic mini-map backdrop & distinct crop focus per rarity */
function resolveStampScenicImage(relic: RelicDefinition): {
  src: string
  objectPosition: string
} {
  if (relic.category === 'mastery') {
    if (relic.id === 'mastery-flawless') {
      return { src: MAP_CATALOG.planets.previewImage, objectPosition: 'center center' }
    }
    if (relic.id === 'mastery-survival') {
      return { src: MAP_CATALOG.prehistoric.previewImage, objectPosition: 'center center' }
    }
    return { src: MAP_CATALOG.clockwork.previewImage, objectPosition: 'center center' }
  }

  const mapId = relic.category as MapId
  return {
    src: MAP_CATALOG[mapId].previewImage,
    objectPosition:
      relic.rarity === 'common'
        ? 'center center'
        : relic.rarity === 'rare'
          ? 'left bottom'
          : 'right top',
  }
}

const STAMP_PAPER_BG: Record<RelicRarity, string> = {
  common: 'linear-gradient(145deg, #fffdf8 0%, #eadec8 100%)',
  rare: 'linear-gradient(145deg, #67e8f9 0%, #0e7490 55%, #164e63 100%)',
  epic: 'linear-gradient(145deg, #d8b4fe 0%, #7e22ce 55%, #4c1d95 100%)',
  legendary: 'linear-gradient(145deg, #fef08a 0%, #d97706 50%, #92400e 100%)',
}

function formatStampDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '28·12·26'
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yy = String(date.getFullYear()).slice(-2)
  return `${dd}·${mm}·${yy}`
}

/** Circular Postal Cancellation Seal SVG stamped across bottom-right corner */
function PostmarkSeal({ label, color }: { label: string; color: string }) {
  return (
    <svg
      viewBox="0 0 88 54"
      className="pointer-events-none h-11 w-[72px] -rotate-12 opacity-85 drop-shadow"
      aria-hidden="true"
    >
      <path d="M2 16 Q10 11 18 16 T34 16" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M2 24 Q10 19 18 24 T34 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M2 32 Q10 27 18 32 T34 32" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="58" cy="27" r="22" fill="rgba(30,24,20,0.48)" stroke={color} strokeWidth="2" />
      <circle cx="58" cy="27" r="17" fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 2" />
      <text x="58" y="25" textAnchor="middle" fill={color} fontSize="6.5" fontWeight="900" letterSpacing="0.8">
        STUDOKU
      </text>
      <text x="58" y="34" textAnchor="middle" fill={color} fontSize="7" fontWeight="800" fontFamily="monospace">
        {label}
      </text>
    </svg>
  )
}

/** Scenic Mini-Map Landscape Postage Stamp Card */
function ScenicStampCard({
  relic,
  collected,
}: {
  relic: RelicDefinition
  collected: CollectedStamp | undefined
}) {
  const rarity = RARITY_META[relic.rarity]
  const isUnlocked = Boolean(collected)
  const scenic = resolveStampScenicImage(relic)
  const paperBg = isUnlocked
    ? STAMP_PAPER_BG[relic.rarity]
    : 'linear-gradient(145deg, #c9bca5 0%, #b3a38a 100%)'

  return (
    <div className="group flex flex-col drop-shadow-[0_6px_12px_rgba(37,31,28,0.18)]">
      <div
        className={`stamp-perforated relative p-2.5 transition-transform duration-300 ${
          isUnlocked ? 'hover:-translate-y-1 hover:scale-[1.015]' : 'opacity-85'
        }`}
        style={{ background: paperBg }}
      >
        <div className="relative overflow-hidden border-[1.5px] border-[#26201d]/75 bg-[#fcf8ef]">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#2b2522]">
            <img
              src={scenic.src}
              alt={relic.name}
              style={{ objectPosition: scenic.objectPosition }}
              className={`h-full w-full object-cover scale-[1.08] transition-all duration-500 ${
                isUnlocked
                  ? 'brightness-100 saturate-110 group-hover:scale-[1.13]'
                  : 'grayscale brightness-[0.38] contrast-115'
              }`}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1e1814]/82 via-transparent to-[#1e1814]/35" />

            <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-1">
              <span className="rounded bg-[#faf4e8]/92 px-1.5 py-0.5 font-mono text-[9px] font-black tracking-widest text-[#251f1c] shadow-sm">
                #{relic.stampCode}
              </span>
              <div className="flex items-center gap-1">
                {collected && collected.count > 1 && (
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black text-[#251f1c] shadow">
                    ×{collected.count}
                  </span>
                )}
                <span
                  className="rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider backdrop-blur-sm"
                  style={{
                    backgroundColor: 'rgba(30, 24, 20, 0.8)',
                    color: isUnlocked ? rarity.textHex : '#cbd5e1',
                    border: `1px solid ${isUnlocked ? `${rarity.borderHex}aa` : '#64748b'}`,
                  }}
                >
                  {rarity.label}
                </span>
              </div>
            </div>

            {!isUnlocked ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#faf4e8]/40 bg-[#1e1814]/80 text-[#faf4e8] shadow-lg">
                  <Lock className="h-4.5 w-4.5" strokeWidth={2.2} />
                </span>
              </div>
            ) : (
              <span
                className="absolute bottom-2 left-2 flex h-7 w-7 items-center justify-center rounded-lg border shadow-md backdrop-blur-md"
                style={{
                  backgroundColor: 'rgba(252, 248, 238, 0.92)',
                  borderColor: '#26201d',
                  color: relic.accentHex,
                }}
              >
                <RelicIcon iconId={relic.iconId} className="h-4 w-4" />
              </span>
            )}

            {collected && (
              <div className="absolute -bottom-1 right-1">
                <PostmarkSeal
                  label={formatStampDate(collected.firstEarnedAt)}
                  color={relic.rarity === 'common' ? '#fca5a5' : '#fef3c7'}
                />
              </div>
            )}
          </div>

          <div className="border-t border-[#26201d]/25 bg-[#fdf9f0] px-2.5 py-2">
            <h3
              className={`truncate text-xs font-extrabold tracking-wide ${
                isUnlocked ? 'text-[#231d19]' : 'text-[#6e6054]'
              }`}
            >
              {isUnlocked ? relic.name : 'Tem Phong Cảnh Chưa Mở'}
            </h3>
            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#5e5147]">
              {isUnlocked ? relic.lore : `Mở khóa: ${relic.unlockHint}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function TrophyVaultModal() {
  const isVaultOpen = useAppStore((s) => s.isVaultOpen)
  const collectedStamps = useAppStore((s) => s.collectedStamps)
  const settings = useAppStore((s) => s.settings)
  const setVaultOpen = useAppStore((s) => s.setVaultOpen)
  const [activeTab, setActiveTab] = useState<VaultTab>('all')

  const stampMap = useMemo(() => {
    const map = new Map<string, CollectedStamp>()
    for (const s of collectedStamps) {
      map.set(s.relicId, s)
    }
    return map
  }, [collectedStamps])

  if (!isVaultOpen) return null

  const filteredRelics =
    activeTab === 'all'
      ? RELIC_CATALOG
      : RELIC_CATALOG.filter((item) => item.category === activeTab)

  const unlockedCount = collectedStamps.length
  const totalCount = RELIC_CATALOG.length
  const completionPct = Math.round((unlockedCount / totalCount) * 100)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kho Chiến Tích và Sổ Tem Phong Cảnh"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1e1814]/48 p-4 backdrop-blur-sm"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden border-2 border-[#26201d] bg-gradient-to-b from-[#fdf9f0] via-[#f6eddc] to-[#ede0c8] text-[#251f1c] shadow-[0_6px_0_rgba(38,32,29,0.22),0_28px_72px_rgba(30,22,16,0.38)]"
        style={{ borderRadius: '14px 18px 16px 12px / 16px 12px 18px 14px' }}
      >
        {/* Collector's Album Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2b2522]/18 bg-[#fffdf7]/75 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 rotate-45 items-center justify-center border-2 border-[#26201d] bg-gradient-to-br from-[#f0d85a] via-[#d97706] to-[#9a5b13] text-[#fffef5] shadow-sm">
              <Award className="h-5 w-5 -rotate-45" strokeWidth={2.4} />
            </span>
            <div>
              <h2 className="font-storybook text-2xl font-bold leading-tight text-[#221c18]">
                Sổ Tem Phong Cảnh · Kho Chiến Tích
              </h2>
              <p className="text-xs font-medium text-[#5e5147]">
                Đã đóng dấu{' '}
                <strong className="text-[#1f6f65]">
                  {unlockedCount}/{totalCount}
                </strong>{' '}
                tem từ trọn bộ 11 thế giới đảo bay ({completionPct}%)
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Đóng Kho Chiến Tích"
            onClick={() => setVaultOpen(false)}
            className="artisan-btn flex h-9 w-9 items-center justify-center"
          >
            <X className="h-4 w-4" strokeWidth={2.6} />
          </button>
        </div>

        {/* Scrollable Category Tabs + Completion Progress */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2b2522]/15 bg-[#efe3cd]/65 px-6 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const isSelected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id !== activeTab) {
                      playSoundEffect('uiClick', settings.sfxEnabled, settings.sfxVolume)
                    }
                    setActiveTab(tab.id)
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition ${
                    isSelected
                      ? 'border-[#251f1c] bg-[#251f1c] text-[#faf5ea]'
                      : 'border-[#2b2522]/25 bg-[#fffdf8]/75 text-[#4f443b] hover:border-[#2b2522]/65 hover:bg-white'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="h-2 w-24 overflow-hidden rounded-full border border-[#2b2522]/25 bg-[#e2d4bc]">
              <div
                className="h-full bg-gradient-to-r from-[#1f6f65] to-[#d97706] transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="font-mono text-xs font-extrabold text-[#1f6f65]">
              {completionPct}%
            </span>
          </div>
        </div>

        {/* Perforated Scenic Mini-Map Stamp Album Grid */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto bg-[#e8dcc6]/45 p-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRelics.map((relic) => (
            <ScenicStampCard
              key={relic.id}
              relic={relic}
              collected={stampMap.get(relic.id)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default TrophyVaultModal
