# Quy tắc tương tác

## Tra cứu và ôn

- Tìm kiếm phản hồi khi gõ, giữ focus ở trường. Khi đổi bộ lọc, đưa phân trang về trang đầu và cập nhật số kết quả. Nhấn “Trang sau” đưa focus về tổng kết quả trước danh sách.
- Mở đáp án trong ngân hàng chỉ đổi nội dung thẻ. Đánh dấu có phản hồi và lưu theo ID. Bỏ đánh dấu giữ focus trên mục hoặc chuyển về tổng kết quả khi mục rời danh sách.
- Trong lượt ôn, radio chọn trước, “Xác nhận đáp án” ghi đúng một lần. Chuyển câu mà chưa xác nhận thì bỏ qua. “Khi yêu cầu” cho người học chọn thời điểm mở đáp án đã chấm. Điều hướng giữa câu đã chấm giữ trạng thái đã trả lời.
- Nút phóng to mở ImageViewer. Zoom tác động đến vùng ảnh. Escape đóng và đưa focus về vùng hình đã mở. Với các ảnh có số nguồn, giữ nhãn trên ảnh ở mọi nơi.

## Làm bài và kết quả

- Khi chọn đáp án trong đề, lưu lựa chọn cuối cùng. Câu đang xem có viền đậm và tên chứa “hiện tại” theo điều hướng hỗ trợ. Câu đã trả lời có ký hiệu, cờ xem lại dùng icon độc lập.
- Nộp chủ động mở ConfirmDialog có số câu bỏ trống. Hủy quay lại câu đang làm. Hết giờ chốt theo hạn lưu tuyệt đối. Nếu nộp lúc dialog xác nhận đang mở, tự chốt vẫn là thao tác duy nhất.
- Kết quả chấm hiển thị trạng thái và điểm riêng. Mở chi tiết câu cho thấy phương án đúng và phương án người học chọn, giữ ảnh đầy đủ. “Ôn lại câu sai” mở lượt riêng với câu sai trong chính bài đó. “Làm lại đề” giữ thứ tự câu và tạo lượt mới.
- Hành động ghi thất bại hiển thị thông báo và giữ trạng thái đã lưu. Prototype có kho riêng `thib.prototype.v1`. Bản triển khai dùng hợp đồng lưu trữ ở [DATA_MODELS.md](../DATA_MODELS.md).

## Cài đặt

- Theme đổi ngay sau khi lưu lựa chọn. “Theo hệ thống” theo `prefers-color-scheme`.
- Nhập tệp cho phép xem tóm tắt, xác nhận rồi thay snapshot. Lỗi tệp giữ nguyên dữ liệu. Xóa lịch sử giữ tiến độ và hoạt động. Các lựa chọn đặt lại ghi rõ dữ liệu bị ảnh hưởng, với cụm từ xác nhận riêng khi xóa toàn bộ. [Quản lý lưu trữ](../STORAGE_MANAGEMENT.md)

