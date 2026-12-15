# Layout hệ thống

## App shell

Desktop có sidebar 244 px, header 64 px và nội dung chính tối đa 1440 px. Sidebar nhóm Trang chủ, Học tập, Thi thử, Cá nhân. Chế độ thu gọn dùng rail 76 px và giữ tên truy cập của link. Gutter tăng từ 16 đến 40 px. Trang chủ dùng hero toàn chiều rộng, hàng chỉ số, lưới tiến độ chương và cột mục tiêu học/kết quả gần nhất. Ngân hàng và ôn tập đặt luồng đọc từ trên xuống, bộ lọc trước danh sách, điều hướng trang sau danh sách.

Tablet dùng rail 76 px. Thu lưới Dashboard và Exam theo chiều rộng. Mobile thay sidebar bằng header thương hiệu/tìm kiếm/theme và bottom navigation gồm Trang chủ, Câu hỏi, Ôn tập, Thi thử, Thêm. Thêm mở danh sách chức năng bằng dialog với focus giữ bên trong. Padding dưới nội dung bằng chiều cao thanh, safe area và khoảng đệm. Các trang dài cuộn theo trục dọc.

## Exam shell

Header riêng chứa đường về trang chủ và đồng hồ số. Mở trang chủ vẫn giữ phiên và thời hạn. Thân đề đặt câu hỏi, ảnh, phương án theo một trục đọc. Desktop từ 954 px dùng cột phụ 280–340 px cho navigator, bám theo header. Ở màn hình nhỏ, navigator mở qua nút “Danh sách câu”. Thanh thao tác chứa Câu trước, Câu tiếp, Danh sách câu khi cần và Nộp bài. Thanh này nằm trong luồng tài liệu để giữ vùng đọc ở 320 px và trên bàn phím ảo. Giữ thứ tự Tab theo thứ tự đọc. Bài đang làm không dùng glass, biểu đồ hoặc hiệu ứng chuyển động.

```text
Ứng dụng desktop               Bài thi desktop
Sidebar | Header               Về trang chủ             19:59
        | Main                 Tiến độ       | Danh sách câu
        | Các thẻ và danh sách Câu, ảnh, đáp án | Chú giải
        |                      Trước · Tiếp · Nộp bài
```

## Modal và ảnh

Modal thường rộng tối đa 560 px, xem ảnh tối đa 1000 px, đều chừa lề 12 px và có vùng cuộn nội bộ. Mobile dùng dialog điều hướng dạng hai cột và tránh thanh dưới bằng top layer. Ảnh câu hỏi nằm trước phương án, theo đúng thứ tự và tỉ lệ gốc. Phóng lớn giữ toàn bộ ảnh trong vùng cuộn có bàn phím. Riêng câu 362, hai biển có nhãn “Biển 1” và “Biển 2” ngay dưới ảnh tương ứng.

