/**
 * Core domain types & metadata catalog for authentication, main lobby,
 * seasonal map selection, difficulty levels, and camera modes.
 */

import { publicAssetUrl } from '../utils/publicAssetUrl'

export type MapId =
  | 'winter'
  | 'spring'
  | 'autumn'
  | 'vietnam'
  | 'ocean'
  | 'garden'
  | 'candy'
  | 'toy'
  | 'prehistoric'
  | 'planets'
  | 'clockwork'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type GameMode = 'classic' | 'survival' | 'time_attack'

export type GraphicsQuality = 'low' | 'medium' | 'high'

export type AppScreen = 'auth' | 'lobby' | 'game'

export type CameraMode = 'isometric' | 'classic'

export type RenderStyle = 'illustrated25d' | 'diorama3d'

export type AvatarId = 'yeti' | 'ice-dragon' | 'forest-ram' | 'amber-dragon'

export interface GameSettings {
  renderStyle: RenderStyle
  graphicsQuality: GraphicsQuality
  enablePostProcessing: boolean
  enableWeatherParticles: boolean
  enableSoftShadows: boolean
  showTrajectory: boolean
  highlightPeers: boolean
  enableCameraShake: boolean
  bgmEnabled: boolean
  bgmVolume: number
  ambienceEnabled: boolean
  ambienceVolume: number
  sfxEnabled: boolean
  sfxVolume: number
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  renderStyle: 'illustrated25d',
  graphicsQuality: 'high',
  enablePostProcessing: true,
  enableWeatherParticles: true,
  enableSoftShadows: false,
  showTrajectory: true,
  highlightPeers: true,
  enableCameraShake: true,
  bgmEnabled: true,
  bgmVolume: 0.45,
  ambienceEnabled: true,
  ambienceVolume: 0.35,
  sfxEnabled: true,
  sfxVolume: 0.7,
}

export const SURVIVAL_MAX_MISTAKES = 3

export const TIME_ATTACK_SECONDS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 600,
  medium: 420,
  hard: 300,
}

export const GAME_MODE_META: Record<
  GameMode,
  {
    label: string
    shortLabel: string
    icon: string
    badgeColor: string
    ruleTag: string
    description: string
  }
> = {
  classic: {
    label: 'Cổ Điển (Tự Do)',
    shortLabel: 'Cổ Điển',
    icon: '🧭',
    badgeColor: '#38bdf8',
    ruleTag: 'Không giới hạn',
    description: 'Thư giãn ngắm cảnh đảo bay và giải Sudoku theo nhịp độ của bạn.',
  },
  survival: {
    label: 'Sinh Tồn (3 Tim)',
    shortLabel: 'Sinh Tồn',
    icon: '❤️',
    badgeColor: '#f43f5e',
    ruleTag: 'Tối đa 3 lần sai',
    description: 'Mỗi phát bắn sai mất 1 tim. Hết 3 tim hòn đảo sẽ sụp đổ!',
  },
  time_attack: {
    label: 'Chạy Đua Thời Gian',
    shortLabel: 'Đếm Ngược',
    icon: '⏳',
    badgeColor: '#f59e0b',
    ruleTag: '5–10 phút',
    description: 'Khôi phục toàn bộ cổ ngữ trước khi đồng hồ đếm ngược về 00:00.',
  },
}

export interface UserStats {
  gamesPlayed: number
  gamesWon: number
  bestTimeSeconds: Record<Difficulty, number | null>
}

export interface UserProfile {
  id: string
  username: string
  displayName: string
  avatarId: AvatarId
  isGuest: boolean
  stats: UserStats
  createdAt: string
}

export interface MapMetadata {
  id: MapId
  name: string
  subtitle: string
  description: string
  previewImage: string
  badge: string
  weatherLabel: string
  accentHex: string
  secondaryHex: string
  highlights: readonly [string, string, string]
}

export const AVATAR_OPTIONS: readonly { id: AvatarId; label: string; emoji: string; accent: string }[] = [
  { id: 'yeti', label: 'Bé Tuyết Noel', emoji: '⛄', accent: '#38bdf8' },
  { id: 'ice-dragon', label: 'Rồng Băng Lam', emoji: '❄️', accent: '#60a5fa' },
  { id: 'forest-ram', label: 'Linh Thú Cổ Ngữ', emoji: '🐏', accent: '#4ade80' },
  { id: 'amber-dragon', label: 'Rồng Lửa Thu', emoji: '🍁', accent: '#f59e0b' },
] as const

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; clueRange: string; badgeColor: string; description: string }
> = {
  easy: {
    label: 'Khởi Đầu (Dễ)',
    clueRange: '42–46 ô gợi ý',
    badgeColor: '#22c55e',
    description: 'Thích hợp thư giãn, ngắm cảnh đảo bay và luyện pháo.',
  },
  medium: {
    label: 'Chiến Thuật (Vừa)',
    clueRange: '33–36 ô gợi ý',
    badgeColor: '#f59e0b',
    description: 'Cân bằng giữa suy luận logic Sudoku và phản xạ ngắm bắn.',
  },
  hard: {
    label: 'Đại Kiện Tướng (Khó)',
    clueRange: '26–29 ô gợi ý',
    badgeColor: '#ef4444',
    description: 'Thử thách trí tuệ đỉnh cao để khôi phục cổ ngữ hòn đảo.',
  },
}

export const MAP_CATALOG: Record<MapId, MapMetadata> = {
  winter: {
    id: 'winter',
    name: 'Đảo Tuyết Cực Quang',
    subtitle: 'Winter Aurora Sanctuary',
    description:
      'Đảo băng tuyết lơ lửng dưới dải cực quang đêm Giáng Sinh, thắp sáng bởi cây thông lễ hội, cổng xoáy băng lam và hai dòng thác lạnh.',
    previewImage: publicAssetUrl('maps/winter-aurora.jpg'),
    badge: 'Mùa Đông · Lễ Hội',
    weatherLabel: 'Tuyết rơi & Cực quang',
    accentHex: '#38bdf8',
    secondaryHex: '#fbbf24',
    highlights: ['Cây thông Noel & dây đèn ấm', 'Cổng xoáy băng cực quang', 'Linh thú Tuyết & Rồng Băng'],
  },
  spring: {
    id: 'spring',
    name: 'Đảo Cổ Ngữ Mùa Xuân',
    subtitle: 'Verdant Runic Haven',
    description:
      'Thánh địa cỏ cây xanh mướt với vách đá chạm khắc cổ đại, thác nguồn ngọc bích, ngọn lửa linh hồn xanh và cổng phép ngân hà.',
    previewImage: publicAssetUrl('maps/spring-sanctuary.jpg'),
    badge: 'Mùa Xuân · Cổ Ngữ',
    weatherLabel: 'Nắng sớm & Đom đóm phép',
    accentHex: '#2dd4bf',
    secondaryHex: '#a855f7',
    highlights: ['Thác thượng nguồn & suối ngọc', 'Vách đá khắc triện cổ đại', 'Bộ ba Linh thú Thảo Nguyên'],
  },
  autumn: {
    id: 'autumn',
    name: 'Đảo Thu Hoàng Kim',
    subtitle: 'Golden Amber Isle',
    description:
      'Rừng phong lá đỏ vàng rực rỡ trong nắng chiều mật ong, vách đá khảm pha lê hổ phách ấm áp và vòng xoáy cổng phép hoàng kim.',
    previewImage: publicAssetUrl('maps/autumn-amber.jpg'),
    badge: 'Mùa Thu · Hoàng Kim',
    weatherLabel: 'Lá phong rơi & Hoàng hôn',
    accentHex: '#f59e0b',
    secondaryHex: '#ea580c',
    highlights: ['Rừng phong & bạch dương vàng', 'Pha lê hổ phách phát sáng', 'Linh thú Khăn Len & Rồng Cam'],
  },
  vietnam: {
    id: 'vietnam',
    name: 'Làng Quê Việt Nam',
    subtitle: 'Lotus Bamboo Village',
    description:
      'Sân đình lát gạch đỏ khắc hoa sen vàng giữa lũy tre xanh, ao sen hồng, cổng Tam Quan phát sáng, quán chợ phiên cùng chú trâu con và đàn vịt trắng.',
    previewImage: publicAssetUrl('maps/concepts/vietnam-village.jpg'),
    badge: 'Làng Quê · Việt Nam',
    weatherLabel: 'Nắng sớm & Đom đóm đồng quê',
    accentHex: '#d97706',
    secondaryHex: '#16a34a',
    highlights: ['Đình làng mái ngói & cổng Tam Quan', 'Ao sen hồng, lũy tre & chợ phiên', 'Chú Trâu con & Đàn Vịt trắng'],
  },
  ocean: {
    id: 'ocean',
    name: 'Đáy Đại Dương',
    subtitle: 'Sunken Coral Sanctuary',
    description:
      'Thánh địa cổ đại chìm giữa làn nước ngọc lam rực tia nắng xuyên biển, bao quanh bởi xác tàu đắm, rạn san hô phát sáng, 4 sò ngọc trai cùng bé rùa xanh và bạch tuộc tím.',
    previewImage: publicAssetUrl('maps/concepts/ocean-depths.jpg'),
    badge: 'Đại Dương · San Hô',
    weatherLabel: 'Bong bóng biển & Tia sáng xuyên nước',
    accentHex: '#06b6d4',
    secondaryHex: '#ec4899',
    highlights: ['Xác tàu gỗ đắm & rương châu báu', 'Cổng Đinh Ba & 4 sò ngọc trai sáng', 'Bé Rùa Biển & Bạch Tuộc Tím'],
  },
  garden: {
    id: 'garden',
    name: 'Khu Vườn Tí Hon',
    subtitle: 'Tiny Dewdrop Garden',
    description:
      'Thế giới thu nhỏ dưới tán cỏ bốn lá, hoa bồ công anh cao vút như cổ thụ, tách trà rêu cổ kính, 4 lọ đom đóm phát sáng cùng chú kiến thám hiểm và bọ rùa đỏ.',
    previewImage: publicAssetUrl('maps/concepts/miniature-garden.jpg'),
    badge: 'Vườn Tí Hon · Sương Mai',
    weatherLabel: 'Hạt bồ công anh & Ánh nắng sớm',
    accentHex: '#22c55e',
    secondaryHex: '#facc15',
    highlights: ['Tách trà sứ rêu & nấm đỏ khổng lồ', '4 lọ thủy tinh đom đóm ấm áp', 'Chú Kiến Thám Hiểm & Bọ Rùa Đỏ'],
  },
  candy: {
    id: 'candy',
    name: 'Vương Quốc Bánh Kẹo',
    subtitle: 'Sweet Biscuit Citadel',
    description:
      'Bàn cờ bánh quy bơ – sô-cô-la thơm lừng giữa dòng thác sô-cô-la ngọt ngào, núi kem ốc quế pastel, bánh cupcake nến sáng cùng Hiệp sĩ Gấu Dẻo và Bé Marshmallow.',
    previewImage: publicAssetUrl('maps/concepts/candy-kingdom.jpg'),
    badge: 'Bánh Kẹo · Ngọt Ngào',
    weatherLabel: 'Bụi đường sao & Mây kẹo bông',
    accentHex: '#ec4899',
    secondaryHex: '#f59e0b',
    highlights: ['Sân bánh quy & 2 thác sô-cô-la', 'Núi kem ốc quế, donut & kẹo mút', 'Hiệp sĩ Gấu Dẻo & Bé Marshmallow'],
  },
  toy: {
    id: 'toy',
    name: 'Thế Giới Đồ Chơi',
    subtitle: 'Playroom Block Kingdom',
    description:
      'Sân ghép hình pastel rực rỡ bao quanh bởi đường ray tàu hỏa gỗ, lâu đài khối xếp hình, hộp nhạc cổng xoáy, máy bay giấy cùng Gấu Bông Teddy và Robot dây cót.',
    previewImage: publicAssetUrl('maps/concepts/toy-world.jpg'),
    badge: 'Đồ Chơi · Tuổi Thơ',
    weatherLabel: 'Nắng sớm & Máy bay giấy',
    accentHex: '#f97316',
    secondaryHex: '#38bdf8',
    highlights: ['Đường ray & tàu hỏa gỗ nhả khói', 'Lâu đài xếp hình & hộp nhạc cổng xoáy', 'Gấu Bông Teddy & Robot dây cót'],
  },
  prehistoric: {
    id: 'prehistoric',
    name: 'Thời Tiền Sử',
    subtitle: 'Volcanic Dino Basin',
    description:
      'Đảo núi lửa phun trào với 2 thác dung nham rực lửa, cổng xương khủng long khổng lồ, tổ trứng bên cây dương xỉ cùng Bé T-Rex xanh và Bé Khủng Long 3 Sừng.',
    previewImage: publicAssetUrl('maps/concepts/prehistoric-era.jpg'),
    badge: 'Tiền Sử · Núi Lửa',
    weatherLabel: 'Tro lửa ấm & Dung nham sáng',
    accentHex: '#ef4444',
    secondaryHex: '#f59e0b',
    highlights: ['Núi lửa phun trào & thác dung nham', 'Cổng vòm xương khủng long cổ đại', 'Bé T-Rex & Khủng Long 3 Sừng'],
  },
  planets: {
    id: 'planets',
    name: 'Hành Tinh Tí Hon',
    subtitle: 'Starlight Cosmic Isles',
    description:
      'Đài thiên văn giữa tinh vân ngân hà nối với 4 hành tinh tí hon (rừng xanh, băng tuyết, sa mạc, đại dương) bằng cầu vồng ánh sáng, cùng Cáo Phi Hành Gia và Bé Sao Vàng.',
    previewImage: publicAssetUrl('maps/concepts/tiny-planets.jpg'),
    badge: 'Vũ Trụ · Ngân Hà',
    weatherLabel: 'Sao băng & Tinh vân cầu vồng',
    accentHex: '#a855f7',
    secondaryHex: '#38bdf8',
    highlights: ['4 hành tinh hệ sinh thái nối cầu vồng', 'Đài thiên văn & cổng xoáy ngân hà', 'Cáo Phi Hành Gia & Bé Sao Vàng'],
  },
  clockwork: {
    id: 'clockwork',
    name: 'Phố Cơ Khí',
    subtitle: 'Brass Steampunk Haven',
    description:
      'Thị trấn đồng thau lơ lửng trong nắng chiều với tháp đồng hồ lớn, bánh răng khổng lồ, khinh khí cầu neo bến, cổng điện Tesla cùng Chú Cú Máy và Cún Máy dây cót.',
    previewImage: publicAssetUrl('maps/concepts/clockwork-city.jpg'),
    badge: 'Cơ Khí · Steampunk',
    weatherLabel: 'Hơi nước ấm & Hạt đồng sáng',
    accentHex: '#0ea5e9',
    secondaryHex: '#d97706',
    highlights: ['Tháp đồng hồ, cối xay & bánh răng đồng', 'Cổng điện Tesla & khinh khí cầu', 'Chú Cú Máy & Cún Máy dây cót'],
  },
}

export const MAP_LIST: readonly MapMetadata[] = [
  MAP_CATALOG.vietnam,
  MAP_CATALOG.ocean,
  MAP_CATALOG.garden,
  MAP_CATALOG.candy,
  MAP_CATALOG.toy,
  MAP_CATALOG.prehistoric,
  MAP_CATALOG.planets,
  MAP_CATALOG.clockwork,
  MAP_CATALOG.winter,
  MAP_CATALOG.spring,
  MAP_CATALOG.autumn,
]
