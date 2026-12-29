# Báo Cáo Hoàn Thành: Nối Mượt Hai Video Intro

## 1. Tổng Quan Chức Năng Đã Thực Hiện
- **Phân tích tự động thứ tự & điểm ghép tối ưu**:
  - Xác định đúng thứ tự mạch hình ảnh: [gemini_generated_video_5b342ee4.mp4](file:///D:/Project/Studoky/src/services/introdu/gemini_generated_video_5b342ee4.mp4) (Đảo Cổ Trang → Đảo Kẹo Ngọt) nối tiếp sang [gemini_generated_video_742c7ed4.mp4](file:///D:/Project/Studoky/src/services/introdu/gemini_generated_video_742c7ed4.mp4) (Đảo Kẹo Ngọt → Đảo Đồ Chơi).
  - Đo độ lệch khung hình bằng Phase Correlation (`dx = 0.28 px`, `dy = 0.04 px`) và phân tích chuyển động camera cho thấy video 1 dừng cố định hoàn toàn từ `8.04s`, còn video 2 giữ cố định trước khi bắt đầu pan ở `0.88s`.
- **Nối video & âm thanh mượt chuẩn khung hình (frame-exact)**:
  - Tạo script tái sử dụng [merge_videos.py](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py) dùng FFmpeg (`imageio-ffmpeg`).
  - Cắt phần tĩnh dư ở cuối video 1 tại frame `222` (`9.250s`) và áp dụng chuyển cảnh hòa tan (`xfade=transition=fade`) dài `20 frames` (`0.833s`, offset `8.417s`) đúng lúc cả hai camera đứng yên tại Đảo Kẹo Ngọt.
  - Áp dụng chuyển tiếp âm thanh đẳng năng lượng (`acrossfade=d=0.833333:c1=qsin:c2=qsin`) giúp âm lượng liền mạch, không hụt tiếng hay khựng âm.
  - Xuất video [merged_intro.mp4](file:///D:/Project/Studoky/src/services/introdu/merged_intro.mp4) chuẩn `1280x720 @ 24 fps`, `442 frames` (`18.417s`), H.264 High (`crf=17`, giữ nguyên color metadata gốc), AAC Stereo `48 kHz / 192 kbps`, bật `+faststart`.

## 2. Danh Sách File & Vị Trí Hàm Đã Tạo / Chỉnh Sửa

| File | Thành phần / Hàm | Dòng | Mô tả |
| :--- | :--- | :--- | :--- |
| [merge_videos.py](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py) | `MergeConfig` | [L32-L41](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py#L32-L41) | Dataclass bất biến chứa đường dẫn đầu vào/đầu ra và cấu hình frame/fps. |
| [merge_videos.py](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py) | `validate_config` | [L44-L52](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py#L44-L52) | Kiểm tra tồn tại file đầu vào và tính hợp lệ của tham số khung hình. |
| [merge_videos.py](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py) | `build_filter_complex` | [L55-L71](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py#L55-L71) | Tạo chuỗi `filter_complex` cho `xfade` hình ảnh và `acrossfade` âm thanh (`qsin`) theo bội số frame nguyên 24fps. |
| [merge_videos.py](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py) | `build_ffmpeg_command` | [L74-L116](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py#L74-L116) | Xây dựng lệnh FFmpeg đầy đủ (H.264 High, CRF 17, giữ nguyên color space, AAC 192k, `+faststart`). |
| [merge_videos.py](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py) | `merge_videos` | [L119-L138](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py#L119-L138) | Thực thi FFmpeg, ghi log quá trình xử lý và bắt lỗi nếu mã thoát khác 0. |
| [merge_videos.py](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py) | `parse_args` | [L141-L158](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py#L141-L158) | Phân tích tham số CLI (`--first`, `--second`, `--output`, `--v1-end-frame`, `--fade-frames`). |
| [merge_videos.py](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py) | `main` | [L161-L170](file:///D:/Project/Studoky/src/services/introdu/merge_videos.py#L161-L170) | Điểm vào CLI có xử lý ngoại lệ tổng quát. |
| [merged_intro.mp4](file:///D:/Project/Studoky/src/services/introdu/merged_intro.mp4) | Video đầu ra | — | Video hoàn chỉnh dài `18.42s` (11.90 MB), đã kiểm tra trực quan hình ảnh và độ liên tục âm thanh qua đoạn chuyển cảnh `7.5s–10.5s`. |

## 3. Kết Quả Kiểm Chứng
- **Video**: `1280x720`, `24.000 fps`, `442 frames` (`18.417s`), `5220 kb/s`, `yuv420p (smpte170m/bt709/iec61966-2-1)`.
- **Audio**: AAC Stereo `48000 Hz`, `192 kb/s`, biên độ RMS tại vùng nối `8.4s–9.3s` tăng giảm tự nhiên (`0.047 → 0.038 → 0.056 → 0.086 → 0.068`), không có khoảng lặng hay tiếng tách.
- **Trực quan**: Kiểm tra frame mỗi `0.25s` quanh đoạn nối (`7.50s–10.75s`) xác nhận bố cục Đảo Kẹo Ngọt đứng vững không rung giật trong suốt quá trình hòa tan, ngay khi chuyển xong camera bắt đầu lướt mượt sang Đảo Đồ Chơi.
