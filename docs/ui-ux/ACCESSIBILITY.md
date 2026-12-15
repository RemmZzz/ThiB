# Khả năng truy cập

Giai đoạn 5 dùng alt để định danh ảnh theo ID câu và nhãn nguồn khi có. Kho 319 ảnh chưa có mô tả tương đương đã thẩm định cho câu phụ thuộc vào biển báo hoặc sa hình. ThiB giữ ảnh và phóng to theo tỷ lệ. Việc viết và đối chiếu mô tả cùng kiểm thử screen reader được theo dõi trong [nợ kỹ thuật](../TECHNICAL_DEBT.md).

Mục tiêu là **WCAG 2.2 AA**. Chữ thường tối thiểu 4,5:1, chữ lớn 3:1 và viền chức năng hoặc trạng thái cần nhận biết 3:1. Sản phẩm đặt mục tiêu vùng chạm 44 × 44 px cho thao tác chính. Kiểm tra reflow ở 320 CSS px và bảo đảm header hoặc thanh dưới không che phần tử có focus. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) · [Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum).

- HTML khai báo `lang="vi"`, có skip link, một vùng chính, navigation có tên và thứ bậc heading. Tiêu đề tài liệu cập nhật khi đổi màn hình.
- Link dùng để chuyển màn hình. Button dùng cho mở dialog, chấm, nộp, đánh dấu. Nút icon có tên truy cập cụ thể và phần SVG trang trí dùng `aria-hidden`. Cờ dùng `aria-pressed`, menu hiện tại dùng `aria-current`.
- Radio native được gom theo câu và gắn label toàn hàng. Người dùng có thể Tab đến nhóm rồi dùng phím mũi tên. Khi bật phím tắt, ←/→ chuyển câu ngoài vùng nhập liệu và 1–4 chọn phương án. Vùng câu mới nhận focus sau khi chuyển.
- Dialog dùng tên từ heading, Escape đóng, giữ focus trong dialog và trở về nút mở khi còn tồn tại. Xác nhận phá hủy đặt focus ban đầu vào Hủy. Điều hướng sau khi nộp đặt focus vào vùng chính của kết quả.
- Đọc đúng/sai bằng nhãn và icon. Câu chưa làm dùng nét đứt, câu đã làm có trạng thái đã trả lời trong tên và ký hiệu trực quan, câu đánh dấu có cờ. Thời gian dùng chữ số, thông báo ở mốc 5 phút, 1 phút và hết giờ, tránh phát thông báo mỗi giây.
- Ảnh có tên truy cập gắn với câu, nút mở có tên “Phóng to…”, ảnh đánh số theo nguyên bản. Các alt text ngắn trong prototype chỉ xác định hình và vị trí. Để hoàn tất khả năng truy cập cho bài thi phụ thuộc ảnh, cần xây dựng và duyệt mô tả tương đương cho biển báo/sa hình, giữ độ khó và tránh lộ đáp án.
- Biểu đồ có danh sách hoặc bảng giá trị. Trạng thái loading, kết quả tìm kiếm, thao tác lưu và thông báo lỗi dùng thông báo phù hợp. Reduced motion ưu tiên thay đổi tức thì.
- Xem trước bản sao đặt focus ở thông tin đầu tiên để đọc cảnh báo trước. Hộp thoại đặt lại dữ liệu đặt focus vào Hủy. Nhãn kết quả và số liệu đồ thị có nội dung chữ.
- Kiểm thử bản triển khai trên trình đọc màn hình NVDA, VoiceOver hoặc tương đương, zoom thực tế, forced colors và thao tác chạm. Điều kiện WCAG của bản production cần đối chiếu trên bản phát hành.

