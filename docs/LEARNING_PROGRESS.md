# Tiến độ học tập

`QuestionProgress` lưu theo ID câu hỏi trong phiên bản ngân hàng. Mỗi mục ghi `correctCount`, `wrongCount`, `correctStreak`, kết quả và thời điểm gần nhất, thời điểm sai gần nhất và ID lựa chọn cuối nếu có. Số lượt bằng tổng số lần đúng và sai.

| Thao tác | Kết quả |
| --- | --- |
| Xác nhận đúng | Tăng số đúng và chuỗi đúng |
| Xác nhận sai | Tăng số sai, đặt chuỗi đúng về 0, cập nhật thời điểm sai |
| Đổi lựa chọn nháp, tra cứu đáp án hoặc đánh dấu | Giữ bộ đếm tiến độ hiện có |
| Bỏ qua trước khi xác nhận | Giữ lựa chọn nháp trong phiên nếu đã chọn |

Câu chưa có bản ghi xác nhận là chưa học. Câu từng đúng có `correctCount > 0`. Câu từng sai có `wrongCount > 0`. Câu cần ôn lại có kết quả gần nhất là sai. Nếu sau đó trả lời đúng, câu được đánh dấu đã khắc phục và tiếp tục xuất hiện trong danh sách từng sai.

Hai lần đúng liên tiếp đạt nắm vững cho 60 câu điểm liệt theo thiết kế. Giai đoạn 5 áp dụng cùng ngưỡng hai lần cho câu thường để bộ lọc và số liệu toàn ngân hàng nhất quán. Đây là tiêu chí học tập của ThiB. Một lần sai đặt lại chuỗi, còn số lần đúng/sai tích lũy được giữ.

Bookmark là một map riêng theo ID, có thời điểm thêm. Bỏ bookmark cập nhật các màn hình sau khi lưu, còn danh sách ID của một phiên đã tạo vẫn giữ nguyên.

| Chỉ số | Công thức |
| --- | --- |
| Số đã học | Đếm ID đã có ít nhất một lần xác nhận |
| Số chưa học | Tổng số ID trong phạm vi trừ số đã học |
| Hoàn thành ngân hàng hoặc chương | Số ID đã học chia số ID trong phạm vi |
| Chính xác theo lượt | Tổng lượt đúng chia tổng lượt đúng và sai trong phạm vi |
| Hoàn thành phiên | Số câu đã xác nhận chia số câu trong phiên |
| Chính xác phiên | Số câu đúng chia số câu đã xác nhận |
| Nắm vững điểm liệt | Số ID điểm liệt đạt chuỗi đúng chia 60 |

Engine trả 0 cho tỷ lệ chính xác có mẫu số 0. Giao diện dùng “Chưa có dữ liệu” hoặc “chưa có lượt trả lời” để diễn đạt trường hợp này. Dashboard đọc Zustand, cập nhật sau lần lưu thành công và giữ bộ đếm thi riêng.

Khi nộp Exam, tiến độ dùng lựa chọn cuối cùng đã lưu của mỗi câu. Câu đúng/sai cập nhật cùng bộ đếm, chuỗi đúng và trạng thái cần ôn lại như Practice. Câu bỏ trống tính 0 điểm trong đề, không tạo lượt học hay cộng lần sai. Trang Câu trả lời sai dựa trên cùng `QuestionProgress`, vì vậy câu sai từ hai chế độ xuất hiện chung. Xem lại bài hoặc tải lại kết quả giữ nguyên bộ đếm. Làm lại với examId mới chỉ tính lượt học khi giao dịch mới hoàn tất.

Từ Giai đoạn 7, giao dịch chấm thành công cũng ghi bộ đếm ngày địa phương. Tiến độ cũ tiếp tục góp vào tổng tích lũy. Xóa lịch sử thi vẫn giữ tiến độ và hoạt động. [Phân tích học tập](LEARNING_ANALYTICS.md)
