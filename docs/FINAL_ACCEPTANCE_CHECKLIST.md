# Final Acceptance Checklist · ThiB v1.0.0 (Phase 9)

Đối chiếu toàn bộ tiêu chí nghiệm thu cuối cùng trước khi phát hành `v1.0.0`. Trạng thái sử dụng: `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `PENDING_APPROVAL`.

## 1. Data Integrity (9/9 PASS)

| Tiêu chí | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Đủ 600 câu hỏi | **PASS** | `scripts/validate.py` (12/12), `bank.test.ts`, `production-http-and-data.json` |
| Đủ 600 đáp án | **PASS** | `scripts/validate.py`, `data/questions.json` |
| Đủ 60 câu điểm liệt | **PASS** | `scripts/validate.py`, `data/critical_questions.json` |
| Đủ 319 ảnh | **PASS** | 319/319 khớp tên hoa/thường, SHA-256 và `Image.decode()` trên Production |
| Đủ 6 chương | **PASS** | Phân bổ `180, 25, 58, 37, 185, 115` |
| Python validation đạt | **PASS** | 12/12 checks PASS (exit 0) |
| Python unit test đạt | **PASS** | 8/8 tests PASS (`0.308s`, exit 0) |
| Source, dist, Production và offline cache khớp dữ liệu | **PASS** | 6 lớp khớp từng byte (`322/322` nguồn + `350/350` Production + offline cache) |
| Không sai lệch ID, thứ tự phương án và liên kết ảnh | **PASS** | Giữ nguyên 7 cặp trùng chữ khác ảnh; `bank.test.ts` & `validate.py` PASS |

## 2. Functional (13/13 PASS)

| Tiêu chí | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Toàn bộ 14 route chính hoạt động | **PASS** | HTTP 200 HTML 14/14 trên Vercel + 294 views trong `prod-chrome.json` |
| Practice Engine hoạt động | **PASS** | `practice.test.ts`, `practiceUi.test.tsx`, `prod-chrome.json`, `prod-edge.json` |
| Exam Engine hoạt động | **PASS** | `exam.test.ts`, `phase9Acceptance.test.ts`, `prod-chrome.json`, `prod-edge.json` |
| Sinh đề không trùng câu | **PASS** | 1.000 lượt đề 50 câu + 200 lượt đề hạng B 30 câu đều 100% không trùng ID |
| Chấm điểm chính xác | **PASS** | `exam.test.ts` (toàn đúng, toàn sai, bỏ trống, 26/27/30, 3 trạng thái điểm liệt) |
| Timer chính xác | **PASS** | Deadline tuyệt đối, đồng hồ đơn điệu (`exam.test.ts`, reload trên Production) |
| Khôi phục phiên thi | **PASS** | Reload + đóng/mở lại trình duyệt offline trên `https://thi-b.vercel.app/` |
| Tự nộp bài | **PASS** | `exam.test.ts`, `verify-offline-browser.mjs` (hết giờ ngoài màn hình Exam) |
| Không ghi nhận kết quả trùng | **PASS** | `examStorage.test.ts`, `exam.test.ts` (`finalizeExam` idempotent) |
| Lịch sử hoạt động | **PASS** | `phase7Analytics.test.ts`, `prod-chrome.json`, `prod-edge.json` |
| Thống kê chính xác | **PASS** | Đối chiếu độc lập bằng tính tay trong `phase9Acceptance.test.ts` |
| Settings hoạt động | **PASS** | Light/Dark/System, Reduced Motion, mặc định ôn/thi trên Production |
| Backup và Restore hoạt động | **PASS** | Export → Restore → Reload JSON khớp 100% trên Production & `phase7Backup.test.ts` |

## 3. PWA (9/9 PASS)

| Tiêu chí | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Manifest hợp lệ | **PASS** | `Page.getAppManifest` 0 lỗi critical, `pwa.test.ts`, `production-headers.json` |
| Service Worker hoạt động trên Production | **PASS** | Đăng ký `https://thi-b.vercel.app/service-worker.js` trên Chrome & Edge |
| Cache đầy đủ | **PASS** | 350/350 tài nguyên khớp SHA-256 trên Production Chrome & Edge |
| Offline Practice đạt | **PASS** | `verify-linux-artifact.mjs`, `prod-chrome.json`, `prod-edge.json` |
| Offline Exam đạt | **PASS** | Đóng/mở lại trình duyệt & nộp bài offline trên `https://thi-b.vercel.app/` |
| Offline image decoding đạt | **PASS** | 319/319 ảnh `Image.decode()` đạt `naturalWidth > 0` trên Production |
| Update strategy đạt | **PASS** | Nâng cấp `0.1.0 → 1.0.0` (`update-0.1.0-to-1.0.0.json`): trì hoãn thi & 2 tab |
| Không mất dữ liệu khi cập nhật | **PASS** | Snapshot học tập khớp 100% sau cập nhật `0.1.0 → 1.0.0` |
| Cache management hoạt động | **PASS** | Kiểm tra, tải, xóa gói giữ LocalStorage, dọn shell cũ, tái dùng bank cache |

## 4. Quality (10/10 PASS)

| Tiêu chí | Trạng thái | Bằng chứng |
| --- | --- | --- |
| TypeScript strict đạt | **PASS** | `tsc --noEmit` exit 0 (Windows & Linux Docker) |
| ESLint đạt | **PASS** | `eslint .` exit 0 (Windows & Linux Docker) |
| Prettier đạt | **PASS** | `prettier --check .` exit 0 (Windows & Linux Docker) |
| Tất cả test cũ đạt | **PASS** | 108/108 test cũ PASS nguyên vẹn |
| Tất cả test mới đạt | **PASS** | 5/5 test mới trong `phase9Acceptance.test.ts` PASS → tổng **113/113 PASS** |
| Production build đạt | **PASS** | Linux Docker `v1.0.0` (`c6bb5c442d7748efdb0e`, 353 tệp, 6.366.183 B) |
| Responsive đạt trong phạm vi kiểm tra | **PASS** | 294/294 tổ hợp + Landscape + 320px DPR 2 trên `https://thi-b.vercel.app/` |
| Không có lỗi JS nghiêm trọng | **PASS** | `consoleErrors: []`, `networkErrors: []` trên Chrome & Edge Production |
| Không còn lỗi P0 | **PASS** | 0 lỗi P0 |
| Không còn lỗi P1 chưa xử lý | **PASS** | 0 lỗi P1 (1 lỗi P2 Desktop CLS `0,1069` đã vá về `0,0000` trên `release/phase-9`) |

## 5. Security (6/6 PASS)

| Tiêu chí | Trạng thái | Bằng chứng |
| --- | --- | --- |
| `npm audit` đã thực hiện & đánh giá | **PASS** | Đã chạy cả `--omit=dev` và toàn bộ trên Windows & Linux |
| Không còn High/Critical chưa xử lý | **PASS** | `0 vulnerabilities` (0C, 0H, 0M, 0L) |
| Security headers xác minh trên Production | **PASS** | `CSP`, `HSTS`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` trên Vercel |
| Không lộ secret | **PASS** | 0 tệp `.env`/key, 0 secret trong bundle & Git history |
| Không có lỗi bảo mật nghiêm trọng | **PASS** | XSS, CSV formula injection & JSON prototype pollution đều có test bảo vệ |
| Storage schema validation đạt | **PASS** | Zod strict + generation/revision + Web Locks (`storage.test.ts`, `phase7Backup.test.ts`) |

## 6. Deployment (7/7 PASS)

| Tiêu chí | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Linux clean install đạt | **PASS** | Docker `node:24-bookworm-slim` (`npm ci`, 261 gói, exit 0) + GitHub Actions |
| Native dependencies hợp lệ | **PASS** | `LINUX_NATIVE_OK linux x64 function function` (`rolldown` + `lightningcss`) |
| GitHub Actions đạt trên commit nghiệm thu | **PASS** | Run `49579173790` trên `47b3b3b` kết luận **`success`** cả 2 job |
| Vercel Production truy cập được | **PASS** | `https://thi-b.vercel.app/` trả 200 OK, TLSv1.3, redirect HTTP 308 |
| Deep linking hoạt động | **PASS** | 14/14 route trả 200 HTML có `id="root"` |
| Static resources hoạt động | **PASS** | 350/350 tài nguyên 200 OK khớp SHA-256; 6/6 static missing trả 404 |
| Rollback Guide hoàn chỉnh | **PASS** | `docs/ROLLBACK_GUIDE.md` (gồm SW, cache version và storage schema) |

## 7. Release (7/9 PASS · 2 chờ Chủ dự án)

| Tiêu chí | Trạng thái | Bằng chứng / Hành động cần thiết |
| --- | --- | --- |
| `CHANGELOG.md` hoàn chỉnh | **PASS** | `CHANGELOG.md` |
| `RELEASE_NOTES.md` hoàn chỉnh | **PASS** | `RELEASE_NOTES.md` |
| `README.md` hoàn chỉnh | **PASS** | `README.md` |
| `USER_GUIDE.md` hoàn chỉnh | **PASS** | `docs/USER_GUIDE.md` |
| `MAINTENANCE_GUIDE.md` hoàn chỉnh | **PASS** | `docs/MAINTENANCE_GUIDE.md` |
| `FINAL_ACCEPTANCE_CHECKLIST.md` hoàn chỉnh | **PASS** | Tài liệu này |
| Known Limitations được công bố | **PASS** | Đã công bố minh bạch trong `RELEASE_NOTES.md`, `BROWSER_COMPATIBILITY_REPORT.md`, `TECHNICAL_DEBT.md` |
| Xác minh bản quyền/quyền phân phối tài liệu nguồn & chấp nhận giới hạn đa trình duyệt/thiết bị | **PENDING_APPROVAL** | Chủ dự án xác nhận trước khi phát hành công khai rộng rãi |
| Chủ dự án phê duyệt phát hành `v1.0.0` (merge `release/phase-9` → `main`, tag `v1.0.0`, GitHub Release) | **PENDING_APPROVAL** | Đang chờ phê duyệt từ chủ dự án (không tự ý push `main` hay tạo Release) |
