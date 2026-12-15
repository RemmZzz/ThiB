# Nợ kỹ thuật ThiB (cập nhật Giai đoạn 9 · v1.0.0)

## 1. Phân loại Release Blocker vs Known Limitation vs Post-Release Enhancement

| Hạng mục | Phân loại | Nguyên nhân | Trạng thái | Điều kiện xử lý |
| --- | --- | --- | --- | --- |
| Bản vá CLS Desktop (`scrollbar-gutter: stable`) & nâng `version: 1.0.0` đang trên nhánh `release/phase-9` | **Hành động phát hành** (chờ phê duyệt merge) | Nguyên tắc không tự push lên `main` hoặc deploy Production khi chưa có xác nhận GO | Đã sửa & kiểm chứng cục bộ / Linux Docker | Chủ dự án phê duyệt merge `release/phase-9` vào `main` |
| Xác minh quyền sử dụng công khai PDF nguồn và bộ 600 câu hỏi | **Pháp lý / Chủ dự án** | Không tự thêm license cho tài liệu bên thứ ba | Chờ chủ dự án xác nhận | Chủ dự án xác nhận trước khi phát hành công khai rộng rãi |
| Kiểm thử trình duyệt **Firefox** và **Safari/WebKit** | **Known Limitation** (thiếu môi trường) | Máy kiểm thử Windows chỉ có Chrome 159 & Edge 159 | `NOT RUN` | Kiểm thử bổ sung trên Firefox & Safari/macOS/iOS |
| Kiểm thử **thiết bị vật lý** (Android/iOS: touch, safe-area, cài PWA OS) | **Known Limitation** (thiếu thiết bị) | Chỉ chạy được desktop headless & Lighthouse mobile emulation | `PARTIAL` (chỉ emulation) | Smoke test trên điện thoại/máy tính bảng thật |
| Kiểm thử **Screen Reader** (NVDA / VoiceOver / TalkBack) | **Known Limitation** (thiếu công cụ) | Đã đạt Lighthouse Accessibility `100/100` & CDP AX Tree, chưa nghe đọc thực tế | `NOT RUN` | Chạy luồng ôn/thi bằng NVDA hoặc VoiceOver |
| Dữ liệu **INP thực địa (CrUX / Field Data)** | **Known Limitation** | Website mới triển khai, chưa đủ lưu lượng CrUX thực địa | `NOT AVAILABLE` | Theo dõi sau phát hành (lab TBT đạt `0–30 ms` ≤ 200 ms) |
| Quy tắc sát hạch hạng B từ `01/03/2027` (`b-theory-2027`) | **Giới hạn pháp lý (chủ động khóa)** | Chưa có hướng dẫn chính thức xác nhận đủ kho câu hỏi và phân bổ mới | Khóa an toàn (`pending`) | Mở khóa khi có văn bản chính thức |
| Tình huống bỏ trống câu điểm liệt đạt ≥ 27/30 điểm | **Giới hạn pháp lý** | Phụ lục quy định chọn sai, chưa nêu rõ hệ quả riêng cho bỏ trống | Giữ `needs_verification` | Cập nhật khi có hướng dẫn chính thức |
| Lưu trữ cục bộ theo trình duyệt/origin, hạn mức LocalStorage & Cache Eviction | **Giới hạn kiến trúc Frontend-only** | Không có backend/tài khoản đồng bộ; quota do trình duyệt quyết định | Đã có Backup/Restore JSON, Retry & xử lý an toàn `QuotaExceededError` | Theo phạm vi sản phẩm |
| Đồng hồ cục bộ & ghi nhiều tab khi thiếu Web Locks | **Giới hạn Frontend-only** | Không có server time; LocalStorage thiếu giao dịch liên tab khi trình duyệt không hỗ trợ Web Locks | Đã có deadline tuyệt đối, đồng hồ đơn điệu, cảnh báo một tab và kiểm revision | Theo phạm vi sản phẩm |
| Mô tả tương đương đã thẩm định cho 319 ảnh biển báo/sa hình | **Post-Release Enhancement** | Không tự bịa mô tả tránh sai lệch hoặc tiết lộ đáp án | Đang dùng alt định danh & nhãn nguồn | Phối hợp người có chuyên môn thẩm định |
| `style-src 'unsafe-inline'` trong CSP | **Post-Release Enhancement** | Cần cho `<style>` chống nhấp nháy theme trong `index.html` và kiểu động biểu đồ | Đang giữ có kiểm soát, không dùng `unsafe-eval` | Có thể chuyển sang hash/CSS class thuần ở bản 1.x |
| Cảnh báo `use client` của `lucide-react` từ Rolldown | **Post-Release Enhancement (thấp)** | Chỉ thị RSC của thư viện icon khi đóng gói SPA | Không ảnh hưởng runtime hay bundle | Tái kiểm khi nâng toolchain theo nhu cầu |
| Các hạng mục đã giải quyết hoàn toàn ở Giai đoạn 8–9 | **Resolved** | `npm registry EACCES`, lockfile 25 gói native, Linux clean install/build, `npm audit` (9 → 0 CVE), GitHub Actions CI (`49579173790`), Vercel Production verification, Desktop CLS `0.1069 →` đã vá `scrollbar-gutter: stable` | **Resolved** | — |
