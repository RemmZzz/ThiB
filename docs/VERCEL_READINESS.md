# Chuẩn bị Vercel (cập nhật Giai đoạn 8.1)

| Thiết lập | Giá trị đã xác minh |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | `Vite` |
| Node.js Version | `24.x` (đã xác minh trên Linux glibc `v24.24.0` và Windows `v24.19.0`, thỏa `engines.node`) |
| Install Command | `npm ci --include=dev --include=optional` (đã xác minh PASS trên Linux glibc sạch và Windows sạch) |
| Build Command | `npm run build` (`prebuild` chạy `sync:data`, sau đó `typecheck && vite build && build-offline.mjs`) |
| Output Directory | `dist` |
| Include files outside Root Directory | **Bắt buộc bật** trên Vercel Project Settings |

## 1. Điều kiện Release Reproducibility ngoài Root Directory

`frontend/scripts/sync-data.mjs` đọc trực tiếp 3 tài nguyên nằm ở cấp gốc repository:

- `../data/questions.json`, `../data/categories.json`, `../data/critical_questions.json`
- `../assets/questions/` (319 hình ảnh)
- `../reports/extraction_report.json`

Build hoàn toàn chỉ dùng Node.js — không cần Python, không cần Git metadata, không cần biến môi trường bí mật, không cần gọi API ngoài sau khi `npm ci` hoàn tất. Đã chứng minh khả năng tái tạo độc lập hoàn toàn qua `frontend/Dockerfile.verify` (hai lần build Linux `--no-cache` tạo 353 tệp, `6.366.154 B`, khớp từng byte `0/353` sai khác với nhau và với Windows build).

> [!IMPORTANT]
> Workspace `D:\ThiB` hiện chưa khởi tạo `.git` và chưa gắn GitHub remote. Trước khi kết nối dự án Vercel ở Giai đoạn 9, phải khởi tạo Git repository, đảm bảo `data/`, `assets/questions/`, `reports/extraction_report.json` và toàn bộ `frontend/` được commit đầy đủ (không commit `node_modules/`, `dist/`, `.venv/`, hay tệp tạm).

## 2. Routing, HTTP Cache Headers và Security Headers

`frontend/vercel.json` đã được xác minh tự động qua `frontend/tests/releaseReadiness.test.ts` và mô phỏng HTTP trên chính Linux production artifact (`frontend/scripts/verify-linux-artifact.mjs`):

- **SPA Rewrites**: phủ đủ 14 route ứng dụng (trả `200 text/html`), KHÔNG rewrite các đường dẫn tĩnh thiếu (`/assets/missing.js`, `/assets/missing.css`, `/data/missing.json`, `/assets/questions/missing.jpg`, `/icons/missing.png`, `/manifest-missing.webmanifest` đều trả `404 text/plain`).
- **Cache-Control**:
  - `index.html`, `service-worker.js`, `manifest.webmanifest`, `offline-manifest.json`, `theme-init.js`, `/data/*`: `no-cache, must-revalidate` (không đặt `immutable`).
  - `/assets/*-<8-char-hash>.(js|css)`: `public, max-age=31536000, immutable`.
  - `/assets/questions/*`: `public, max-age=0, must-revalidate` (không đặt `immutable` cho URL ảnh không gắn hash).
- **Security Headers**: `Content-Security-Policy` (`default-src 'self'`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self'`, `worker-src 'self'`, `manifest-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, `form-action 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Không làm hỏng React, Vite build, Service Worker, Cache Storage, Blob export JSON/CSV, zoom ảnh hay khởi tạo theme.

## 3. Hạng mục bắt buộc kiểm chứng trên Vercel Preview (Giai đoạn 9)

Giai đoạn 8.1 KHÔNG chạy `vercel deploy` hay triển khai thật. Mọi kiểm tra trên đều là mô phỏng cục bộ bằng Linux artifact; hành vi edge/CDN thực tế của Vercel phải được kiểm chứng trực tiếp trên Preview Deployment ở Giai đoạn 9:

- Truy cập trực tiếp 14 route, reload, deep link và xác minh 404 thật cho tài nguyên tĩnh thiếu trên edge Vercel.
- Đối chiếu response headers thực tế qua HTTPS (`Cache-Control`, `CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
- Kiểm tra đăng ký Service Worker, cài đặt PWA, tải gói offline lần đầu và luồng cập nhật hai bản qua HTTPS thật.
- Kiểm thử trình duyệt Firefox, Safari/WebKit, thiết bị di động thật, screen reader và đo Lighthouse/INP trên URL Preview.
