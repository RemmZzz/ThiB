# Báo cáo hiệu năng

## Phương pháp

Chrome 159 headless qua CDP trên Windows, 1440×900, production preview loopback, cache HTTP tắt, bypass Service Worker, không throttle CPU/mạng. Ba lượt mỗi route trước và sau. Bảng dùng trung vị. LCP/FCP và CLS lấy từ PerformanceObserver và Performance Timeline. Chỉ số chặn trong cửa sổ lấy tổng phần vượt 50 ms của long task sau FCP đến lúc ghi mẫu. Đây là phép đo ngắn tại một máy. Lighthouse và INP thực chưa đo. [Trước](../reports/phase8/performance/before.json) · [Sau](../reports/phase8/performance/after.json)

| Chỉ số | Trước | Sau | Thay đổi |
| --- | ---: | ---: | ---: |
| Vite build | 287 ms | 296 ms | +9 ms theo log Vite |
| Tổng dist | 6.149.441 B | 6.366.154 B | +216.713 B |
| Toàn bộ JS, gồm worker khi có | 487.762 B | 559.149 B | +71.387 B |
| Toàn bộ JS gzip | 157.514 B | 180.252 B | +22.738 B |
| CSS | 21.311 B | 21.345 B | +34 B |
| JSON, gồm metadata và manifest khi có | 459.861 B | 545.042 B | +85.181 B |
| 319 ảnh câu hỏi | 5.178.095 B | 5.178.095 B | 0 B |
| Trang chủ · request ban đầu | 15 | 17 | +2 |
| Trang chủ · transfer | 186.302 B | 199.697 B | +13.395 B |
| Trang chủ · FCP | 20 ms | 40 ms | +20 ms |
| Trang chủ · LCP | 384 ms | 384 ms | 0 ms |
| Ngân hàng · request ban đầu | 12 | 14 | +2 |
| Ngân hàng · transfer | 182.254 B | 195.643 B | +13.389 B |
| Ngân hàng · FCP | 20 ms | 20 ms | 0 ms |
| Ngân hàng · LCP | 372 ms | 368 ms | −4 ms |
| CLS trung vị | 0,000040 | 0,000040 | Tương đương |
| Phần chặn long task trong cửa sổ đo | 0 ms | 0 ms | 0 ms |

PWA tăng dung lượng phát hành và truyền ban đầu. Chênh lệch LCP trang Ngân hàng nhỏ và có thể nằm trong biến động giữa các lượt. Các lượt đo đều dưới mục tiêu LCP 2,5 giây và CLS 0,1 trên loopback. Số liệu này chưa xác nhận ngân sách trên thiết bị yếu hoặc mạng di động.

## Thay đổi có kiểm chứng

- Đồng hồ nằm trong component riêng. Thay đổi số giây không còn cập nhật toàn màn hình và navigator theo chu kỳ 250 ms. Cơ chế kiểm deadline và Web Lock tiếp tục độc lập.
- Kích thước ảnh giữ chỗ trước decode. Ảnh lazy dùng async decode, ảnh câu đang làm dùng chế độ eager hiện có. Giữ từng byte của 319 ảnh gốc.
- Tìm theo ID lấy từ index. Tìm văn bản dùng normalizer tiếng Việt và index đã có. Route tiếp tục tải muộn theo trang. Trang chủ bắt đầu tải module trong lúc chờ ngân hàng.
- Lưu lại cài đặt có cùng giá trị giữ revision. Trang lịch sử vẫn giới hạn DOM theo kích thước trang.

## Stress và phạm vi đo

Profile riêng dùng snapshot gồm 600 câu đã học. Với 100 và 500 bài, Chrome ghi được khoảng 0,83 và 3,76 MB JSON. Với 1.000 bài, khoảng 7,41 MB, trình duyệt trả `QuotaExceededError` và snapshot gần nhất giữ nguyên. Artifact lưu stringify, parse, setItem và thời gian từ thao tác tạo/nộp đến heading trong Chrome và Edge. Các thời gian CDP gồm render và chờ của kiểm thử. Baseline trước thay đổi đã giữ số liệu tải trang. Số liệu so sánh trước/sau cho từng hàm tạo đề, chấm và tìm kiếm riêng chưa có. [Chrome](../reports/phase8/e2e/chrome.json) · [Edge](../reports/phase8/e2e/edge.json)
