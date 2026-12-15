# Kiến trúc PWA ThiB

ThiB giữ SPA React, 14 route, ngân hàng 2025 và snapshot học tập LocalStorage. Service Worker gốc hoạt động trên bản production. Workbox và plugin PWA chưa được cài do registry bị chặn. Mã sinh precache chạy bằng Node có sẵn và đọc output Vite nên bao phủ cả chunk tải muộn.

| Thành phần | Trách nhiệm |
| --- | --- |
| `manifest.webmanifest` và icon PNG | Tên, ngôn ngữ, phạm vi, chế độ standalone và nhận diện |
| `build-offline.mjs` | Lập danh sách tệp, kích thước, MIME mong đợi, SHA-256 và phiên bản |
| `pwa/service-worker.js` | Cài shell, phục vụ theo phiên bản, kiểm tra tải, quản lý cache |
| `features/pwa` | Đăng ký, theo dõi update, tải/xóa/kiểm tra gói và hỗ trợ cài đặt |
| `LearningStorage` | Dữ liệu học. Giao dịch ôn, thi và sao lưu độc lập với cache |

Đường dẫn manifest và worker lấy từ Vite base. Manifest dùng `./` làm ID, phạm vi và URL khởi động tương đối. Icon 192, 512, maskable 512 và Apple 180 lấy từ favicon ThiB hiện có. Nền maskable phủ toàn khung, dấu nhận diện nằm ở vùng giữa. Thông tin nguồn Lucide và giấy phép nằm trong favicon SVG được phát hành cùng icon.

Trên trình duyệt cung cấp `beforeinstallprompt`, nút Cài đặt ThiB gọi prompt sau thao tác người dùng. Trạng thái sử dụng `appinstalled`, `display-mode` và tín hiệu standalone trên Safari. Cài đặt hiện hướng dẫn iPhone/iPad dùng Chia sẻ → Thêm vào màn hình chính. Điều kiện cài Chromium được kiểm tra bằng CDP. Trải nghiệm cài đặt ở cấp hệ điều hành và iOS cần thiết bị kiểm thử tương ứng.

Khi mở lần đầu, shell tải tự động để chuẩn bị. Gói ngân hàng và ảnh tải theo yêu cầu trong Cài đặt. Trang đang mở có thể cần một lần tải lại để nhận quyền điều khiển từ worker đầu tiên. Tải lại khi offline yêu cầu gói còn đủ. Các giới hạn cụ thể nằm trong [kiểm thử ngoại tuyến](OFFLINE_TEST_REPORT.md).
