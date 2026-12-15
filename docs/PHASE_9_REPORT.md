# Báo cáo Nghiệm thu Cuối cùng · Giai đoạn 9 (Production Verification & Release v1.0.0) · ThiB

## A. Executive Summary

- **Trạng thái Giai đoạn 9**: Hoàn tất toàn bộ kiểm chứng Production trên Vercel, kiểm thử E2E, Responsive 294 tổ hợp, Accessibility, Lighthouse Mobile/Desktop, PWA/Offline, Bảo mật, Toàn vẹn dữ liệu 6 lớp, sửa lỗi Desktop CLS, kiểm thử hồi quy `v1.0.0` và hoàn thiện bộ tài liệu phát hành.
- **Trạng thái Production hiện tại (`https://thi-b.vercel.app/`)**: Hoạt động ổn định (**PASS**), đang phục vụ commit `47b3b3b` (`appVersion: 0.1.0`, `build: 75b68043d1a8108a0799`), TLSv1.3, 14/14 route, 6/6 static missing trả 404, 350/350 tài nguyên khớp SHA-256, 0 lỗi console/network.
- **Nhánh phát hành chuẩn bị `v1.0.0`**: `release/phase-9` (đã tích hợp tối ưu Desktop CLS `0,1069 → 0,0000`, nâng `appVersion: 1.0.0`, thêm 5 Vitest nghiệm thu nâng tổng lên **113/113 PASS**, build Linux `c6bb5c442d7748efdb0e`, chưa merge vào `main` theo nguyên tắc chờ phê duyệt).
- **Khả năng phát hành `v1.0.0`**: **`CONDITIONAL GO`** — 54/54 tiêu chí kỹ thuật bắt buộc đều **PASS**; sẵn sàng merge `release/phase-9` vào `main`, triển khai `v1.0.0` và tạo GitHub Release ngay sau khi chủ dự án chấp nhận các giới hạn đã công bố (chưa kiểm thử trên Firefox/Safari/thiết bị vật lý/screen reader, chưa có INP thực địa, xác nhận bản quyền tài liệu nguồn PDF) và phê duyệt phát hành.

## B. Environment

| Thành phần | Giá trị thực tế |
| --- | --- |
| Hệ điều hành host | Microsoft Windows NT 10.0.26100.0 (`AMD64`) |
| Linux verification | Docker Desktop `29.6.2`, `node:24-bookworm-slim` (Debian 12, `x86_64`, `GLIBC 2.36`) & GitHub Actions `ubuntu-latest` |
| Node.js / npm | Windows: `v24.19.0` / `11.17.0` · Linux Docker: `v24.24.0` / `11.21.3` |
| Python | `3.13.12` (`.venv` & GitHub Actions) |
| Trình duyệt đã kiểm thử | Chrome `159.0.8154.58`, Microsoft Edge `159.0.4402.55` |
| Git branch / Commit kiểm thử | Production live: `main` (`47b3b3b24dbd46e0a588bb596c2a22e265f09599`) · Release candidate `v1.0.0`: `release/phase-9` |
| Production URL | `https://thi-b.vercel.app/` |
| Build Version | Production live: `75b68043d1a8108a0799` (`0.1.0`) · Linux RC `v1.0.0`: `c6bb5c442d7748efdb0e` (`1.0.0`) |

## C. Functional Verification

| Nhóm chức năng | Trạng thái | Bằng chứng | Ghi chú |
| --- | --- | --- | --- |
| Dashboard (7 lối tắt, đề xuất ôn, số liệu) | **PASS** | `prod-chrome.json`, `prod-edge.json` | Kiểm trực tiếp trên Vercel |
| Ngân hàng 600 câu (tìm dấu/không dấu/ID/ký tự đặc biệt, lọc, zoom, Escape, xem đáp án không đổi tiến độ) | **PASS** | `prod-chrome.json`, `prod-edge.json`, `bank.test.ts` | Giữ 7 cặp trùng chữ khác ảnh |
| Practice Engine (ảnh đôi, bookmark, xác nhận, chống chấm lặp, 2 đúng liên tiếp) | **PASS** | `practice.test.ts`, `practiceUi.test.tsx`, `prod-chrome.json` | Hoạt động cả online & offline |
| Exam Engine (ngẫu nhiên 50 câu 1.000 lượt, hạng B 30 câu 200 lượt, biên cấu hình, timer deadline, tự nộp, chấm điểm, làm lại) | **PASS** | `exam.test.ts`, `phase9Acceptance.test.ts`, `prod-chrome.json` | Khóa an toàn cấu hình 2027 (`pending`) |
| Lịch sử thi & xuất CSV | **PASS** | `phase7Analytics.test.ts`, `phase9Acceptance.test.ts`, `prod-chrome.json` | Đã kiểm chống CSV formula injection |
| Thống kê & Learning Analytics | **PASS** | `phase9Acceptance.test.ts` (đối chiếu tính tay độc lập), `prod-chrome.json` | Khớp từng chỉ số tổng & 6 chương |
| Cài đặt, Theme (Light/Dark/System), Reduced Motion, Backup/Restore JSON, Storage Stress (0–1.000 bài) | **PASS** | `phase7Backup.test.ts`, `prod-chrome.json`, `prod-edge.json` | 1.000 bài trả `QuotaExceededError` an toàn, giữ snapshot cũ |

## D. E2E Results

- **Production HTTP/Routing/Data script (`verify-production-http.mjs`)**: 14/14 routes PASS, 6/6 static 404 PASS, 350/350 assets PASS, 322/322 source byte-match PASS, `0` failed.
- **Production E2E Chrome 159 (`prod-chrome.json`)**: 8/8 giai đoạn PASS, `0` failed, `0` console errors, `0` network errors.
- **Production E2E Edge 159 (`prod-edge.json`)**: 6/6 giai đoạn PASS, `0` failed, `0` console errors, `0` network errors.
- **Browser coverage**: Chrome 159 & Edge 159 (`PASS`); Firefox, Safari/WebKit, thiết bị vật lý & screen reader (`NOT RUN`).
- **Responsive coverage**: **294 tổ hợp** (`14 route × 7 widths × 3 themes`) + Landscape `640×360` + Reflow `320×480 DPR 2` trên Production (`PASS`, 12 ảnh chụp tại `reports/phase9/screenshots/`). Chi tiết: [E2E_TEST_REPORT.md](E2E_TEST_REPORT.md), [BROWSER_COMPATIBILITY_REPORT.md](BROWSER_COMPATIBILITY_REPORT.md).

## E. PWA & Offline

- **Service Worker**: Đăng ký thành công trên HTTPS `https://thi-b.vercel.app/service-worker.js` (`Cache-Control: no-cache, must-revalidate`, MIME `application/javascript`).
- **Manifest & Installability**: Hợp lệ, `0` installability errors trên cả Chrome & Edge.
- **Offline (ngắt mạng cả Page & SW)**: 350/350 tài nguyên khớp SHA-256 trên `fetch()` & `Cache Storage`, 319/319 ảnh giải mã thành công, reload + đóng/mở lại trình duyệt giữ nguyên bài thi đang dở và deadline, nộp bài offline, xóa cache giữ nguyên LocalStorage.
- **Update (`0.1.0 → 1.0.0`)**: Kiểm chứng trên `75b68043d1a8108a0799 → c6bb5c442d7748efdb0e` (`update-0.1.0-to-1.0.0.json`) — trì hoãn khi thi & khi có 2 tab, dọn shell cũ, tái dùng bank cache `4834aab80b0712c6606e`, giữ nguyên 100% snapshot và mở kết quả offline trên `ThiB 1.0.0`. Chi tiết: [PWA_PRODUCTION_REPORT.md](PWA_PRODUCTION_REPORT.md).

## F. Performance

Đo bằng **Google Lighthouse** trực tiếp trên `https://thi-b.vercel.app/` (10 lượt: 5 trang × Mobile/Desktop) và kiểm chứng lại bản `v1.0.0` sau vá CLS:

- **Production `0.1.0`**: Performance `97–100`, Accessibility `100/100`, Best Practices `96/100`, SEO trang công khai `100/100`, LCP `433–451 ms` (Desktop) / `1.832–1.850 ms` (Mobile Slow 4G), TBT `0–30 ms`, INP thực địa `NOT AVAILABLE`.
- **Cải thiện Desktop CLS (`BUG-P9-01`)**: Desktop `/` CLS giảm từ **`0,1069`** (trên `0.1.0`) xuống **`0,0000`** (trên `1.0.0` local loopback: Performance `98`, A11y `100`, BP `100`, SEO `100`, TBT `0 ms`), kích thước `dist` tăng chỉ `+29 B` (`6.366.154 B → 6.366.183 B`). Chi tiết: [PRODUCTION_PERFORMANCE_REPORT.md](PRODUCTION_PERFORMANCE_REPORT.md).

## G. Security

- **`npm audit` (Windows & Linux Docker)**: **`0 vulnerabilities`** cho cả `--omit=dev` và toàn bộ cây phụ thuộc (`261` gói).
- **Security Headers trên Vercel**: `TLSv1.3`, HTTP `308` redirect HTTPS, `HSTS` (`max-age=63072000; includeSubDomains; preload`), `CSP` chặt chẽ (không `unsafe-eval`, không wildcard), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- **Application Security**: Đã xác minh chống XSS, prototype pollution/backup tampering, CSV formula injection, SW cache poisoning và 0 secret leakage. Chi tiết: [PRODUCTION_SECURITY_REPORT.md](PRODUCTION_SECURITY_REPORT.md).

## H. Data Integrity

- Giữ nguyên **600 câu hỏi, 600 đáp án, 60 câu điểm liệt, 319 ảnh, 6 chương (`180, 25, 58, 37, 185, 115`)**, 7 cặp câu trùng chữ khác ảnh, PDF nguồn SHA-256 `7A9505AC...4DAC9BB`.
- Khớp từng byte xuyên suốt **6 lớp**: Source → `public/` → Windows/Linux `dist` → Local Preview → **Vercel Production (`350/350` assets, `322/322` source match)** → **Offline Cache Storage (`319/319` decoded)**. Chi tiết: [DATA_INTEGRITY_REPORT.md](DATA_INTEGRITY_REPORT.md).

## I. Bugs Fixed

| Bug ID | Mức độ | Mô tả & Nguyên nhân gốc | File sửa | Regression Test & Kết quả |
| --- | --- | --- | --- | --- |
| `BUG-P9-01` | P2 | Lighthouse Desktop trên `/` ghi nhận `CLS = 0,1069` (vượt nhẹ ngưỡng `0,1`) do thanh cuộn dọc xuất hiện sau khi tải xong dữ liệu làm khung `div.work` thu hẹp ngang ~15 px | `frontend/src/styles/main.css` (`html { scrollbar-gutter: stable; }`) | Lighthouse Desktop trên build `v1.0.0` (`home-desktop-v1-after-cls-fix.json`): CLS giảm về **`0,0000`**, 113/113 Vitest PASS |

Không phát hiện bất kỳ lỗi P0 hoặc P1 nào trên Production.

## J. CI/CD & Deployment

- **GitHub Actions**: Run `49579173790` trên commit `47b3b3b` đạt **`success`** cả 2 job (`Python Data Validation & Unit Tests` + `Linux Clean Install, Audit & Production Build`).
- **Linux Clean Install (`v1.0.0`)**: Docker `node:24-bookworm-slim` đạt `exit 0` (`npm ci`, 261 gói, `113/113` Vitest, `0` vulnerabilities, build `c6bb5c442d7748efdb0e`).
- **Vercel Production**: Đang live ổn định tại `https://thi-b.vercel.app/`; hướng dẫn triển khai và rollback hoàn chỉnh tại [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) và [ROLLBACK_GUIDE.md](ROLLBACK_GUIDE.md).

## K. Files Changed (trên nhánh `release/phase-9`)

- **Chỉnh sửa mã nguồn & cấu hình phát hành**:
  - `frontend/src/styles/main.css`: thêm `html { scrollbar-gutter: stable; }` sửa `BUG-P9-01` (Desktop CLS).
  - `frontend/package.json` & `frontend/package-lock.json`: nâng phiên bản phát hành `0.1.0 → 1.0.0` (không đổi dependency).
  - `frontend/scripts/verify-linux-artifact.mjs`: hỗ trợ `THIB_EXPECTED_RELEASE` cho kiểm chứng nâng cấp `0.1.0 → 1.0.0`.
- **Tạo mới bộ kiểm thử & xác minh Production**:
  - `frontend/tests/phase9Acceptance.test.ts`: +5 Vitest (1.000 lượt đề 50 câu, 200 lượt hạng B, biên cấu hình, đối chiếu độc lập thống kê, CSV/backup security).
  - `frontend/scripts/verify-production-http.mjs` & `frontend/scripts/verify-production-e2e.mjs`: bộ script kiểm chứng Production Vercel toàn diện.
- **Tài liệu & Bằng chứng bàn giao Giai đoạn 9**:
  - Root: `CHANGELOG.md`, `RELEASE_NOTES.md`, cập nhật `README.md`.
  - `docs/`: `PHASE_9_REPORT.md`, `PRODUCTION_VERIFICATION.md`, `E2E_TEST_REPORT.md`, `REGRESSION_TEST_REPORT.md`, `FINAL_ACCEPTANCE_CHECKLIST.md`, `PRODUCTION_PERFORMANCE_REPORT.md`, `PRODUCTION_SECURITY_REPORT.md`, `PWA_PRODUCTION_REPORT.md`, `DATA_INTEGRITY_REPORT.md`, `BROWSER_COMPATIBILITY_REPORT.md`, `DEPLOYMENT_GUIDE.md`, `ROLLBACK_GUIDE.md`, `RELEASE_CHECKLIST.md`, `USER_GUIDE.md`, `MAINTENANCE_GUIDE.md`, cập nhật `TECHNICAL_DEBT.md`.
  - `reports/phase9/`: `ci/`, `e2e/`, `integrity/`, `lighthouse/`, `logs/`, `offline/`, `screenshots/`, `security/`.

## L. Regression Results

- **Trước sửa (`47b3b3b` / `0.1.0`)**: 108/108 Vitest, 12/12 Python Validation, 8/8 Python Unit Test, TS/ESLint/Prettier PASS, 0 CVE, build `75b68043d1a8108a0799` (353 tệp, 6.366.154 B).
- **Sau sửa (`release/phase-9` / `1.0.0`)**: **113/113 Vitest** (Windows & Linux), **12/12 Python Validation**, **8/8 Python Unit Test**, **TS/ESLint/Prettier PASS** (Windows & Linux), **0 CVE** (Windows & Linux), Linux build **`c6bb5c442d7748efdb0e`** (353 tệp, 6.366.183 B), SW Update `0.1.0 → 1.0.0` PASS. Chi tiết: [REGRESSION_TEST_REPORT.md](REGRESSION_TEST_REPORT.md).

## M. Technical Debt & Known Limitations

- **Release Blocker kỹ thuật**: **Không còn (0)**.
- **Hành động chờ chủ dự án**: Phê duyệt merge `release/phase-9 → main` để đưa `v1.0.0` + bản vá Desktop CLS lên Vercel Production, và xác nhận quyền sử dụng công khai bộ tài liệu PDF/600 câu hỏi nguồn.
- **Known Limitations**: Firefox, Safari/WebKit, thiết bị vật lý (Android/iOS) và screen reader (`NOT RUN`); INP thực địa (`NOT AVAILABLE`); dữ liệu lưu cục bộ trên trình duyệt không đồng bộ giữa thiết bị; cấu hình sát hạch `01/03/2027` tiếp tục khóa (`pending`); bỏ trống câu điểm liệt đạt ≥ 27 điểm giữ `needs_verification`.
- **Post-Release Enhancements**: Thẩm định mô tả ảnh tương đương cho screen reader, xem xét giảm `style-src 'unsafe-inline'` bằng CSS class/hash, dọn cảnh báo `"use client"` khi nâng toolchain. Chi tiết: [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).

## N. Release Decision

### Quyết định: **`CONDITIONAL GO`**

54/54 tiêu chí kỹ thuật bắt buộc (Data Integrity, Functional, PWA, Quality, Security, Deployment) đều đạt **PASS** với bằng chứng thực tế. Dự án đủ điều kiện phát hành chính thức **`v1.0.0`** ngay khi chủ dự án:
1. Chấp nhận các giới hạn không nghiêm trọng đã công bố minh bạch (chưa kiểm thử trên Firefox/Safari/thiết bị vật lý/screen reader và chưa có INP thực địa),
2. Xác nhận quyền phân phối công khai đối với tài liệu PDF nguồn và bộ 600 câu hỏi, và
3. Phê duyệt việc merge nhánh `release/phase-9` vào `main`, triển khai Production `v1.0.0` và tạo GitHub Release `v1.0.0`.

## O. Next Actions

1. **Đã hoàn thành**: Toàn bộ kiểm chứng Production, E2E, Responsive 294 tổ hợp, Accessibility, Lighthouse, Bảo mật, Data Integrity, vá Desktop CLS, nâng `v1.0.0`, kiểm thử hồi quy Windows/Linux/Python và hoàn thiện toàn bộ tài liệu bàn giao trên nhánh `release/phase-9`.
2. **Việc chủ dự án cần thực hiện nếu phê duyệt phát hành `v1.0.0`**:
   - Rà soát [FINAL_ACCEPTANCE_CHECKLIST.md](FINAL_ACCEPTANCE_CHECKLIST.md) và [RELEASE_NOTES.md](../RELEASE_NOTES.md).
   - Commit & đẩy nhánh `release/phase-9`, mở Pull Request vào `main`, chờ GitHub Actions xanh rồi merge:
     ```bash
     git add -A
     git commit -m "release: prepare ThiB v1.0.0 with Phase 9 verification and Desktop CLS fix"
     git push -u origin release/phase-9
     ```
   - Sau khi merge `main` và Vercel deploy xong `v1.0.0`, kiểm tra lại Production:
     ```powershell
     Set-Location D:\ThiB\frontend
     node scripts/verify-production-http.mjs
     ```
   - Xác nhận `offline-manifest.json` hiển thị `"appVersion": "1.0.0"` và `build: "c6bb5c442d7748efdb0e"`, sau đó gắn tag và phát hành GitHub Release:
     ```bash
     git checkout main && git pull origin main
     git tag -a v1.0.0 -m "ThiB v1.0.0"
     git push origin v1.0.0
     ```
     Tạo GitHub Release cho tag `v1.0.0` sử dụng nội dung từ `RELEASE_NOTES.md`.
