# Release Notes · ThiB v1.0.0

**Ngày phát hành**: 15/12/2026  
**Phiên bản**: `v1.0.0` (Stable)  
**Production URL**: `https://thi-b.vercel.app/`  
**Kiến trúc**: Single Page Application (Frontend-only, không backend, không đăng nhập, hỗ trợ PWA/Offline)

## 1. Tính năng nổi bật

- **Ngân hàng 600 câu hỏi lý thuyết GPLX hạng B (bộ 2025)**: đầy đủ 600 câu hỏi, 600 đáp án, 60 câu điểm liệt, 319 hình ảnh minh họa, phân bổ 6 chương (180, 25, 58, 37, 185, 115).
- **Tìm kiếm và lọc linh hoạt**: hỗ trợ tìm kiếm có dấu và không dấu, tìm theo số câu, lọc theo chương/điểm liệt/câu sai/đánh dấu, phóng to ảnh và xem đáp án không làm thay đổi tiến độ.
- **Ôn tập theo nhu cầu**: ôn toàn bộ, theo chương, 60 câu điểm liệt, câu trả lời sai, câu đã đánh dấu, hoặc một câu cụ thể; tự lưu và khôi phục phiên ôn.
- **Thi thử & luyện đề**:
  - Đề luyện ngẫu nhiên 50 câu (35 phút, 1 câu điểm liệt) hoặc tùy chỉnh số câu/thời gian/không giới hạn.
  - Thi thử hạng B theo cấu hình chuyển tiếp đã xác minh (30 câu, 20 phút, ngưỡng đạt 27/30, 1 câu điểm liệt, phân bổ câu thường `8, 1, 1, 1, 9, 9`).
  - Đồng hồ theo mốc thời gian tuyệt đối, tự động nộp bài khi hết giờ, khôi phục bài thi khi tải lại hoặc mở lại trình duyệt.
- **Theo dõi học tập & quản lý dữ liệu**: Lưu tiến độ học tập, Lịch sử thi, Thống kê theo chương, Đề xuất ôn tập, Xuất CSV, Sao lưu và Khôi phục JSON, Light/Dark/System Mode.
- **PWA & Học ngoại tuyến (Offline)**: Tải trọn gói ứng dụng + 600 câu + 319 ảnh về thiết bị để học và thi thử khi không có mạng; cập nhật ứng dụng an toàn không làm gián đoạn bài thi đang làm.

## 2. Điểm nổi bật kỹ thuật

- **Frontend hiện đại**: React 19, TypeScript Strict Mode, Vite 8 (Rolldown + Lightning CSS), Tailwind CSS 4, Zustand, Zod, Lucide React.
- **Offline & Cache Integrity**: Native Service Worker, Cache Storage phân phiên bản (`shell` tách khỏi `bank`), xác thực MIME/kích thước/SHA-256 cho từng tệp, Web Locks chống xung đột ghi nhiều tab.
- **Kiểm thử tự động & CI/CD**: 113 Vitest unit/integration tests (gồm 1.000 lượt sinh đề ngẫu nhiên và đối chiếu độc lập thống kê), 12 Python data validation checks, 8 Python unit tests, GitHub Actions CI Linux (`ubuntu-latest`), Docker Linux glibc verification và Vercel Static Hosting với HTTPS/HSTS/CSP chặt chẽ.
- **Bảo mật**: `0 vulnerabilities` trên `npm audit` (cả production lẫn development), CSP không dùng `unsafe-eval`, phòng chống prototype pollution khi nhập JSON và formula injection khi xuất CSV.

## 3. Giới hạn đã biết (Known Limitations)

- Dữ liệu học tập được lưu cục bộ theo từng trình duyệt và origin (`LocalStorage`), không tự động đồng bộ giữa các thiết bị; khuyến nghị sao lưu JSON định kỳ.
- Hạn mức dung lượng `LocalStorage` và `Cache Storage` phụ thuộc từng trình duyệt/thiết bị (trình duyệt hoặc hệ điều hành có thể tự thu hồi cache nếu bộ nhớ đầy; ghi 1.000 bài thi vượt quota sẽ được chặn an toàn và giữ nguyên dữ liệu trước đó).
- Cấu hình sát hạch hạng B dự kiến từ `01/03/2027` tiếp tục bị khóa (`pending`) cho đến khi có hướng dẫn chính thức xác nhận đủ kho câu hỏi và phân bổ đề; tình huống bỏ trống câu điểm liệt khi đủ 27/30 điểm giữ trạng thái `needs_verification`.
- Đã kiểm thử tự động trên Chrome 159 và Edge 159 (desktop Windows + Lighthouse mobile emulation); **Firefox, Safari/WebKit, thiết bị di động vật lý (Android/iOS) và trình đọc màn hình (NVDA/VoiceOver/TalkBack)** chưa được nghiệm thu trực tiếp trong môi trường hiện tại.
- Một số ảnh biển báo/sa hình sử dụng `alt` định danh nguồn để tránh suy diễn hoặc tiết lộ đáp án; mô tả tương đương đã thẩm định cho người dùng screen reader nằm trong lộ trình cải thiện tiếp theo.
