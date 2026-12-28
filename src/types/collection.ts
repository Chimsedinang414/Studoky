/**
 * Collectible Relic & Trophy Stamp domain types for the PvZ-inspired
 * post-victory reward pickup and Stamp Vault ("Kho Chiến Tích").
 */

import type { Difficulty, GameMode, MapId } from './gameFlow'

export type RelicRarity = 'common' | 'rare' | 'epic' | 'legendary'

export type RelicCategory =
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
  | 'mastery'

export type RelicIconId =
  | 'snowflake'
  | 'star'
  | 'shield'
  | 'sprout'
  | 'flame'
  | 'crown'
  | 'leaf'
  | 'gem'
  | 'swords'
  | 'crosshair'
  | 'heart'
  | 'hourglass'

export interface RelicDefinition {
  id: string
  stampCode: string
  name: string
  subtitle: string
  lore: string
  category: RelicCategory
  rarity: RelicRarity
  iconId: RelicIconId
  accentHex: string
  unlockHint: string
}

export interface CollectedStamp {
  relicId: string
  firstEarnedAt: string
  lastEarnedAt: string
  count: number
  earnedMap: MapId
  earnedDifficulty: Difficulty
  earnedMode: GameMode
}

export interface PendingVictoryReward {
  relic: RelicDefinition
  isNew: boolean
  mapId: MapId
  difficulty: Difficulty
  gameMode: GameMode
}

export const RARITY_META: Record<
  RelicRarity,
  { label: string; borderHex: string; bgTint: string; textHex: string }
> = {
  common: {
    label: 'Phổ Thông',
    borderHex: '#94a3b8',
    bgTint: 'rgba(148, 163, 184, 0.14)',
    textHex: '#cbd5e1',
  },
  rare: {
    label: 'Quý Hiếm',
    borderHex: '#38bdf8',
    bgTint: 'rgba(56, 189, 248, 0.16)',
    textHex: '#7dd3fc',
  },
  epic: {
    label: 'Sử Thi',
    borderHex: '#c084fc',
    bgTint: 'rgba(192, 132, 252, 0.18)',
    textHex: '#e9d5ff',
  },
  legendary: {
    label: 'Huyền Thoại',
    borderHex: '#f59e0b',
    bgTint: 'rgba(245, 158, 11, 0.2)',
    textHex: '#fde68a',
  },
}

export const CATEGORY_LABELS: Record<RelicCategory | 'all', string> = {
  all: 'Tất Cả Tem',
  vietnam: 'Làng Việt',
  ocean: 'Đại Dương',
  garden: 'Vườn Tí Hon',
  candy: 'Bánh Kẹo',
  toy: 'Đồ Chơi',
  prehistoric: 'Tiền Sử',
  planets: 'Hành Tinh',
  clockwork: 'Phố Cơ Khí',
  winter: 'Đảo Tuyết',
  spring: 'Đảo Xuân',
  autumn: 'Đảo Thu',
  mastery: 'Chiến Tích',
}

export const RELIC_CATALOG: readonly RelicDefinition[] = [
  // ── Winter Aurora (3 Stamps) ──
  {
    id: 'winter-crystal',
    stampCode: 'WIN-01',
    name: 'Tinh Thể Cực Quang',
    subtitle: 'Băng Ngọc Phương Bắc',
    lore: 'Mảnh pha lê xanh kết tinh từ vách đá Đảo Tuyết khi 9 cổ ngữ bừng sáng giữa màn cực quang.',
    category: 'winter',
    rarity: 'common',
    iconId: 'snowflake',
    accentHex: '#38bdf8',
    unlockHint: 'Chiến thắng 1 ván trên Đảo Tuyết Cực Quang',
  },
  {
    id: 'winter-star',
    stampCode: 'WIN-02',
    name: 'Ngôi Sao Lễ Hội',
    subtitle: 'Ánh Sáng Đêm Đông',
    lore: 'Ngôi sao vàng trên đỉnh cây thông Giáng Sinh, tỏa hơi ấm xua tan giá lạnh khắp quần đảo.',
    category: 'winter',
    rarity: 'rare',
    iconId: 'star',
    accentHex: '#fbbf24',
    unlockHint: 'Thắng Đảo Tuyết ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'winter-dragon',
    stampCode: 'WIN-03',
    name: 'Ấn Ký Rồng Băng',
    subtitle: 'Hộ Vệ Đảo Tuyết',
    lore: 'Con dấu cổ do Bé Rồng Băng trao tặng cho pháo thủ chinh phục trọn vẹn băng đảo.',
    category: 'winter',
    rarity: 'epic',
    iconId: 'shield',
    accentHex: '#60a5fa',
    unlockHint: 'Thắng Đảo Tuyết ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Spring Sanctuary (3 Stamps) ──
  {
    id: 'spring-sprout',
    stampCode: 'SPR-01',
    name: 'Mầm Ngọc Thảo Nguyên',
    subtitle: 'Sức Sống Cổ Ngữ',
    lore: 'Chồi non phát sáng bên dòng suối ngọc bích, đánh dấu sự hồi sinh của Đảo Cổ Ngữ Mùa Xuân.',
    category: 'spring',
    rarity: 'common',
    iconId: 'sprout',
    accentHex: '#4ade80',
    unlockHint: 'Chiến thắng 1 ván trên Đảo Cổ Ngữ Mùa Xuân',
  },
  {
    id: 'spring-flame',
    stampCode: 'SPR-02',
    name: 'Ngọn Lửa Linh Hồn',
    subtitle: 'Hỏa Đài Thanh Lam',
    lore: 'Ngọn lửa xanh huyền bí cháy bất diệt trên chậu đá góc Đông của thánh địa mùa xuân.',
    category: 'spring',
    rarity: 'rare',
    iconId: 'flame',
    accentHex: '#2dd4bf',
    unlockHint: 'Thắng Đảo Xuân ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'spring-ram',
    stampCode: 'SPR-03',
    name: 'Vương Miện Linh Thú',
    subtitle: 'Báu Vật Thánh Địa',
    lore: 'Huy hiệu hoàng gia khắc họa bộ ba linh thú thảo nguyên bên cổng xoáy ngân hà.',
    category: 'spring',
    rarity: 'epic',
    iconId: 'crown',
    accentHex: '#c084fc',
    unlockHint: 'Thắng Đảo Xuân ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Autumn Amber (3 Stamps) ──
  {
    id: 'autumn-leaf',
    stampCode: 'AUT-01',
    name: 'Lá Phong Hoàng Kim',
    subtitle: 'Gió Thu Mật Ong',
    lore: 'Chiếc lá phong đỏ ánh vàng rơi xuống ngay khoảnh khắc Đảo Thu nổi bổng lên mây.',
    category: 'autumn',
    rarity: 'common',
    iconId: 'leaf',
    accentHex: '#f97316',
    unlockHint: 'Chiến thắng 1 ván trên Đảo Thu Hoàng Kim',
  },
  {
    id: 'autumn-amber',
    stampCode: 'AUT-02',
    name: 'Tinh Thể Hổ Phách',
    subtitle: 'Nắng Chiều Vĩnh Cửu',
    lore: 'Viên hổ phách phát sáng tách ra từ vách đá rễ cây cổ thụ, chứa năng lượng hoàng hôn.',
    category: 'autumn',
    rarity: 'rare',
    iconId: 'gem',
    accentHex: '#f59e0b',
    unlockHint: 'Thắng Đảo Thu ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'autumn-dragon',
    stampCode: 'AUT-03',
    name: 'Ấn Ký Rồng Lửa Thu',
    subtitle: 'Chiến Thần Hoàng Kim',
    lore: 'Con dấu vinh dự của Bé Rồng Cam dành cho pháo thủ khai mở toàn bộ cổ ngữ mùa thu.',
    category: 'autumn',
    rarity: 'epic',
    iconId: 'swords',
    accentHex: '#ef4444',
    unlockHint: 'Thắng Đảo Thu ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Vietnam Village (3 Stamps) ──
  {
    id: 'vietnam-lotus',
    stampCode: 'VN-01',
    name: 'Hoa Sen Đồng Nội',
    subtitle: 'Hương Sắc Ao Làng',
    lore: 'Đóa sen hồng tỏa hương bên cầu tre mộc mạc khi sân gạch cổ ngữ bừng sáng dưới nắng sớm.',
    category: 'vietnam',
    rarity: 'common',
    iconId: 'sprout',
    accentHex: '#f472b6',
    unlockHint: 'Chiến thắng 1 ván trên bản đồ Làng Quê Việt Nam',
  },
  {
    id: 'vietnam-buffalo',
    stampCode: 'VN-02',
    name: 'Trâu Vàng Chiều Quê',
    subtitle: 'Bạn Hiền Lũy Tre',
    lore: 'Con dấu kỷ niệm chú trâu con và đàn vịt trắng dạo bước bên quán chợ phiên mái lá.',
    category: 'vietnam',
    rarity: 'rare',
    iconId: 'star',
    accentHex: '#f59e0b',
    unlockHint: 'Thắng Làng Quê Việt Nam ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'vietnam-pavilion',
    stampCode: 'VN-03',
    name: 'Mái Đình Cổ Ngữ',
    subtitle: 'Di Sản Cổng Tam Quan',
    lore: 'Ấn triện vàng khắc họa đình làng mái ngói đỏ và cổng Tam Quan xoáy ánh dương.',
    category: 'vietnam',
    rarity: 'epic',
    iconId: 'crown',
    accentHex: '#dc2626',
    unlockHint: 'Thắng Làng Quê Việt Nam ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Ocean Depths (3 Stamps) ──
  {
    id: 'ocean-pearl',
    stampCode: 'OC-01',
    name: 'Ngọc Trai Thần Hải',
    subtitle: 'Ánh Sáng Đáy Biển',
    lore: 'Viên ngọc trai tỏa sáng ấm áp từ 4 vỏ sò cổ đại gác góc sân thánh địa san hô.',
    category: 'ocean',
    rarity: 'common',
    iconId: 'gem',
    accentHex: '#22d3ee',
    unlockHint: 'Chiến thắng 1 ván trên bản đồ Đáy Đại Dương',
  },
  {
    id: 'ocean-turtle',
    stampCode: 'OC-02',
    name: 'Rùa Biển & Bạch Tuộc',
    subtitle: 'Đôi Bạn Rạn San Hô',
    lore: 'Huy hiệu đáng yêu khắc họa bé rùa xanh và bạch tuộc tím bơi lượn quanh xác tàu đắm.',
    category: 'ocean',
    rarity: 'rare',
    iconId: 'shield',
    accentHex: '#ec4899',
    unlockHint: 'Thắng Đáy Đại Dương ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'ocean-trident',
    stampCode: 'OC-03',
    name: 'Đinh Ba Hải Vương',
    subtitle: 'Ấn Triện Biển Sâu',
    lore: 'Con dấu quyền năng từ cổng xoáy Đinh Ba, chứng nhận bậc thầy chinh phục đại dương.',
    category: 'ocean',
    rarity: 'epic',
    iconId: 'crown',
    accentHex: '#06b6d4',
    unlockHint: 'Thắng Đáy Đại Dương ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Miniature Garden (3 Stamps) ──
  {
    id: 'garden-dewdrop',
    stampCode: 'GD-01',
    name: 'Giọt Sương Bồ Công Anh',
    subtitle: 'Bình Minh Vườn Cỏ',
    lore: 'Giọt sương trong vắt đọng trên cỏ bốn lá dưới bóng tách trà sứ phủ rêu xanh.',
    category: 'garden',
    rarity: 'common',
    iconId: 'sprout',
    accentHex: '#22c55e',
    unlockHint: 'Chiến thắng 1 ván trên bản đồ Khu Vườn Tí Hon',
  },
  {
    id: 'garden-jar',
    stampCode: 'GD-02',
    name: 'Lọ Đom Đóm Pha Lê',
    subtitle: 'Ánh Đèn Vườn Khuya',
    lore: 'Chiếc lọ thủy tinh nhỏ chứa đầy đom đóm vàng ấm áp đặt nơi 4 góc sân đá cổ.',
    category: 'garden',
    rarity: 'rare',
    iconId: 'star',
    accentHex: '#eab308',
    unlockHint: 'Thắng Khu Vườn Tí Hon ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'garden-ladybug',
    stampCode: 'GD-03',
    name: 'Huy Hiệu Kiến & Bọ Rùa',
    subtitle: 'Nhà Thám Hiểm Tí Hon',
    lore: 'Con dấu vinh danh đôi bạn tí hon đồng hành chinh phục toàn bộ cổ ngữ khu vườn.',
    category: 'garden',
    rarity: 'epic',
    iconId: 'shield',
    accentHex: '#ef4444',
    unlockHint: 'Thắng Khu Vườn Tí Hon ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Candy Kingdom (3 Stamps) ──
  {
    id: 'candy-macaron',
    stampCode: 'CK-01',
    name: 'Bánh Macaron Cổ Ngữ',
    subtitle: 'Hương Vị Ngọt Ngào',
    lore: 'Chiếc bánh macaron pastel tỏa hương thơm vani bên dòng thác sô-cô-la ấm áp.',
    category: 'candy',
    rarity: 'common',
    iconId: 'gem',
    accentHex: '#ec4899',
    unlockHint: 'Chiến thắng 1 ván trên bản đồ Vương Quốc Bánh Kẹo',
  },
  {
    id: 'candy-cupcake',
    stampCode: 'CK-02',
    name: 'Ngọn Nến Cupcake Vàng',
    subtitle: 'Lễ Hội Kẹo Ngọt',
    lore: 'Chiếc bánh cupcake kem vani thắp ngọn nến phép thuật giữa 4 góc thành bánh quy.',
    category: 'candy',
    rarity: 'rare',
    iconId: 'flame',
    accentHex: '#f59e0b',
    unlockHint: 'Thắng Vương Quốc Bánh Kẹo ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'candy-knight',
    stampCode: 'CK-03',
    name: 'Ấn Ký Hiệp Sĩ Gấu Dẻo',
    subtitle: 'Hộ Vệ Thành Bánh Quy',
    lore: 'Huy chương danh dự do Hiệp sĩ Gấu Dẻo và Bé Marshmallow trao tặng pháo thủ.',
    category: 'candy',
    rarity: 'epic',
    iconId: 'crown',
    accentHex: '#a855f7',
    unlockHint: 'Thắng Vương Quốc Bánh Kẹo ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Toy World (3 Stamps) ──
  {
    id: 'toy-train',
    stampCode: 'TY-01',
    name: 'Tàu Hỏa Gỗ Tuổi Thơ',
    subtitle: 'Đoàn Tàu Nhả Khói',
    lore: 'Đầu máy tàu hỏa gỗ đầy màu sắc chạy quanh đường ray uốn lượn bên bàn cờ xếp hình.',
    category: 'toy',
    rarity: 'common',
    iconId: 'star',
    accentHex: '#f97316',
    unlockHint: 'Chiến thắng 1 ván trên bản đồ Thế Giới Đồ Chơi',
  },
  {
    id: 'toy-robot',
    stampCode: 'TY-02',
    name: 'Robot Dây Cót Cổ Điển',
    subtitle: 'Người Bạn Phòng Ngủ',
    lore: 'Chú robot thiếc màu xanh có chìa khóa dây cót vàng đứng gác cùng Gấu Bông Teddy.',
    category: 'toy',
    rarity: 'rare',
    iconId: 'shield',
    accentHex: '#38bdf8',
    unlockHint: 'Thắng Thế Giới Đồ Chơi ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'toy-castle',
    stampCode: 'TY-03',
    name: 'Lâu Đài Khối Xếp Hình',
    subtitle: 'Vương Quốc Giấc Mơ',
    lore: 'Huy chương lưu niệm khắc họa lâu đài gỗ pastel và hộp nhạc cổng xoáy ma thuật.',
    category: 'toy',
    rarity: 'epic',
    iconId: 'crown',
    accentHex: '#ec4899',
    unlockHint: 'Thắng Thế Giới Đồ Chơi ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Prehistoric Era (3 Stamps) ──
  {
    id: 'prehistoric-egg',
    stampCode: 'PR-01',
    name: 'Trứng Khủng Long Cổ Đại',
    subtitle: 'Kỷ Nguyên Hoang Sơ',
    lore: 'Quả trứng đốm nâu sắp nở bên ổ rơm dưới bóng cây dương xỉ cổ thụ.',
    category: 'prehistoric',
    rarity: 'common',
    iconId: 'sprout',
    accentHex: '#84cc16',
    unlockHint: 'Chiến thắng 1 ván trên bản đồ Thời Tiền Sử',
  },
  {
    id: 'prehistoric-lava',
    stampCode: 'PR-02',
    name: 'Ngọn Lửa Núi Lửa',
    subtitle: 'Thác Dung Nham Rực Cháy',
    lore: 'Viên đá nham thạch sáng rực tách từ miệng núi lửa đang phun khói giữa thung lũng.',
    category: 'prehistoric',
    rarity: 'rare',
    iconId: 'flame',
    accentHex: '#f97316',
    unlockHint: 'Thắng Thời Tiền Sử ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'prehistoric-dino',
    stampCode: 'PR-03',
    name: 'Ấn Ký T-Rex & 3 Sừng',
    subtitle: 'Chúa Tể Kỷ Phấn Trắng',
    lore: 'Con dấu cổ đại vinh danh đôi bạn khủng long nhỏ bên cổng xương khổng lồ.',
    category: 'prehistoric',
    rarity: 'epic',
    iconId: 'swords',
    accentHex: '#ef4444',
    unlockHint: 'Thắng Thời Tiền Sử ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Tiny Planets (3 Stamps) ──
  {
    id: 'planets-star',
    stampCode: 'PL-01',
    name: 'Ngôi Sao Cầu Vồng',
    subtitle: 'Ánh Sáng Ngân Hà',
    lore: 'Bé sao vàng tỏa sáng dẫn lối giữa 4 hành tinh tí hon nối bằng cầu vồng.',
    category: 'planets',
    rarity: 'common',
    iconId: 'star',
    accentHex: '#fde047',
    unlockHint: 'Chiến thắng 1 ván trên bản đồ Hành Tinh Tí Hon',
  },
  {
    id: 'planets-fox',
    stampCode: 'PL-02',
    name: 'Cáo Phi Hành Gia',
    subtitle: 'Nhà Du Hành Vũ Trụ',
    lore: 'Huy hiệu vũ trụ của chú cáo cam đội mũ kính phi hành gia thám hiểm tinh vân.',
    category: 'planets',
    rarity: 'rare',
    iconId: 'gem',
    accentHex: '#c084fc',
    unlockHint: 'Thắng Hành Tinh Tí Hon ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'planets-observatory',
    stampCode: 'PL-03',
    name: 'Đài Thiên Văn Tinh Vân',
    subtitle: 'Bản Đồ Bầu Trời Đêm',
    lore: 'Ấn triện hoàng kim của đài kính thiên văn cổ quan sát muôn vàn chòm sao.',
    category: 'planets',
    rarity: 'epic',
    iconId: 'crown',
    accentHex: '#38bdf8',
    unlockHint: 'Thắng Hành Tinh Tí Hon ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Clockwork City (3 Stamps) ──
  {
    id: 'clockwork-gear',
    stampCode: 'CW-01',
    name: 'Bánh Răng Đồng Thau',
    subtitle: 'Nhịp Đập Phố Cơ Khí',
    lore: 'Bánh răng vàng chế tác tinh xảo vận hành toàn bộ hòn đảo đồng hồ lơ lửng.',
    category: 'clockwork',
    rarity: 'common',
    iconId: 'gem',
    accentHex: '#d97706',
    unlockHint: 'Chiến thắng 1 ván trên bản đồ Phố Cơ Khí',
  },
  {
    id: 'clockwork-airship',
    stampCode: 'CW-02',
    name: 'Khinh Khí Cầu Hơi Nước',
    subtitle: 'Cánh Buồm Tầng Mây',
    lore: 'Con tem kỷ niệm những chiếc khinh khí cầu đồng thau neo đậu bên bến cảng mây.',
    category: 'clockwork',
    rarity: 'rare',
    iconId: 'shield',
    accentHex: '#0ea5e9',
    unlockHint: 'Thắng Phố Cơ Khí ở độ khó Vừa trở lên hoặc thắng lần thứ 2',
  },
  {
    id: 'clockwork-owl',
    stampCode: 'CW-03',
    name: 'Cú Máy & Cún Dây Cót',
    subtitle: 'Kiệt Tác Nghệ Nhân',
    lore: 'Ấn ký huyền thoại của cặp thú máy dây cót dưới chân tháp đồng hồ và cổng Tesla.',
    category: 'clockwork',
    rarity: 'epic',
    iconId: 'crown',
    accentHex: '#22d3ee',
    unlockHint: 'Thắng Phố Cơ Khí ở độ khó Khó, 0 lỗi hoặc thắng lần thứ 3',
  },

  // ── Mastery Achievement Stamps (3 Stamps) ──
  {
    id: 'mastery-flawless',
    stampCode: 'PRO-01',
    name: 'Bách Phát Bách Trúng',
    subtitle: 'Kỷ Luật Tuyệt Đối',
    lore: 'Tem danh dự cực hiếm dành cho pháo thủ hoàn thành toàn bộ 81 ô mà không bắn sai phát nào.',
    category: 'mastery',
    rarity: 'epic',
    iconId: 'crosshair',
    accentHex: '#0ac8b9',
    unlockHint: 'Chiến thắng bất kỳ bản đồ nào với 0 lỗi',
  },
  {
    id: 'mastery-survival',
    stampCode: 'PRO-02',
    name: 'Trái Tim Bất Diệt',
    subtitle: 'Bậc Thầy Sinh Tồn',
    lore: 'Vượt qua áp lực sinh tử 3 tim để khôi phục trọn vẹn hòn đảo bay.',
    category: 'mastery',
    rarity: 'legendary',
    iconId: 'heart',
    accentHex: '#f43f5e',
    unlockHint: 'Chiến thắng ở chế độ Sinh Tồn (3 Tim)',
  },
  {
    id: 'mastery-speed',
    stampCode: 'PRO-03',
    name: 'Chúa Tể Thời Gian',
    subtitle: 'Thần Tốc Cổ Ngữ',
    lore: 'Chinh phục thử thách đếm ngược hoặc hoàn tất trận đấu với tốc độ thần sầu dưới 4 phút.',
    category: 'mastery',
    rarity: 'legendary',
    iconId: 'hourglass',
    accentHex: '#eab308',
    unlockHint: 'Thắng chế độ Đếm Ngược (Time Attack) hoặc hoàn thành dưới 4 phút',
  },
] as const

export const RELIC_BY_ID: Record<string, RelicDefinition> = Object.fromEntries(
  RELIC_CATALOG.map((item) => [item.id, item]),
)
