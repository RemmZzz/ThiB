# Thống kê học tập và bài thi

Engine tính toán trong `progressSummary.ts`, `learningAnalytics.ts`, `examHistory.ts` và `learningActivity.ts`. React hiển thị kết quả và ghi nhớ tổng hợp theo nguồn dữ liệu. Ngân hàng cung cấp tập ID, chương và câu điểm liệt. Snapshot cung cấp ba nguồn độc lập.

| Nguồn | Phục vụ |
| --- | --- |
| `progress.byQuestionId` | Tiến độ tích lũy và phân tích câu, chương, điểm liệt |
| `examHistory.resultsById` | Chỉ số bài thi còn lưu,kết luận sát hạch và biểu đồ thi |
| `activity.days` | Hoạt động theo ngày từ khi bắt đầu thu thập |

## Công thức

- Hoàn thành bằng số ID đã có lượt hợp lệ chia số câu trong phạm vi. Tỷ lệ nắm vững dùng số ID đạt hai lần đúng liên tiếp trên cùng mẫu số.
- Chính xác tích lũy bằng lượt đúng chia tổng lượt đúng và sai. Số đang học gồm các câu đã trả lời chưa nắm vững, với kết quả gần nhất đúng. Số cần ôn lại gồm các câu có kết quả gần nhất sai.
- Chính xác từng bài bằng số đúng chia số câu trong đề, gồm cả câu bỏ trống. Trung bình theo đề lấy trung bình cộng các tỷ lệ này. Tỷ lệ gộp lấy tổng đúng chia tổng số câu qua các đề.
- Tỷ lệ đạt dùng số bài mô phỏng đạt chia tổng bài mô phỏng đạt và không đạt. Đề luyện và kết quả chưa xác định nằm ngoài mẫu số. Số liệu có thể lọc riêng theo ID quy tắc đã lưu.
- Dùng trạng thái chưa có dữ liệu nếu mẫu số lượt trả lời, đề thi hoặc kết luận bằng 0. Tiến độ 0 trên ngân hàng thật vẫn hiển thị 0%.

Phân tích chương lấy tên và số câu từ repository. Phạm vi điểm liệt lấy 60 ID nguồn và tách số ID từng sai với tổng lượt sai. Câu bỏ trống trong Exam chỉ thuộc thống kê bài thi. Khi xóa lịch sử, chỉ số tích lũy và hoạt động theo ngày giữ nguyên.

## Biểu đồ thi

Lọc 7, 30, 90 ngày hoặc toàn bộ và lọc loại đề. Mỗi điểm là trung bình theo đề của một ngày địa phương có kết quả, với trục dọc 0–100% và trục ngang theo ngày. Một ngày có dữ liệu chỉ cần một điểm. Các đoạn nối dừng qua ngày trống. Tiêu đề điểm SVG hiển thị ngày, số bài và tỷ lệ. Thanh ngày hiển thị số bài tương đối và phân bố đúng/sai/bỏ trống. Các con số đầy đủ xuất hiện dưới dạng văn bản theo từng ngày, có phân trang.
