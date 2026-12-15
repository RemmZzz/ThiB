# Quản lý lưu trữ

ThiB ghi một snapshot tại `thib.learning`. Cài đặt hiển thị số byte UTF-8 ước tính theo từng phần của JSON và số bài còn lưu. Số byte này giúp so sánh mức tăng giảm. Hạn mức thực thi do trình duyệt quyết định.

Lịch sử không còn giới hạn 40 bài. Dung lượng được theo dõi ở Cài đặt và giao diện báo rõ khi lần ghi bị trình duyệt từ chối. Không tự dọn bài thi. Có thể xuất JSON hoặc CSV trước khi chủ động xóa bài. Dấu ghi nhận bài đã xóa chiếm ít dung lượng hơn bản đầy đủ và được giữ để chống chấm lặp.

## Phạm vi đặt lại

| Hành động | Thay đổi |
| --- | --- |
| Đặt lại cài đặt | Tùy chọn người dùng về mặc định |
| Xóa lịch sử | Kết quả thi còn lưu, thêm dấu examId đã ghi nhận |
| Xóa đánh dấu | Tập đánh dấu |
| Đặt lại tiến độ | Bộ đếm, chuỗi đúng, hoạt động ngày, phiên và tổng kết ôn, bài thi đang mở. Giữ lịch sử, đánh dấu, cài đặt và dấu ghi nhận |
| Xóa toàn bộ dữ liệu học tập | Tiến độ, lịch sử, dấu ghi nhận, đánh dấu, phiên, hoạt động và cài đặt. Ghi snapshot rỗng thuộc ThiB với thế hệ mới |

Mỗi thao tác cần xác nhận. Xóa toàn bộ cần nhập đúng `XÓA DỮ LIỆU` và có nút sao lưu trước. Dữ liệu nguồn và các khóa khác của origin được giữ.

Xóa toàn bộ có thể khởi tạo lại khi bản lưu không đọc được, nếu nội dung thô vẫn khớp khi ghi. Thao tác này dùng cùng xác nhận nhập cụm từ.

## Giao dịch và quota

Web Locks tuần tự hóa ghi theo origin ở `thib.learning.write`. Mỗi giao dịch đọc lại snapshot, so thế hệ dữ liệu và áp dụng thay đổi lên bản mới nhất. Import dùng thêm revision chụp khi xem trước. Replace, reset tiến độ và reset toàn bộ cấp thế hệ mới. Tab khác nhận sự kiện `storage` và dựng lại màn hình mang phiên cũ. Hành động đã vào hàng chờ với thế hệ trước bị chặn, kể cả khi bản được nhập lại chứa cùng ID phiên. Ghi hai pha của Exam giữ cùng thế hệ ở cả lúc khóa và lúc hoàn tất.

Khi thiếu Web Locks, sử dụng một tab để ghi. Revision và so sánh snapshot thô giúp phát hiện thay đổi quan sát được, với giới hạn do LocalStorage thiếu thao tác so rồi ghi nguyên tử.

Khi quota đầy, lần ghi thất bại giữ nguyên bản đã cam kết. Có thể tải bản sao, xóa bớt lịch sử, hoặc giải phóng dung lượng rồi thử lại. Nếu Exam đã ghi dấu khóa nhưng chưa ghi được kết quả, đáp án và thời điểm nộp vẫn giữ để hoàn tất sau. Practice cập nhật đủ phiên, tiến độ và hoạt động trong một lần ghi. Các lần mở lại hay thử lại sau giao dịch thành công không cộng tiến độ lần nữa.
