# Báo cáo Bảo mật Production (Phase 9) · ThiB

## 1. Bảo mật Dependency (`npm audit` & `npm outdated`)

| Kiểm tra | Windows (`v24.19.0`) | Linux Docker (`v24.24.0`, `node:24-bookworm-slim`) | Trạng thái |
| --- | --- | --- | --- |
| `npm audit --omit=dev` (Production) | **0 vulnerabilities** (exit 0) | **0 vulnerabilities** (exit 0) | **PASS** |
| `npm audit` (Toàn bộ cây phụ thuộc) | **0 vulnerabilities** (exit 0) | **0 vulnerabilities** (exit 0) | **PASS** |
| `npm ci --include=dev --include=optional` | PASS (261 gói) | PASS (261 gói) | **PASS** |
| Lockfile SHA-256 (`v1.0.0`) | `454C5F79BF7D5F678B196640B736C790D20DE9118AFD3BE07DD9BCDCC20983BE` | Khớp 100% | **PASS** |

Đánh giá `npm outdated` (chỉ tham khảo, không nâng cấp major hàng loạt): toàn bộ 5 gói runtime (`react@19.3.1`, `react-dom@19.3.1`, `zod@4.6.7`, `zustand@5.0.16`, `lucide-react@1.61.0`) sạch 0 CVE; không có gói nào tồn tại lỗ hổng High/Critical.

## 2. Xác minh Security Headers & TLS trực tiếp trên `https://thi-b.vercel.app/`

Bằng chứng thực tế lưu tại `reports/phase9/security/production-headers.json`:

| Header / Cơ chế | Giá trị thực tế từ Vercel Production | Đánh giá |
| --- | --- | --- |
| TLS / HTTPS | `TLSv1.3` (`TLS_AES_128_GCM_SHA256`), Google Trust Services, `authorized: true` | **PASS** |
| HTTP Redirect | `http://thi-b.vercel.app/` → `308` `https://thi-b.vercel.app/` | **PASS** |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | **PASS** |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'` | **PASS** (không `unsafe-eval`, không wildcard `*`) |
| `X-Content-Type-Options` | `nosniff` | **PASS** |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | **PASS** |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | **PASS** |
| `Cache-Control` | `no-cache, must-revalidate` cho `service-worker.js`, `manifest.webmanifest`, `index.html`, `/data/*`; `immutable` chỉ cho hashed JS/CSS | **PASS** |

## 3. Bảo mật Ứng dụng (Application Security)

| Hạng mục | Biện pháp & Bằng chứng kiểm thử | Trạng thái |
| --- | --- | --- |
| XSS & HTML Injection | React render văn bản thuần, không dùng `dangerouslySetInnerHTML` hay `eval`; tìm kiếm ký tự đặc biệt (`!@#$%^&*()`) xử lý an toàn trên Production | **PASS** |
| Prototype Pollution & Backup Tampering | `validateBackup()` chặn `__proto__`, khóa lặp, sai schema/phiên bản/ngân hàng, giới hạn 16 MiB (`phase7Backup.test.ts` + `phase9Acceptance.test.ts`) | **PASS** |
| CSV Formula Injection | `csvCell()` thêm dấu nháy đơn `'` cho các giá trị bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r`, `\n` và escape ngoặc kép (`phase9Acceptance.test.ts`) | **PASS** |
| Service Worker Cache Poisoning | Chỉ phục vụ cùng origin & scope, xác thực HTTP 200 + MIME + byte length + SHA-256 trước khi ghi cache; không cache 404/opaque | **PASS** |
| Secret Leakage & `.env` | Quét toàn bộ workspace (0 tệp `.env`/key/token), quét bundle Linux `dist` (`0` khóa bí mật, `0` đường dẫn cục bộ), Git history sạch (`47b3b3b`) | **PASS** |
| Rủi ro đã biết (Known Risks) | `style-src 'unsafe-inline'` vẫn cần cho inline `<style>` chống nhấp nháy theme và giá trị biểu đồ SVG; LocalStorage đọc/ghi bởi cùng origin trên thiết bị người dùng (kiến trúc frontend-only không có thông tin nhạy cảm/tài khoản) | Ghi nhận |
