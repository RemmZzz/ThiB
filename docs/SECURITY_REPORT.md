# Báo cáo bảo mật và toàn vẹn dữ liệu

## Rà soát ứng dụng và biện pháp

| Phần | Kết quả |
| --- | --- |
| Hiển thị | React render văn bản, không phát hiện HTML tùy ý hoặc `eval` trong các luồng đã rà soát |
| Route và URL | Route hiện có xử lý ID từ path, ảnh lấy đường dẫn có mẫu cố định. Liên kết nguồn quy tắc dùng HTTPS |
| Dữ liệu nhập | Giới hạn 16 MiB, parse JSON, kiểm tra schema và bank version, chặn khóa lặp/khóa prototype, kiểm tra ID/phương án và snapshot phiên |
| CSV | UTF-8 BOM, quote/escape mọi ô và thêm tiền tố an toàn cho trường văn bản có ký tự công thức |
| Storage | Một snapshot, kiểm Web Locks và thế hệ/revision, giao dịch lỗi giữ dữ liệu cam kết. Fallback một tab khi thiếu Web Locks |
| Worker | Chỉ đọc tài nguyên cùng scope đã liệt kê và đúng phương thức. Worker kiểm tra MIME và SHA-256, không cache trang lỗi hoặc nội dung mạng sai build |
| HTTP | CSP, `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'`, `Permissions-Policy` và `Referrer-Policy` được cấu hình trong `vercel.json`, xác minh qua unit test và mô phỏng HTTP trên Linux artifact |
| Bundle Scan | Quét toàn bộ 353 tệp trong Linux production `dist`: 0 chuỗi `localhost`/`127.0.0.1`, 0 đường dẫn `D:\ThiB`, 0 khóa bí mật hoặc API key |

Giao dịch import và kiểm tra quota được chạy với dữ liệu thử nghiệm. Nội dung học tập được giữ trong LocalStorage và tệp do người dùng xuất. Không phát hiện SDK theo dõi hoặc secret trong phần mã production đã rà soát. Các nguồn HTTP bên ngoài xuất hiện dưới dạng liên kết tài liệu.

## Kiểm toán bảo mật Dependency (cập nhật Giai đoạn 8.1)

Trạng thái **BLOCKED** ở Giai đoạn 8 đã được giải tỏa sau khi chẩn đoán lỗi `EACCES` là hạn chế mạng sandbox (`SANDBOX_NETWORK_RESTRICTION`) và chạy `npm audit` trực tiếp trên cả Windows host lẫn Linux Docker (`node:24-bookworm-slim`):

| Phạm vi | Trước sửa (Giai đoạn 8) | Sau sửa (Giai đoạn 8.1) | Bằng chứng |
| --- | --- | --- | --- |
| Production (`npm audit --omit=dev`) | 0 lỗ hổng | **0 lỗ hổng** | `reports/phase8_1/npm-audit-after-prod.json` |
| Toàn bộ (`npm audit`) | 9 lỗ hổng (1 Critical `cross-spawn`, 1 High `ws`, 7 Moderate `minimatch`/`@typescript-eslint/*`) — toàn bộ thuộc `devDependencies` | **0 lỗ hổng** (0 Critical, 0 High, 0 Moderate, 0 Low) | `reports/phase8_1/npm-audit-after-all.json` và Linux Docker audit |

Chi tiết từng advisory và lộ trình vá tối thiểu (không dùng `--force`) xem tại [Kiểm toán bảo mật Dependency](DEPENDENCY_SECURITY_AUDIT.md). Private mode và hành vi CSP/HTTPS trên hosting Vercel thật cùng thiết bị vật lý sẽ được xác minh ở Giai đoạn 9. Trình duyệt thiếu Web Locks vẫn hiển thị giới hạn một tab ghi. [Nợ kỹ thuật](TECHNICAL_DEBT.md)
