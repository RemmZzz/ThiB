# Yêu cầu chức năng

| Mã | Module | Tiêu chí chấp nhận |
| --- | --- | --- |
| M01 | Dashboard | Hiển thị tổng câu, đã ôn, chưa ôn, đã trả lời đúng, thường sai, tiến độ 6 chương và bài gần nhất. Cung cấp nút tiếp tục phiên thi đang mở. |
| M02 | Question Bank | Duyệt đủ 600 ID, tìm theo ID hoặc nội dung tiếng Việt, kết hợp lọc chương và điểm liệt. Hiển thị ảnh đúng thứ tự, mở đáp án theo thao tác và thêm hoặc bỏ đánh dấu. |
| M03 | Practice | Chọn toàn bộ hoặc từng chương, trả lời và hiển thị đáp án theo cài đặt, chuyển trước/sau, lưu vị trí và tiếp tục. Một lượt mới cho phép làm lại cùng câu. |
| M04 | Random Exam | Mặc định 50 câu, cho chỉnh số câu, thời lượng và số câu điểm liệt. Fisher–Yates chọn ID duy nhất, giữ thứ tự phương án. Có bảng câu, cờ xem lại, lưu lựa chọn, phục hồi khi tải lại và tự nộp khi hết giờ. |
| M05 | Official Exam | Sinh đề từ cấu hình hạng B đã xác minh, phù hợp ngày bắt đầu, kho câu và phân bổ. Hiển thị nguồn và thời hạn áp dụng. Khi thiếu căn cứ, giải thích tại màn hình cấu hình và khóa tạo đề theo cấu hình đó. |
| M06 | Critical Questions | Liệt kê đủ 60 câu của ngân hàng 2025. Ôn theo thứ tự hoặc ngẫu nhiên và hiển thị số câu đã nắm vững. |
| M07 | Wrong Questions | Ghi nhận lựa chọn sai đã chấm, hiển thị số lần sai, xếp thứ tự ưu tiên và mở lượt ôn từ danh sách. |
| M08 | Bookmarks | Đánh dấu bền vững theo ID, bỏ đánh dấu, xem danh sách và ôn riêng. Cờ xem lại của bài thi thuộc phiên thi. |
| M09 | Exam Results | Hiển thị đúng, sai, bỏ trống, tỷ lệ, thời gian, từng đáp án và câu thuộc nhóm điểm liệt đã chọn sai. Chế độ sát hạch còn có đánh giá theo bộ quy tắc đã lưu. |
| M10 | Exam History | Danh sách theo thời điểm, lọc theo chế độ, xem kết quả cũ, tạo lượt mới từ đúng đề cũ và xóa một mục hoặc toàn bộ lịch sử sau xác nhận. |
| M11 | Statistics | Tiến độ toàn bộ và từng chương, tỷ lệ chính xác, biểu đồ theo lần thi, câu thường sai và mức độ nắm vững 60 câu điểm liệt. |
| M12 | Settings | Chọn sáng/tối, thiết lập mặc định đề ngẫu nhiên, hình thức hiển thị đáp án ôn tập, xuất/nhập bản sao JSON và đặt lại tiến độ có xác nhận. |

## Yêu cầu chất lượng

- Đọc và điều hướng bằng bàn phím, có nhãn truy cập cho nút ảnh và phương án. Kết quả, câu được đánh dấu và cảnh báo đồng hồ có văn bản hoặc biểu tượng kèm nhãn. Thông báo thời gian theo mốc, tránh đọc từng giây.
- Dùng câu hỏi, ảnh, phương án và ID từ cùng phiên bản ngân hàng. Kiểm tra ảnh lỗi và thông báo địa chỉ bị thiếu, đồng thời giữ văn bản và điều hướng câu.
- Dữ liệu học tập chỉ lưu trong trình duyệt và tệp người dùng chủ động xuất. Giao diện thể hiện trạng thái lưu và thông báo lỗi khi trình duyệt chặn ghi hoặc hết dung lượng.
- SPA triển khai tĩnh trên Vercel. PWA hỗ trợ tiếp tục học ngoại tuyến khi tài nguyên tương ứng đã lưu. Việc nộp bài dựa trên thời hạn lưu cục bộ.
- Hiển thị trạng thái rỗng cho lịch sử, danh sách câu sai, đánh dấu và bộ lọc. Nhập tệp và thao tác xóa cần thông báo tác động trước khi xác nhận.

Các định nghĩa đo lường và giới hạn đề nằm trong [Business rules](BUSINESS_RULES.md). Ma trận kiểm thử nằm trong [Test plan](TEST_PLAN.md).

