# Practice Engine

Các trang ôn dùng `QuestionRepository` để đọc bộ 2025. `practiceEngine.ts` thực hiện chọn câu, chuyển vị trí, chấm và kết thúc bằng hàm TypeScript thuần. Zustand nhận hành động từ React và gọi engine bên trong giao dịch của `LearningStorage`. Mỗi hàm nhận bản lưu và thời điểm, rồi trả về bản lưu mới hoặc chính bản cũ nếu thao tác không còn hợp lệ.

## Tạo và sử dụng phiên

- Phạm vi gồm toàn bộ, từng chương, điểm liệt, từng sai, cần ôn lại, đã đánh dấu, chưa học, chưa nắm vững và một ID cụ thể. Nhóm điểm liệt có thể kết hợp với bộ lọc chưa học, chưa nắm vững, từng sai hoặc cần ôn lại.
- Nguồn câu là danh sách ID. Chế độ lần lượt sắp ID tăng dần. Chế độ ngẫu nhiên trộn Fisher–Yates trên một mảng mới trước khi lấy giới hạn. Test có thể truyền hàm ngẫu nhiên. Câu trùng văn bản giữ ID riêng và phương án giữ thứ tự nguồn.
- Số câu có thể là toàn bộ, 10, 20, 30, 50 hoặc một số nguyên tùy chỉnh trong phạm vi khả dụng. Kiểm tra số lượng khi mở phiên dựa trên bản lưu mới nhất. Phạm vi rỗng hiển thị trạng thái riêng.
- Giai đoạn 7 bổ sung mặc định thứ tự và số lượng từ Cài đặt, cùng tùy chọn tự chuyển đến câu chưa chấm sau xác nhận. Các phiên đã lưu giữ danh sách và chế độ của mình. `regular-review` lọc câu thường có kết quả gần nhất là sai. [Cài đặt](SETTINGS.md)
- Mỗi phiên bắt đầu với ID sinh ngẫu nhiên, thứ tự ID cố định, vị trí đầu tiên và bản nháp rỗng. Đổi bookmark hoặc trạng thái học chỉ ảnh hưởng lần chọn phạm vi tiếp theo.
- Có thể chuyển câu trước khi xác nhận. Khi quay lại, lựa chọn nháp hoặc đáp án đã xác nhận được phục hồi đúng câu. Giao diện dùng số 1–4, Enter và hai phím mũi tên khi focus ở ngữ cảnh nội dung. Các điều khiển nhập và hộp thoại xử lý bàn phím theo hành vi riêng.

## Chấm và khóa kết quả

`gradeAnswer` kiểm tra từng ID phương án và so sánh tập ID với `correctAnswerIds`. Bộ 2025 có một đáp án đúng mỗi câu, nên giao diện chọn một radio. Khi xác nhận, engine kiểm tra phiên còn mở, đúng câu hiện tại, đúng phương án nháp và chưa có kết quả cho khóa phiên–câu. Kết quả và bộ đếm tiến độ cùng được ghi trong một snapshot. Chế độ phản hồi tức thì làm nổi bật đáp án chính xác. Chế độ theo yêu cầu chấm ngay và mở đáp án khi người học chọn xem. Nội dung phản hồi dựa trên đáp án nguồn.

Nhiều lần nhấn xác nhận, lệnh đến muộn sau khi chuyển câu, lệnh từ tab đang giữ ID phiên cũ và lệnh đến sau khi phiên hoàn thành không tạo lần chấm mới. Xem chi tiết ở [Storage schema](STORAGE_SCHEMA.md).

## Vòng đời và tổng kết

Phiên mở tự kết thúc khi xác nhận hết các câu. Người học cũng có thể xác nhận kết thúc sớm hoặc thay phiên. ThiB lưu số câu đã chấm từ map kết quả và giữ bản nháp của các câu chưa xác nhận. Tổng kết tính độ chính xác theo số xác nhận, tỷ lệ hoàn thành theo số câu trong phiên và thời lượng từ lúc bắt đầu đến lúc hoàn thành, kể cả thời gian rời trang.

Người học có thể xem lại từng câu, mở đáp án, làm lại cùng thứ tự ID hoặc tạo phiên mới gồm nhóm câu sai/chưa xác nhận. Mỗi thao tác làm lại tạo ID mới và giữ tổng tiến độ tích lũy. Bản lưu giữ phiên hiện tại và tối đa một tổng kết liền trước. Practice dùng số liệu học tập và không áp dụng ngưỡng sát hạch.
