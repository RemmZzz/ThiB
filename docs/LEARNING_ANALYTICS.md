# Phân tích và đề xuất học tập

## Đánh giá chương

Các ngưỡng đặt tại `assessmentThresholds` và có kiểm thử biên. Mẫu tối thiểu bằng số nhỏ hơn giữa 10 và 20% số câu của chương, với phần trăm làm tròn lên. Mẫu đếm ID đã học duy nhất. Dưới mức này, chương mang nhãn Chưa đủ dữ liệu. Khi đủ dữ liệu, dưới 70% là Cần cải thiện, từ 70% đến dưới 85% là Đang củng cố, và từ 85% là Kết quả tốt. Tỷ lệ là số lượt đúng chia tổng lượt hợp lệ trong chương.

Chương cần cải thiện được ưu tiên theo độ chính xác tăng dần, số câu cần ôn giảm dần, sau đó theo tỷ lệ nắm vững và tỷ lệ bao phủ tăng dần. Thẻ chương hiển thị các số đếm cùng lý do và nút mở phạm vi ôn. Các ngưỡng phục vụ ôn tập trong ThiB. Kết luận đạt của đề mô phỏng dùng quy tắc chụp riêng cùng bài thi.

## Hoạt động theo ngày

`activity.startedAt` lưu thời điểm ghi giao dịch đầu tiên sau khi dùng tính năng. Mỗi ngày địa phương `YYYY-MM-DD` lưu số lượt Practice, lượt Exam có phương án, lượt đúng, lượt sai và số bài thi đã nộp. Cùng một lần ghi snapshot cập nhật tiến độ và hoạt động sau xác nhận Practice hoặc chốt Exam. Khi lưu thất bại, tất cả các bộ đếm giữ nguyên. Nộp đề hết hạn sau khôi phục ghi hoạt động vào ngày giao dịch được thực hiện và giữ thời điểm hoàn thành bài thi theo deadline.

Ngày đầu thu thập xuất hiện trên Thống kê. Ngày gần nhất lấy từ khóa ngày đã lưu. Chuỗi học đếm các ngày liên tiếp có hoạt động, bắt đầu từ hôm nay, hoặc từ hôm qua nếu hôm nay chưa có hoạt động. Dữ liệu trước đó chỉ có bộ đếm tích lũy. Khóa ngày giữ theo múi giờ thiết bị tại lúc ghi và giữ nguyên khi chuyển bản sao. Xem đáp án, đổi phương án nháp, tải lại hay lặp giao dịch đã hoàn tất giữ nguyên số liệu. Thời lượng học hoạt động chưa được theo dõi.

## Thứ tự đề xuất

1. Câu điểm liệt có kết quả gần nhất sai.
2. Câu điểm liệt chưa học.
3. Câu thường có kết quả gần nhất sai.
4. Chương cần cải thiện có đủ dữ liệu, theo thứ tự ưu tiên.
5. Câu chưa học.
6. Câu chưa nắm vững.
7. Thi ngẫu nhiên chuẩn 50 câu.

Nhóm rỗng được bỏ qua. Đề xuất đếm theo phạm vi thực của Practice Engine. Người mới bắt đầu với câu điểm liệt chưa học và người đã nắm vững toàn bộ có thể chuyển sang thi thử duy trì. Trang chủ hiển thị tối đa hai đề xuất. Các dữ liệu này phục vụ chọn phạm vi ôn tập và không cung cấp xác suất đỗ kỳ thi thật.
