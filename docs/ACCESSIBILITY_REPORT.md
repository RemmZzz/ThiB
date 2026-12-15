# Báo cáo Accessibility

Giai đoạn 8 dùng DOM, DevTools Accessibility Tree và thao tác phím thật trong profile Chrome riêng. ThiB hướng tới WCAG 2.2 AA. Phạm vi này xác nhận các luồng cụ thể và xác định các việc còn mở.

| Phần | Kiểm tra |
| --- | --- |
| Cấu trúc và nhãn | `lang=vi`, tiêu đề route, landmark `main`, nhãn combobox, checkbox, dialog và radio qua AX tree |
| Bàn phím | Tab tới skip link, chuyển lên vùng chính, chọn đáp án bằng phím, Escape hủy hộp thoại, focus xuất phát và trả về nút mở |
| Modal | Quay vòng ở mép danh sách điều khiển. Tái hiện focus ra vùng trình duyệt ở hộp reset khi nút xác nhận bị vô hiệu hóa, rồi sửa vòng Tab/Shift+Tab |
| Đồng hồ | Có role timer và tên truy cập. `aria-live=off` cho số giây. Vùng status tách riêng chỉ đổi khi đến mốc |
| Tương phản và vùng bấm | Đo mẫu tiêu đề và nút chính ở hai theme. Đo radio và nút nộp trong viewport 390 px |
| Chuyển động | Kiểm tùy chọn lưu của ThiB và `prefers-reduced-motion` qua độ dài transition đã tính |
| Ảnh | Dùng kích thước từ nguồn, nhãn nhận diện ảnh theo câu, phóng to, Escape và trả focus |
| Reflow | 320–1920 CSS px, viewport thấp và 320 px ở DPR 2. Kiểm tra zoom thực và safe-area vật lý còn mở |

Ảnh biển báo và sa hình vẫn dùng alt định danh. Mô tả nội dung tương đương đã thẩm định còn thiếu. Chưa kiểm thử NVDA, VoiceOver, TalkBack, axe-core hoặc thiết bị vật lý. [Bằng chứng AX](../reports/phase8/accessibility/chromium-ax.json)

Mẫu Cài đặt có tỷ lệ tương phản tiêu đề 17,12:1 ở Sáng và 14,18:1 ở Tối. Nút chính đo được 6,62:1 và 6,53:1. Phương án và nút nộp ở 390 px đều đạt tối thiểu 44 px ở mỗi chiều. Lượt thử AX ghi nhận focus quay vòng, Escape đóng và trả focus về điều khiển mở.
