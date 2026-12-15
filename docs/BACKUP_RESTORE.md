# Sao lưu và khôi phục

## Định dạng

Tệp JSON `thib-backup-YYYY-MM-DD-HHmmss.json` lấy ngày giờ địa phương. Phong bì có `format: "thib-backup"`, `backupVersion: 1`, `schemaVersion: 1`, `appVersion`, `questionBankVersion`, `exportedAt` dạng ISO UTC và `payload`. Payload là dữ liệu snapshot đã cam kết, gồm progress, đánh dấu, phiên và tổng kết ôn, kết quả, phiên thi đang mở, hoạt động, cài đặt, thế hệ dữ liệu và ID bài thi đã xóa. Danh sách câu sai được dẫn xuất từ progress. Ngân hàng, PDF và ảnh nằm ngoài payload.

Xuất dùng Blob, URL tải cục bộ và thu hồi URL sau khi kích hoạt tải. CSV ở Lịch sử thi phục vụ đọc bằng bảng tính. Chỉ bản sao JSON thuộc định dạng trên có thể khôi phục.

## Nhập

1. Kiểm tra kích thước tệp tối đa 16 MiB trước khi đọc.
2. Parse JSON, loại khóa bị lặp và các khóa `__proto__`, `constructor`, `prototype`, kể cả khi viết dưới dạng escape.
3. Kiểm tra phong bì, phiên bản, ngân hàng, cấu trúc, kiểu, timestamp, lựa chọn, trạng thái, deadline, bộ đếm và kết quả. Kết luận bài cũ được đối chiếu với cấu hình chụp của bài đó. Phiên mô phỏng đang mở cần cấu hình tương ứng đã được hỗ trợ tại ngày bắt đầu. Dữ liệu JSON có thể được chỉnh bằng tay và chỉ được kiểm tra về cấu trúc và tính nhất quán.
4. Xem trước ngày tạo, dung lượng, schema, ngân hàng, tiến độ, đánh dấu, lịch sử, phiên và mặc định. Các giá trị thay đổi có đối chiếu với bản hiện tại. Có cảnh báo nếu thay bài thi đang mở và nút xuất bản hiện tại.
5. Chọn Thay thế dữ liệu trong hộp xác nhận để ghi toàn bộ qua một lần `setItem`. Nếu bị lỗi quota hoặc phiên xem trước đã cũ, bản cam kết trước được giữ. Hủy trước khi xác nhận giữ nguyên tất cả dữ liệu.

Import hỗ trợ phong bì backup v1 chứa storage v0 hoặc v1. Bản v0 thêm giao diện Theo hệ thống khi thiếu. Phiên Practice cũ chuyển sang mô hình 2 theo migration hiện có. Giao diện ghi rõ chuyển đổi phiên bản. Bản lưu trên thiết bị bị lỗi có thể được thay sau khi xem trước và xác nhận nếu bản thô vẫn khớp lúc xem trước. Nếu đã có bài thi kết quả và kèm phiên cũ hợp lệ cùng ID, giữ kết quả và bỏ phiên dư kèm thông báo.

Khôi phục giữ nguyên ID, thứ tự câu, cấu hình, đáp án và deadline. Khi phiên hết hạn hoặc đã được khóa, cơ chế Exam hoàn tất giao dịch sau khi bản sao đã ghi. Dấu phiên đã nộp chống cộng tiến độ lặp. ThiB cung cấp chuyển dữ liệu bằng tệp giữa thiết bị dùng cùng ngân hàng. Việc tiếp tục thời gian làm bài dựa trên deadline và đồng hồ thiết bị.
