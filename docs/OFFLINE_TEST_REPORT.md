# Kiểm thử offline và Service Worker

Kịch bản Chrome và Edge chạy bản production qua preview, dùng profile riêng. Automation bật chế độ offline trên trang và đồng thời ngắt đường đến preview ở một proxy loopback dành riêng cho bài kiểm thử, để yêu cầu của worker cũng không thể tải từ mạng. Các phép thử vẫn dùng worker thật, Cache Storage thật và LocalStorage của profile thử.

| Ca kiểm thử | Bằng chứng |
| --- | --- |
| Cài shell, manifest và gói đầy đủ | Kiểm tra điều kiện cài bằng CDP, trạng thái chỉ báo sẵn sàng sau khi đủ tài nguyên |
| Kiểm tra tài nguyên | Toàn bộ JS/CSS/chunk trong shell và 323 tệp ngân hàng được so SHA-256 qua offline fetch lẫn Cache Storage. 319 ảnh giải mã được |
| Nghiệp vụ offline | Mở mới route sâu, Dashboard, Ngân hàng, Practice, Exam, History, Statistics, Settings và Backup |
| Nộp thi | Nộp thủ công offline, giữ deadline và đáp án qua reload, tự nộp đúng deadline ngoài màn hình Exam |
| Duy trì dữ liệu | Xuất và nhập lại JSON offline, Back/Forward, đóng hẳn và mở lại trình duyệt vẫn giữ bài thi, lựa chọn và deadline |
| Phục hồi cache | Chủ động làm thiếu ảnh, JSON và chunk, nhận trạng thái thông báo, thử tải khi mất mạng, kết nối lại và khôi phục |
| Xóa cache | Gỡ gói dữ liệu, giữ nguyên snapshot học, tải lại từ Cài đặt |
| Cập nhật | Chạy hai build cùng origin, trì hoãn khi thi và khi còn hai tab, tái dùng gói ngân hàng |

Cache quota, MIME sai, byte sai, phạm vi fetch và install thất bại được kiểm tra thêm bằng Vitest với worker chạy trong harness. Quota LocalStorage được kiểm tra riêng bằng Chrome/Edge và bộ kiểm thử giao dịch học tập. Không thao tác trên profile thật.

Safari, Firefox, Android/iOS vật lý và private mode vẫn cần nghiệm thu. Các thao tác được xác nhận trên Chromium chạy headless. Xem [Chrome](../reports/phase8/offline/offline.json), [Edge](../reports/phase8/offline/edge.json), [base con](../reports/phase8/offline/subpath.json) và [hai build](../reports/phase8/offline/update.json).
