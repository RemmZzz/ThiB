# Cài đặt học tập

Tùy chọn nằm trong `data.settings` của snapshot ThiB. Giao diện áp dụng ngay qua store sau khi ghi thành công. Trang mở mặc định phù hợp khi trường bổ sung còn thiếu trong bản lưu cũ.

| Nhóm | Mặc định | Kiểm tra và phạm vi |
| --- | --- | --- |
| Giao diện | Theo hệ thống | Chọn Sáng, Tối hoặc Theo hệ thống |
| Thứ tự ôn | Theo thứ tự | Có thể chọn ngẫu nhiên. Phạm vi và thứ tự đã chụp giữ trên phiên đang làm |
| Số câu ôn | Toàn bộ phạm vi | Để trống hoặc nhập 1–600. Phiên mới lấy tối đa số câu khả dụng |
| Xem đáp án ôn | Sau xác nhận | Tùy chọn Khi yêu cầu. Phiên hiện tại giữ chế độ cũ khi đổi cài đặt |
| Tự chuyển câu | Tắt | Khi bật cho phiên mới, sau xác nhận chuyển đến câu chưa chấm tiếp theo và quay vòng nếu cần |
| Thi ngẫu nhiên | 50 câu, 35 phút, đúng 1 câu điểm liệt | Số câu 1–600, giờ 1–180 phút hoặc không giới hạn, số câu điểm liệt hợp lệ theo hai tập câu của ngân hàng |
| Phím tắt | Bật | Điều khiển gõ 1–4 và mũi tên trong phiên ôn/thi, Enter để xác nhận đáp án ôn trong vùng đọc |
| Giảm chuyển động | Tắt | Bổ sung lựa chọn của người dùng và luôn tôn trọng `prefers-reduced-motion` |

Chế độ không giới hạn giữ giá trị phút gần nhất trong cài đặt để có thể bật lại giờ. Khi bắt đầu đề, engine chụp thời lượng `null` và deadline `null`. Cài đặt thi chỉ dùng khi mở cấu hình luyện ngẫu nhiên của người dùng. Nút Thi ngẫu nhiên 50 câu trên Trang chủ luôn mở mặc định 50/35/1. Cấu hình sát hạch được quản lý riêng.

Đặt lại cài đặt có xác nhận và khôi phục các giá trị mặc định. Phiên ôn và thi đang mở, tiến độ, lịch sử, hoạt động và đánh dấu được giữ.
