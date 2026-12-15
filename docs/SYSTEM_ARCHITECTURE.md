# Kiến trúc hệ thống

ThiB dùng SPA tĩnh. ReactJS và TypeScript tạo giao diện, Vite đóng gói, Tailwind CSS áp dụng giao diện sáng/tối, React Router ánh xạ route, Zustand cung cấp trạng thái dùng chung. Lucide React dùng cho biểu tượng, Framer Motion dùng cho chuyển động có hỗ trợ giảm chuyển động, Recharts dùng cho biểu đồ kèm bảng số liệu. Vitest kiểm thử domain và tích hợp. PWA phục vụ cài đặt và tài nguyên ngoại tuyến. Vercel phục vụ bản build tĩnh.

```mermaid
flowchart LR
    Browser["Trình duyệt"]
    Pages["React Router và pages"]
    Feature["Features và UI components"]
    State["Zustand và hành động nghiệp vụ"]
    Engines["Exam Engine · Practice Engine · Statistics Engine"]
    Bank["Kho JSON, cấu hình sát hạch và ảnh tĩnh"]
    Storage["Storage service · xác thực và nâng cấp"]
    Local["LocalStorage"]
    Cache["PWA cache"]
    Host["Vercel · bản build tĩnh"]
    Browser --> Pages --> Feature --> State
    State --> Engines
    Engines --> Bank
    State --> Storage --> Local
    Host --> Cache --> Browser
    Host --> Bank
    Bank --> Feature
```

## Cấu trúc nguồn đề xuất

```text
src/
  app/                 router, khởi tạo store và theme
  pages/               màn hình theo route, ghép tính năng
  features/
    dashboard/
    questions/         ngân hàng và các góc nhìn điểm liệt, câu sai, bookmark
    practice/
    exam/              thiết lập, làm bài, kết quả và lịch sử
    statistics/
    settings/
  components/          thành phần UI dùng chung đã có từ hai nơi sử dụng
  domain/
    models/            hợp đồng TypeScript
    exam/              sinh đề, hạn nộp và chấm
    practice/          phiên ôn, chuyển câu và ghi lần trả lời
    statistics/        phép tính và sắp xếp dựa trên tiến độ
  data/                adapter dữ liệu tĩnh và danh mục quy tắc theo ngày
  state/               Zustand, hành động và selector
  storage/             LocalStorage, import/export, validation và migration
  utils/               chuẩn hóa tìm kiếm, base URL và định dạng
  tests/               Vitest tích hợp và hợp đồng dữ liệu
```

Tệp test unit có thể đặt cạnh module đang kiểm tra. Duy trì `tests/` gốc cho Python giai đoạn 1. Mỗi engine là tập hàm TypeScript thuần, nhận snapshot và đầu vào như `now`, RNG, kho câu. UI gửi ý định như `selectAnswer`, `gradePracticeAnswer` và `submitExam`. Tầng state gọi engine, yêu cầu lưu và phát snapshot cho component. Routing, đồng hồ trình duyệt, cache và LocalStorage đặt ở lớp tích hợp.

`QuestionRepository` lập chỉ mục ID và chương sau khi kiểm tra hợp đồng. Kho và cấu hình nằm trong tài nguyên phát hành chỉ đọc. Tại bước build, copy nguyên các ảnh tham chiếu vào output tĩnh và chuyển tên ảnh sang URL dựa trên base. Dữ liệu tra cứu nặng như báo cáo tọa độ, PDF nguồn và Python ở workspace. Render danh sách bằng phân trang và tải ảnh lười. Khi chạy thi, tải trước ảnh của các câu gần vị trí hiện tại.

## Lưu trữ và nhiều tab

Storage service là nơi duy nhất thao tác khóa `thib.learning`. Mỗi thay đổi đọc snapshot mới trong vùng ghi, tăng `revision` và phát cho Zustand sau khi ghi thành công. Với trình duyệt hỗ trợ Web Locks, dùng một khóa ghi theo origin cho các hành động đọc–sửa–ghi, gồm nộp, nhập, đặt lại và xóa. Xác thực lại ID phiên, hạn nộp và revision của thao tác phá hủy trước khi ghi. Sự kiện `storage` đồng bộ snapshot. Khi thiếu Web Locks, hỗ trợ một tab ghi với cảnh báo nếu phát hiện revision đổi. Chế độ dự phòng có giới hạn khi hai tab cùng ghi trước lúc nhận được thông báo thay đổi.

Nếu LocalStorage bị chặn hoặc hết dung lượng, app hiển thị hành động chưa lưu và cho phép sửa nguyên nhân hoặc thử lại. Lỗi lúc nộp giữ phiên và lựa chọn đã lưu, khóa sửa nếu quá hạn. Khi lưu lại thành công chỉ có một kết quả và một lần cộng tiến độ. Luồng chi tiết thuộc [Business rules](BUSINESS_RULES.md) và [Data models](DATA_MODELS.md).

## Vercel và PWA

Vercel phục vụ file thật trước rồi dùng SPA fallback cho route. Kiểm tra tệp ảnh và manifest giữ MIME đúng, ảnh không tồn tại được báo lỗi riêng. App shell, JSON và cấu hình đi theo phiên bản phát hành. Service worker cache ảnh theo yêu cầu và hỗ trợ hoàn tất tải tài nguyên ngân hàng trước khi hiển thị sẵn sàng ngoại tuyến toàn bộ. Cache Storage giữ tài nguyên tĩnh và LocalStorage giữ tiến độ.

Bản cập nhật service worker chờ người dùng hoàn tất phiên thi trước khi đề nghị tải lại. Nếu phiên cũ gặp phiên bản ngân hàng khác, chỉ khôi phục khi đối chiếu được kho và bộ quy tắc đã chụp. Lịch sử vẫn hiển thị bản tính điểm cũ. Kiểm tra lại các thư viện và cơ chế triển khai được hỗ trợ khi bước lập trình bắt đầu.

