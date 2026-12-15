# Báo cáo Kiểm thử E2E trên Production (Phase 9) · ThiB

## 1. Chiến lược E2E và Môi trường

- **Harness sử dụng**: Chrome DevTools Protocol (CDP) trực tiếp trên Chrome & Edge với **profile tạm sạch độc lập** cho từng đợt kiểm thử (`frontend/scripts/verify-production-e2e.mjs`), không dùng profile cá nhân và không thêm dependency nặng như Playwright vào `package.json`.
- **Mục tiêu kiểm thử**: Production thật **`https://thi-b.vercel.app/`** (`build: 75b68043d1a8108a0799`, `appVersion: 0.1.0`, commit `47b3b3b`).
- **Trình duyệt đã chạy**:
  - **Chrome `159.0.8154.58`**: Full E2E + Storage Stress + 294 Responsive views + Landscape + 320px DPR 2 Reflow + Accessibility Audit + PWA/Offline — **`0` lỗi console, `0` lỗi mạng** (`reports/phase9/e2e/prod-chrome.json`).
  - **Microsoft Edge `159.0.4402.55`**: Full E2E + Storage Stress + PWA/Offline — **`0` lỗi console, `0` lỗi mạng** (`reports/phase9/e2e/prod-edge.json`).
  - **Firefox / Safari / WebKit / Thiết bị vật lý**: `NOT RUN` (không có trình duyệt/thiết bị trong môi trường Windows hiện tại).

## 2. Kết quả E2E từng nhóm chức năng trên `https://thi-b.vercel.app/`

| Nhóm chức năng | Kịch bản thực tế đã chạy | Chrome 159 | Edge 159 | Trạng thái |
| --- | --- | --- | --- | --- |
| Dashboard | Đủ 7 lối tắt ôn/thi, đề xuất ôn tập, số liệu khởi tạo | PASS | PASS | **PASS** |
| Ngân hàng 600 câu | Đủ 600 câu, tìm có dấu (`hành vi`) = không dấu (`hanh vi`), tìm ID (`câu 362`), tìm ký tự đặc biệt (`!@#$%^&*()`), xem đáp án không đổi tiến độ, zoom ảnh + Escape trả focus, Back/Forward giữ vị trí scroll | PASS | PASS | **PASS** |
| Practice Engine | Ôn câu 362 (ảnh đôi `naturalWidth > 0`), đánh dấu bookmark (`aria-label="Đánh dấu câu 362"`), chọn & xác nhận đáp án (`correctCount = 1`), kiểm tra xuất hiện tại `/bookmarks` | PASS | PASS | **PASS** |
| Exam Engine | Thi ngẫu nhiên 50 câu (50 ID duy nhất, 1 câu điểm liệt, 35 phút), reload giữ `expiresAt` & đáp án, hủy nộp bài bằng `Escape`, nộp thủ công và chấm đúng; Thi thử hạng B chuyển tiếp (30 câu, 20 phút, 1 câu điểm liệt); URL lỗi `/practice/999`, `/exam/result/khong-co` | PASS | PASS | **PASS** |
| History, Statistics, Settings & Backup | Mở `/history`, `/statistics` (xu hướng thi), `/settings`, Export JSON khớp snapshot, Restore JSON + Reload giữ nguyên dữ liệu | PASS | PASS | **PASS** |
| Storage Stress (LocalStorage) | Ghi bộ `0`, `10`, `100`, `500` bài thi (3,76 MB — `setItem` 16,7–17,6 ms); bộ `1.000` bài (7,42 MB) trả `QuotaExceededError` an toàn và `previousPreserved: true` | PASS | PASS | **PASS** |
| Responsive Matrix (Production) | **294 tổ hợp** (`14 route × 7 widths [320, 375, 390, 768, 1024, 1440, 1920] × 3 themes [light, dark, system]`) + `640×360` landscape + `320×480 DPR 2` (200% zoom reflow), `0` lỗi tràn ngang/che khuất/sai tỷ lệ ảnh | PASS (294/294) | NOT RUN (phạm vi E2E) | **PASS (Chrome)** |
| Accessibility Audit (Production) | AX tree (`main`, `combobox`, `dialog`, `timer`), skip link (`Đến nội dung chính`), tương phản Light (tiêu đề `17,12:1`, nút chính `6,62:1`) & Dark (`14,18:1`, `6,53:1`), dialog focus trap + Escape + restore focus, `prefers-reduced-motion`, `timer aria-live="off"`, touch target (`328×74 px`, `66×44 px` ≥ 44×44 px) | PASS | NOT RUN | **PASS (Chrome)** |
| PWA & Offline (Production) | Đăng ký SW trên HTTPS, `0` installability errors, tải đủ 350 tài nguyên, ngắt mạng cả Page + SW, kiểm tra SHA-256 350/350 + decode 319/319 ảnh, reload, đóng/mở lại trình duyệt giữ bài thi đang dở, nộp bài offline, xóa cache giữ nguyên LocalStorage | PASS | PASS | **PASS** |

Ảnh chụp màn hình Production desktop & mobile lưu tại `reports/phase9/screenshots/` (12 ảnh đại diện gồm Dashboard, Ngân hàng, Thi ngẫu nhiên, Thống kê, Cài đặt ở `1440px light` / `390px dark`, Landscape `640×360` và Reflow `320px DPR 2`).
