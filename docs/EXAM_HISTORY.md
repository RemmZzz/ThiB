# Lịch sử thi

Trang `/history` đọc các `ExamResult` còn trong `examHistory.resultsById`. Tên hiển thị lấy từ loại đề. Mỗi thẻ ghi thời điểm hoàn thành theo múi giờ địa phương, điểm trên tổng số câu, độ chính xác, đúng/sai/bỏ trống, thời gian làm bài, kiểu nộp và kết luận. Đề mô phỏng hiển thị ID quy tắc đã chụp. Tổng quan tính trên toàn bộ lịch sử còn lưu.

Bộ lọc loại đề, kết luận và ngày có thể dùng cùng lúc. Các mốc 7 và 30 ngày tính cả hôm nay. Khoảng tùy chỉnh bao gồm cả hai ngày đầu và cuối. Ngày bắt đầu sau ngày kết thúc báo lỗi tại trường. Sắp xếp theo mới nhất, cũ nhất, tỷ lệ chính xác cao/thấp hoặc thời gian làm bài ngắn nhất. Khi bằng nhau, dùng thời điểm hoàn thành rồi ID để thứ tự ổn định.

Trang hiển thị 10, 20 hoặc 50 mục. Thay đổi bộ lọc, thứ tự hoặc kích thước trang về trang đầu. Xóa mục cuối trang chuyển tới trang còn dữ liệu. Lịch sử rỗng, lọc rỗng, bản lưu không đọc được và kết quả đã xóa có thông báo riêng.

Trang kết quả hiện hành tiếp tục phục vụ chi tiết và bộ lọc đáp án. Liên kết xem lại đáp án mở `/exam/result/:examId?review=1` và đưa focus đến phần đáp án. Các nút luyện lại dùng thứ tự ID của kết quả đã lưu. Làm lại tạo phiên với ID mới, dùng cấu hình và đề cũ khi phiên bản ngân hàng tương thích và quy tắc sát hạch còn khả dụng.

Xóa một bài hoặc xóa toàn bộ lịch sử yêu cầu xác nhận. Xóa chỉ gỡ kết quả, giữ tiến độ tích lũy, câu sai, nắm vững, đánh dấu, phiên đang mở và hoạt động theo ngày. Dấu `deletedById` chặn tái sử dụng examId đã ghi nhận. Các chỉ số và biểu đồ dựa trên lịch sử cập nhật sau lần ghi thành công.

CSV xuất mọi bài phù hợp bộ lọc theo thứ tự hiện tại. Tệp dùng UTF-8 BOM, CRLF, ngày giờ ISO UTC và thời lượng theo giây. Cột văn bản được quote và escape cho Excel. Ô có tiền tố công thức được thêm dấu nháy đơn. Sao lưu để khôi phục dùng JSON qua Cài đặt.
