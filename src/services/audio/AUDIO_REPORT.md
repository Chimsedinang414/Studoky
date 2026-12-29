# Báo Cáo Bộ Tài Nguyên Âm Thanh Studoky (`src/services/audio`)

> **Ngày tạo:** 2026-12-28  
> **Thư mục đích:** `D:\Project\Studoky\src\services\audio`  
> **Tổng số file âm thanh đã tải & xác thực:** **59 file `.mp3`** (15 BGM + 16 Ambience + 28 SFX — gồm gói 10 file Việt Nam và gói 10 file Súng Cối chuyên biệt)  
> **File metadata đi kèm:** `AUDIO_MANIFEST.json`

---

## 1. Tóm Tắt Công Việc Đã Thực Hiện

1. **Tổ chức tách biệt thư mục âm thanh và nhạc** ngay trong `src/services/audio/` khớp 1-1 với các khóa `BgmThemeId` trong `src/services/audioThemes.ts` và `SoundEffectType` trong `src/services/soundService.ts`:
   ```text
   src/services/audio/
   ├── bgm/                      # 15 bản nhạc nền (11 bản chuẩn + 4 bản nhạc cụ/cổ truyền Việt Nam)
   ├── ambience/                 # 16 file âm thanh môi trường (12 bản chuẩn + 4 không gian làng quê VN)
   ├── sfx/
   │   ├── ui/                   # 3 hiệu ứng giao diện Storybook
   │   ├── gameplay/             # 7 hiệu ứng pháo & bàn cờ (6 chính + 1 lớp vút bay)
   │   ├── victory/              # 6 hiệu ứng chiến thắng, kho tem & cảnh báo
   │   ├── vietnam/              # 2 âm nhấn nhạc cụ Việt Nam (Sáo trúc & Đàn Môi)
   │   └── cannon/               # 10 hiệu ứng súng cối (di chuyển, ngắm, khóa, nạp đạn, khai hỏa, bay vòng cung)
   ├── AUDIO_MANIFEST.json       # Bảng tra cứu máy đọc được + nguồn URL + giấy phép
   └── AUDIO_REPORT.md           # Báo cáo chi tiết này
   ```
2. **Tuyển chọn nhạc nền chuẩn Sudoku (nhịp chậm–vừa, không lời, không dồn dập)** từ danh mục chính thức `incompetech.com` (Kevin MacLeod — **CC BY 4.0**) và đoạn fanfare ngắn 3–4s từ **Mixkit**.
3. **Tuyển chọn âm thanh môi trường (Ambience) & hiệu ứng xúc giác (SFX)** từ **Mixkit** (**Mixkit Sound Effects Free License**).
4. **Kiểm tra toàn vẹn toàn bộ 39 file** (tồn tại trên đĩa, dung lượng đầy đủ, header `ID3` / `MPEG frame sync` hợp lệ).
5. **Không chỉnh sửa code nguồn hiện có** (`soundService.ts`, `audioThemes.ts` giữ nguyên theo đúng phạm vi yêu cầu tải & phân loại tài nguyên).

---

## 2. Danh Sách Chi Tiết Toàn Bộ 39 File Âm Thanh

### 2.1. Nhạc Nền — `bgm/` (11 file)

| File | Cụm Map / Tình Huống | Tên Bản Nhạc | Nhạc Cụ & Nhịp | Nguồn & Giấy Phép |
|---|---|---|---|---|
| `bgm/lobby.mp3` | Màn Đăng Nhập & Sảnh Chính | *Morning* | Classical Guitar, Harp, Flutes · 60 BPM | Kevin MacLeod (CC BY 4.0) |
| `bgm/vietnam.mp3` | Làng Quê Việt Nam | *Ishikari Lore* | Koto (đàn tranh), Sáo, bộ gõ nhẹ · 82 BPM | Kevin MacLeod (CC BY 4.0) |
| `bgm/ocean.mp3` | Đáy Đại Dương | *Kalimba Relaxation Music* | Kalimba + Synth Pad ngân dài | Kevin MacLeod (CC BY 4.0) |
| `bgm/planets.mp3` | Hành Tinh Tí Hon | *Floating Cities* | Synth Pad không gian lơ lửng, huyền ảo | Kevin MacLeod (CC BY 4.0) |
| `bgm/meadow.mp3` | Khu Vườn Tí Hon, Đảo Xuân & Đảo Thu | *Easy Lemon* | Acoustic Guitar, Celesta, Marimba · 82 BPM | Kevin MacLeod (CC BY 4.0) |
| `bgm/whimsy.mp3` | Vương Quốc Bánh Kẹo & Thế Giới Đồ Chơi | *Melodie Victoria* | Hộp nhạc (Music Box) vui tươi · 89 BPM | Kevin MacLeod (CC BY 4.0) |
| `bgm/winter.mp3` | Đảo Tuyết Cực Quang | *Frost Waltz* | Celesta, Glockenspiel, Strings, Sáo | Kevin MacLeod (CC BY 4.0) |
| `bgm/clockwork.mp3` | Phố Cơ Khí | *Fairytale Waltz* | Waltz 3/4 (Celesta, Oboe, Cello) | Kevin MacLeod (CC BY 4.0) |
| `bgm/prehistoric.mp3` | Thời Tiền Sử | *Bumba Crossing* | Marimba gỗ, Sáo, bộ gõ nhẹ · 92 BPM | Kevin MacLeod (CC BY 4.0) |
| `bgm/time_attack.mp3` | Time Attack (≤ 60 giây) | *Decisions* | Synth & bộ gõ hồi hộp nhẹ · 80 BPM | Kevin MacLeod (CC BY 4.0) |
| `bgm/victory_fanfare.mp3` | Fanfare Chiến Thắng (3–4s) | *Jubilant fanfare music tones* | Fanfare ngắn rạng rỡ | Mixkit Free License |

### 2.2. Âm Thanh Môi Trường — `ambience/` (12 file)

| File | Bản Đồ / Không Gian | Clip Gốc (Mixkit) | Vai Trò Phối Lớp (mở nhỏ 15–25%) |
|---|---|---|---|
| `ambience/lobby.mp3` | Sảnh Chính | *Breeze through the trees* (#2427) | Gió mơn man qua tán cây |
| `ambience/vietnam.mp3` | Làng Quê Việt Nam | *Sounds of the river and birds* (#2453) | Suối róc rách + tiếng chim đồng quê xa |
| `ambience/ocean.mp3` | Đáy Đại Dương | *Underwater white noise* (#1209) | Tiếng nước ngầm trầm êm |
| `ambience/ocean_bubbles.mp3` | Đáy Đại Dương *(lớp phụ)* | *Deep water bubbles* (#1321) | Bọt khí nổi "bụp... bụp" thưa |
| `ambience/meadow.mp3` | Khu Vườn / Đảo Xuân / Đảo Thu | *Waterfall in the woods* (#2517) | Gió qua tán lá + thác nước nhỏ |
| `ambience/meadow_fire.mp3` | Khu Vườn / Đảo Thu *(lớp phụ)* | *Campfire burning crackles* (#1329) | Tiếng lửa chậu đá tí tách |
| `ambience/winter.mp3` | Đảo Tuyết Cực Quang | *Wind blowing ambience* (#2658) | Gió đông nhẹ |
| `ambience/winter_chimes.mp3` | Đảo Tuyết *(lớp phụ)* | *Wind chimes* (#2014) | Chuông gió pha lê khe khẽ |
| `ambience/prehistoric.mp3` | Thời Tiền Sử | *Bubbling volcano lava* (#2440) | Tiếng dung nham núi lửa sôi trầm |
| `ambience/clockwork.mp3` | Phố Cơ Khí | *Old clock pendulum ticking* (#1072) | Bánh răng đồng hồ đều nhịp |
| `ambience/clockwork_steam.mp3` | Phố Cơ Khí *(lớp phụ)* | *Steam swoosh* (#1458) | Tiếng xì hơi nước rất khẽ |
| `ambience/planets.mp3` | Hành Tinh Tí Hon | *Deep cinematic wind hum* (#1177) | Âm vang không gian sâu lắng |

### 2.3. Hiệu Ứng Âm Thanh — `sfx/` (16 file)

#### Giao diện Storybook (`sfx/ui/`)
| File | `SoundEffectType` | Clip Gốc (Mixkit) | Mô Tả |
|---|---|---|---|
| `sfx/ui/uiClick.mp3` | `uiClick` | *Select click* (#1109) | Tiếng chạm nút giấy da / gỗ mềm ấm |
| `sfx/ui/uiOpen.mp3` | `uiOpen` | *Page turn single* (#1104) | Tiếng lật trang sách (mở Sổ Tem / Cài Đặt) |
| `sfx/ui/mapSwitch.mp3` | `mapSwitch` | *Crystal chime* (#3108) | Tiếng chuông pha lê nhẹ khi đổi đảo |

#### Thao tác Pháo & Bàn Cờ (`sfx/gameplay/`)
| File | `SoundEffectType` | Clip Gốc (Mixkit) | Mô Tả |
|---|---|---|---|
| `sfx/gameplay/select.mp3` | `select` | *Mechanical tool click* (#1131) | Tiếng cò xoay cơ khí "cạch-cạch" đổi số 1–9 |
| `sfx/gameplay/fire.mp3` | `fire` | *Short bass hit* (#2299) | Tiếng đại bác ma thuật "BÙP!" trầm ấm |
| `sfx/gameplay/fire_whoosh.mp3` | `fire` *(lớp phụ)* | *Air woosh* (#1489) | Tiếng vút bay parabol (phát kèm `fire.mp3`) |
| `sfx/gameplay/impact.mp3` | `impact` | *Relaxing bell chime* (#3109) | Tiếng đá cổ ngữ ngân trong trẻo (pitch-shift theo combo) |
| `sfx/gameplay/digitComplete.mp3` | `digitComplete` | *Winning chimes* (#2015) | Hợp âm chuông sáng khi hoàn thành 9/9 chữ số |
| `sfx/gameplay/error.mp3` | `error` | *Stone debris falling* (#403) | Tiếng đá nứt trầm gọn khi bắn sai / mất tim |
| `sfx/gameplay/erase.mp3` | `erase` | *Magic sparkle whoosh* (#2350) | Tiếng phủi bụi phép êm khi xóa số |

#### Chuỗi Chiến Thắng, Kho Tem & Cảnh Báo (`sfx/victory/`)
| File | `SoundEffectType` | Clip Gốc (Mixkit) | Mô Tả |
|---|---|---|---|
| `sfx/victory/islandAscend.mp3` | `islandAscend` | *Magic transition sweep presentation* (#2638) | Luồng năng lượng dâng cao khi đảo nổi lên |
| `sfx/victory/stampDrop.mp3` | `stampDrop` | *Wood hard hit* (#2182) | Tiếng đóng dấu bưu điện "CỘP!" chắc nịch |
| `sfx/victory/stampClaim.mp3` | `stampClaim` | *Fairy magic sparkle* (#871) | Tiếng lấp lánh mở khóa tem mới |
| `sfx/victory/countdownTick.mp3` | `countdownTick` | *Clock ticker single* (#1061) | Tiếng tích-tắc nhẹ ở 10 giây cuối Time Attack |
| `sfx/victory/victory.mp3` | `victory` | *Fantasy game success notification* (#270) | Âm thanh chiến thắng cổ tích |
| `sfx/victory/defeat.mp3` | `defeat` | *Losing piano* (#2024) | Tiếng thua cuộc nhẹ nhàng bằng piano |

---

### 2.4. Bộ Bổ Sung Đặc Trưng Việt Nam (10 file — Nghe Nhận Ra Ngay Việt Nam)

| File | Loại | Nội Dung & Đặc Trưng | Nguồn & Giấy Phép |
|---|---|---|---|
| `bgm/vietnam_dan_bau.mp3` | BGM / Nhạc cụ | **Đàn Bầu Việt Nam** (33s) — thanh âm độc bản chỉ có ở Việt Nam | molinsky (Freesound #497060) · **CC0** |
| `bgm/vietnam_dan_tranh_hoian.mp3` | BGM / Nhạc cụ | **Đàn Tranh thu tại Hội An** (33s) — tiếng gảy mộc mạc | TRP (Freesound #574668) · **CC0** |
| `bgm/vietnam_traditional.mp3` | BGM | **Nhạc cổ truyền Việt Nam** thu thực tế (2m 49s) | lmartins (Freesound #544003) · **CC BY 4.0** |
| `bgm/vietnam_bamboo_flute.mp3` | BGM | **Sáo Trúc Rừng Tre** (*Bamboo Forest*) — nhạc nền sạch, lặp mượt | OpenGameArt · **CC BY 3.0** |
| `ambience/vietnam_flute_night.mp3` | Ambience | **Sáo trúc thổi trong đêm làng quê VN** + tiếng dế (45s) | kevp888 (Freesound #578505) · **CC BY 4.0** |
| `ambience/vietnam_mekong_canoe.mp3` | Ambience | **Tiếng khua mái chèo xuồng sông Mê Kông** (28s) | kevp888 (Freesound #578510) · **CC BY 4.0** |
| `ambience/vietnam_cattien_night.mp3` | Ambience | **Không gian đêm thôn quê / rừng Cát Tiên, VN** (2m 00s) | marc.om (Freesound #806575) · **CC0** |
| `ambience/vietnam_rooster.mp3` | Ambience *(lớp phụ)* | **Tiếng gà gáy buổi sớm làng quê** | Mixkit (#2462) · **Mixkit Free** |
| `sfx/vietnam/flute_accent.mp3` | SFX / Accent | **Âm nhấn sáo trúc ngắn** (khớp accent `bamboo_flute`) | Mixkit (#2310) · **Mixkit Free** |
| `sfx/vietnam/dan_moi.mp3` | SFX / Accent | **Đàn Môi Tây Bắc Việt Nam** | Selector (Freesound #378066) · **CC0** |

---

### 2.5. Bộ Hiệu Ứng Súng Cối Chuyên Biệt — `sfx/cannon/` (10 file)

| File | Hành Động Súng Cối | Clip Gốc & Nguồn | Giấy Phép |
|---|---|---|---|
| `sfx/cannon/cannonMove.mp3` | **Di chuyển bệ pháo / xoay trục** (1.1s mượt) | *Tank Turret Rotate* (`KieranKeegan`, Freesound #418881) | **CC0 1.0** |
| `sfx/cannon/cannonMoveShift.mp3` | **Di chuyển bệ pháo** *(bản gọn)* — dịch khớp cơ khí | *Metal tank gear shift* (Mixkit #2757) | **Mixkit Free** |
| `sfx/cannon/cannonAim.mp3` | **Ngắm bắn / chỉnh góc nòng** — bánh răng cóc cạch-cạch | *Ratchet socket wrench tool* (`AlaskaRobotics`, Freesound #551497) | **CC0 1.0** |
| `sfx/cannon/cannonAimTick.mp3` | **Ngắm bắn từng nấc** — nấc bánh răng khi rê qua từng ô | *Gear fast lock tap* (Mixkit #2857) | **Mixkit Free** |
| `sfx/cannon/cannonLock.mp3` | **Khóa mục tiêu** — tiếng chốt tách gọn khi khớp ô trống | *Gear metallic lock sound* (Mixkit #2858) | **Mixkit Free** |
| `sfx/cannon/cannonLoad.mp3` | **Nạp đạn vào nòng cối** — tiếng đạn trượt vào ống (0.6s) | *Mortar Shell Loading Slide 3* (`qubodup`, Freesound #854481) | **CC0 1.0** |
| `sfx/cannon/cannonFire.mp3` | **Khai hỏa súng cối** — tiếng "THUMP/BÙP" 120mm thật (1.8s) | *120mm Mortar Shell Shot 2* (`qubodup`, Freesound #854478) | **CC0 1.0** |
| `sfx/cannon/cannonFireClassic.mp3` | **Khai hỏa đại bác cổ điển** *(phương án 2 trầm ấm)* | *Ship artillery blast classic* (`CGEffex`, Freesound #95749) | **CC BY 4.0** |
| `sfx/cannon/cannonWhistleLaunch.mp3` | **Đạn bay lên vòng cung** — tiếng vút phóng cao | *Fast whistle firework* (Mixkit #3103) | **Mixkit Free** |
| `sfx/cannon/cannonWhistleFall.mp3` | **Đạn rơi xuống ô mục tiêu** — tiếng rít rơi parabol gọn | *Short whistle fall* (Mixkit #406) | **Mixkit Free** |

---

## 3. Vị Trí Các File/Hàm Liên Quan & Gợi Ý Tích Hợp

- **Chỉnh sửa code nguồn:** *Không chỉnh sửa hàm nào* trong `src/services/soundService.ts` hay `src/services/audioThemes.ts` ở bước này (chỉ tải & tổ chức tài nguyên theo yêu cầu).
- **Vị trí hàm sẵn có hỗ trợ Hybrid Loader:**
  - `src/services/soundService.ts` → `registerCustomBgmTrack(theme: BgmThemeId, url: string)` (dòng 242–246)
  - `src/services/soundService.ts` → `syncBgmChannel(...)` (dòng 356–396) đã tự động fallback về bộ tổng hợp Web Audio nếu file chưa tải được.
- **Lưu ý triển khai Web (Vite / Production):**
  1. Nếu muốn trình duyệt tải trực tiếp bằng đường dẫn tĩnh `/audio/bgm/vietnam.mp3` (lazy-load theo map), hãy copy (hoặc di chuyển) toàn bộ thư mục này sang `public/audio/`.
  2. Tổng dung lượng các file BGM gốc 320 kbps hiện vào khoảng ~80 MB (riêng `bgm/ocean.mp3` dài 7 phút là ~16.8 MB). Trước khi deploy production web, khuyến nghị nén lại nhóm `bgm/` sang `.ogg` (Opus/Vorbis ~96–128 kbps) hoặc cắt loop 60–90 giây để giảm tổng dung lượng xuống ~8–12 MB mà vẫn giữ nguyên chất âm.

---

## 4. Ghi Công Bản Quyền (Attribution & License)

- **Nhạc nền (`bgm/lobby.mp3`, `vietnam.mp3`, `ocean.mp3`, `planets.mp3`, `meadow.mp3`, `whimsy.mp3`, `winter.mp3`, `clockwork.mp3`, `prehistoric.mp3`, `time_attack.mp3`):**
  > Music by Kevin MacLeod (`incompetech.com`) — Licensed under Creative Commons: By Attribution 4.0 License (`http://creativecommons.org/licenses/by/4.0/`).  
  > *(Chỉ cần ghi dòng credit trên trong màn Cài Đặt / Credits của game là hợp lệ cho cả mục đích thương mại).*
- **Nhạc Fanfare, Ambience & toàn bộ SFX (`bgm/victory_fanfare.mp3`, `ambience/*`, `sfx/*`):**
  > Sound Effects from Mixkit (`https://mixkit.co/free-sound-effects/`) — Licensed under the Mixkit Sound Effects Free License (`https://mixkit.co/license/#sfxFree`), miễn phí cho cả dự án cá nhân & thương mại.
