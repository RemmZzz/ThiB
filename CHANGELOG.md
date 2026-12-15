# Changelog · ThiB

Mọi thay đổi đáng chú ý của dự án ThiB được ghi nhận tại đây theo chuẩn Semantic Versioning.

## [1.0.0] - 2026-12-15

### Tính năng chính
- **Ngân hàng 600 câu hỏi lý thuyết GPLX hạng B năm 2025**: đủ 600 câu hỏi, 600 đáp án, 60 câu điểm liệt, 319 ảnh minh họa, 6 chương (180 / 25 / 58 / 37 / 185 / 115), giữ nguyên 7 cặp câu trùng chữ khác hình theo ID.
- **Tra cứu & lọc nâng cao**: tìm kiếm có dấu và không dấu, tìm theo số câu, lọc theo chương/điểm liệt/câu sai/đánh dấu, xem đáp án không ảnh hưởng tiến độ, phóng to ảnh kèm điều khiển bàn phím.
- **Practice Engine**: ôn toàn bộ, theo chương, câu điểm liệt, câu sai, câu chưa học, câu đánh dấu hoặc một câu; thứ tự lần lượt/ngẫu nhiên; giới hạn câu; lưu & khôi phục phiên ôn; chống chấm lặp; quy tắc nắm vững 2 lần đúng liên tiếp.
- **Exam Engine**:
  - Đề luyện ngẫu nhiên mặc định 50 câu, 35 phút, chính xác 1 câu điểm liệt (Fisher–Yates, không trùng ID), tùy chỉnh số câu/thời gian và chế độ không giới hạn thời gian.
  - Mô phỏng thi thử hạng B chuyển tiếp đã xác minh (30 câu, 20 phút, ngưỡng đạt 27/30, 1 câu điểm liệt, phân bổ câu thường `8, 1, 1, 1, 9, 9`), khóa an toàn cấu hình 01/03/2027 khi chưa đủ nguồn chính thức.
  - Đồng hồ theo deadline tuyệt đối, tự động nộp bài khi hết giờ, chống nộp lặp, xem lại chi tiết, làm lại đề và ôn lại câu sai.
- **Quản lý học tập**: Lịch sử thi (lọc, phân trang, xuất CSV UTF-8 chống formula injection), Thống kê & Learning Analytics, Đề xuất ôn tập, Cài đặt (Light/Dark/System, phím tắt, giảm chuyển động), Sao lưu/Khôi phục JSON (giới hạn 16 MiB, chống prototype pollution, xem trước & khôi phục an toàn), Quản lý LocalStorage và Reset theo nhóm.
- **PWA, Service Worker & Offline**: Web App Manifest, biểu tượng 192/512/maskable/Apple 180, Service Worker native với cache phân phiên bản theo build và theo ngân hàng, kiểm tra MIME/kích thước/SHA-256, tải/kiểm tra/sửa/xóa gói offline, chiến lược cập nhật an toàn trì hoãn khi đang thi hoặc còn nhiều tab.

### Hạ tầng, Bảo mật & Nghiệm thu (Giai đoạn 8.1 & 9)
- Hoàn thiện `package-lock.json` đa nền tảng (đủ 25 gói native/optional cho Linux x64/arm64 glibc và Windows x64), xác minh `npm ci` sạch trên Docker Linux (`node:24-bookworm-slim`) và GitHub Actions (`ubuntu-latest`).
- Vá triệt để 9 lỗ hổng `devDependencies` (1 Critical `cross-spawn`, 1 High `ws`, 7 Moderate `minimatch`/`@typescript-eslint/*`) về **0 vulnerabilities** (`npm audit` và `npm audit --omit=dev`).
- Thiết lập CI workflow `.github/workflows/verify.yml` và `frontend/Dockerfile.verify`.
- Nâng phiên bản ứng dụng từ `0.1.0` lên `1.0.0` (chờ phê duyệt chủ dự án trước khi merge `main` và tạo tag `v1.0.0`).
- Bổ sung bộ kiểm thử nghiệm thu Giai đoạn 9: 1.000 lượt sinh đề ngẫu nhiên, 200 lượt thi thử hạng B, đối chiếu độc lập thống kê, kiểm tra Production Vercel (`https://thi-b.vercel.app/`), Lighthouse Mobile/Desktop, E2E Chrome/Edge, Responsive 294 tổ hợp và tài liệu phát hành/vận hành.
