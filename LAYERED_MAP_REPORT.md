# Layered 2.5D Maps — Toàn Bộ 11 Bản Đồ

> Ngày: 2026-12-28 · Phạm vi: toàn bộ 11 map trong chế độ `illustrated25d`

## 1. Tổng quan
Tất cả 11 map trong game đã được chuyển từ ảnh JPG phẳng + khối 3D chèn đè (`LivingWorldActors25D.tsx`) sang hệ thống **tách lớp 2.5D (clean plate + sprite trong suốt + liquid mask)**:
- Không còn hiện tượng 2 con vật chồng đè (ảnh gốc bị vẽ chết + khối 3D phía trên).
- Mỗi mascot giữ đúng phong cách tranh vẽ tay của map, xuất WebP lossless ở chiều cao 332px, chuyển động bằng vertex shader + quỹ đạo đi bộ / bay lơ lửng.
- Nước, thác nước, sông sô-cô-la và dòng dung nham có gợn sóng & ánh lấp lánh cục bộ trong mask mà không làm nhòe phần còn lại của tranh.

## 2. Danh sách 11 map đã hoàn thành (`public/maps/layers/<mapId>/`)

| Map | Clean plate | Mascot sprites & chuyển động | Liquid mask |
|---|---|---|---|
| `vietnam` | AI inpaint | `buffalo.webp` (thở, gặm cỏ, vẫy đuôi) + 4× `duck.webp` (đi vòng, mổ, lạch bạch) | Ao sen & 2 thác nước |
| `winter` | AI inpaint | `santa-sheep.webp` (thở, nhún, lắc) + `ice-dragon.webp` (nhún bay, vỗ cánh) | Suối băng & 2 thác băng |
| `spring` | AI inpaint | 2× `sheep.webp` (đi vòng, gặm cỏ) + `mint-dragon.webp` (bay lượn) | Suối xanh & 3 thác nước |
| `autumn` | AI inpaint | `autumn-sheep.webp` (thở, vẫy đuôi) + `fire-dragon.webp` (nhún bay, vỗ cánh) | Suối thu & 2 thác nước |
| `ocean` | AI inpaint | `turtle.webp` (bơi lượn) + `octopus.webp` (nhấp nhô, co giãn mềm) | Mương biển & 3 thác nước |
| `garden` | AI inpaint | `ant.webp` (tuần tra) + `ladybug.webp` (bò quanh, nhún nhẹ) | Suối vườn & 2 thác nước |
| `candy` | OpenCV Telea (kem hồng mịn) | `gummy-knight.webp` (nhún dẻo) + `marshmallow.webp` (nhảy tưng, co giãn) | Sông & 2 thác sô-cô-la (ánh caramel chậm) |
| `toy` | GrabCut + Inpaint sàn gỗ | `teddy-bear.webp` (thở, lắc đầu) + `tin-robot.webp` (nhún cơ khí, dây cót rung) | Không (đường ray tàu) |
| `prehistoric` | GrabCut + Inpaint nền cỏ | `trex.webp` (nhún, gật đầu, vẫy đuôi) + `triceratops.webp` (thở, gật, vẫy đuôi) | Sông & 2 thác dung nham (ánh vàng chậm) |
| `planets` | GrabCut + Inpaint nền đá | `astro-fox.webp` (trôi không trọng lực, đuôi vẫy) + `star-sprite.webp` (bay lượn, vỗ cánh) | Không |
| `clockwork` | GrabCut + Inpaint nền gạch | `clockwork-owl.webp` (nghiêng đầu, dây cót rung) + `clockwork-puppy.webp` (nhún, vẫy đuôi) | Kênh nước & 2 thác nước |

> **Lưu ý về nguồn tạo clean plate**: 6 map đầu (`vietnam`, `winter`, `spring`, `autumn`, `ocean`, `garden`) dùng AI clean plate. 5 map sau (`candy`, `toy`, `prehistoric`, `planets`, `clockwork`) dùng GrabCut + inpaint cục bộ do hạn mức tạo ảnh AI tạm hết trong phiên này; cả 5 đã được kiểm tra bằng ảnh ghép thử có dịch chuyển sprite và sạch bóng mờ.

## 3. Các file và vị trí hàm đã tạo / chỉnh sửa

### File tạo mới
| File | Hàm / Thành phần chính | Vai trò |
|---|---|---|
| [mapLayerConfig.ts](src/game/maps/layers/mapLayerConfig.ts) | `IdleDeformMotion` (L15), `WanderMotion` (L45), `SpriteActorLayer` (L58), `MapLayerSet` (L71), `createDuck()` (L93), `MAP_LAYER_SETS` (L104), `getArenaBackdropUrl()` (L610) | Khai báo data-driven toàn bộ 11 map (tọa độ theo pixel ảnh gốc, chuyển động, liquid tint/speed) |
| [spriteMotion.ts](src/game/maps/layers/spriteMotion.ts) | `sourcePxToPlaneLocal()` (L33), `sourcePxToPlaneLength()` (L41), `computeWanderPose()` (L49) | Toán học thuần chuyển pixel → tọa độ backdrop và quỹ đạo đi bộ hỗ trợ cả `artFacing: 'left' | 'right'` |
| [spriteMotion.test.ts](src/game/maps/layers/spriteMotion.test.ts) | 8 unit tests | Kiểm tra chuyển đổi tọa độ, lật hướng trái/phải, và xác nhận mọi `MapId` trong `MAP_CATALOG` đều có cấu hình layer |
| [LayeredSpriteActors25D.tsx](src/game/maps/layers/LayeredSpriteActors25D.tsx) | `createSpriteMaterial()` (L49), `configureSpriteTexture()` (L132), `SpriteActor()` (L147), `LayeredSpriteActors25D()` (L230) | Render sprite tách lớp với vertex shader thở, cúi đầu, vẫy đuôi/cánh, co giãn (`squishAmp`), bay lơ lửng (`floatAmp`), nghiêng người (`tiltAmp`) và bóng đổ co giãn theo độ cao |
| [build_vietnam_layers.py](scripts/map-layers/build_vietnam_layers.py) | `build_clean_plate()`, `key_sprite()`, `build_water_mask()` | Script mẫu xử lý clean plate, chroma-key sprite và water mask |

### File chỉnh sửa / xóa
| File | Vị trí | Thay đổi |
|---|---|---|
| [IllustratedArena25D.tsx](src/game/maps/IllustratedArena25D.tsx) | `createOpaqueArenaBackdropMaterial()` (L551), shader `lt` (L607), `backdropMat` (L709) | Thêm `uWaterMask`, `uLiquidTint`, `uLiquidSpeed` để hỗ trợ nước, sô-cô-la và dung nham; gắn `LayeredSpriteActors25D` cho cả 11 map và bỏ `LivingWorldActors25D` |
| [GameCanvas.tsx](src/scenes/GameCanvas.tsx) | `SceneReadyNotifier` (L174) | Chờ tải đúng ảnh `getArenaBackdropUrl(mapId)` (clean plate) trước khi tắt màn loading |
| `src/game/maps/LivingWorldActors25D.tsx` | *(Đã xóa)* | Gỡ bỏ toàn bộ ~870 dòng dựng nhân vật 3D primitive chồng đè |

## 4. Kiểm thử
- `tsc -b` ✅ (0 lỗi)
- `oxlint src/game/maps/layers` ✅ (0 cảnh báo, 0 lỗi)
- `vitest run` ✅ (8/8 file test, 55/55 test pass)
- `npm run build` ✅ (`GameCanvas` giảm từ 278.28 kB xuống 262.39 kB sau khi xóa code 3D cũ)
- Kiểm tra tồn tại toàn bộ 42 file asset tham chiếu trong `MAP_LAYER_SETS` ✅
- ⚠️ Chưa chạy kiểm tra tương tác trực tiếp trên trình duyệt — bạn có thể tinh chỉnh `feetPx` / `heightPx` trong `mapLayerConfig.ts` nếu muốn chỉnh vị trí hoặc kích cỡ nhân vật ở bất kỳ map nào.
