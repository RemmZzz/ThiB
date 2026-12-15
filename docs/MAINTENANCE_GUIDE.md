# Hướng dẫn Bảo trì (Maintenance Guide) · ThiB

## 1. Trách nhiệm bảo trì định kỳ

| Tần suất | Hạng mục | Lệnh / Cách thực hiện |
| --- | --- | --- |
| Hàng tháng | Kiểm tra lỗ hổng bảo mật dependency | `cd frontend && npm audit --omit=dev && npm audit` |
| Hàng quý | Đánh giá dependency lỗi thời (`npm outdated`) | Chỉ nâng cấp khi có bản vá bảo mật hoặc yêu cầu kỹ thuật; không nâng cấp major hàng loạt |
| Trước mỗi bản phát hành | Kiểm tra toàn bộ pipeline Linux sạch & Data Integrity | `docker build --no-cache -f frontend/Dockerfile.verify .` + Python validation (`12/12`) & unit tests (`8/8`) |
| Sau mỗi bản phát hành Production | Smoke test Production thật trên Vercel | `cd frontend && node scripts/verify-production-http.mjs` |
| Trước mốc `01/03/2027` | Rà soát quy định sát hạch hạng B mới | Kiểm tra văn bản chính thức từ Cục CSGT / Bộ Công an về ngân hàng câu hỏi và phân bổ đề mới |

## 2. Quy trình cập nhật Dependency an toàn

1. Tạo nhánh riêng từ `main` (`chore/deps-...`).
2. Luôn chạy `npm audit --json` trước và lưu lại bản đánh giá rủi ro.
3. Ưu tiên bản vá nhỏ nhất tương thích (transitive patch → direct patch → direct minor). **Không chạy `npm audit fix --force`**.
4. Nếu cập nhật `package-lock.json`, bắt buộc kiểm tra trên **Linux glibc sạch** (`docker build --no-cache -f frontend/Dockerfile.verify .`) để bảo đảm đủ native optional dependencies (`@rolldown/binding-linux-x64-gnu`, `lightningcss-linux-x64-gnu`) và `npm ci --include=dev --include=optional` đạt exit code `0`.
5. Chạy đủ `typecheck`, `lint`, `format:check`, `test:run`, `build` và kiểm tra PWA/Offline trên Linux artifact trước khi mở PR.

## 3. Quy trình cập nhật Quy định Sát hạch hoặc Ngân hàng Câu hỏi

- **Nguyên tắc dữ liệu (AGENTS.md)**:
  - Không sửa trực tiếp `frontend/public/data/` hoặc `frontend/public/assets/questions/` (đây là thư mục sinh tự động).
  - Mọi cập nhật dữ liệu phải thực hiện ở thư mục gốc (`data/`, `assets/questions/`, tài liệu PDF gốc) và vượt qua `scripts/validate.py` (`12/12`) + `tests/test_questions.py` (`8/8`).
  - Bảo toàn ID câu hỏi theo phiên bản ngân hàng; giữ nguyên các cặp câu trùng văn bản nhưng khác hình ảnh.
- **Kích hoạt cấu hình sát hạch 01/03/2027 (`b-theory-2027`)**:
  - Hiện đang khóa ở trạng thái `pending` trong `frontend/src/config/exams.ts` do chưa có văn bản xác nhận chính thức đầy đủ về ngân hàng câu hỏi và phân bổ theo chương.
  - Chỉ mở khóa khi có nguồn văn bản chính thức được trích dẫn rõ ngày áp dụng, phân bổ chương và đối chiếu ngân hàng; cập nhật `docs/EXAM_RULES.md` và bổ sung test trong `frontend/tests/exam.test.ts` + `routing.test.ts`.
  - Nếu `bankVersion` thay đổi sang bộ câu hỏi mới, cần thiết kế chiến lược di trú (migration) cho dữ liệu học tập `thib.learning` trước khi phát hành để không làm hỏng tiến độ người dùng cũ.

## 4. Quy trình xử lý sự cố và quản lý phiên bản

- **Phân biệt phiên bản**:
  - `appVersion` trong `frontend/package.json` (ví dụ `1.0.0`): phiên bản phát hành hiển thị trong giao diện, backup JSON và `offline-manifest.json`.
  - `build` hash trong `dist/service-worker.js` và `dist/offline-manifest.json`: sinh tự động theo nội dung SHA-256 của tài nguyên build, đảm bảo Service Worker luôn phát hiện chính xác mọi bản phát hành mới.
- **Ghi nhận nợ kỹ thuật**: Mọi hạng mục hoãn hoặc giới hạn nền tảng đều theo dõi tập trung tại [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).
