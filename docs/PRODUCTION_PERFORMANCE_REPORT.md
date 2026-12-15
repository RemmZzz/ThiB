# Báo cáo Hiệu năng Production & Lighthouse (Phase 9) · ThiB

## 1. Điều kiện đo và Phân biệt Lab vs Field

- **Công cụ**: Google Lighthouse (qua `npx lighthouse`, không thêm dependency vào dự án) kết hợp Chrome `159.0.8154.58` headless.
- **URL Production đo trực tiếp**: `https://thi-b.vercel.app/` (`build: 75b68043d1a8108a0799`, `appVersion: 0.1.0`, commit `47b3b3b`).
- **Trạng thái cache & cấu hình**: Cold cache (mặc định Lighthouse), Mobile preset (Moto G Power, Slow 4G throttling, CPU 4x slowdown) và Desktop preset (1350×940, broadband throttling, CPU 1x).
- **Dữ liệu thực địa (Field / CrUX INP)**: **`NOT AVAILABLE`** (website mới triển khai, chưa đủ lưu lượng CrUX). Sử dụng **Total Blocking Time (TBT)** và độ trễ tương tác lab để chẩn đoán.
- **Bằng chứng JSON**: `reports/phase9/lighthouse/summary.json`, `home-mobile.json`, `home-desktop.json`, `questions-*.json`, `practice-*.json`, `exam-random-*.json`, `statistics-*.json`, và `home-desktop-v1-after-cls-fix.json`.

## 2. Kết quả Lighthouse trực tiếp trên Vercel Production (`https://thi-b.vercel.app/`)

| Trang | Chế độ | Performance | Accessibility | Best Practices | SEO | FCP | LCP | CLS | TBT |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` (Trang chủ) | Desktop | **97** | **100** | **96** | **100** | 277 ms | 437 ms | **0,1069** ⚠️ | 0 ms |
| `/` (Trang chủ) | Mobile | **99** | **100** | **96** | **100** | 950 ms | 1.850 ms | 0,0000 | 8 ms |
| `/questions` | Desktop | **100** | **100** | **96** | **100** | 274 ms | 434 ms | 0,0000 | 0 ms |
| `/questions` | Mobile | **100** | **100** | **96** | **100** | 937 ms | 1.837 ms | 0,0000 | 15 ms |
| `/practice` | Desktop | **97** | **100** | **96** | **100** | 291 ms | 451 ms | 0,0000 | 0 ms |
| `/practice` | Mobile | **100** | **100** | **96** | **100** | 948 ms | 1.848 ms | 0,0000 | 6 ms |
| `/exam/random` | Desktop | **98** | **100** | **96** | **100** | 275 ms | 435 ms | 0,0921 | 0 ms |
| `/exam/random` | Mobile | **100** | **100** | **96** | **100** | 933 ms | 1.833 ms | 0,0000 | 0 ms |
| `/statistics` | Desktop | **100** | **100** | **96** | 63* | 273 ms | 433 ms | 0,0000 | 0 ms |
| `/statistics` | Mobile | **100** | **100** | **96** | 63* | 932 ms | 1.832 ms | 0,0000 | 30 ms |

\* Ghi chú SEO `/statistics`: `public/robots.txt` chủ động chặn crawl (`Disallow: /statistics`, `/history`, `/settings`, `/exam/session/`, `/exam/result/`) vì đây là các trang dữ liệu học tập cá nhân; cả 4 trang công khai (`/`, `/questions`, `/practice`, `/exam/random`) đều đạt **`SEO = 100/100`**.

### Đối chiếu với mục tiêu hiệu năng đề xuất

- **Performance ≥ 90**: Đạt trên **10/10** phép đo (`97–100`).
- **Accessibility ≥ 95**: Đạt **`100/100`** trên **10/10** phép đo.
- **Best Practices ≥ 95**: Đạt **`96/100`** trên **10/10** phép đo (Production) và **`100/100`** trên local loopback.
- **SEO ≥ 90 trên trang công khai**: Đạt **`100/100`** trên **8/8** phép đo trang công khai.
- **LCP ≤ 2,5 s**: Đạt (`433–451 ms` Desktop, `1.832–1.850 ms` Mobile Slow 4G).
- **TBT ≤ 200 ms**: Đạt (`0 ms` Desktop, `0–30 ms` Mobile Slow 4G).
- **CLS ≤ 0,1**: Đạt trên 9/10 phép đo; phát hiện đúng 1 điểm vượt nhẹ trên `/` Desktop (`0,1069`) → đã chẩn đoán và xử lý ở nhánh `release/phase-9`.

## 3. Chẩn đoán & Tối ưu Desktop CLS (Before vs After)

- **Nguyên nhân gốc (`BUG-P9-01`)**: Trên Desktop (`1350×940`), khi trang chuyển từ trạng thái skeleton ngắn sang nội dung đầy đủ cao hơn viewport (`1.418 px`), thanh cuộn dọc xuất hiện làm khung `div.work` thu hẹp ngang ~15 px, gây 2 dịch chuyển bố cục trên `div.stack` (`0,0534 × 2 = 0,1068`).
- **Giải pháp tối thiểu**: Thêm `html { scrollbar-gutter: stable; }` vào `frontend/src/styles/main.css` (không thay đổi Design System, không thêm dependency).
- **Kiểm chứng sau sửa (Linux build `v1.0.0`, `c6bb5c442d7748efdb0e`, Lighthouse Desktop local loopback)**: `reports/phase9/lighthouse/home-desktop-v1-after-cls-fix.json`.

| Hạng mục | Trước sửa (`0.1.0` trên Production) | Sau sửa (`1.0.0` trên `release/phase-9`) | Thay đổi |
| --- | ---: | ---: | --- |
| JS bundle chính (`index-*.js`) | 250,14 kB (gzip 79,83 kB) | 250,14 kB (gzip 79,83 kB) | 0 B |
| CSS bundle (`index-*.css`) | 21,34 kB (gzip 5,67 kB) | 21,37 kB (gzip 5,68 kB) | +29 B |
| Production `dist` (353 tệp) | 6.366.154 B | 6.366.183 B | +29 B |
| Desktop `/` CLS (Lighthouse) | **0,1069** | **0,0000** | **−100% (triệt tiêu hoàn toàn)** |
| Desktop `/` Performance / A11y / SEO | 97 / 100 / 100 | **98 / 100 / 100** | +1 điểm Performance |
| Desktop `/` TBT | 0 ms | 0 ms | 0 ms |
| LocalStorage `setItem` (500 bài, 3,76 MB) | 16,7 ms (Chrome) / 17,6 ms (Edge) | Giữ nguyên | Ổn định |
| LocalStorage `1.000` bài (7,42 MB) | `QuotaExceededError`, giữ nguyên bản lưu cũ | Giữ nguyên | Xử lý an toàn |
