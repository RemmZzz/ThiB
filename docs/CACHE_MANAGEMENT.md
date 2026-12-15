# Quản lý cache ThiB

## Tên và phiên bản

`thib-pwa:<scope-đã-encode>:shell:<schema>:<build>` chứa HTML, JS, CSS, icon, manifest và theme. `thib-pwa:<scope-đã-encode>:bank:<schema>:<bank-cache-version>` chứa ba JSON nguồn, metadata sinh từ nguồn và 319 ảnh. Cache schema hiện là 1. Build hash phụ thuộc byte tài nguyên, mã worker và nhãn build thử nghiệm nếu có. Phiên bản gói ngân hàng phụ thuộc danh sách tài nguyên và byte chính xác, độc lập với build ứng dụng.

`dist/offline-manifest.json` là danh sách để đối chiếu. Worker nhúng cùng manifest khi build, vì vậy install không phụ thuộc một manifest từ build khác. `STATUS` kiểm tra lại cache thật, gồm SHA-256. Gói chỉ báo sẵn sàng khi đủ cả shell và ngân hàng.

## Tải và phục hồi

Cài đặt hiện số tệp shell và ngân hàng đã xác minh. Tải lại dùng cache hợp lệ trước để tiếp tục từ những tệp đã ghi. Chỉ nhận response hợp lệ cùng URL, MIME, kích thước và digest. Khi mất mạng hoặc hết quota, một phần cache có thể còn và được tái sử dụng ở lần thử sau. Lỗi không thay đổi khóa học tập.

Có nút tự kiểm tra, tải/sửa và xóa gói. Xóa gói chỉ xóa cache ngân hàng/ảnh của phiên bản hiện tại. Shell còn lại có thể mở giao diện phục hồi khi thiếu dữ liệu. Khi worker mới kích hoạt, dọn các cache ThiB cũ đúng scope và giữ gói dữ liệu chung nếu fingerprint trùng.

Số MiB gói offline tính theo kích thước tệp. `navigator.storage.estimate()` hiển thị ước tính cho origin; `persisted()` đọc tình trạng nếu nền tảng hỗ trợ. Trình duyệt có thể thu hồi cache. Kiểm tra khi mở Cài đặt, focus, đổi kết nối hoặc bấm Kiểm tra cache. [Quản lý LocalStorage học tập](STORAGE_MANAGEMENT.md)
