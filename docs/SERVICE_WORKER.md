# Service Worker

Frontend production đăng ký `service-worker.js` tại Vite base trên HTTPS hoặc loopback được trình duyệt tin cậy. Dev không đăng ký worker. Nên dùng cổng dev và preview riêng để một bản production đã cài không chi phối HMR.

## Vòng đời

- **Install** tải shell theo nhóm tối đa sáu tệp, xác thực status, MIME, kích thước và SHA-256. Cài thất bại dọn shell của bản đang cài và giữ bản đang chạy.
- **Waiting** giữ nguyên bản hiện hành cho tới khi có thể cập nhật. Có thể xem trạng thái shell ứng viên qua kênh MessageChannel.
- **Activate** dọn cache khác đời thuộc đúng scope ThiB, giữ gói ngân hàng khi fingerprint trùng. Worker dùng quyền điều khiển tự nhiên của trình duyệt. Không buộc chiếm một trang lần đầu chưa được kiểm soát.
- **Fetch** dùng shell đang chạy cho navigation cùng scope. Tệp đã liệt kê được đọc từ cache sau kiểm tra, hoặc tải lại đúng byte từ server. Tài nguyên ứng dụng có thể tự sửa cache khi kết nối phục hồi. Gói ngân hàng đầy đủ được tải theo yêu cầu.
- **Message** gồm `STATUS`, `DOWNLOAD`, `REMOVE` và `ACTIVATE`. Worker kiểm tra nguồn thuộc scope và trả lời bằng port của thao tác. Lượt tải có tiến độ theo số tệp đã xác minh.

## Nhất quán và lỗi

HTML phục vụ theo build đang kiểm soát tab. Điều này ngăn navigation lấy HTML mới trong lúc đề và lazy chunks của build cũ còn hoạt động. Gói ngân hàng và ảnh có fingerprint độc lập với shell. Request khác origin, ngoài scope, method khác GET, Range, và URL tài nguyên lạ đi theo mạng. Khi một URL tài nguyên đã biết thiếu cache và mạng không có bản hợp lệ, worker trả lỗi 503 bằng văn bản. Navigation thiếu app shell có trang thông báo riêng.

Trong DevTools, xem mục Application → Service Workers và Cache Storage. Cài đặt ThiB có Kiểm tra cache và tải lại. Khi đổi build trong cùng origin, kiểm tra worker Waiting và trạng thái điều khiển của tab. [Vòng đời Service Worker](https://developer.chrome.com/docs/workbox/service-worker-lifecycle?hl=en)
