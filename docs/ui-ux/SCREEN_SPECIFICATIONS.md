# Đặc tả màn hình

Các màn hình dùng tiếng Việt, có heading chính, trạng thái rỗng/lỗi và hành động quay lại. Route production theo [ROUTING.md](../ROUTING.md). Prototype dùng fragment `#/<route>` để mở trực tiếp. Các số thống kê bắt đầu từ 0 và phản ánh tương tác thật trong prototype.

| Route · mô-đun | Thứ tự nội dung và hành động | Trạng thái cần thể hiện |
| --- | --- | --- |
| `/` · Dashboard | Hero “Ôn lý thuyết lái xe hạng B”, CTA “Thi ngẫu nhiên 50 câu”, vòng đã ôn, số câu và bài đã nộp, sáu chương, ba nhóm ôn riêng và kết quả gần nhất | Khi có bài đang mở, CTA “Tiếp tục bài đang làm”. Hiển thị chữ giải thích khi chưa nộp bài |
| `/questions` · Question Bank | Tìm ID hoặc nội dung, chọn chương, điểm liệt, trạng thái ôn, danh sách Card theo ID có ảnh và phương án, xem đáp án, đánh dấu, phân trang | Hiện tổng kết quả, trang hiện tại, trạng thái rỗng và lỗi ảnh. Sau khi đánh dấu giữ focus tại câu |
| `/practice` · Practice | Chọn toàn bộ hoặc các nhóm, chọn thứ tự, mở lượt đang lưu, tiến độ và vùng câu | Xác nhận thay lượt còn mở. Có câu chờ xác nhận, đã chấm, phản hồi theo yêu cầu và tổng kết khi kết thúc |
| `/practice/:categoryId` · Practice | Ghi rõ tên chương và số câu, dùng cùng màn hình luyện, có nút câu trước/tiếp | Chương không hợp lệ có link về trang ôn tập. Giữ thứ tự cho đến khi tạo lượt mới |
| `/exam/random` · Random Exam | Nhãn “Đề luyện tập”, 3 trường và tóm tắt trước CTA, mặc định 50 câu/35 phút/1 câu điểm liệt. Có link sang cấu trúc hạng B | Hiện khoảng câu điểm liệt khả thi từ tổng, báo lỗi ngay tại cấu hình. Khi còn bài mở hỏi trước khi bỏ bài |
| `/exam/official` · Official Exam | Thẻ theo phiên bản có hiệu lực, 30 câu/20 phút/27 điểm, 1 câu điểm liệt, mốc và căn cứ, phần phân bổ mở rộng | Thẻ 2027 có 50 câu/33 phút/45 điểm và nhãn “Chờ xác minh”. CTA khóa. Chọn cấu hình theo ngày Việt Nam |
| `/exam/session/:sessionId` · Exam Session | Exam Layout với đồng hồ, vị trí, tiến độ trả lời, câu và ảnh, radio đúng thứ tự, cờ xem lại, navigator và nộp | Giá trị radio độc lập với cờ. Hết hạn tự chốt. Truy cập ID đã nộp chuyển kết quả. ID không tìm thấy hướng về cấu hình |
| `/exam/result/:examId` · Exam Results | Điểm, chế độ, đúng/sai/bỏ trống/tỷ lệ/thời lượng, câu điểm liệt sai, bộ lọc và chi tiết đáp án, làm lại và ôn câu sai | Đề luyện hiện “Điểm luyện tập”. Đề hạng B dùng Đạt, Không đạt, hoặc Cần xác minh. ID đã xóa hướng về lịch sử |
| `/critical-questions` · Critical Questions | 60 bản ghi, số đã nắm vững, CTA ôn lần lượt hoặc trộn, bộ lọc và thẻ câu | Chưa học, Đang học, Đã nắm vững. Hai lần đúng liên tiếp đạt nắm vững |
| `/wrong-questions` · Wrong Questions | Bộ lọc chương, ưu tiên theo BR03, số lần sai, kết quả và ngày giờ gần nhất, CTA luyện lại | Trạng thái rỗng, bộ lọc không kết quả. Giữ câu từng sai để theo dõi kể cả khi lần sau đúng |
| `/bookmarks` · Bookmarks | Tìm kiếm, lọc chương, bỏ đánh dấu và ôn riêng | Khi bỏ câu cuối, focus vào tổng kết quả và hiện gợi ý đổi bộ lọc hoặc thêm câu |
| `/history` · Exam History | Lọc loại đề, ngày giờ, điểm, nút xem chi tiết, làm lại và xóa | Chưa có bài, xóa một hoặc toàn bộ có xác nhận. Làm lại theo cấu hình và thứ tự đã lưu |
| `/statistics` · Statistics | Tiến độ, độ chính xác từng chương, biểu đồ kết quả có bộ lọc loại đề và danh sách số liệu, số điểm liệt nắm vững, câu thường sai | Hiển thị “Chưa có dữ liệu” khi mẫu số bằng 0. Biểu đồ prototype hiển thị tối đa tám bài gần nhất |
| `/settings` · Settings | Sáng, Tối, Theo hệ thống, chế độ xem đáp án, mặc định đề luyện, nhập/xuất và đặt lại | Thay đổi theme tức thì, lỗi tệp/mặc định có nội dung. Nhập và đặt lại hiển thị tác động trước xác nhận |

Quy tắc nghiệp vụ và khoảng áp dụng lấy từ [BUSINESS_RULES.md](../BUSINESS_RULES.md). Giai đoạn 3 bổ sung System Mode và thiết kế thứ tự ngẫu nhiên cho các lượt ôn, theo yêu cầu UI/UX. Tên chế độ thi, điều kiện đạt và hành vi gạch chân giữ theo giai đoạn 2.

