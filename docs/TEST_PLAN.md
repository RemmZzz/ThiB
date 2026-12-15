# Kế hoạch kiểm thử

Giai đoạn 5 giữ 22 kiểm thử nền và bổ sung các bài về phạm vi, chấm, đồng bộ phiên với tiến độ, migration, lỗi quota, StrictMode và tra cứu. Smoke test tương tác Chrome và ma trận responsive có thể chạy lại bằng `frontend/scripts/verify-practice-browser.mjs`. Xem [báo cáo giai đoạn 5](PHASE_5_REPORT.md) để đối chiếu số liệu đã chạy và phạm vi kiểm thử thực tế.

Giai đoạn 6 kiểm thử engine và storage với RNG và clock xác định. `frontend/scripts/verify-exam-browser.mjs` dùng profile Chrome riêng để kiểm tra nộp đồng thời hai tab, hết hạn trong modal và ngoài route, quota, khôi phục và ma trận theme/viewport. Xem [báo cáo giai đoạn 6](PHASE_6_REPORT.md).

Ngày 30/11/2026 đã chạy lại **12/12 validation** và **8/8 unit test Python** trong `.venv`. Gọi `scripts.validate.validate(ROOT)` để kiểm tra dạng đọc và `python -B -X utf8 -m unittest discover -s tests -v` để chạy unit test. Bảng dưới mô tả kiểm thử khi triển khai frontend.

| Mã | Phạm vi | Ca ưu tiên và tiêu chí |
| --- | --- | --- |
| T01 | Hợp đồng dữ liệu, M02 | Đọc 600 ID, 6 khoảng chương, 1.858 phương án và 60 cờ điểm liệt. Kiểm tra đúng một đáp án mỗi câu, đủ 319 ảnh, đường dẫn từ route sâu, thứ tự và nhãn ảnh 362. Giữ bảy cặp cùng chữ, khác hình |
| T02 | M02, M06, M08 | Tìm ID, có dấu và không dấu, lọc kết hợp, kết quả rỗng, xem đáp án, thêm/bỏ đánh dấu và phục hồi sau reload. Các thao tác duyệt giữ số lần trả lời |
| T03 | M03, M06–M08 | Ôn theo 6 chương, toàn bộ, điểm liệt tuần tự/ngẫu nhiên, câu sai và bookmark. Xác nhận đổi phạm vi, chuyển trước/sau, khôi phục đúng ID, hiển thị đáp án theo tùy chọn và bỏ qua câu |
| T04 | M04, Exam Engine | Kiểm tra Fisher–Yates với RNG điều khiển được, không đổi mảng nguồn, không trùng ID, không đổi thứ tự phương án. Đề mặc định 50 câu, thử `k=0`, `k=60`, toàn bộ 600 câu và cấu hình không khả thi |
| T05 | M05, chọn quy tắc | Tại giờ Việt Nam trước và sau 00:00 ngày 01/03/2027, kiểm tra hiệu lực và khóa cấu hình chưa đủ dữ liệu. Đề chuyển tiếp có đúng 30 câu, thời lượng 1.200 giây, 8/1/1/1/9/9 câu thường và 1 câu điểm liệt |
| T06 | M04–M05, M09 | Dùng đồng hồ điều khiển để kiểm tra reload trước hạn, đúng hạn, sau hạn, trở lại từ tab nền, đóng/mở trình duyệt, nhấn nộp hai lần và nộp đồng thời lúc hết hạn. Mỗi ID phiên có tối đa một kết quả |
| T07 | M09, chấm điểm | Đúng + sai + bỏ trống bằng tổng. Ngẫu nhiên có `practice`. Kiểm tra 26 đúng, 27 đúng kèm câu điểm liệt đúng/sai/bỏ trống, 30 đúng. Bỏ trống ở ngưỡng cần quyết định trả `needs_verification`; dưới ngưỡng trả `failed`. Kết quả sát hạch đọc quy tắc đã lưu |
| T08 | M01, M06–M07, M11 | Kiểm tra thống kê theo ID, lần trả lời lặp, lần sai gần nhất, chuỗi đúng 2 và reset khi sai. Câu bỏ trống chỉ tính trong mẫu số bài thi. Bài gần nhất và biểu đồ cập nhật sau khi xóa lịch sử |
| T09 | M10 | Lọc chế độ, mở URL kết quả, làm lại với thứ tự cũ và ID mới, xem lịch sử với quy tắc cũ. Khi thiếu ngân hàng tương thích vẫn có điểm và ngày. Xóa lịch sử sau xác nhận và giữ bộ đếm tiến độ |
| T10 | M12, storage | Khôi phục snapshot, schema lỗi, phiên bản tương lai, ID tham chiếu sai, import khác phiên bản, import hợp lệ và hủy xác nhận. Kiểm tra giới hạn kích thước, hết quota, storage bị chặn, lỗi lúc nộp và thử lại |
| T11 | Nhiều tab | Cùng nộp hoặc nhập/xóa đồng thời trong chế độ Web Locks. Xác nhận đọc bản mới, chỉ cộng tiến độ một lần, tab phụ cập nhật. Với chế độ một tab, kiểm tra cảnh báo khi phát hiện snapshot đã đổi |
| T12 | Điều hướng, PWA, Vercel | Truy cập trực tiếp mọi route, tham số sai và refresh. Xác minh fallback chỉ cho route ứng dụng, asset đúng MIME. Kiểm tra tải ngoại tuyến sau cache đầy đủ, lần đầu chưa cache, cache phiên cũ và cập nhật giữa bài |
| T13 | UI và khả năng truy cập | Mobile và desktop, bàn phím, focus khi chuyển câu, nhãn ảnh, thông báo cảnh báo thời gian, chữ tiếng Việt, ánh sáng/tối, giảm chuyển động và bảng số liệu thay thế biểu đồ |

## Thực thi và nghiệm thu

- Vitest unit cho bộ sinh đề, phân bổ, chấm, đồng hồ, quy tắc theo ngày, thống kê và migration. Dùng bộ 2025 thật để kiểm tra hợp đồng; cấp RNG và đồng hồ điều khiển cho ca kiểm tra biên.
- Vitest tích hợp router, store và storage adapter, gồm lỗi hydrate, lỗi ghi và tính nhất quán giữa kết quả với tiến độ. Kiểm tra trình duyệt thật cho nhiều tab, LocalStorage, truy cập thẳng Vercel và ngoại tuyến.
- Chạy smoke test một lượt cho M01–M12. Với cấu hình 2027 còn chờ, trạng thái khóa hợp lệ là tiêu chí nghiệm thu ngay tại thời điểm đó. Mở cấu hình mới chỉ sau khi đối chiếu đủ tài liệu và có ca phân bổ tương ứng.
- Lưu kết quả kiểm thử theo phiên bản build, phiên bản ngân hàng và ID luật. So sánh validation và unit test giai đoạn 1 nếu có thay đổi adapter hoặc cách đóng gói tài nguyên.

Giai đoạn 7 chạy `phase7Analytics.test.ts`, `phase7Backup.test.ts` và `scripts/verify-phase7-browser.mjs`. Kịch bản dùng profile Chrome riêng để thử Replace, reset, quota, phiên hết hạn khi nhập, nhiều tab và ma trận giao diện. Kết quả ghi ở [Báo cáo Giai đoạn 7](PHASE_7_REPORT.md).

