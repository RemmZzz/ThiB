# Báo cáo PWA, Service Worker và Offline trên Production (Phase 9) · ThiB

## 1. Kiểm chứng trực tiếp trên Vercel Production (`https://thi-b.vercel.app/`)

Chạy bằng Chrome `159.0.8154.58` (`reports/phase9/e2e/prod-chrome.json`) và Edge `159.0.4402.55` (`reports/phase9/e2e/prod-edge.json`) trên profile sạch:

| Hạng mục | Kết quả trên `https://thi-b.vercel.app/` | Bằng chứng |
| --- | --- | --- |
| HTTPS & TLS | `TLSv1.3`, Google Trust Services, `HSTS` bật sẵn, redirect `http → https` 308 | `production-headers.json` |
| Web App Manifest (`/manifest.webmanifest`) | Hợp lệ (`id/scope/start_url: "./"`, `display: "standalone"`, `lang: "vi"`, `icons: 192/512/maskable`), `Page.getAppManifest` không có lỗi critical | `prod-chrome.json`, `prod-edge.json` |
| Installability (Chromium) | `Page.getInstallabilityErrors === []` (0 lỗi) trên cả Chrome & Edge | `prod-chrome.json`, `prod-edge.json` |
| Service Worker Registration & Headers | Đăng ký `https://thi-b.vercel.app/service-worker.js`, MIME `application/javascript; charset=utf-8`, `Cache-Control: no-cache, must-revalidate` | `production-headers.json` |
| Precache & Offline Download | Tải đủ 100% tài nguyên của manifest hiện tại (`27` shell + `323` data = `350` tệp), hiển thị `Sẵn sàng học ngoại tuyến` | `prod-chrome.json`, `prod-edge.json` |
| Tính toàn vẹn Offline (ngắt mạng cả Page & SW) | **350/350** tài nguyên khớp SHA-256 trên cả offline `fetch()` và `Cache Storage`; **319/319** ảnh giải mã thành công (`Image.decode()`, `naturalWidth > 0`) | `prod-chrome.json`, `prod-edge.json` |
| Nghiệp vụ & Khôi phục Offline | Reload, Dashboard, Ngân hàng câu hỏi, Practice, Exam (đóng hẳn & mở lại trình duyệt giữ nguyên bài thi + đáp án + deadline), nộp bài offline, Lịch sử, Thống kê | `prod-chrome.json`, `prod-edge.json` |
| Xóa gói offline giữ dữ liệu học | Xóa cache ngân hàng tại Cài đặt không làm thay đổi snapshot `thib.learning` trong LocalStorage | `prod-chrome.json`, `prod-edge.json` |

## 2. Kiểm chứng Chiến lược Cập nhật `0.1.0 → 1.0.0` (môi trường thử nghiệm cục bộ)

Để không phải deploy thử lên Production thật, đã chạy kiểm chứng nâng cấp trực tiếp từ bản đang chạy Production **`0.1.0` (`75b68043d1a8108a0799`)** sang bản Linux build **`1.0.0` (`c6bb5c442d7748efdb0e`)** qua `frontend/scripts/verify-linux-artifact.mjs` (`reports/phase9/offline/update-0.1.0-to-1.0.0.json`):

- Phát hiện Service Worker `1.0.0` ở trạng thái **Waiting**.
- **Trì hoãn cập nhật khi đang làm bài thi** (ẩn nút Cập nhật, giữ nguyên đáp án & deadline, không tự reload).
- **Trì hoãn cập nhật khi còn tab thứ hai** trong cùng scope.
- Sau khi hoàn thành bài thi và đóng tab phụ, bấm **Cập nhật ThiB** → chuyển sang **`ThiB 1.0.0`**, bảo toàn 100% snapshot học tập, **xóa sạch shell cache cũ `75b68043d1a8108a0799`**, **tái sử dụng cache ngân hàng `4834aab80b0712c6606e`** (không cần tải lại 319 ảnh), mở kết quả thi offline trên `1.0.0` không lỗi (`browserErrors: []`).

## 3. Phạm vi chưa kiểm thử (ghi nhận trung thực)

- Cài đặt PWA cấp hệ điều hành trên thiết bị di động thật (Android Chrome, iOS Safari Add to Home Screen) và kiểm thử thu hồi cache (storage eviction) tự nhiên của iOS/Safari ở chế độ sử dụng dài ngày: **`NOT RUN`** (thiếu thiết bị vật lý).
