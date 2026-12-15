# Schema lưu trữ học tập

LocalStorage dùng khóa `thib.learning`, tách khỏi prototype. Phong bì hiện tại giữ `schemaVersion: 1`, `revision`, `updatedAt` và `data.bankVersion`. Ngân hàng, ảnh và nguồn quy tắc nằm trong tài nguyên phát hành.

## Mô hình

- `progress.practiceSession` giữ phiên đang mở hoặc vừa kết thúc. `progress.lastPracticeSession` tùy chọn giữ phiên đã kết thúc liền trước khi tạo phiên mới. Trường này lưu tối đa một snapshot cũ.
- Practice mới có `modelVersion: 2` trong phiên. Phiên lưu ID, phạm vi, thứ tự ID, vị trí, lựa chọn chưa xác nhận, kết quả đã chấm, các ID đã mở đáp án, thời gian bắt đầu/cập nhật/kết thúc và lý do kết thúc. `completedAt` rỗng biểu thị phiên đang mở.
- `progress.byQuestionId` bổ sung tùy chọn `lastOptionId`. Bộ đếm lượt và trạng thái nắm vững là dữ liệu dẫn xuất. Bookmark vẫn lưu theo ID và thời điểm.

## Migration và xác minh

Service nhận diện bản v0 đã được hỗ trợ, thêm mặc định giao diện theo hệ thống khi thiếu và đọc thành v1. Phiên ôn cũ được kiểm tra theo hình dạng cũ, rồi đổi sang mô hình 2 khi có kho câu thật. Kết quả cũ được đối chiếu với đáp án để hiển thị, gắn dấu `legacy` và khóa chấm lại. Migration giữ bộ đếm và bookmark cũ. Timestamps lịch sử của phiên được suy ra từ thời điểm trả lời và thời điểm bản lưu khi thiếu dữ liệu. Bản cũ không lưu chế độ trộn nên giữ đúng danh sách đã lưu và dùng nhãn lần lượt mặc định.

Migration chạy trong bộ nhớ. Snapshot chỉ được ghi sau hành động lưu hợp lệ. Các bản frontend cũ có thể từ chối các trường mở rộng của giai đoạn 5 vì bộ đọc cũ dùng schema nghiêm ngặt.

Zod xác minh kiểu, ID duy nhất, thứ tự vị trí hợp lệ, timestamp, trạng thái và liên kết các map. Lớp storage dùng ngân hàng đang tải để kiểm tra ID câu, ID phương án, phạm vi chương/điểm liệt và kết quả. Bản ghi chấm mới phải có bằng chứng tương ứng trong tiến độ. Dữ liệu hỏng, khác phiên bản ngân hàng hoặc thuộc phiên bản tương lai được giữ nguyên và có thông báo. Lỗi quota giữ cả phiên và tiến độ ở bản đã cam kết để có thể thử lại.

## Giao dịch và nhiều tab

Tất cả thay đổi dùng cùng khóa Web Locks `thib.learning.write` nếu trình duyệt hỗ trợ. Callback đọc lại bản ghi, kiểm tra phiên–câu, tạo snapshot rồi gọi `setItem` một lần. Zustand chỉ công bố sau khi thành công. Sự kiện `storage` đọc bản mới từ tab khác. Sau lần chấm đầu tiên, các lần chấm lặp không tạo revision mới.

Nếu thiếu Web Locks, giao diện ôn tập yêu cầu dùng một tab để chỉnh sửa. Service so revision đã đọc và snapshot thô ngay trước khi ghi để phát hiện xung đột quan sát được. Nếu phát hiện, service đọc lại và báo người dùng thử lại. Kiểm tra này có giới hạn khi hai tab ghi cùng lúc ngay sau bước so sánh, vì LocalStorage không cung cấp thao tác so rồi ghi nguyên tử.

## Exam giai đoạn 6

Phong bì v1 giữ các trường Practice và tùy chọn cũ. Đề mới bổ sung `rulesVersion: 1`, `updatedAt` và `submitRequestedAt` khi đã khóa. Bản cũ dạng timestamp số tiếp tục đọc được, còn đề luyện không giới hạn biểu thị thời lượng và deadline bằng `null`. Các trường mới tùy chọn trên bản cũ. Dữ liệu của prototype nằm ở khóa khác.

Service xác minh ID, phương án có thật, tổng quota, vị trí và deadline của active exam trước khi cho sửa. `examHistory.resultsById` dùng examId, kiểm tra tổng điểm và tính nhất quán của snapshot đáp án đã chụp. Bước ghi kết quả đặt active exam về rỗng và cập nhật progress và lịch sử trong cùng lần `setItem`. Nộp lại một ID đã có kết quả trở thành thao tác rỗng. Dấu khóa trung gian cho phép tiếp tục nộp sau reload hoặc quota, bằng đáp án và timestamp đã khóa. Nếu cả dấu khóa không thể ghi, tab giữ yêu cầu nộp trong bộ nhớ và cho thử lại.

Quy trình ghi dùng cùng khóa Web Locks với Practice. Khi thiếu khóa, chỉ dùng một tab chỉnh sửa và báo xung đột quan sát được. Việc thay đổi phiên bản ngân hàng của phong bì cần luồng di chuyển dữ liệu riêng.

## Mở rộng Giai đoạn 7

Giữ schema v1 vì mọi trường bổ sung đều tùy chọn. Bản cũ đọc trực tiếp, giữ tiến độ và phiên, với mặc định tương đương trước đây. Frontend cũ có thể từ chối bản lưu có trường mới do schema chặt.

- `settings.practice` giữ thứ tự, giới hạn và tự chuyển câu. `settings.shortcuts`, `settings.reducedMotion` và `settings.randomExam.untimed` lưu trải nghiệm và giờ mặc định. `practiceSession.answerReveal` và `autoAdvance` giữ lựa chọn áp dụng cho phiên.
- `activity` ghi `startedAt` và các bộ đếm theo ngày địa phương. Bản cũ bắt đầu có hoạt động khi có giao dịch ghi lượt mới.
- `examHistory.deletedById` giữ ID đã ghi nhận mà kết quả đã bị xóa. Lịch sử bỏ giới hạn 40 bài. Dung lượng và các thao tác xuất/xóa có trong Cài đặt.
- `generation` đổi khi Replace, đặt lại tiến độ hoặc xóa toàn bộ. Giao dịch cũ bị chặn nếu thế hệ đã đổi. Import còn kiểm tra revision từ lúc xem trước.

Luồng ghi thường giữ nguyên bản lưu không đọc được. Replace đã xác nhận có thể khôi phục trên bản đó nếu chuỗi thô vẫn khớp lúc xem trước. Xem [Quản lý lưu trữ](STORAGE_MANAGEMENT.md) và [Sao lưu và khôi phục](BACKUP_RESTORE.md).
