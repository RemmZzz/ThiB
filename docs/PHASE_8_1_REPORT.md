# Báo cáo Nghiệm thu Giai đoạn 8.1: Pre-deployment Verification & Production Release Readiness · ThiB

## A. Tổng quan điều hành

Giai đoạn 8.1 đã trực tiếp thực hiện và nghiệm thu toàn bộ các hạng mục kiểm chứng trước triển khai trên workspace `D:\ThiB` mà không thay đổi kiến trúc Frontend-only, giao diện hay dữ liệu nguồn bộ 600 câu 2025, và không thực hiện deploy thật lên Vercel hay push GitHub:

- **Chẩn đoán và giải tỏa hoàn toàn lỗi `npm registry EACCES`**: Chứng minh bằng bằng chứng DNS, TCP 443, TLSv1.3, `curl`, Node.js `https`, `npm ping`, `npm view`, `npm ci` và `npm audit` rằng lỗi `EACCES` ở Giai đoạn 4–8 hoàn toàn là **`SANDBOX_NETWORK_RESTRICTION`** (môi trường Codex sandbox cô lập mạng), không phải lỗi mạng Windows hay cấu hình dự án.
- **Khắc phục triệt để `package-lock.json` thiếu native optional dependencies**: Tái tạo lockfile đa nền tảng sạch (bổ sung đủ 25 gói native/optional gồm `@rolldown/binding-linux-x64-gnu`, `@rolldown/binding-linux-arm64-gnu`, `lightningcss-linux-x64-gnu`, `lightningcss-linux-arm64-gnu`, `fsevents`), chứng minh `npm ci --include=dev --include=optional` PASS trên cả **Linux glibc sạch** lẫn **Windows sạch**.
- **Hoàn thành Kiểm toán & Xử lý Bảo mật Dependency (`npm audit`)**: Production dependencies sạch `0 vulnerabilities` ngay từ đầu; 9 advisory thuộc `devDependencies` (1 Critical `cross-spawn`, 1 High `ws`, 7 Moderate `minimatch`/`@typescript-eslint/*`) đã được vá tối thiểu (không dùng `--force`, không đổi production dependency) về **`0 vulnerabilities`** trên cả Windows lẫn Linux.
- **Xác minh Linux Clean Install, Production Build và Khả năng tái tạo (Reproducibility)**: Thực hiện 2 lần build độc lập (`--no-cache`) trong Docker Linux glibc (`node:24-bookworm-slim`, `Node v24.24.0`, `GLIBC 2.36`) — cả 2 lần build Linux và bản build Windows đều tạo ra **353 tệp, 6.366.154 byte, build hash `75b68043d1a8108a0799` khớp từng byte (`0/353` sai khác)**.
- **Xác minh Service Worker, PWA, Offline, Two-Build Update và Data Integrity 6 lớp trên chính Linux Production Artifact**: Chạy trực tiếp trên Linux Build A (`75b68043d1a8108a0799`) và Linux Build B (`aa7da101bddbd3a2bb6d`) bằng cả **Chrome 159** và **Edge 159** — PASS 100%, `0` lỗi console/network.
- **Quyết định cuối cùng**: **`GO – READY FOR PHASE 9 PREVIEW`** (đủ điều kiện chuyển sang Giai đoạn 9 để khởi tạo Git, triển khai Preview và nghiệm thu thực tế trên Vercel; chưa đồng nghĩa phát hành công khai trước khi hoàn tất kiểm chứng trên hosting thật).

## B. Xác minh Baseline Giai đoạn 8

| Hạng mục | Baseline Giai đoạn 8 | Xác minh đầu Giai đoạn 8.1 | Kết quả |
| --- | --- | --- | --- |
| Vitest | 105/105 PASS | 13 file, 105/105 PASS | PASS |
| Python Validation | 12/12 PASS | 12/12 PASS (600 câu, 600 đáp án, 60 điểm liệt, 319 ảnh, 6 chương) | PASS |
| Python Unit Test | 8/8 PASS | 8/8 PASS (`0.275s`) | PASS |
| TypeScript Strict / ESLint / Prettier | PASS / PASS / PASS | PASS / PASS / PASS | PASS |
| Windows Production Build | 6.366.154 B | 353 tệp, 6.366.154 B (`--outDir` sạch) | PASS |
| SHA-256 `package-lock.json` | `5E20AA84...2C868B5` | Khớp 100% | PASS |
| SHA-256 PDF nguồn | `7A9505AC...4DAC9BB` | Khớp 100% | PASS |

Chi tiết: [PRE_DEPLOYMENT_AUDIT.md](PRE_DEPLOYMENT_AUDIT.md).

## C. Environment Verification

| Thành phần | Windows | Linux (Docker Verification) | Ghi chú |
| --- | --- | --- | --- |
| OS / Arch | Windows NT 10.0.26100.0 (`AMD64`) | Debian 12 `bookworm` (`x86_64`, `GLIBC 2.36`) | Docker Desktop `29.6.2` Linux Engine |
| Node.js | `v24.19.0` | `v24.24.0` | Thỏa `engines.node` (`>=24.0.0`) |
| npm | `11.17.0` | `11.21.3` | `lockfileVersion: 3` |
| Python | `3.13.12` (`.venv`) | Không yêu cầu cho frontend build | Chỉ cần cho kiểm tra dữ liệu nguồn |
| Trình duyệt | Chrome `159.0.8154.58`, Edge `159.0.4402.55` | Kiểm thử artifact Linux qua HTTP loopback | Firefox & Safari chưa có trên host |
| Git | `2.45.1.windows.1` | — | Workspace chưa `git init` (ghi nhận cho Phase 9) |
| Vercel CLI | Chưa cài (`NOT_FOUND`) | Không dùng deploy trong 8.1 | Kiểm tra cấu hình bằng unit test + HTTP emulation |

## D. npm Registry Diagnostics

| Kiểm tra | Kết quả | Nguyên nhân | Giải pháp | Trạng thái |
| --- | --- | --- | --- | --- |
| DNS (`Resolve-DnsName registry.npmjs.org`) | 12 AAAA + 12 A records | Mạng Windows thông suốt | Không cần sửa | PASS |
| TCP 443 (`Test-NetConnection`) | `TcpTestSucceeded: True` | Kết nối 443 mở bình thường | Không cần sửa | PASS |
| `curl.exe -sI https://registry.npmjs.org/` | `HTTP/1.1 200 OK` | Cloudflare CDN hoạt động | Không cần sửa | PASS |
| Node.js `https.get('/-/ping')` | `TLSv1.3`, `HTTP 200`, `{}` | Chứng chỉ & TLS hợp lệ | Không tắt SSL | PASS |
| `npm ping` & `npm view vite version` | `PONG 340ms`, `8.4.4` | npm config sạch (`strict-ssl=true`, không proxy) | Không sửa config hệ thống | PASS |
| Nguyên nhân `EACCES` ở Giai đoạn 4–8 | Đã chứng minh: **`SANDBOX_NETWORK_RESTRICTION`** | ACL cho thấy phiên trước chạy dưới `CodexSandboxOffline` cô lập mạng | Chạy trong Windows host / Docker Linux được phép mạng | **RESOLVED** |

Chi tiết: [NPM_REGISTRY_DIAGNOSTICS.md](NPM_REGISTRY_DIAGNOSTICS.md).

## E. Dependency Audit

- **Dependency tree**: 19 gói trực tiếp (5 `dependencies` runtime giữ nguyên 100%, 14 `devDependencies`); 261 gói cài đặt trên cả Windows sạch và Linux sạch; `npm ls --depth=0` và `npm ls --all` đều exit `0`.
- **Native & Optional dependencies**: Lockfile cũ thiếu 25 gói tùy chọn đa nền tảng (14 `@rolldown/binding-*@1.2.15`, 10 `lightningcss-*@1.33.0`, 1 `fsevents@2.3.3`). Đã bổ sung đầy đủ metadata, `resolved` (chỉ `https://registry.npmjs.org/`, không credentials) và `integrity` SHA-512.
- **Thay đổi phiên bản package** (tối thiểu, chỉ thuộc `devDependencies`, 0 thay đổi runtime):
  - Direct devDependency (1 gói): `typescript-eslint`: `8.72.0` → `8.73.0` (kéo theo nhóm `@typescript-eslint/*: 8.72.0 → 8.73.0`, `minimatch: 10.2.6 → 11.0.13`, `brace-expansion: 5.0.12 → 5.1.4`, `ignore: 7.0.14 → 7.0.18`).
  - Transitive devDependencies (2 gói vá lỗ hổng): `cross-spawn`: `7.0.6` → `7.1.2`, `ws`: `8.22.2` → `8.23.2`.
- **Lockfile SHA-256**:
  - Trước: `5E20AA847BB688108BDFB9C102172D2A84C7D0F1E119C8067BA256F652C868B5`
  - Sau: `37FD812D3BF3602B7C257ECE5D8AAB470FB973ADC17583DA9A339CB883040D84`

Chi tiết: [DEPENDENCY_COMPATIBILITY.md](DEPENDENCY_COMPATIBILITY.md).

## F. Linux Clean Install

- **Phương án**: Docker Linux Container (ưu tiên số 1), không privileged, không mount `node_modules`/`dist`/cache Windows.
- **Image / OS / Arch**: `node:24-bookworm-slim` (Debian 12 glibc `2.36`, `x86_64`), Node `v24.24.0`, npm `11.21.3`.
- **Lệnh thực tế**: `npm ci --include=dev --include=optional --no-audit --no-fund && npm ls --depth=0`.
- **Kết quả Trước sửa**: Exit code `1` (`EUSAGE`, thiếu 25 gói native/optional).
- **Kết quả Sau sửa**: Exit code `0` (`added 261 packages in 7–8s`) trong 3 lần build độc lập (`linux-build-1.log`, `linux-build-2.log`, `linux-build-final.log`).
- **Xác minh Native Linux**: `LINUX_NATIVE_OK linux x64 function function` (`@rolldown/binding-linux-x64-gnu` và `lightningcss-linux-x64-gnu` tải thành công).

## G. Linux Production Build

- **Build command**: `npm run build` (`sync:data` → `tsc --noEmit` → `vite build` → `node scripts/build-offline.mjs`).
- **Build duration**: `vite build` `327–424 ms`; toàn bộ Docker clean install + test + build `35–41 s`.
- **Output size & Asset count**: **353 tệp**, tổng dung lượng file **6.366.154 byte** (27 shell + 323 dữ liệu trong precache manifest + `service-worker.js` + `offline-manifest.json` + `robots.txt`).
- **Build warnings**: 2 cảnh báo `[MODULE_LEVEL_DIRECTIVE]` về `"use client"` trong `lucide-react` từ Rolldown (giống hệt Windows, không ảnh hưởng SPA).
- **Reproducibility**: 2 lần Linux clean build độc lập (`--no-cache`) khớp nhau **353/353 tệp (0 sai khác)** và khớp **353/353 tệp** với Windows build (`build: 75b68043d1a8108a0799`).
- **Lỗi cấu hình đã sửa**: Gỡ `ENV NODE_ENV=development` khỏi bản nháp `Dockerfile.verify` để tránh Vite đóng gói nhánh dev (446 kB → trở về chuẩn production 250,14 kB); sửa 2 lỗi ESLint global comment trong script kiểm chứng mới `verify-linux-artifact.mjs`.

Chi tiết: [LINUX_BUILD_VERIFICATION.md](LINUX_BUILD_VERIFICATION.md).

## H. Security Audit

| Severity | Phát hiện (Trước) | Đã xử lý | Còn lại (Sau) |
| --- | ---: | ---: | ---: |
| Critical | 1 (`cross-spawn` dev/lint) | 1 | **0** |
| High | 1 (`ws` dev/test) | 1 | **0** |
| Moderate | 7 (`minimatch` + chuỗi `@typescript-eslint/*` dev/lint) | 7 | **0** |
| Low | 0 | 0 | **0** |
| **Production (`--omit=dev`)** | **0** | **0** | **0** |

Bằng chứng JSON UTF-8: `reports/phase8_1/npm-audit-before-all.json`, `npm-audit-before-prod.json`, `npm-audit-after-all.json`, `npm-audit-after-prod.json`, và kiểm tra trực tiếp trong Linux container (`LINUX_FINAL_AUDIT_EXIT=0`). Chi tiết: [DEPENDENCY_SECURITY_AUDIT.md](DEPENDENCY_SECURITY_AUDIT.md) và [SECURITY_REPORT.md](SECURITY_REPORT.md).

## I. PWA & Service Worker (trên Linux Production Artifact)

Kiểm chứng trực tiếp trên **Linux Build A (`75b68043d1a8108a0799`)** và **Linux Build B (`aa7da101bddbd3a2bb6d`)** bằng cả **Chrome 159** và **Edge 159**:

- **Registration & Scope**: Đăng ký `/service-worker.js` scope `/`, MIME `text/javascript`, không bị SPA rewrite, 0 lỗi CSP.
- **Manifest & Installability**: `Page.getAppManifest` không có lỗi critical; `Page.getInstallabilityErrors` = `[]`.
- **Precache Manifest**: 27 shell + 323 data = 350 tài nguyên tự sinh từ Linux build, không trùng, không thiếu.
- **Cache Version & Integrity**: Tách `shell:1:<build>` và `bank:1:4834aab80b0712c6606e`; 350/350 tài nguyên khớp SHA-256 trên cả offline `fetch()` và `Cache Storage`, giải mã đủ 319/319 ảnh.
- **Application Update (Linux A → Linux B)**: Trì hoãn khi đang thi, trì hoãn khi còn 2 tab, không mất lựa chọn/deadline, cập nhật thành công khi an toàn (`0.1.0-linux-update`), xóa shell cũ `75b68043d1a8108a0799`, tái dùng bank cache `4834aab80b0712c6606e`, mở được kết quả thi offline trên Linux Build B.

Chi tiết: [PWA_RELEASE_VERIFICATION.md](PWA_RELEASE_VERIFICATION.md).

## J. Offline Verification (trên Linux Build A)

| Chức năng | Kết quả (Chrome 159 & Edge 159) | Bằng chứng |
| --- | --- | --- |
| Tải gói offline & kiểm tra sẵn sàng | PASS | `linux-artifact-chrome.json`, `linux-artifact-edge.json` |
| Reload trang & điều hướng khi ngắt mạng | PASS | Mở `/settings`, `/`, `/questions` khi proxy ngắt upstream + CDP offline |
| Toàn bộ 350 tài nguyên & 319 ảnh giải mã | PASS | 350/350 SHA-256 khớp, 319/319 `Image.decode()` đạt `naturalWidth > 0` |
| Practice offline (ảnh đôi câu 362 + tiến độ) | PASS | Hiển thị đủ 2 ảnh, xác nhận đáp án, lưu `correctCount = 1` |
| Exam 50 câu offline (reload giữ deadline + nộp bài) | PASS | 50 câu duy nhất, giữ `expiresAt` và đáp án qua reload, chấm điểm đúng |
| History & Statistics offline | PASS | Hiển thị lịch sử và biểu đồ xu hướng kết quả thi |
| Backup Export JSON → Restore → Reload offline | PASS | Snapshot khớp 100% sau khôi phục và tải lại |
| Đóng hẳn trình duyệt & mở lại khi offline | PASS | Phiên thi đang làm, lựa chọn và deadline bảo toàn nguyên vẹn |

## K. Data Integrity

| Thành phần | Source | Windows Build | Linux Build | Offline Cache (Chrome & Edge) |
| --- | --- | --- | --- | --- |
| 600 câu hỏi (`questions.json`, 457.837 B) | SHA-256 `04ae41aa...` | Khớp từng byte | Khớp từng byte | Khớp từng byte |
| 6 chương (`categories.json`, 923 B) | SHA-256 `d5655aa8...` | Khớp từng byte | Khớp từng byte | Khớp từng byte |
| 60 câu điểm liệt (`critical_questions.json`, 934 B) | SHA-256 `8ee1a224...` | Khớp từng byte | Khớp từng byte | Khớp từng byte |
| 319 hình ảnh (5.178.095 B) | 319/319 khớp tên hoa/thường | Khớp 319/319 | Khớp 319/319 | Khớp 319/319 + decode 319/319 |
| 600 đáp án & 7 cặp trùng chữ khác ảnh | Python Validation 12/12 PASS | Vitest `bank.test.ts` PASS | Vitest Linux PASS | Hoạt động đúng |

Chi tiết: [RELEASE_DATA_INTEGRITY.md](RELEASE_DATA_INTEGRITY.md).

## L. Vercel Readiness

- **Root Directory**: `frontend` (bật **Include source files outside of the Root Directory** để `sync:data` đọc `../data`, `../assets/questions`, `../reports/extraction_report.json`).
- **Install Command**: `npm ci --include=dev --include=optional`.
- **Build Command**: `npm run build` · **Output Directory**: `dist` · **Node.js Version**: `24.x`.
- **SPA Routing**: 14/14 route trả `200 text/html`; 6/6 static asset thiếu trả `404 text/plain` (kiểm tra bằng unit test `releaseReadiness.test.ts` + HTTP emulation trên Linux artifact).
- **Cache Headers & Security Headers**: Đạt toàn bộ tiêu chuẩn revalidate/immutable và CSP không phá vỡ tính năng.
- **Cần kiểm chứng trên Vercel thật ở Giai đoạn 9**: Edge routing/404 thực tế, HTTPS/CDN headers thực tế, PWA install & update trên hosting thật, Firefox/Safari/thiết bị vật lý/screen reader/Lighthouse & INP.

Chi tiết: [VERCEL_READINESS.md](VERCEL_READINESS.md).

## M. CI Pipeline

- **Workflow**: `.github/workflows/verify.yml` (trigger: `push` vào `main`, `pull_request`, `workflow_dispatch`; runner: `ubuntu-latest`).
- **Các job**:
  1. `verify-data`: Python 3.13 chạy `scripts.validate.validate(Path('.'))` và `unittest discover -s tests -v`.
  2. `verify-frontend-linux`: Node 24 chạy `npm ci --include=dev --include=optional`, kiểm tra native modules Linux, `npm audit`, `typecheck`, `lint`, `format:check`, `test:run`, `build` và xác minh artifact `dist/offline-manifest.json`.
- **Trạng thái chạy thực tế**: Chưa chạy từ xa trên GitHub Actions vì repository chưa khởi tạo Git / chưa có GitHub remote (không tự tạo repo hay push). Toàn bộ các bước của job `verify-frontend-linux` đã chạy PASS tương đương trong Docker Linux `node:24-bookworm-slim` cục bộ.

## N. Regression Testing (cuối Giai đoạn 8.1)

| Loại kiểm thử | Tổng số | Đạt | Thất bại | Trạng thái |
| --- | ---: | ---: | ---: | --- |
| Vitest (Windows) | 108 | 108 | 0 | PASS (105 baseline + 3 release readiness) |
| Vitest (Linux Docker) | 108 | 108 | 0 | PASS |
| Python Validation | 12 | 12 | 0 | PASS |
| Python Unit Test | 8 | 8 | 0 | PASS |
| TypeScript Strict (Windows & Linux) | 2 | 2 | 0 | PASS |
| ESLint (Windows & Linux) | 2 | 2 | 0 | PASS |
| Prettier Check (Windows & Linux) | 2 | 2 | 0 | PASS |
| Clean `npm ci` (Windows sạch & Linux Docker) | 4 | 4 | 0 | PASS |
| Production Build (Windows sạch & Linux Docker) | 4 | 4 | 0 | PASS (khớp 353/353 byte) |
| `npm audit` (Windows & Linux, Prod & All) | 4 | 4 | 0 | PASS (0 vulnerabilities) |
| Linux Artifact PWA / Offline / Update / Vercel HTTP (Chrome & Edge) | 2 | 2 | 0 | PASS (`browserErrors: []`) |

## O. Technical Debt

- **Đã giải quyết**: `npm registry EACCES` (sandbox), lockfile thiếu 25 native optional packages, Linux clean install/build, `npm audit` (9 → 0 lỗ hổng).
- **Đã giảm thiểu**: Tạo CI workflow `.github/workflows/verify.yml` và `frontend/Dockerfile.verify`.
- **Còn mở cho Giai đoạn 9**: Khởi tạo Git repository & remote; kiểm chứng Vercel runtime thực tế (HTTPS/CDN/headers/404); Firefox, Safari/WebKit, thiết bị vật lý, screen reader, Lighthouse và INP.
- **Hoãn có lý do / Giới hạn phạm vi**: Quy tắc sát hạch 01/03/2027 (`pending`), bỏ trống điểm liệt (`needs_verification`), mô tả ảnh thẩm định, giới hạn LocalStorage/Web Locks/đồng hồ frontend-only, cảnh báo `"use client"` của `lucide-react`.

Chi tiết: [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).

## P. Danh sách tệp thay đổi

| Tệp | Tạo mới / Cập nhật | Lý do |
| --- | --- | --- |
| `frontend/package.json` | Cập nhật | Nâng tối thiểu 1 minor devDep `typescript-eslint: 8.72.0 → 8.73.0` để vá Moderate `minimatch` |
| `frontend/package-lock.json` | Cập nhật | Bổ sung đủ 25 native optional packages đa nền tảng + vá `cross-spawn@7.1.2`, `ws@8.23.2`, `minimatch@11.0.13` |
| `frontend/Dockerfile.verify` | Tạo mới | Môi trường Docker Linux glibc (`node:24-bookworm-slim`) kiểm chứng clean install, native binary, test & build |
| `.dockerignore` | Tạo mới | Cô lập build context sạch (loại bỏ `node_modules`, `dist`, `.venv`, `.env*`, PDF, `public/data`, `public/assets`) |
| `.github/workflows/verify.yml` | Tạo mới | Pipeline CI Linux tự động kiểm tra Python data validation, clean install, audit, tests và build |
| `frontend/tests/releaseReadiness.test.ts` | Tạo mới | 3 Vitest khóa lockfile đa nền tảng, Vercel SPA rewrites (14 route / không nuốt static 404), cache & security headers |
| `frontend/scripts/verify-linux-artifact.mjs` | Tạo mới | Script kiểm chứng HTTP Vercel emulation, Data Integrity 6 lớp, SW/Offline và Update 2 bản trên chính Linux artifact |
| `docs/PRE_DEPLOYMENT_AUDIT.md` | Tạo mới | Báo cáo baseline, Git và môi trường (8.1.1) |
| `docs/NPM_REGISTRY_DIAGNOSTICS.md` | Tạo mới | Báo cáo chẩn đoán `EACCES` = `SANDBOX_NETWORK_RESTRICTION` (8.1.2) |
| `docs/DEPENDENCY_COMPATIBILITY.md` | Tạo mới | Báo cáo dependency tree, native optional và lockfile (8.1.3) |
| `docs/LINUX_BUILD_VERIFICATION.md` | Tạo mới | Báo cáo Linux clean install, build và reproducibility (8.1.4–8.1.6) |
| `docs/DEPENDENCY_SECURITY_AUDIT.md` | Tạo mới | Báo cáo `npm audit` trước/sau và phân tích từng advisory (8.1.7) |
| `docs/PWA_RELEASE_VERIFICATION.md` | Tạo mới | Báo cáo SW, PWA, Offline và Update 2 bản trên Linux artifact (8.1.9) |
| `docs/RELEASE_DATA_INTEGRITY.md` | Tạo mới | Báo cáo Data Integrity 6 lớp (8.1.10) |
| `docs/SECURITY_REPORT.md`, `docs/VERCEL_READINESS.md`, `docs/TECHNICAL_DEBT.md` | Cập nhật | Đồng bộ kết quả bảo mật, cấu hình Vercel và trạng thái nợ kỹ thuật |
| `docs/PHASE_8_1_REPORT.md` | Tạo mới | Báo cáo nghiệm thu tổng hợp Giai đoạn 8.1 và quyết định GO/NO-GO |
| `reports/phase8_1/*` | Tạo mới | Lưu trữ bằng chứng JSON (`npm-audit-*.json`, `linux-artifact-*.json`) và log Docker build (`linux-build-*.log`) |

## Q. Bảng đối chiếu 30 Release Gate (RG01–RG30)

| ID | Release Gate | Trạng thái | Bằng chứng thực tế |
| --- | --- | --- | --- |
| RG01 | Baseline 105 Vitest được bảo toàn | **PASS** | 108/108 PASS (105 cũ + 3 mới) trên Windows và Linux Docker |
| RG02 | Python Validation 12/12 PASS | **PASS** | `scripts.validate.validate(Path('.'))` trả `passed`, 12/12 checks, exit 0 |
| RG03 | Python Unit Test 8/8 PASS | **PASS** | `unittest discover -s tests -v`: 8/8 OK (`0.292s`), exit 0 |
| RG04 | TypeScript Strict PASS | **PASS** | `tsc --noEmit` exit 0 trên Windows & Linux |
| RG05 | ESLint PASS | **PASS** | `eslint .` exit 0 trên Windows & Linux |
| RG06 | Prettier PASS | **PASS** | `prettier --check .` exit 0 trên Windows & Linux |
| RG07 | `npm ci` trên Linux sạch PASS | **PASS** | Docker `node:24-bookworm-slim` (`npm ci --include=dev --include=optional`), exit 0, 261 gói |
| RG08 | Native dependencies hoạt động trên Linux | **PASS** | `LINUX_NATIVE_OK linux x64 function function` (`@rolldown/binding-linux-x64-gnu`, `lightningcss-linux-x64-gnu`) |
| RG09 | Linux Production Build PASS | **PASS** | `vite build` + `build-offline.mjs` PASS (327–424 ms), 353 tệp, 6.366.154 B |
| RG10 | Production artifact không phụ thuộc Windows | **PASS** | 0 lỗi bundle scan; Linux #1 = Linux #2 = Windows (0/353 tệp sai khác) |
| RG11 | Dependency Security Audit đã thực hiện | **PASS** | Đã chạy `npm audit` & `npm audit --omit=dev` trên Windows và Linux |
| RG12 | Không còn Critical/High vulnerability chưa xử lý | **PASS** | 0 Critical, 0 High, 0 Moderate, 0 Low (`reports/phase8_1/npm-audit-after-*.json`) |
| RG13 | Giữ đủ 600 câu hỏi | **PASS** | Python Validation + `bank.test.ts` + `sync:data` |
| RG14 | Giữ đủ 600 đáp án | **PASS** | Python Validation + `questions.json` check |
| RG15 | Giữ đủ 60 câu điểm liệt | **PASS** | Python Validation + `critical_questions.json` |
| RG16 | Giữ đủ 319 hình ảnh | **PASS** | 319/319 khớp tên hoa/thường, SHA-256 và giải mã thành công |
| RG17 | Giữ đủ 6 chương | **PASS** | Phân bổ `180, 25, 58, 37, 185, 115` |
| RG18 | Giữ đủ 14 route | **PASS** | `routing.test.ts` + `releaseReadiness.test.ts` + HTTP Linux artifact 14/14 |
| RG19 | Data Integrity PASS | **PASS** | Khớp từng byte xuyên suốt 6 lớp (Source → `public/` → Win `dist` → Linux `dist` → HTTP → Offline Cache) |
| RG20 | Service Worker từ Linux build hoạt động | **PASS** | Đăng ký `/service-worker.js` thành công trên Chrome 159 & Edge 159 |
| RG21 | Precache Manifest hợp lệ | **PASS** | 27 shell + 323 data = 350 tài nguyên, không trùng, không thiếu |
| RG22 | Offline Download hoạt động | **PASS** | Tải đủ 350/350 tài nguyên trên Linux Build A |
| RG23 | Offline Practice hoạt động | **PASS** | Câu 362 ảnh đôi, xác nhận đáp án, cập nhật tiến độ offline |
| RG24 | Offline Exam hoạt động | **PASS** | Đề 50 câu, reload giữ deadline/đáp án, nộp bài, restart browser offline giữ phiên |
| RG25 | Offline History và Statistics hoạt động | **PASS** | Hiển thị lịch sử thi và biểu đồ thống kê khi ngắt mạng |
| RG26 | Cache Integrity PASS | **PASS** | 350/350 khớp SHA-256 trên `fetch()` & `Cache Storage`, 319/319 ảnh decode |
| RG27 | Update và dữ liệu cũ tương thích | **PASS** | Linux Build A → Build B: trì hoãn khi thi/2 tab, dọn shell cũ, tái dùng bank cache, giữ snapshot |
| RG28 | Vercel configuration được kiểm tra cục bộ | **PASS** | `releaseReadiness.test.ts` + HTTP emulation (14 routes, 6 static 404, cache & security headers) |
| RG29 | Release candidate có đủ source và asset cần thiết | **PASS** | Đầy đủ source, `data/`, `assets/questions/`, `reports/extraction_report.json` (lưu ý `git init` đầu Phase 9) |
| RG30 | Không còn P0/P1 blocker cho triển khai thử nghiệm | **PASS** | Toàn bộ P0/P1 blocker Giai đoạn 8 (EACCES, lockfile, Linux build, CVE audit) đã xử lý |

## R. Quyết định GO / NO-GO

### Quyết định: **`GO – READY FOR PHASE 9 PREVIEW`**

- **Lý do**: 30/30 Release Gate (RG01–RG30) đều đạt **PASS** với bằng chứng thực tế; toàn bộ blocker P0/P1 của Giai đoạn 8 (npm registry `EACCES`, lockfile thiếu 25 native optional packages, Linux clean install/build, và `npm audit` 9 lỗ hổng) đã được xử lý triệt để (`0 vulnerabilities`, 353/353 tệp Linux khớp bit-for-bit, PWA/Offline/Update trên chính Linux artifact đạt 100% trên Chrome 159 và Edge 159).
- **Phạm vi của quyết định**: Quyết định này cho phép chuyển sang **Giai đoạn 9 để khởi tạo Git, triển khai Vercel Preview và nghiệm thu thực tế trên hosting HTTPS/CDN**. Quyết định này **không đồng nghĩa** website đã sẵn sàng phát hành công khai trước khi hoàn tất các kiểm chứng môi trường thật ở Giai đoạn 9.
- **Rủi ro & hạng mục cần kiểm chứng trên Vercel Preview (Giai đoạn 9)**:
  1. Khởi tạo Git repository (`git init`), kiểm tra danh sách tệp tracked (đảm bảo bao gồm `data/`, `assets/questions/`, `reports/extraction_report.json`, `frontend/` và loại trừ `.venv/`, `node_modules/`, `dist/`, tệp báo cáo tạm).
  2. Xác minh cấu hình Vercel Project bật *"Include source files outside of the Root Directory"*.
  3. Nghiệm thu thực tế 14 route, 404 static missing, `Cache-Control`, `CSP` và HTTPS trên URL Vercel Preview.
  4. Kiểm thử Firefox, Safari/WebKit, cài đặt PWA và offline trên thiết bị vật lý (Android/iOS), screen reader (NVDA/VoiceOver) và đo Lighthouse/INP.

## S. Hướng dẫn tái tạo kết quả

```powershell
# 1. Kiểm tra dữ liệu nguồn Python (từ D:\ThiB)
Set-Location D:\ThiB
.\.venv\Scripts\python.exe -B -X utf8 -c "from pathlib import Path; import scripts.validate as v; print(v.validate(Path('.'))['status'])"
.\.venv\Scripts\python.exe -B -X utf8 -m unittest discover -s tests -v

# 2. Chạy kiểm tra baseline & regression trên Windows (từ D:\ThiB\frontend)
Set-Location D:\ThiB\frontend
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd run test:run
npm.cmd audit --omit=dev
npm.cmd audit
npm.cmd run dev -- --host 127.0.0.1

# 3. Chạy Linux glibc Clean Install + Native Verify + 108 Vitest + Production Build (Docker)
Set-Location D:\ThiB
docker build --no-cache --progress=plain -f frontend/Dockerfile.verify -t thib-linux-verify .
docker run --rm thib-linux-verify sh -c "cd /workspace/frontend && npm audit --omit=dev && npm audit"

# 4. Trích xuất Linux Build A & Build B để kiểm chứng PWA, Offline, Update & Data Integrity trên Chrome/Edge
$c = docker create thib-linux-verify; docker cp "${c}:/workspace/frontend/dist" "$env:TEMP\thib-linux-dist-1"; docker rm $c
$cb = docker create -e VITE_THIB_RELEASE=0.1.0-linux-update -e THIB_BUILD_LABEL=phase8-1-linux-b thib-linux-verify sh -c "cd /workspace/frontend && npx vite build --outDir dist-b && node scripts/build-offline.mjs dist-b"
docker start -a $cb; docker cp "${cb}:/workspace/frontend/dist-b" "$env:TEMP\thib-linux-dist-b"; docker rm $cb
Set-Location D:\ThiB\frontend
node scripts/verify-linux-artifact.mjs
```

## T. Đề xuất lộ trình chuẩn bị Giai đoạn 9 (không thực hiện trong 8.1)

1. Khởi tạo Git repository tại `D:\ThiB`, rà soát `.gitignore`, tạo commit đầu tiên cho release candidate và kết nối remote riêng tư sau khi được người dùng phê duyệt.
2. Kích hoạt `.github/workflows/verify.yml` trên GitHub Actions `ubuntu-latest` để xác minh CI chạy xanh từ remote.
3. Tạo project Vercel (Root Directory: `frontend`, Framework: `Vite`, Node.js: `24.x`, Install Command: `npm ci --include=dev --include=optional`, Build Command: `npm run build`, Output Directory: `dist`, bật *Include source files outside of the Root Directory*).
4. Triển khai **Preview Deployment** trước, thực hiện Production Smoke Test, kiểm tra HTTPS, 14 route, 404 static asset, `Cache-Control`, `CSP`, PWA Install, Offline lần đầu và Update hai bản thật trên Preview.
5. Hoàn tất kiểm thử Firefox, Safari/WebKit, thiết bị di động thật, screen reader và đo Lighthouse/INP.
6. Chỉ triển khai Production Deployment & Final Release sau khi toàn bộ tiêu chí nghiệm thu Giai đoạn 9 đạt PASS.
