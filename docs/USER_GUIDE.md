# Hướng dẫn Sử dụng ThiB (User Guide) · v1.0.0

**ThiB** (`https://thi-b.vercel.app/`) là ứng dụng web hỗ trợ ôn tập và thi thử lý thuyết giấy phép lái xe ô tô hạng B theo bộ 600 câu hỏi năm 2025 (gồm 60 câu điểm liệt và 319 hình ảnh minh họa). Ứng dụng hoạt động hoàn toàn trên trình duyệt của bạn, không cần đăng nhập và hỗ trợ học ngoại tuyến (Offline / PWA).

## 1. Các tính năng chính

- **Trang chủ (Dashboard)**: Xem nhanh tiến độ học 600 câu, số câu nắm vững, câu điểm liệt, đề xuất ôn tập ưu tiên và các lối tắt bắt đầu ôn/thi.
- **Ngân hàng câu hỏi (`/questions`)**:
  - Tra cứu đủ 600 câu hỏi theo từ khóa có dấu hoặc không dấu (ví dụ: `hành vi` hoặc `hanh vi`), hoặc tìm trực tiếp theo số câu (`câu 362`).
  - Lọc theo 6 chương, câu điểm liệt, câu trả lời sai, câu đã đánh dấu.
  - Bấm vào hình ảnh biển báo/sa hình để phóng to; nhấn `Escape` để đóng.
  - Bấm **Xem đáp án** để tra cứu nhanh mà **không làm ảnh hưởng đến tiến độ luyện tập**.
- **Ôn tập (`/practice`)**:
  - Ôn toàn bộ 600 câu, ôn theo từng chương, ôn 60 câu điểm liệt, ôn câu trả lời sai, ôn câu đã đánh dấu hoặc câu chưa học.
  - Tùy chỉnh thứ tự (lần lượt theo ID hoặc ngẫu nhiên) và số lượng câu mỗi phiên.
  - Chọn đáp án và bấm **Xác nhận đáp án** (hoặc dùng phím tắt `1`–`4`, `Enter`, mũi tên trái/phải). Trả lời đúng **2 lần liên tiếp** sẽ đánh dấu câu hỏi là *Đã nắm vững*.
  - Phiên ôn được lưu tự động: tải lại hoặc đóng trình duyệt vẫn giữ vị trí đang làm.
- **Thi thử (`/exam/random` & `/exam/official`)**:
  - **Thi ngẫu nhiên 50 câu**: Mặc định 50 câu, 35 phút, chính xác 1 câu điểm liệt (có thể tùy chỉnh số câu, thời gian hoặc chế độ không giới hạn thời gian).
  - **Thi thử hạng B**: Mô phỏng cấu trúc lý thuyết hạng B chuyển tiếp đã xác minh (30 câu, 20 phút, ngưỡng đạt 27/30, 1 câu điểm liệt, phân bổ câu thường theo 6 chương `8, 1, 1, 1, 9, 9`).
  - Đồng hồ đếm ngược theo mốc thời gian tuyệt đối — tải lại trang hoặc đóng trình duyệt vẫn giữ đúng thời gian còn lại và tự động nộp bài khi hết giờ.
  - Sau khi nộp bài, xem chi tiết từng câu, lọc câu sai/bỏ trống, bấm **Làm lại đề** hoặc **Ôn lại câu sai**.
- **Lịch sử thi (`/history`) & Thống kê (`/statistics`)**:
  - Xem danh sách các bài thi đã hoàn thành, lọc theo loại đề, kết luận và ngày địa phương, xuất bảng điểm ra tệp **CSV** (tương thích Excel UTF-8).
  - Theo dõi tỷ lệ chính xác theo 6 chương, xu hướng điểm thi và hoạt động học tập theo ngày.

## 2. Học ngoại tuyến (Offline) và Cài đặt ứng dụng (PWA)

1. Mở **Cài đặt (`/settings`) → Học ngoại tuyến và cài đặt ứng dụng**.
2. Bấm **Tải gói ngoại tuyến** để tải toàn bộ ứng dụng, 600 câu hỏi và 319 ảnh về thiết bị (~6,4 MB).
3. Khi thấy trạng thái **Sẵn sàng học ngoại tuyến**, hãy tải lại trang một lần nếu được nhắc để hoàn tất kích hoạt. Từ lúc này bạn có thể ôn tập, làm đề thi 50 câu, xem đủ 319 ảnh và xem thống kê ngay cả khi mất mạng.
4. **Cài đặt lên màn hình chính**:
   - **Chrome / Edge (Desktop & Android)**: Bấm nút **Cài đặt ThiB** trong Cài đặt (nếu trình duyệt cung cấp) hoặc biểu tượng cài đặt trên thanh địa chỉ / menu trình duyệt.
   - **iPhone / iPad (Safari)**: Mở `https://thi-b.vercel.app/` bằng Safari → bấm nút **Chia sẻ (Share)** → chọn **Thêm vào màn hình chính (Add to Home Screen)**.
5. **Cập nhật phiên bản mới**: Khi có bản ThiB mới, thông báo sẽ hiện trong Cài đặt. Nếu bạn đang ôn hoặc làm bài thi, ThiB sẽ **trì hoãn cập nhật** để không làm mất bài. Hãy hoàn tất phiên học, đóng các tab ThiB khác rồi bấm **Cập nhật ThiB**.

## 3. Sao lưu, khôi phục và lưu ý về dữ liệu

- Toàn bộ tiến độ, lịch sử thi, đánh dấu và cài đặt được lưu cục bộ trong `LocalStorage` của trình duyệt trên thiết bị hiện tại — **không tự đồng bộ giữa các thiết bị hoặc trình duyệt khác nhau**.
- Để chuyển thiết bị hoặc phòng tránh trình duyệt dọn bộ nhớ, hãy vào **Cài đặt → Dữ liệu và sao lưu → Xuất bản sao JSON** định kỳ và lưu tệp JSON an toàn.
- Khi cần khôi phục, chọn **Nhập bản sao JSON**, kiểm tra thông tin xem trước rồi xác nhận **Thay thế dữ liệu**.
- Thao tác **Xóa gói ngoại tuyến** chỉ xóa bộ nhớ đệm tài nguyên (cache) và **không xóa tiến độ học tập** của bạn.
