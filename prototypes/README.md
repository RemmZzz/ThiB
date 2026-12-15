# Prototype ThiB · Giai đoạn 3

Mở `prototypes/index.html` trực tiếp trong Chrome hoặc Edge. Dữ liệu và ảnh đọc từ workspace, nên giữ các thư mục `prototypes/` và `assets/questions/` cùng cấp. Các trang dùng hash route. Có thể mở thử câu 362 bằng `index.html#/questions?questionId=362`, hoặc xem cấu hình ở `index.html#/exam/official`.

Để chạy qua localhost, từ thư mục gốc mở PowerShell và chạy lệnh sau, sau đó mở địa chỉ `http://127.0.0.1:8000/prototypes/`.

```powershell
.\.venv\Scripts\python.exe -m http.server 8000 --bind 127.0.0.1
```

Prototype bắt đầu với tiến độ bằng 0. Thống kê lấy từ thao tác ôn và thi trong bản thử. Chọn theme ở Cài đặt hoặc bấm nút sáng/tối trên header. Dữ liệu học tập lưu trong khóa cục bộ `thib.prototype.v1`. Bản sao xuất chỉ dùng với prototype. Khả năng ghi khi mở trực tiếp phụ thuộc trình duyệt, có thể dùng localhost nếu mở file gặp hạn chế lưu. Cấu hình hạng B dựa trên ngày Việt Nam. Cấu hình 2027 hiển thị thông tin đã xác minh và được khóa trong khi chờ kho câu và phân bổ.

## Tệp

| Tệp | Vai trò |
| --- | --- |
| `index.html` | Điểm mở, landmark và dialog |
| `styles.css` | Token sáng/tối, responsive, app shell, exam shell và component |
| `app.js` | Hash routing, màn hình và tương tác |
| `learning.js` | Mô phỏng lưu, trộn đề, phân bổ và chấm tại trình duyệt |
| `question-data.js` | Bản đóng gói của JSON gốc và nhãn ảnh có sẵn, để chạy bằng `file://` |
| `build-data.py` | Tạo lại bản đóng gói từ dữ liệu đang có |

Tạo lại `question-data.js` bằng `.\.venv\Scripts\python.exe -B prototypes/build-data.py`. Công cụ đọc dữ liệu gốc và chỉ ghi vào thư mục prototype. Thiết kế chi tiết nằm trong [docs/ui-ux](../docs/ui-ux/SCREEN_SPECIFICATIONS.md).

## Kiểm tra đã thực hiện

- Chrome headless qua DevTools kiểm tra **196 cấu hình** từ 14 route × 7 độ rộng (320, 375, 390, 768, 1024, 1440, 1920 px) × 2 theme. Kiểm tra một vùng chính có tiêu đề, không tràn ngang toàn trang và ảnh đang thấy không lỗi. Đã xem trực quan ảnh chụp Dashboard 1440 và 320 px, cùng màn hình làm bài tối 390 px có hai ảnh. Kiểm tra trình duyệt mở bằng `file://`.
- Chrome tải và giải mã **319/319 ảnh**. Đã thử nhãn và thứ tự hai biển câu 362, mở ảnh và Escape về nút mở, dấu trang, xác nhận câu ôn, danh sách câu sai, tạo đề, chọn phương án, khôi phục sau reload, nộp, làm lại cùng đề, tự nộp khi quá hạn, drawer và System Mode. Không ghi nhận ngoại lệ JavaScript trong lượt này.
- Đã kiểm tra skip link bằng Tab/Enter, phím chuyển câu, focus ban đầu và phục hồi focus của dialog, reduced motion và 13 cặp màu mỗi theme. Cặp chữ thông thường kiểm tra được có tỷ lệ thấp nhất 5,73:1 ở theme sáng và 6,44:1 ở theme tối. Cặp viền trường nhập/focus thấp nhất lần lượt 3,61:1 và 5,02:1.
- Kiểm tra thêm viewport di động giả lập cảm ứng 390 px, hộp thoại nộp nằm trong khung. Đề hạng B sinh đúng phân bổ 8/1/1/1/9/9 và một câu điểm liệt trong 1.200 giây. Kiểm tra ba nhánh chấm điểm liệt đúng, sai và bỏ trống ở ngưỡng cần xác minh.
- Dữ liệu giai đoạn 1 đạt lại 12/12 validation và 8/8 unit test, ở chế độ đọc.

Còn cần kiểm tra với trình đọc màn hình, thiết bị vật lý và bổ sung mô tả tương đương cho ảnh phụ thuộc nội dung thị giác trước khi kết luận phù hợp WCAG 2.2 AA. Icon nét đơn và font fallback chạy cục bộ. Font Be Vietnam Pro tự lưu trữ và thư viện Lucide thuộc phần triển khai giao diện production.

