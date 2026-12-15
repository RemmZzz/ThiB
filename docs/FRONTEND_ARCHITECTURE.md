# Kiến trúc frontend giai đoạn 4

```text
frontend/
  public/          Khởi tạo theme, dữ liệu và ảnh sinh tự động
  scripts/         Đồng bộ và đối chiếu ngân hàng
  src/
    app/           Bootstrap, điều hướng, Suspense, Error Boundary
    components/    UI, câu hỏi và số liệu
    layouts/       Shell ứng dụng, Dashboard và shell bài thi
    pages/         Màn hình theo 14 route
    features/      Ngữ cảnh ngân hàng và biểu mẫu cấu hình
    engines/       Tổng hợp tiến độ cơ bản
    repositories/  Nạp và lập chỉ mục ngân hàng
    services/      LocalStorage và migration
    stores/        Zustand
    hooks/         Theme và tùy chọn hệ thống
    types/         Hợp đồng ngân hàng
    schemas/       Zod cho ngân hàng và bản lưu
    config/        Route, luật thi và nguồn
    styles/        Token, media queries và utility Tailwind
    utils/         Chuẩn hóa tìm kiếm tiếng Việt
  tests/           Vitest và jsdom
```

Alias `@/` trỏ tới `src/`. TypeScript chạy strict. UI nhận dữ liệu đã qua Zod từ kho đọc; các hành động thay đổi trạng thái đi qua Zustand và storage service. Engine nghiệp vụ hiện có chỉ tổng hợp số liệu cơ bản. Các màn hình thi, luyện, lịch sử và thống kê hiển thị cấu hình, snapshot đã có hoặc trạng thái phù hợp.

## Dữ liệu và local state

- Kho câu tĩnh lập chỉ mục ID và nội dung chuẩn hóa, giữ nguyên văn bản, danh sách phương án, ảnh và chương. Đường dẫn ảnh cộng với Vite base URL. Nếu nạp JSON hoặc ảnh thất bại, UI đưa ra thông báo có ngữ cảnh.
- `useAppStore` giữ trạng thái điều hướng giao diện. Các hook `useSettingsStore`, `useProgressStore`, `useBookmarkStore`, `usePracticeStore`, `useExamStore`, `useHistoryStore` đọc các phần của cùng snapshot để tránh tách bản lưu. Giai đoạn này ghi tùy chọn và đánh dấu.
- `thib.learning` lưu phong bì schema v1 có revision, thời điểm, bankVersion và dữ liệu. Storage service giữ bản lỗi và bản tương lai nguyên trạng, chặn ghi đè khác ngân hàng và báo lỗi quota. Bản v0 được nhận diện theo hình dạng cũ đã hỗ trợ rồi nâng cấp trong bộ nhớ, ghi khi có thao tác hợp lệ. Nếu trình duyệt cung cấp Web Locks, tuần tự hóa thao tác ghi giữa các tab. `storage` đồng bộ giữa các tab.
- Bootstrap theme trước React đọc tùy chọn hợp lệ hoặc sử dụng tùy chọn hệ thống; layout sau đó lấy theme đã được xác thực từ store. Khóa lưu của prototype là riêng.

## Điều hướng

Vì React Router chưa có trong cache, lớp điều hướng tạm thời dùng History API với path theo tài liệu. Một resolver kiểm tra tham số, chọn layout cha ứng dụng hoặc bài thi và tải màn hình con bằng `lazy`. Suspense có trạng thái tải, đường dẫn sai có trang quay lại, route đổi tiêu đề và focus vùng chính. Dev/preview Vite hỗ trợ truy cập trực tiếp. Khi có registry, thay adapter bằng React Router và giữ nguyên hợp đồng 14 path.

