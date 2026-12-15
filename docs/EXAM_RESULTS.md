# Kết quả thi

Mỗi examId lưu snapshot quy tắc, phiên bản ngân hàng, thời điểm bắt đầu/nộp, lý do nộp và danh sách kết quả có thứ tự gồm ID câu, phương án đã chọn, mảng ID đáp án đúng, trạng thái và cờ điểm liệt. Bản xem lại đọc chính snapshot kết quả.

| Chỉ số | Công thức |
| --- | --- |
| Điểm | Một điểm mỗi câu đúng |
| Đã trả lời | Số câu đúng cộng số câu sai |
| Chưa trả lời | Tổng số câu trừ số đã trả lời |
| Độ chính xác toàn đề | Số đúng chia tổng số câu, gồm câu bỏ trống |
| Hoàn thành | Số đã trả lời chia tổng số câu |
| Thời gian | Thời điểm nộp trừ thời điểm bắt đầu. Nộp hết giờ lấy đúng deadline |

Đề luyện hiển thị điểm và tỷ lệ. Đề sát hạch mô phỏng dùng ngưỡng và điều kiện điểm liệt trong snapshot. Trường hợp thiếu căn cứ hiển thị lý do chưa xác định. [Quy tắc đề](EXAM_RULES.md)

Trang kết quả lọc câu đúng, sai, bỏ trống, câu điểm liệt và câu điểm liệt chưa làm đúng. Câu hỏi giữ thứ tự đề và đáp án đã chụp. Phóng ảnh và bookmark dùng thành phần học tập hiện có. Khi bản kết quả mang phiên bản ngân hàng khác, chỉ hiện lựa chọn và số liệu đã lưu. Nội dung, ảnh, ôn lại và replay cần đúng phiên bản. Phiên có ngân hàng tương thích có thể chuyển danh sách ID câu sai hoặc bỏ trống thành phiên Practice sau xác nhận thay phiên nếu cần.

Làm lại giữ thứ tự, chụp ID và hạn mới, khởi tạo đáp án trống. Lịch sử lọc theo loại đề, kết luận và ngày. Xóa một kết quả cần xác nhận, giữ tiến độ cộng dồn và giữ ID đã ghi nhận. [Lịch sử thi](EXAM_HISTORY.md)
