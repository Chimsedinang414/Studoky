/**
 * GameIcons — Centralized crisp vector icon helpers (`lucide-react`)
 * replacing raw OS emojis across Auth, Main Lobby, Settings, Vault, and In-Game HUD.
 */

import {
  Candy,
  Cog,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Flower2,
  Gamepad2,
  Gem,
  Heart,
  Hourglass,
  Leaf,
  Mountain,
  Orbit,
  Shield,
  Snowflake,
  Sparkles,
  Sprout,
  Star,
  Swords,
  Waves,
} from 'lucide-react'
import type { RelicIconId } from '../../types/collection'
import type { AvatarId, GameMode, MapId } from '../../types/gameFlow'

export function AvatarIcon({
  avatarId,
  className = 'h-4 w-4',
}: {
  avatarId: AvatarId
  className?: string
}) {
  switch (avatarId) {
    case 'yeti':
      return <Snowflake className={className} strokeWidth={2.2} />
    case 'ice-dragon':
      return <Shield className={className} strokeWidth={2.2} />
    case 'forest-ram':
      return <Leaf className={className} strokeWidth={2.2} />
    case 'amber-dragon':
      return <Flame className={className} strokeWidth={2.2} />
  }
}

export function MapIcon({
  mapId,
  className = 'h-4 w-4',
}: {
  mapId: MapId
  className?: string
}) {
  switch (mapId) {
    case 'winter':
      return <Snowflake className={className} strokeWidth={2.2} />
    case 'spring':
      return <Leaf className={className} strokeWidth={2.2} />
    case 'autumn':
      return <Flame className={className} strokeWidth={2.2} />
    case 'vietnam':
      return <Flower2 className={className} strokeWidth={2.2} />
    case 'ocean':
      return <Waves className={className} strokeWidth={2.2} />
    case 'garden':
      return <Sprout className={className} strokeWidth={2.2} />
    case 'candy':
      return <Candy className={className} strokeWidth={2.2} />
    case 'toy':
      return <Gamepad2 className={className} strokeWidth={2.2} />
    case 'prehistoric':
      return <Mountain className={className} strokeWidth={2.2} />
    case 'planets':
      return <Orbit className={className} strokeWidth={2.2} />
    case 'clockwork':
      return <Cog className={className} strokeWidth={2.2} />
  }
}

export function GameModeIcon({
  mode,
  className = 'h-4 w-4',
}: {
  mode: GameMode
  className?: string
}) {
  switch (mode) {
    case 'classic':
      return <Compass className={className} strokeWidth={2.2} />
    case 'survival':
      return <Heart className={className} strokeWidth={2.2} />
    case 'time_attack':
      return <Hourglass className={className} strokeWidth={2.2} />
  }
}

export function RelicIcon({
  iconId,
  className = 'h-6 w-6',
}: {
  iconId: RelicIconId
  className?: string
}) {
  switch (iconId) {
    case 'snowflake':
      return <Snowflake className={className} strokeWidth={2.2} />
    case 'star':
      return <Star className={className} strokeWidth={2.2} />
    case 'shield':
      return <Shield className={className} strokeWidth={2.2} />
    case 'sprout':
      return <Sprout className={className} strokeWidth={2.2} />
    case 'flame':
      return <Flame className={className} strokeWidth={2.2} />
    case 'crown':
      return <Crown className={className} strokeWidth={2.2} />
    case 'leaf':
      return <Leaf className={className} strokeWidth={2.2} />
    case 'gem':
      return <Gem className={className} strokeWidth={2.2} />
    case 'swords':
      return <Swords className={className} strokeWidth={2.2} />
    case 'crosshair':
      return <Crosshair className={className} strokeWidth={2.2} />
    case 'heart':
      return <Heart className={className} strokeWidth={2.2} />
    case 'hourglass':
      return <Hourglass className={className} strokeWidth={2.2} />
  }
}

export function BrandSparkle({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return <Sparkles className={className} strokeWidth={2.2} />
}
