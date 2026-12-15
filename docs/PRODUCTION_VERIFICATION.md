# Xác minh Website Production trên Vercel (Phase 9) · ThiB

## 1. Thông tin Production được kiểm thử

| Hạng mục | Giá trị thực tế |
| --- | --- |
| Production URL | `https://thi-b.vercel.app/` |
| Hosting / CDN | Vercel (`Server: Vercel`, Edge `hkg1`) |
| Commit đang chạy trên Production | `47b3b3b24dbd46e0a588bb596c2a22e265f09599` (nhánh `main`) |
| Build version đang chạy trên Production | `75b68043d1a8108a0799` (`appVersion: 0.1.0`, `27` shell + `323` data = `350` tài nguyên) |
| Bank version | `2025:a93836648aa2f047f386d09050bfe3f9590c9db852c253c3c919984c0e0037f6` (`bankCacheVersion: 4834aab80b0712c6606e`) |
| Chứng chỉ TLS / HTTPS | `TLSv1.3` (`TLS_AES_128_GCM_SHA256`), Google Trust Services, `authorized: true`, hạn đến `Jan 29 11:46:09 2027 GMT` |
| HTTP → HTTPS Redirect | `http://thi-b.vercel.app/` → **`308 Permanent Redirect`** tới `https://thi-b.vercel.app/` |
| Bằng chứng tự động | `reports/phase9/integrity/production-http-and-data.json`, `reports/phase9/security/production-headers.json` |

> [!NOTE]
> Nhánh `release/phase-9` chứa bản ứng viên `v1.0.0` (bổ sung `scrollbar-gutter: stable` tối ưu Desktop CLS, nâng `version: 1.0.0` và 5 Vitest nghiệm thu) **chưa được merge vào `main` và chưa deploy lên Production** (chờ phê duyệt chủ dự án). Toàn bộ kết quả trong tài liệu này là đo trực tiếp trên Production live hiện tại (`build: 75b68043d1a8108a0799`).

## 2. Xác minh 14 Route ứng dụng và xử lý URL không hợp lệ

| Route | HTTP Status | Content-Type | `id="root"` | CSP & HSTS | Kết quả |
| --- | ---: | --- | --- | --- | --- |
| `/` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/questions` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/practice` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/practice/5` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/exam/random` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/exam/official` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/exam/session/test` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/exam/result/test` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/critical-questions` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/wrong-questions` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/bookmarks` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/history` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/statistics` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/settings` | 200 | `text/html; charset=utf-8` | Có | Đầy đủ | **PASS** |
| `/practice/999` (tham số không hợp lệ) | 200 | `text/html; charset=utf-8` | Có (SPA hiện *"Đường dẫn không khả dụng"*) | Đầy đủ | **PASS** |
| `/exam/result/khong-co` (ID không tồn tại) | 200 | `text/html; charset=utf-8` | Có (SPA hiện *"Không tìm thấy kết quả"*) | Đầy đủ | **PASS** |
| `/duong-dan-khong-ton-tai` (URL lạ ngoài scoped rewrite) | 404 | `text/plain; charset=utf-8` | Không (404 edge chuẩn) | Đầy đủ | **PASS** |

## 3. Chống HTML Fallback cho Tài nguyên Tĩnh Thiếu (6/6 PASS)

| Đường dẫn tài nguyên thiếu | HTTP Status trên Vercel | Content-Type | Bị nuốt thành HTML? | Kết quả |
| --- | ---: | --- | --- | --- |
| `/assets/missing.js` | **404** | `text/plain; charset=utf-8` | Không | **PASS** |
| `/assets/missing.css` | **404** | `text/plain; charset=utf-8` | Không | **PASS** |
| `/data/missing.json` | **404** | `text/plain; charset=utf-8` | Không | **PASS** |
| `/assets/questions/missing.jpg` | **404** | `text/plain; charset=utf-8` | Không | **PASS** |
| `/icons/missing.png` | **404** | `text/plain; charset=utf-8` | Không | **PASS** |
| `/manifest-missing.webmanifest` | **404** | `text/plain; charset=utf-8` | Không | **PASS** |

## 4. Xác minh HTTP Cache-Control, MIME và Tài nguyên Production

| Endpoint | HTTP | MIME Type | Cache-Control thực tế trên Vercel | Kết quả |
| --- | ---: | --- | --- | --- |
| `/` | 200 | `text/html; charset=utf-8` | `public, max-age=0, must-revalidate` | **PASS** |
| `/index.html`, `/service-worker.js`, `/manifest.webmanifest`, `/offline-manifest.json`, `/theme-init.js` | 200 | Chính xác từng loại | `no-cache, must-revalidate` | **PASS** |
| `/data/questions.json`, `categories.json`, `critical_questions.json`, `bank-metadata.json` | 200 | `application/json; charset=utf-8` | `no-cache, must-revalidate` (không `immutable`) | **PASS** |
| `/assets/questions/q362-1.png` (và 319 ảnh) | 200 | `image/png` / `image/jpeg` | `public, max-age=0, must-revalidate` (không `immutable`) | **PASS** |
| `/assets/index-DZv-KQdE.js`, `/assets/index-BQr0mGTb.css` | 200 | `application/javascript` / `text/css` | `public, max-age=31536000, immutable` | **PASS** |
| Toàn bộ tài nguyên trong `offline-manifest.json` | 200 | Khớp 350/350 | 350/350 khớp byte & SHA-256 (`failures: 0`) | **PASS** |
| `service-worker.js` | 200 | `application/javascript; charset=utf-8` | Nhúng đúng `build: 75b68043d1a8108a0799` | **PASS** |

## 5. GitHub Actions CI trên Commit đang chạy Production

- Workflow: **Verify ThiB Release** (`.github/workflows/verify.yml`), Run ID `49579173790`, commit `47b3b3b`.
- Kết luận: **`success`** — cả `Python Data Validation & Unit Tests` và `Linux Clean Install, Audit & Production Build` trên `ubuntu-latest` đều PASS (`reports/phase9/ci/github-actions-run.json`).
