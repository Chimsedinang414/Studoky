import { Check } from 'lucide-react'
import type { MapMetadata, MapId } from '../../types/gameFlow'
import { MapIcon } from '../ui/GameIcons'

export interface MapPreviewCardProps {
  map: MapMetadata
  isSelected: boolean
  onSelect: (mapId: MapId) => void
}

/**
 * Storybook Artisan mini-island vignette card with hand-inked parchment border
 * and stained-glass diamond active marker.
 */
export function MapPreviewCard({ map, isSelected, onSelect }: MapPreviewCardProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(map.id)}
      className={`group relative flex h-[74px] w-full items-end overflow-hidden border-[1.5px] text-left transition-all duration-200 focus:outline-none ${
        isSelected
          ? '-translate-y-0.5 border-[#251f1c] shadow-[0_3px_0_rgba(37,31,28,0.22),0_10px_20px_rgba(37,31,28,0.18)]'
          : 'border-[#251f1c]/45 opacity-85 hover:-translate-y-0.5 hover:border-[#251f1c] hover:opacity-100'
      }`}
      style={{
        borderRadius: '8px 10px 9px 7px / 9px 7px 10px 8px',
        boxShadow: isSelected ? `0 0 0 2px #fcf8ef, 0 0 0 4px ${map.accentHex}` : undefined,
      }}
    >
      {/* Mini Floating Island Artwork */}
      <img
        src={map.previewImage}
        alt={map.name}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover scale-[1.1] transition-transform duration-500 group-hover:scale-[1.16]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1e1916]/90 via-[#1e1916]/30 to-transparent" />

      {/* Active Diamond Seal */}
      {isSelected && (
        <span
          aria-label="Bản đồ đang chọn"
          className="absolute right-2 top-2 flex h-4 w-4 rotate-45 items-center justify-center border border-[#251f1c] bg-[#faf4e8] text-[#251f1c] shadow"
        >
          <Check className="h-2.5 w-2.5 -rotate-45" strokeWidth={3.2} />
        </span>
      )}

      {/* Map Label */}
      <div className="relative z-10 w-full px-2.5 py-1.5">
        <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-[#f5ecd9]">
          <MapIcon mapId={map.id} className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{map.badge.split('·')[0].trim()}</span>
        </div>
        <h3 className="truncate text-[11px] font-extrabold leading-tight text-white drop-shadow">
          {map.name}
        </h3>
      </div>
    </button>
  )
}

export default MapPreviewCard
