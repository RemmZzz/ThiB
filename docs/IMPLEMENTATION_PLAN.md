# Kế hoạch triển khai

| Đợt | Công việc | Điều kiện bàn giao |
| --- | --- | --- |
| 0 · Thiết kế | Đối chiếu workspace và pháp lý, chốt tài liệu và tiêu chí | 9 tài liệu, AGENTS.md, validation 12/12 và unit test 8/8 |
| 1 · Nền tảng | Khởi tạo React/TypeScript/Vite sau khi được giao triển khai. Thêm Tailwind, React Router, trạng thái, hợp đồng dữ liệu và adapter ảnh | Build tĩnh chạy, xác minh đủ dữ liệu và route sâu, lỗi dữ liệu có thông báo |
| 2 · Học và tra cứu | M02, M03, M06–M08. Tìm, lọc, ảnh, ôn, câu sai, bookmark và lưu v1 | Cả luồng từ chọn nhóm, học đến tải lại hoạt động, dữ liệu ảnh và thứ tự bảo toàn |
| 3 · Thi và kết quả | M04, M05, M09, M10. Sinh đề, phân bổ, tự lưu, tự nộp, chấm, làm lại, lịch sử | Kiểm tra nộp lặp, hết hạn và ngưỡng chính thức. Cấu hình chưa đủ căn cứ được khóa đúng mốc |
| 4 · Tổng quan và tùy chọn | M01, M11, M12. Tổng hợp tiến độ, biểu đồ, giao diện sáng/tối, nhập/xuất, đặt lại | Thống kê khớp định nghĩa, import không ghi dở và thao tác xóa có xác nhận |
| 5 · Hoàn thiện và phát hành | Tích hợp Lucide, Framer Motion khi có chuyển động, Recharts; tối ưu ảnh, PWA, kiểm thử và bản preview Vercel | Smoke M01–M12, truy cập trực tiếp, thử ngoại tuyến, kiểm tra nhiều tab và duy trì toàn vẹn dữ liệu |

Đợt 1 dùng giới hạn phạm vi ở [Project overview](PROJECT_OVERVIEW.md). Khi phát triển từng đợt, bổ sung Vitest cùng hành vi tương ứng và đối chiếu [Test plan](TEST_PLAN.md).

Giai đoạn 7 bàn giao lịch sử, thống kê, cài đặt và quản lý dữ liệu theo [báo cáo nghiệm thu](PHASE_7_REPORT.md). Đợt hoàn thiện tiếp theo có thể đo bundle và LocalStorage với dữ liệu lớn, kiểm thử thiết bị và screen reader, đánh giá E2E đa trình duyệt và thiết kế PWA cùng chính sách cache.

## Điểm cần xác minh trước phần triển khai liên quan

| Vấn đề | Hành động và tác động |
| --- | --- |
| Quy tắc sát hạch từ 01/03/2027 | Trước khi bật cấu hình mới, đối chiếu văn bản còn hiệu lực tại thời điểm phát hành và hướng dẫn CSGT về kho câu, phân bổ chủ đề. Giữ trạng thái chờ khi thiếu bằng chứng. Việc này không chặn tra cứu và luyện bộ 2025 |
| Câu điểm liệt bỏ trống trong đề chuyển tiếp | Tìm căn cứ chính thức hoặc xác nhận của CSGT về trường hợp từ 27 điểm. Nếu chưa có, thực hiện kết quả `needs_verification` đã thiết kế |
| Mặc định đề luyện và thước đo tiến độ | Thiết kế đề xuất 35 phút, 1 câu điểm liệt, hai lần đúng liên tiếp là nắm vững. Dùng hằng số cấu hình trong ứng dụng, rà lại khi triển khai màn hình thiết lập |
| Gói frontend và dung lượng thực tế | Kiểm tra phiên bản toolchain và chọn cách tích hợp PWA lúc khởi tạo. Đo dung lượng import/lịch sử và tốc độ ghi LocalStorage trên trình duyệt mục tiêu trước phát hành |
| Tương thích ngân hàng mới | Nếu xuất hiện bộ mới, cần đối chiếu ID và đáp án, tạo phiên bản ngân hàng cùng quy tắc. Chỉ migrate tiến độ khi có ánh xạ đã kiểm tra |

Thiết kế dùng cấu hình theo ngày và mẫu số thống kê rõ ràng để có thể cập nhật các quyết định trên mà giữ kết quả cũ.

