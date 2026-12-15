# ThiB · Bộ dữ liệu ôn lý thuyết hạng B năm 2025

Workspace chứa bộ dữ liệu của 600 câu hỏi. PDF nguồn có 186 trang. Bản sao trong `documents/` có cùng SHA-256 với PDF gốc ở thư mục gốc.

Ứng dụng ôn và thi thử nằm trong [frontend](frontend/README.md). Xem [bàn giao Giai đoạn 7](docs/PHASE_7_REPORT.md) cho lịch sử, thống kê và sao lưu.

## Chạy lại

Từ thư mục gốc, dùng Python 3.10 trở lên. Môi trường hiện tại dùng Python 3.13.12.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -X utf8 -m scripts.extract --sample
.\.venv\Scripts\python.exe -X utf8 -m scripts.extract
.\.venv\Scripts\python.exe -X utf8 -m scripts.validate
.\.venv\Scripts\python.exe -X utf8 -m unittest discover -s tests -v
```

Các lệnh trên chạy bằng thư viện chuẩn. Phiên xử lý tại workspace không kết nối được PyPI. Bốn gói được khai báo trong `requirements.txt`. Khi PyPI hoặc kho nội bộ có thể truy cập, cài các gói và chạy cùng bộ kiểm thử với pytest.

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -X utf8 -m pytest -q
```

## Tệp dữ liệu

| Đường dẫn | Nội dung |
| --- | --- |
| `data/questions.json` | Câu hỏi, phương án theo số in trong PDF, ID phương án đúng, cờ điểm liệt, đường dẫn ảnh và số trang nguồn |
| `data/categories.json` | Sáu chương cùng khoảng ID và số lượng câu |
| `data/critical_questions.json` | 60 ID và nguồn đối chiếu |
| `assets/questions/` | 319 ảnh minh họa, gồm 273 JPEG và 46 PNG |
| `reports/extraction_report.json` | SHA-256 của tài liệu, định dạng đánh số, tọa độ gạch chân và nguồn từng ảnh |
| `reports/validation_report.json` | Kết quả kiểm tra dữ liệu và các nhóm cùng văn bản nhưng khác hình |
| `reports/manual_review.json` | Danh sách các trường hợp cần kiểm tra thủ công, hiện trống |

`sourcePages` bắt đầu từ 1 và tính cả bìa. `correctAnswerIds` trỏ tới `options[].id`. `images` chứa đường dẫn tương đối từ thư mục gốc, theo thứ tự hiển thị trong câu. Câu 362 có hai ảnh từ trái sang phải, tương ứng với số 1 và 2 in dưới hình. Nhãn gốc nằm trong `imageEvidence[].sourceLabel`.

## Đối chiếu tài liệu gốc

Trình đọc dành cho bố cục của PDF này. Nó giải mã Times New Roman và Arial từ WinAnsi hoặc bảng `ToUnicode` nhúng trong tài liệu. Tọa độ ký tự giúp tách phương án nhiều cột ở câu 301, 302, 352. Câu 507 dùng dấu hai chấm sau số câu. Có 46 câu kéo dài qua trang. Các dòng được nối khi chuẩn hóa khoảng trắng và từ bị ngắt dòng ở câu 3 được nối lại theo tài liệu.

Các phương án đúng được xác định từ các đoạn gạch chân vector bằng độ lệch so với đường cơ sở và phần giao nhau theo trục ngang. `answerEvidence` ghi lại tọa độ nguồn cho từng phương án được đánh dấu. Cờ điểm liệt được đối chiếu với danh sách ID trong [Phụ lục III Công văn 2262/CSGT-P5 ngày 07/05/2025](https://www.csgt.vn/upload/services/2071319603_H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20s%E1%BB%AD%20d%E1%BB%A5ng%20b%E1%BB%99%20c%C3%A2u%20h%E1%BB%8Fi%20s%C3%A1t%20h%E1%BA%A1ch%20GPLX%20%28CV%202262.07.5.2025%29.pdf).

Mỗi ảnh lấy từ đối tượng raster nhúng, với số trang, tọa độ, kích thước và SHA-256 trong báo cáo. Hai đối tượng raster trên bìa được loại. Bảy cặp câu có cùng thân câu và danh sách phương án được giữ theo ID gốc vì hình minh họa khác nhau.

Trong lần bàn giao, bộ dựng PDF của Windows xác nhận 186 trang và đối chiếu 319 ảnh với vùng tương ứng trên 127 trang. Kiểm tra raster cũng tìm được vết gạch của cả 888 đoạn vector trên 183 trang. Báo cáo dữ liệu đạt 12/12 mục và bộ unit test đạt 8/8 bài với `unittest`.
