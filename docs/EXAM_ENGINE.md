# Exam Engine

ThiB dùng `QuestionRepository` và các hàm TypeScript thuần trong `examEngine.ts` để sinh đề, kiểm tra đáp án, khóa phiên và chấm. Zustand gọi engine trong giao dịch do `LearningStorage` quản lý. Exam Layout và các trang React chỉ hiển thị snapshot đã lưu và gửi hành động.

## Sinh đề

- Đề luyện mặc định có 50 câu, 35 phút và chính xác một câu điểm liệt. Cho phép 1–600 câu, thời lượng 1–180 phút hoặc không giới hạn. Số câu điểm liệt tối thiểu là `max(0, số câu − 540)` và tối đa là `min(số câu, 60)`. Trường cấu hình là số cần lấy chính xác.
- Tách các tập câu thường và điểm liệt. Với đề hạng B chuyển tiếp, chia tiếp tập câu thường thành sáu tập chương loại trừ nhau. Fisher–Yates chọn ID trong từng tập rồi trộn danh sách cuối. RNG có thể truyền vào test. Hàm bảo toàn dữ liệu nguồn, thứ tự phương án và ID của các câu trùng văn bản.
- Phiên lưu danh sách ID, ID mới, snapshot quy tắc và phiên bản ngân hàng trước khi điều hướng. Làm lại lấy đúng danh sách và thứ tự trong kết quả đã lưu, tạo ID và deadline mới. Đề sát hạch hết hiệu lực bị chặn làm lại dưới nhãn hiện hành.

## Phiên và đồng hồ

Phiên có đáp án cuối, danh sách đánh dấu xem lại riêng, vị trí, `startedAt`, `updatedAt` và `expiresAt`. Đề không giới hạn ghi deadline rỗng. Khi thử sửa, engine kiểm tra đúng phiên, đúng câu hiện tại, phương án hợp lệ và hạn trước khi ghi. Thao tác chọn, đổi, bỏ đáp án và đánh dấu cập nhật bản nháp.

Hạn đề có giờ bằng timestamp bắt đầu cộng thời lượng. Đồng hồ hiển thị từ hiệu của deadline và thời gian hiện tại, làm tròn lên theo giây. Bộ theo dõi đặt bên ngoài route làm bài để kiểm tra khi tải, chuyển route, tab được mở lại hoặc cửa sổ nhận focus. Trong cùng tab, đồng hồ kết hợp thời gian hệ thống và thời gian đơn điệu để tránh kéo dài khi đồng hồ lùi. Khi đóng trình duyệt, ThiB chốt bài hết hạn ở lần mở lại từ đáp án cuối đã lưu. Việc đổi đồng hồ trước khi mở lại có thể ảnh hưởng thời gian vì ứng dụng dùng đồng hồ cục bộ.

## Nộp và khôi phục lỗi

Luồng nộp đọc bản mới nhất, ghi dấu khóa nhỏ `submitRequestedAt`, rồi ghi lịch sử và tiến độ cùng lúc trong snapshot kết quả. Deadline thắng nếu phiên đến hạn trước khi giao dịch đầu tiên chốt dấu khóa. Dấu đã chốt trước hạn giữ nguyên thời điểm nộp thủ công khi retry. Thao tác khóa từ chối cập nhật đáp án và thay bài. Sau khi ghi thành công, examId có đúng một kết quả và phiên hoạt động được dọn trong cùng giao dịch.

Khi kết quả vượt quota, ThiB giữ phiên đã khóa cùng đáp án, báo lỗi và cho thử lưu lại. Dấu khóa đã lưu cho phép khôi phục sau reload hoặc từ tab khác. Khi trình duyệt từ chối cả lần ghi dấu khóa, tab đang mở giữ yêu cầu nộp trong bộ nhớ và bản đáp án đã lưu trong LocalStorage. Tải lại có thể mất yêu cầu nộp thủ công chưa ghi được. Phiên có giới hạn tiếp tục bị chặn khi đến deadline. [Storage Schema](STORAGE_SCHEMA.md)

Lịch sử giữ các bài đã nộp đến khi người dùng xác nhận xóa. ThiB ghi dấu ID của bài đã xóa để bảo toàn bộ đếm học tập tích lũy và chống ghi nhận lặp. Khi đã có phiên mở, tạo đề khác yêu cầu xác nhận bỏ phiên cũ. Phiên bỏ trước khi nộp kết thúc mà không tạo điểm hay lịch sử. [Quản lý lưu trữ](STORAGE_MANAGEMENT.md)
