# Báo cáo Phát hành Chính thức · ThiB v1.0.0

## 1. Thông tin Phát hành

| Hạng mục | Giá trị thực tế |
| --- | --- |
| **Release Version** | **`v1.0.0`** (Stable / Latest) |
| **Release Date** | `2026-12-15` (UTC+7) |
| **Release Commit SHA** | `4848dc0749a52a92d10ddddf9e6cc14cd8531c77` (merge từ `release/phase-9` `5ae7e5b1dc262aef421cab958d921cf21b24d8b5`) |
| **Annotated Tag** | `v1.0.0` → `4848dc0749a52a92d10ddddf9e6cc14cd8531c77` |
| **Pull Request URL** | [https://github.com/RemmZzz/ThiB/pull/1](https://github.com/RemmZzz/ThiB/pull/1) |
| **GitHub Actions (PR #1)** | [https://github.com/RemmZzz/ThiB/actions/runs/49588862413](https://github.com/RemmZzz/ThiB/actions/runs/49588862413) (`success`) |
| **GitHub Actions (Main Push)** | [https://github.com/RemmZzz/ThiB/actions/runs/49589096838](https://github.com/RemmZzz/ThiB/actions/runs/49589096838) (`success`) |
| **GitHub Release URL** | [https://github.com/RemmZzz/ThiB/releases/tag/v1.0.0](https://github.com/RemmZzz/ThiB/releases/tag/v1.0.0) (Release ID `483536837`) |
| **Vercel Deployment URL** | [https://vercel.com/minh-buis-projects-14647b99/thi-b/GLVUU57VtfxvMBKN8TejMnAebydj](https://vercel.com/minh-buis-projects-14647b99/thi-b/GLVUU57VtfxvMBKN8TejMnAebydj) (`success`) |
| **Production URL** | [https://thi-b.vercel.app/](https://thi-b.vercel.app/) |
| **Production Build Hash** | `c6bb5c442d7748efdb0e` (`appVersion: 1.0.0`, `27` shell + `323` data = `350` tài nguyên) — khớp bit-for-bit với Docker Linux build cục bộ |
| **Bank Version** | `2025:a93836648aa2f047f386d09050bfe3f9590c9db852c253c3c919984c0e0037f6` (`bankCacheVersion: 4834aab80b0712c6606e`) |
| **Release Decision** | **`GO – RELEASED v1.0.0 (STABLE)`** |

## 2. Kết quả Kiểm thử trước & sau Phát hành (Test Results)

| Loại kiểm thử | Phạm vi / Môi trường | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| TypeScript Strict (`tsc --noEmit`) | Windows, Docker Linux & GitHub Actions | **PASS** (exit 0) | Run `49589096838` |
| ESLint (`eslint .`) | Windows, Docker Linux & GitHub Actions | **PASS** (exit 0) | Run `49589096838` |
| Prettier (`prettier --check .`) | Windows, Docker Linux & GitHub Actions | **PASS** (exit 0) | Run `49589096838` |
| Vitest (`vitest run`) | 15 file, **113/113 tests** (105 baseline + 3 Phase 8.1 + 5 Phase 9 gồm 1.000 lượt đề 50 câu & 200 lượt hạng B) | **PASS** (113/113) | Windows, Docker Linux & GitHub Actions |
| Python Data Validation | `scripts/validate.py` (`12/12` checks) | **PASS** (12/12) | Windows & GitHub Actions |
| Python Unit Tests | `tests/test_questions.py` (`8/8` tests) | **PASS** (8/8) | Windows & GitHub Actions |
| Dependency Security (`npm audit`) | `--omit=dev` và toàn bộ 261 gói (Windows, Linux Docker & CI) | **PASS** (`0 vulnerabilities`) | Run `49589096838` |
| Production HTTP, TLS, Routing & Headers (`v1.0.0`) | Trực tiếp `https://thi-b.vercel.app/` (`verify-production-http.mjs`) | **PASS** (`14/14` routes 200 HTML, `6/6` static missing 404, TLSv1.3, HTTP 308 → HTTPS, HSTS, CSP, nosniff, Cache-Control) | `reports/phase9/integrity/production-http-and-data.json`, `reports/phase9/security/production-headers.json` |
| Post-deploy Production E2E (`v1.0.0`, Chrome `159.0.8154.58`) | Dashboard, Ngân hàng 600 câu, Practice, Exam 50 câu & Hạng B 30 câu, Timer, Submit, Result, History, Statistics, Settings, Backup/Restore, Storage Stress (0–1.000 bài), PWA & Offline | **PASS** (`0` console errors, `0` network errors) | `reports/phase9/e2e/prod-chrome-v1.json` |
| Post-deploy Production E2E (`v1.0.0`, Edge `159.0.4402.55`) | Toàn bộ luồng chức năng chính, Storage Stress, PWA & Offline | **PASS** (`0` console errors, `0` network errors) | `reports/phase9/e2e/prod-edge-v1.json` |
| Responsive & Accessibility trên Production | 294 tổ hợp (`14 route × 7 widths × 3 themes`), Landscape `640×360`, Reflow `320×480 DPR 2`, AX Tree, Contrast Light/Dark, Touch ≥ 44px | **PASS** | `reports/phase9/e2e/prod-chrome.json` |
| Lighthouse Desktop trên Live Production `v1.0.0` | `https://thi-b.vercel.app/` (`home-desktop-prod-v1.0.0.json`) | Performance **97**, Accessibility **100**, Best Practices **96**, SEO **100**, FCP `275 ms`, LCP `435 ms`, TBT `0 ms`, CLS `0,107`* | `reports/phase9/lighthouse/home-desktop-prod-v1.0.0.json` |

\* Ghi chú kỹ thuật minh bạch: Trên local loopback không trễ mạng, `html { scrollbar-gutter: stable; }` đã đưa Desktop CLS về `0,0000` (`home-desktop-v1-after-cls-fix.json`); trên mạng CDN thật, quá trình chuyển từ `<Skeleton>` ngắn sang `DashboardPage` sau độ trễ mạng vẫn tạo CLS lab ~`0,107` trên Desktop (Mobile CLS đạt `0,0000` trên mọi trang). Ghi nhận vào danh mục cải thiện sau phát hành (`v1.0.1`: cố định `min-height` cho trạng thái skeleton).

## 3. Toàn vẹn Dữ liệu (Data Integrity)

- **600/600** câu hỏi, **600/600** đáp án, **60/60** câu điểm liệt, **319/319** ảnh minh họa, **6/6** chương (`180, 25, 58, 37, 185, 115`), giữ đủ 7 cặp câu trùng chữ khác ảnh.
- PDF nguồn giữ nguyên SHA-256 `7A9505AC9110A316160B403BFE06C119C810724A2834794926DF170524DAC9BB`.
- Khớp từng byte xuyên suốt **6 lớp**: Source (`data/`, `assets/`) → `frontend/public/` → Linux `dist/` → Local Preview → **Vercel Production `v1.0.0` (`350/350` tài nguyên khớp SHA-256, `322/322` khớp nguồn, `0` failures)** → **Offline Cache Storage (`319/319` ảnh giải mã thành công trên cả Chrome 159 & Edge 159)**.

## 4. Xác minh PWA, Service Worker và Nâng cấp `0.1.0 → 1.0.0`

- **Service Worker trên Production `v1.0.0`**: Đăng ký `https://thi-b.vercel.app/service-worker.js` thành công (`application/javascript`, `no-cache, must-revalidate`), nhúng đúng `build: c6bb5c442d7748efdb0e`.
- **Manifest & Installability**: `Page.getAppManifest` không có lỗi critical; `Page.getInstallabilityErrors === []`.
- **Offline trên Production `v1.0.0`**: Tải trọn 350 tài nguyên, ngắt mạng cả Page + SW → 350/350 SHA-256 khớp, 319/319 ảnh decode, reload + đóng/mở lại trình duyệt giữ bài thi đang làm và deadline, nộp bài offline, xóa cache giữ nguyên LocalStorage.
- **Nâng cấp `0.1.0` (`75b68043d1a8108a0799`) → `1.0.0` (`c6bb5c442d7748efdb0e`)**: Đã xác minh (`reports/phase9/offline/update-0.1.0-to-1.0.0.json`) — trì hoãn khi đang thi & khi còn 2 tab, bảo toàn 100% snapshot, dọn shell cũ, tái sử dụng bank cache `4834aab80b0712c6606e`, mở kết quả thi offline trên `ThiB 1.0.0`.

## 5. Giới hạn đã biết (Known Limitations)

- Dữ liệu học tập lưu cục bộ theo trình duyệt và origin (`LocalStorage`), không tự đồng bộ giữa các thiết bị; khuyến nghị xuất sao lưu JSON định kỳ.
- Hạn mức `LocalStorage` và `Cache Storage` (storage eviction) phụ thuộc trình duyệt/hệ điều hành; vượt quota được xử lý an toàn giữ nguyên snapshot cũ.
- Trình duyệt **Firefox**, **Safari/WebKit**, **thiết bị di động vật lý (Android/iOS)** và **trình đọc màn hình (NVDA/VoiceOver/TalkBack)** chưa kiểm thử trực tiếp trong môi trường Windows hiện tại; dữ liệu **INP thực địa (CrUX)** chưa khả dụng.
- Cấu hình sát hạch hạng B dự kiến từ `01/03/2027` tiếp tục khóa (`pending`) chờ văn bản hướng dẫn chính thức về ngân hàng và phân bổ đề; tình huống bỏ trống câu điểm liệt khi đạt ≥ 27/30 điểm giữ trạng thái `needs_verification`.
- Một số ảnh biển báo/sa hình dùng `alt` định danh nguồn để tránh suy diễn hoặc tiết lộ đáp án.
- Desktop `/` Lighthouse lab CLS trên mạng CDN đạt `0,107` (Mobile đạt `0,000`), dự kiến tinh chỉnh `min-height` cho `<Skeleton>` ở bản vá nhỏ sau phát hành.

## 6. Kết luận Phát hành

Toàn bộ quy trình **Final Release ThiB v1.0.0** đã hoàn tất đúng trình tự: kiểm thử lần cuối PASS, PR #1 xanh CI, merge `main` xanh CI, Vercel Production tự động triển khai `v1.0.0` thành công, Post-deployment Verification PASS 100% trên cả Chrome & Edge, gắn tag `v1.0.0` và phát hành ổn định trên GitHub Releases.
