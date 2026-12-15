# Báo cáo Kiểm thử Hồi quy (Phase 9) · ThiB

## 1. Phạm vi thay đổi trong Giai đoạn 9 (nhánh `release/phase-9`)

1. **Tối ưu Desktop CLS (`BUG-P9-01`)**: Thêm `html { scrollbar-gutter: stable; }` vào `frontend/src/styles/main.css` sau khi Lighthouse Production phát hiện Desktop CLS `0.1069` trên `/` (và `0.0921` trên `/exam/random`) do thanh cuộn dọc xuất hiện sau khi tải xong dữ liệu làm dịch chuyển `div.stack`.
2. **Nâng phiên bản chuẩn bị phát hành `v1.0.0`**: Cập nhật `version: "0.1.0" → "1.0.0"` trong `frontend/package.json` và đồng bộ metadata gốc trong `frontend/package-lock.json` (không thay đổi bất kỳ dependency nào).
3. **Bổ sung kiểm thử nghiệm thu Giai đoạn 9**:
   - `frontend/tests/phase9Acceptance.test.ts` (+5 Vitest: 1.000 lượt sinh đề ngẫu nhiên 50 câu, 200 lượt thi thử hạng B, biên cấu hình, đối chiếu độc lập thống kê với tính tay, phòng chống CSV formula injection & JSON backup prototype pollution).
   - `frontend/scripts/verify-production-http.mjs` và `frontend/scripts/verify-production-e2e.mjs` (kiểm chứng Production thật).
   - Mở rộng `frontend/scripts/verify-linux-artifact.mjs` hỗ trợ `THIB_EXPECTED_RELEASE` để xác minh nâng cấp trực tiếp `0.1.0 → 1.0.0`.

## 2. Đối chiếu kết quả Trước sửa (Baseline `47b3b3b`) và Sau sửa (`release/phase-9`)

| Hạng mục kiểm thử | Trước sửa (`0.1.0` / `47b3b3b`) | Sau sửa (`1.0.0` / `release/phase-9`) | Exit Code | Trạng thái |
| --- | --- | --- | ---: | --- |
| TypeScript Strict (`npm run typecheck`) | PASS | PASS (Windows & Linux Docker) | 0 | **PASS** |
| ESLint (`npm run lint`) | PASS | PASS (Windows & Linux Docker) | 0 | **PASS** |
| Prettier (`npm run format:check`) | PASS | PASS (Windows & Linux Docker) | 0 | **PASS** |
| Vitest (`npm run test:run`) | 108/108 PASS (14 file) | **113/113 PASS (15 file)** trên cả Windows & Linux Docker | 0 | **PASS** |
| Python Validation (`scripts/validate.py`) | 12/12 PASS | 12/12 PASS (600 câu, 60 điểm liệt, 319 ảnh) | 0 | **PASS** |
| Python Unit Tests (`tests/test_questions.py`) | 8/8 PASS | 8/8 PASS (`0.308s`) | 0 | **PASS** |
| `npm audit --omit=dev` & `npm audit` | 0 / 0 vulnerabilities | **0 / 0 vulnerabilities** (Windows & Linux Docker) | 0 | **PASS** |
| Linux Docker Clean Install & Build (`Dockerfile.verify`) | PASS (`75b68043d1a8108a0799`, 353 tệp, 6.366.154 B) | **PASS (`c6bb5c442d7748efdb0e`, `appVersion: 1.0.0`, 353 tệp, 6.366.183 B)** | 0 | **PASS** |
| Service Worker Update (`0.1.0 → 1.0.0`) | Đã kiểm `A → B` | **PASS** (`75b68043d1a8108a0799 → c6bb5c442d7748efdb0e`: giữ snapshot, tái dùng bank cache, dọn shell cũ, mở kết quả offline trên `ThiB 1.0.0`) | 0 | **PASS** |

Không có bất kỳ chức năng hiện có nào bị suy giảm hay test cũ nào bị xóa/sửa expected result.
