# Luồng người dùng

## Tra cứu và ôn tập

Từ Ngân hàng câu hỏi, người học tìm theo ID hoặc văn bản, kết hợp lọc và mở ảnh. Nút xem đáp án và nút đánh dấu độc lập với tính tiến độ. Câu điểm liệt, câu sai và đánh dấu cùng dùng màn hình luyện tập theo một phạm vi. Với câu điểm liệt, người học chọn thứ tự tăng dần hoặc ngẫu nhiên ngay trước khi bắt đầu.

```mermaid
flowchart TD
    A["Chọn toàn bộ, chương hoặc danh sách riêng"] --> B{"Phạm vi có câu?"}
    B -- "Rỗng" --> C["Trở về danh sách và giải thích trạng thái"]
    B -- "Có" --> D{"Có lượt ôn đang lưu?"}
    D -- "Cùng phạm vi" --> E["Tiếp tục từ vị trí đã lưu"]
    D -- "Khác phạm vi" --> F{"Xác nhận thay lượt?"}
    F -- "Giữ lượt" --> E
    F -- "Thay lượt" --> G["Lưu danh sách ID và thứ tự"]
    D -- "Chưa có" --> G
    E --> H["Hiển thị câu, ảnh và phương án"]
    G --> H
    H --> I["Chọn và xác nhận đáp án"]
    I --> J["Lưu lần chấm và cập nhật tiến độ"]
    J --> K{"Chế độ phản hồi"}
    K -- "Tức thì" --> L["Hiển thị đúng, sai và đáp án"]
    K -- "Theo yêu cầu" --> M["Cho mở đáp án khi cần"]
    L --> N["Về trước, sang câu sau hoặc kết thúc"]
    M --> N
    N -- "Còn câu" --> H
    N -- "Đã xong" --> O["Hiển thị tổng kết lượt ôn"]
```

Bỏ qua câu bằng điều hướng giữ trạng thái chưa chấm. Quay lại câu đã chấm giữ lựa chọn và trạng thái mở đáp án. Kết thúc lượt đã làm hết đưa về tổng kết và cho bắt đầu lượt mới. Rời trang khi lượt còn dang dở giữ vị trí. Danh sách động như câu sai được chụp tại lúc tạo lượt để việc cập nhật thống kê không làm xê dịch thứ tự.

## Thi thử và khôi phục

```mermaid
flowchart TD
    A["Chọn đề ngẫu nhiên hoặc theo cấu trúc sát hạch"] --> B{"Đã có phiên mở?"}
    B -- "Có" --> H["Đọc phiên đã lưu"]
    B -- "Chưa" --> C{"Cấu hình hợp lệ và ngân hàng phù hợp?"}
    C -- "Chưa" --> D["Giải thích điều kiện cần bổ sung"]
    C -- "Đủ" --> E["Sinh đề hoặc lấy thứ tự đề cũ"]
    E --> F["Lưu cấu hình, ID đề và thời hạn"]
    F --> H
    R["Tải lại trang hoặc quay lại tab"] --> H
    H --> I{"Còn thời gian?"}
    I -- "Còn" --> J["Làm bài, chuyển câu, đánh dấu xem lại"]
    J --> K["Lưu lựa chọn, vị trí và cờ"]
    K --> H
    J -- "Nộp chủ động" --> L{"Xác nhận nộp?"}
    L -- "Quay lại" --> H
    L -- "Nộp" --> M["Chốt phiên và tính kết quả"]
    I -- "Hết hạn" --> M
    M --> N{"Ghi trạng thái thành công?"}
    N -- "Chưa" --> P["Giữ phiên, hiển thị lỗi và cho thử lưu lại"]
    P --> M
    N -- "Đã lưu" --> Q["Xem kết quả và lịch sử"]
```

Nếu đã có phiên, lựa chọn mặc định là tiếp tục. Muốn bắt đầu đề khác, người dùng xác nhận bỏ phiên cũ và số câu đã làm. Bỏ phiên chưa nộp không sinh kết quả hay cộng tiến độ. Khi chạm mốc hết hạn trong hộp thoại xác nhận, tự chốt theo thời hạn. Trong khi làm bài, đề giữ thứ tự, cho sửa lựa chọn đến hạn và chỉ hiển thị đáp án ở kết quả.

Kết quả liệt kê trạng thái từng câu, đáp án và các câu thuộc nhóm điểm liệt chọn sai. Kết quả sát hạch hiển thị trạng thái theo quy tắc chụp tại lúc bắt đầu. Từ lịch sử chọn làm lại sẽ tạo phiên mới với cùng đề. Khi quy tắc đã hết hiệu lực, lượt làm lại ghi rõ là ôn lại đề cũ.

## Nhập, xuất và đặt lại

```mermaid
flowchart LR
    S["Cài đặt"] --> E["Xuất phiên bản và dữ liệu học tập"]
    S --> I["Chọn tệp nhập"]
    I --> V{"Đọc và xác thực"}
    V -- "Lỗi" --> F["Giải thích lỗi và giữ dữ liệu hiện tại"]
    V -- "Hợp lệ" --> C["Xem tóm tắt và xác nhận thay thế"]
    S --> R["Xác nhận các mục bị đặt lại"]
    C --> W["Ghi bản mới"]
    R --> W
    W --> H["Cập nhật màn hình sau khi lưu"]
```

Người dùng có thể hủy xác nhận để quay lại. Sau import, nếu phiên thi đã quá hạn, luồng khôi phục tự nộp ngay. Nếu bộ nhớ bị chặn, giao diện giải thích tình trạng và giữ bản cuối đã cam kết.

