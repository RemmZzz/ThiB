# Cập nhật ứng dụng

1. Một build mới tải và xác minh shell trước khi chuyển sang Waiting.
2. ThiB báo có bản cập nhật. Khi đang có phiên ôn hoặc thi, giao diện chỉ cho trì hoãn và thông báo lý do.
3. Chọn cập nhật khi đã kết thúc phiên. Trang đọc snapshot hiện tại dưới cùng Web Lock với giao dịch học và đối chiếu phiên bản ngân hàng của worker mới.
4. Worker kiểm tra chỉ có một cửa sổ trong scope và shell đã đủ. Nếu có tab khác, trì hoãn, giữ nguyên phiên bản và dữ liệu. Tab yêu cầu chỉ tải lại khi controller thực sự đổi.
5. Phiên bản mới dùng lại cache ngân hàng nếu byte trùng. Dọn shell cũ sau chuyển giao. ThiB đọc lại snapshot theo schema và phiên bản ngân hàng hiện hành.

Trình duyệt thiếu Web Locks trì hoãn luồng cập nhật chủ động. Người dùng có thể đóng các tab ThiB để trình duyệt hoàn thành vòng đời tự nhiên. Deadline và đáp án đã lưu trong snapshot vẫn giữ khi mở lại. Nếu phát hành ngân hàng khác trong tương lai, cần thiết kế di trú có căn cứ trước khi mở luồng tương thích. Chuyển ngân hàng không được thực hiện trong Giai đoạn 8.

Kịch bản `npm.cmd run test:update` dùng hai build thực, cùng origin mô phỏng các quy tắc khai báo Vercel. Nó kiểm tra trì hoãn trong bài thi và khi có hai tab, chấp nhận sau khi an toàn, dữ liệu khớp, tái dùng gói ngân hàng, xóa shell cũ và đọc kết quả offline trên bản mới. [Bằng chứng cập nhật](../reports/phase8/offline/update.json)
