# Responsive design

Thiết kế theo CSS pixel. Grid dùng `minmax(0, 1fr)` và cho chữ tiếng Việt xuống dòng tự nhiên. Trạng thái, nút nhóm và action theo hàng có wrap. Ảnh dùng chiều rộng tối đa theo container, chiều cao tự động và vùng xem phóng to độc lập.

| Viewport | Điều hướng | Nội dung và bài thi |
| --- | --- | --- |
| 320 px | Header gọn, thanh dưới 5 mục | Hero xếp dọc, chỉ số 2 cột, chương 1 cột. Field phức tạp dùng cột hẹp hoặc kéo dài xuống dòng. Phương án có vùng chạm đầy đủ. Navigator qua dialog |
| 375 px | Thanh dưới và drawer | Giữ một cột đọc, nhóm nút có thể xuống dòng, số liệu và đường dẫn dài wrap |
| 390 px | Thanh dưới và drawer | Ảnh dài thu theo chiều ngang, hai ảnh nhỏ có thể cùng hàng nếu đủ chỗ |
| 768 px | Rail 76 px | Dashboard và bài thi một cột chính, chương 2 cột, bộ lọc có thể dùng 2 cột |
| 1024 px | Rail 76 px | Dashboard hai vùng, navigator cột phải độc lập |
| 1440 px | Sidebar 244 px, có thu gọn | Hero và chỉ số theo hàng, layout kép cho Dashboard và bài thi |
| 1920 px | Sidebar 244 px, nội dung căn giữa | App tối đa 1440 px; vùng làm bài tối đa 1160 px |

Breakpoint chính là 480, 768, 954 và 1200 px. Tại 320 px cần thử tiêu đề chương dài, mục không có ảnh, ảnh có hai biển, hộp thoại nộp và footer khi nội dung cuộn. Tại tablet thử chế độ dọc/ngang. Ở desktop kiểm tra sidebar thu gọn và không gian cạnh navigator. Phóng trang 200%, kiểm tra reflow tương đương 320 CSS px và tăng text spacing để phát hiện chữ cắt. Vùng ảnh zoom và danh sách câu dài có thể tự cuộn trong khung có nhãn truy cập.

