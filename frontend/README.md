# ThiB Frontend

Frontend React/TypeScript cho ôn lý thuyết hạng B, dùng bộ 600 câu năm 2025 của workspace. ThiB hỗ trợ tra cứu, ôn tập, thi thử, lịch sử, thống kê và sao lưu dữ liệu cục bộ.

## Khởi chạy

Dùng **Node.js 24 LTS hoặc mới hơn tương thích với Vite/Vitest**. Workspace đã kiểm bằng Node.js 24.19.0 và npm 11.17.0. Từ thư mục gốc, trong PowerShell:

```powershell
Set-Location .\frontend
npm.cmd run dev -- --host 127.0.0.1
```

Mở URL `Local` mà Vite in ra. Với cache hiện có, dùng `npm.cmd install --offline --engine-strict --no-audit --no-fund`. Lệnh này đã chạy thành công trong thư mục cài sạch trên Windows x64. Bản khóa offline thiếu metadata cho một số gói native tùy chọn trên nền tảng khác, vì vậy `npm ci` hiện trả lỗi. Khi registry truy cập được, chạy `npm install` để bổ sung metadata rồi kiểm lại bằng `npm ci`.

```powershell
npm.cmd run sync:data
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:run
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1
```

`sync:data` kiểm tra và đồng bộ nguồn trước dev, test và build. Thư mục sinh ra `public/data/` và `public/assets/questions/` được bỏ qua trong Git. Chỉnh nguồn ở cấp workspace theo quy trình dữ liệu giai đoạn 1. `npm.cmd run test` chạy Vitest ở chế độ theo dõi, `npm.cmd run format` định dạng tệp frontend, và `npm.cmd run format:check` kiểm tra định dạng.

## Ôn tập

Chọn **Ôn toàn bộ** từ Trang chủ, hoặc vào **Ôn tập** để chọn chương, phạm vi, thứ tự và số câu. Ở Ngân hàng câu hỏi, Câu điểm liệt, Câu trả lời sai hoặc Đánh dấu, dùng **Ôn câu này** để mở phạm vi một câu. Chọn phương án, bấm **Xác nhận đáp án** rồi dùng **Câu trước**, **Câu tiếp theo** hoặc **Danh sách câu**. Tải lại giữ vị trí và lựa chọn. **Tiếp tục phiên ôn** trên Trang chủ mở lượt đang dở. **Kết thúc phiên** mở tổng kết sau xác nhận, có lựa chọn ôn lại câu sai, câu chưa xác nhận hoặc cả phiên.

Để chạy kiểm tra trình duyệt, mở production preview mặc định ở cổng 4173 và chạy lệnh sau trong terminal khác, từ `frontend`. Script tạo profile thử nghiệm riêng.

```powershell
node scripts/verify-practice-browser.mjs
```

`THIB_PREVIEW` cho phép chọn cổng localhost khác, `THIB_CHROME` chỉ định Chrome, `THIB_SCREENSHOTS` đặt thư mục ảnh và `THIB_BROWSER_SMOKE=1` chạy phần tương tác mà bỏ qua ma trận viewport. Xem điều kiện chạy renderer của môi trường Windows tại [báo cáo giai đoạn 5](../docs/PHASE_5_REPORT.md).

## Thi thử

Từ Trang chủ chọn **Thi ngẫu nhiên 50 câu**, kiểm tra cấu hình và bắt đầu. Có thể đổi hoặc bỏ lựa chọn, đánh dấu xem lại và tải lại để tiếp tục đúng câu. **Nộp bài** mở xác nhận. Đề có giờ tự nộp khi hết hạn, kể cả khi đang ở màn hình khác trong ứng dụng. Sau đó có thể lọc đáp án, ôn câu sai/bỏ trống hoặc làm lại đúng thứ tự cũ.

Chế độ **Thi thử hạng B** mở cấu hình chuyển tiếp khi ngày và ngân hàng tương thích. Trang cấu hình hiển thị nguồn và thông tin chờ xác minh. Chạy `node scripts/verify-exam-browser.mjs` trong terminal kiểm thử với production preview đang mở như trên.

Tham khảo [thiết lập](../docs/FRONTEND_SETUP.md), [kiến trúc](../docs/FRONTEND_ARCHITECTURE.md), [component](../docs/COMPONENT_IMPLEMENTATION.md), [báo cáo giai đoạn 4](../docs/PHASE_4_REPORT.md) và [báo cáo giai đoạn 6](../docs/PHASE_6_REPORT.md).

## Lịch sử, thống kê và sao lưu

- **Lịch sử thi** lọc loại đề, kết luận và ngày. Xem kết quả đã lưu, làm lại đề tương thích hoặc xuất CSV theo bộ lọc.
- **Thống kê** hiển thị tiến độ, phân tích chương và điểm liệt, biểu đồ từ các bài còn lưu và đề xuất ôn. Hoạt động theo ngày bắt đầu từ lần ghi hợp lệ đầu tiên của Giai đoạn 7.
- **Cài đặt** lưu mặc định cho phiên mới. Trong **Dữ liệu và sao lưu**, xuất JSON trước khi thử thay thế hay đặt lại. Chọn Nhập bản sao JSON, đọc phần đối chiếu, rồi xác nhận thay thế khi sẵn sàng. Xóa toàn bộ yêu cầu nhập `XÓA DỮ LIỆU`.

Với production preview đang chạy, kiểm tra bằng Chrome headless trong profile thử nghiệm. Có thể thêm `$env:THIB_SCREENSHOTS = 'D:\ThiB\reports\phase7'` để lưu ảnh.

```powershell
node scripts/verify-phase7-browser.mjs
```

Xem [Báo cáo Giai đoạn 7](../docs/PHASE_7_REPORT.md), [Lịch sử thi](../docs/EXAM_HISTORY.md), [Thống kê](../docs/STATISTICS_ENGINE.md) và [Sao lưu và khôi phục](../docs/BACKUP_RESTORE.md).

## PWA và kiểm thử production

Build sinh `service-worker.js` và `offline-manifest.json` tự động. Dùng preview trên cổng riêng với server dev. Trong Cài đặt, mở **Học ngoại tuyến và cài đặt ứng dụng** rồi chọn **Tải gói ngoại tuyến**. Khi đã sẵn sàng, tải lại một lần nếu tab hiện tại chưa được worker điều khiển. Nút **Kiểm tra cache** đọc lại dữ liệu thật. **Xóa gói ngoại tuyến** giữ dữ liệu học tập trong LocalStorage.

```powershell
Set-Location D:\ThiB\frontend
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd run test:run
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4181 --strictPort
```

Trong terminal khác, các lệnh sau dùng Chrome headless và profile thử nghiệm riêng. `test:update` tự chạy hai build trên cùng origin thử nghiệm. Trong môi trường headless có lỗi sandbox như báo cáo, harness hỗ trợ cờ tiến trình riêng `THIB_CHROME_NO_SANDBOX=1`.

```powershell
Set-Location D:\ThiB\frontend
$env:THIB_PREVIEW = 'http://127.0.0.1:4181'
$env:THIB_SCREENSHOTS = 'D:\ThiB\reports\phase8\screenshots'
npm.cmd run test:browser
npm.cmd run test:accessibility
npm.cmd run test:offline
npm.cmd run test:update
npm.cmd run measure:production
```

Khi tải bị ngắt, kết nối lại rồi bấm tải gói để dùng tiếp phần đã xác minh. Nếu đang ôn hoặc thi, kết thúc phiên trước khi chấp nhận cập nhật. Khi có nhiều tab, đóng các tab còn lại hoặc mở lại ThiB sau. Trên iPhone/iPad, dùng chức năng Chia sẻ của Safari để thêm vào màn hình chính. Xem [kiến trúc PWA](../docs/PWA_ARCHITECTURE.md), [quản lý cache](../docs/CACHE_MANAGEMENT.md), [chuẩn bị Vercel](../docs/VERCEL_READINESS.md) và [nghiệm thu Giai đoạn 8](../docs/PHASE_8_REPORT.md).
