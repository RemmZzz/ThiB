# Tổng quan dự án ThiB

ThiB giúp người học tự ôn phần lý thuyết GPLX ô tô hạng B tại Việt Nam bằng bộ câu hỏi 2025, luyện theo nhóm và thi thử có giới hạn thời gian. Các câu sa hình trong ngân hàng là câu trắc nghiệm có hình minh họa tĩnh.

**Phạm vi giai đoạn 2** gồm phân tích nghiệp vụ, thiết kế SPA và lập kế hoạch kiểm thử. Phạm vi sản phẩm gồm ngân hàng câu hỏi, ôn tập, thi thử, kết quả, lịch sử, thống kê và cài đặt cục bộ. Thi đường trường, thi thực hành, hướng dẫn thực hành sa hình, mô phỏng video, backend, database server, tài khoản, thanh toán và API AI nằm ngoài phạm vi.

## Dữ liệu đã đối chiếu ngày 30/11/2026

| Thành phần | Kết quả |
| --- | --- |
| PDF gốc và bản sao | 186 trang, cùng SHA-256 theo kiểm tra nguồn |
| `questions.json` | Mảng 600 bản ghi, ID nguyên 1–600, đúng 1 ID phương án đúng mỗi câu, 1.858 phương án |
| `categories.json` | Mảng 6 chương, số lượng lần lượt 180, 25, 58, 37, 185, 115 |
| `critical_questions.json` | Đối tượng có `count`, `questionIds`, `source`; 60 ID trùng cờ `isCritical: true` |
| `assets/questions/` | 319 tệp được tham chiếu, 273 JPEG, 46 PNG, tổng 5.178.095 byte |
| Báo cáo trích xuất | 888 đoạn gạch chân, 46 câu qua trang, 321 vị trí ảnh nguồn gồm 2 vị trí bìa đã loại |
| Báo cáo kiểm tra | 12/12 đạt khi chạy lại ở chế độ đọc; 8/8 unit test đạt với Python 3.13.12 trong `.venv` |
| Báo cáo thủ công | `count: 0`, `items: []` |

Đã đọc [README giai đoạn 1](../README.md), [báo cáo trích xuất](../reports/extraction_report.json), [báo cáo kiểm tra](../reports/validation_report.json) và [báo cáo thủ công](../reports/manual_review.json). `scripts/pdf_source.py` đọc nội dung và vị trí trong PDF. `scripts/extract.py` tạo ngân hàng, ảnh và bằng chứng. `scripts/validate.py` kiểm tra liên kết và tính toàn vẹn. `tests/test_questions.py` kiểm tra các trường hợp đại diện như hai cột, qua trang và nhiều ảnh. Việc chạy lại gọi hàm `validate` trực tiếp và dùng `unittest`, giữ nguyên tệp dữ liệu và báo cáo giai đoạn 1.

Bảy cặp có cùng thân câu và phương án nhưng mỗi ID có ảnh riêng: 389/396, 392/393, 395/397, 419/420, 462/463, 480/481 và 567/568. Câu 362 có hai ảnh mang nhãn nguồn 1 và 2. Danh tính câu hỏi dựa trên ID trong phiên bản ngân hàng.

## Bản đồ tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Requirements](REQUIREMENTS.md) | Phạm vi M01–M12 và tiêu chí chấp nhận |
| [Business rules](BUSINESS_RULES.md) | Sinh đề, chấm điểm, thống kê, quy tắc sát hạch theo ngày |
| [System architecture](SYSTEM_ARCHITECTURE.md) | Kiến trúc SPA, các lớp và triển khai PWA |
| [Data models](DATA_MODELS.md) | Hợp đồng TypeScript, lưu trữ và nâng cấp |
| [User flows](USER_FLOWS.md) | Luồng học, thi và khôi phục |
| [Routing](ROUTING.md) | Route, tham số và xử lý truy cập trực tiếp |
| [Test plan](TEST_PLAN.md) | Kiểm tra dữ liệu, engine, lưu trữ và nghiệm thu |
| [Implementation plan](IMPLEMENTATION_PLAN.md) | Các đợt triển khai và điểm cần xác minh |

