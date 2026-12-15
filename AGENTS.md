# Hướng dẫn phát triển ThiB

Áp dụng cho workspace và các thư mục con. Đọc yêu cầu hiện tại và dùng các tài liệu thiết kế bên dưới để triển khai phần được giao.

## Phạm vi

- ThiB phục vụ ôn và thi thử lý thuyết GPLX ô tô hạng B. Giữ các câu sa hình bằng hình ảnh của bộ 2025.
- Backend, database server, tài khoản, thanh toán, API AI, thi thực hành, thi đường trường và mô phỏng video nằm ngoài phạm vi.
- Giai đoạn 2 chỉ gồm tài liệu. Chỉ khởi tạo frontend trong giai đoạn triển khai do người dùng giao.

## Dữ liệu

- Dùng PDF và tệp trong `data/`, `assets/questions/` làm nguồn. Giữ PDF, dữ liệu, ảnh và báo cáo giai đoạn 1. Khi có yêu cầu xử lý nguồn mới, giữ tài liệu gốc và theo dõi phiên bản ngân hàng.
- Nhận dạng câu bằng ID trong phiên bản ngân hàng. Giữ câu có chữ giống nhau theo ID. Giữ thứ tự phương án và ảnh. Chỉ thay đổi đáp án hoặc đánh dấu điểm liệt khi có căn cứ và yêu cầu phù hợp.
- Khai báo quy tắc sát hạch tách khỏi tùy chọn đề ngẫu nhiên, có nguồn chính thức, ngày áp dụng và tình trạng xác minh. Chụp phiên bản ngân hàng và quy tắc vào phiên. Đánh dấu chưa xác minh khi thiếu nguồn.
- Trình bày tài liệu tiếng Việt. Đặt tên interface, biến và tệp code bằng tiếng Anh.

## Kiến trúc và kiểm tra

- Giữ UI và routing tách khỏi logic sinh đề, chấm, luyện và thống kê. Dùng miền nghiệp vụ thuần TypeScript. Lưu snapshot học tập có version qua storage service.
- Dùng `.venv` hiện có nếu chạy được. Với kiểm tra đọc, gọi `scripts.validate.validate(ROOT)`. Chạy unit test bằng `.\.venv\Scripts\python.exe -B -X utf8 -m unittest discover -s tests -v`. Quy trình này dùng thư viện chuẩn Python.
- Khi đã đến bước frontend, kiểm tra adapter tĩnh bằng chính ngân hàng 2025 và kiểm thử hành vi bằng Vitest. Tập trung vào ID duy nhất, hết giờ, nộp lặp, khôi phục và nâng cấp bản lưu.
- Đọc [yêu cầu](docs/REQUIREMENTS.md), [quy tắc nghiệp vụ](docs/BUSINESS_RULES.md), [kiến trúc](docs/SYSTEM_ARCHITECTURE.md), [mô hình dữ liệu](docs/DATA_MODELS.md) và [kế hoạch triển khai](docs/IMPLEMENTATION_PLAN.md) trước khi sửa tính năng liên quan.

