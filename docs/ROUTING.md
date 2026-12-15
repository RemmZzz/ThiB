# Thiết kế routing

Dùng React Router cho SPA với layout chung. Mỗi route hỗ trợ điều hướng nội bộ và truy cập trực tiếp. Đường dẫn lỗi hiển thị lựa chọn quay về trang liên quan.

| Route | Module | Đầu vào, điều hướng và xử lý |
| --- | --- | --- |
| `/` | M01 | Tóm tắt và mở lại phiên hiện có. Phiên hết hạn đi qua bước chốt kết quả |
| `/questions` | M02 | `?q=&category=&critical=` biểu diễn tìm kiếm và bộ lọc. Tùy chọn `questionId` tập trung vào một câu |
| `/practice` | M03, M06–M08 | Mặc định ôn toàn bộ. `?scope=critical\|wrong\|bookmarks` mở phạm vi tương ứng. Phạm vi rỗng điều hướng về danh sách |
| `/practice/:categoryId` | M03 | Chỉ nhận ID 1–6 theo ngân hàng. Giữ vị trí theo snapshot phiên |
| `/exam/random` | M04 | Thiết lập theo tùy chọn người dùng. Bắt đầu thành công điều hướng đến phiên |
| `/exam/official` | M05 | Hiển thị cấu hình theo ngày và nguồn. Khi chờ xác minh, tiếp tục cho truy cập trang giới thiệu và tắt thao tác bắt đầu |
| `/exam/session/:sessionId` | M04, M05 | Hydrate trước khi kiểm tra ID. Nếu đã chốt, chuyển đến kết quả. Nếu không tìm thấy, cung cấp liên kết đến trang cấu hình hoặc Dashboard |
| `/exam/result/:examId` | M09 | Đọc theo ID lưu, hiển thị nhãn chế độ và phiên bản quy tắc. Nếu mục đã xóa, liên kết về lịch sử |
| `/critical-questions` | M06 | Danh sách 60 câu 2025, thống kê nắm vững, nút ôn lần lượt hoặc trộn |
| `/wrong-questions` | M07 | Danh sách đã xếp ưu tiên, mở lượt ôn theo snapshot |
| `/bookmarks` | M08 | Danh sách đánh dấu, mở lượt ôn theo snapshot |
| `/history` | M10 | `?mode=random\|official` tùy chọn. Làm lại điều hướng đến một phiên mới nếu dữ liệu tương thích |
| `/statistics` | M11 | Tổng quan, theo chương và chuỗi bài thi, có trạng thái chưa có dữ liệu |
| `/settings` | M12 | Tùy chọn, nhập/xuất, đặt lại với xác nhận |

Giai đoạn 5 dùng adapter History API hiện có. `/practice` và `/practice/:categoryId` mở thiết lập. `view=chapters` mở danh sách chương. `scope` chọn nhóm, `learning` bổ sung điều kiện học tập cho nhóm và `order=random` đặt thứ tự ban đầu. `?questionId=362` ở `/practice` thiết lập ôn đúng một câu. `/practice?session=<id>` mở phiên hoặc tổng kết từ LocalStorage theo ID. Tải lại và Back/Forward đọc lại tình trạng của chính phiên. Phiên ngoài hai snapshot còn giữ hiển thị trạng thái không tìm thấy.

Các danh sách câu dùng `q`, `category`, `critical`, `studied`, `bookmarked`, `sort`, `questionId` và `page` tùy màn hình. Thay bộ lọc đặt lại phân trang. Thao tác lọc ghi đè mục lịch sử hiện tại bằng replace để Back quay lại màn hình trước. Đường dẫn chia sẻ và tải trực tiếp giữ bộ lọc hợp lệ.

Giai đoạn 6 giữ nguyên 14 route. `/exam/random?default=1` chọn bộ mặc định 50 câu từ Trang chủ. Session đã nộp chuyển bằng replace sang kết quả. Mở kết quả khi phiên còn hoạt động có liên kết tiếp tục bài. Thoát bằng nút trong bài xác nhận và giữ phiên, còn thao tác Back/Forward của trình duyệt giữ hành vi mặc định. Bộ theo dõi hạn tiếp tục hoạt động khi SPA ở route khác và chỉ chuyển màn hình nếu đang mở đúng phiên vừa nộp.

ID câu hỏi và chương từ URL được chuyển số nguyên và kiểm tra tồn tại, ID phiên là chuỗi của bản ghi. Bỏ bộ lọc query không hợp lệ và hiển thị bộ lọc hợp lệ còn lại. Route ôn khi đổi phạm vi từ URL dùng cùng điều kiện xác nhận thay lượt như điều hướng nội bộ. Lọc và tìm kiếm có thể lưu trong URL, còn đáp án, đồng hồ và cờ xem lại thuộc state cục bộ. Chuyển sang kết quả sau nộp bằng replace để nút quay lại khỏi màn hình bài đã khóa.

Giai đoạn 7 giữ nguyên 14 route. Bộ lọc và phân trang `/history` là state của màn hình. `/exam/result/:examId?review=1` đưa focus tới phần đáp án. Đề xuất ôn câu thường sai mở `/practice?scope=regular-review`. [Lịch sử thi](EXAM_HISTORY.md)

