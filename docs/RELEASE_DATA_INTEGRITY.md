# Xác minh Toàn vẹn Dữ liệu Phát hành (Phase 8.1.10) · ThiB

## 1. Dữ liệu nguồn đã nghiệm thu

| Thành phần | Yêu cầu bắt buộc | Kết quả thực tế | Trạng thái |
| --- | ---: | ---: | --- |
| Câu hỏi | 600 | 600 (ID liên tục `1..600`, không trùng) | PASS |
| Bộ đáp án | 600 | 600 (mỗi câu đúng 1 đáp án hợp lệ) | PASS |
| Câu điểm liệt | 60 | 60 (khớp 100% giữa `questions.json` và `critical_questions.json`) | PASS |
| Hình ảnh | 319 | 319 (duy nhất, khớp tên tệp phân biệt hoa/thường trên Linux) | PASS |
| Chương | 6 | 6 (phân bổ: 180, 25, 58, 37, 185, 115) | PASS |
| 7 cặp câu trùng chữ khác ảnh | 7 | Giữ nguyên theo ID: `[389,396], [392,393], [395,397], [419,420], [462,463], [480,481], [567,568]` | PASS |
| Python Validation (`scripts.validate.validate`) | 12/12 | 12/12 PASS (exit 0) | PASS |
| Python Unit Test (`tests/test_questions.py`) | 8/8 | 8/8 PASS (exit 0) | PASS |

## 2. Đối chiếu SHA-256 xuyên suốt 6 lớp môi trường

PDF nguồn `600-cau-hoi-thi-ly-thuyet-lai-xe_hoclaixehcm.vn.pdf` giữ nguyên SHA-256:
`7A9505AC9110A316160B403BFE06C119C810724A2834794926DF170524DAC9BB`.

Bank Version tính từ 3 JSON + 319 ảnh:
`2025:a93836648aa2f047f386d09050bfe3f9590c9db852c253c3c919984c0e0037f6` (Bank Cache Version: `4834aab80b0712c6606e`).

| Thành phần | Dung lượng | SHA-256 | Source (`data/`, `assets/`) | Frontend `public/` | Windows `dist/` | Linux `dist/` | Linux HTTP Preview | Offline Cache (Chrome & Edge) |
| --- | ---: | --- | --- | --- | --- | --- | --- | --- |
| `questions.json` | 457.837 B | `04ae41aa05b6f22bc81cbe49bfedc5d8a46759dc4e0962dc9fda8136ac3fed71` | Khớp | Khớp | Khớp | Khớp | Khớp | Khớp |
| `categories.json` | 923 B | `d5655aa827f809657be1d0c81a62b30b2a39dd71ace2c009dee7348c78e284ae` | Khớp | Khớp | Khớp | Khớp | Khớp | Khớp |
| `critical_questions.json` | 934 B | `8ee1a22464c12340ddf528e4387e4f7acf09e6e77b57c7b49f3a82b7f951a032` | Khớp | Khớp | Khớp | Khớp | Khớp | Khớp |
| `bank-metadata.json` | Sinh từ nguồn | Khớp manifest | — | Khớp | Khớp | Khớp | Khớp | Khớp |
| 319 hình ảnh câu hỏi | 5.178.095 B | Khớp 319/319 | Khớp | Khớp | Khớp | Khớp | Khớp | Khớp + 319/319 `Image.decode()` PASS |

## 3. Tính tương thích Linux Case-Sensitive và Quy tắc thi

- **Case-sensitive filesystem**: Đã kiểm tra khớp tên chính xác 319/319 đường dẫn ảnh với tên tệp trên đĩa (`exactCaseMatch: true`) và kiểm chứng nạp thành công trên Linux ext4/overlayfs bên trong Docker container.
- **Encoding**: Toàn bộ JSON đọc/ghi UTF-8 hợp lệ, không biến đổi ký tự tiếng Việt.
- **Quy tắc thi & Sát hạch** (khóa nguyên vẹn theo Vitest `routing.test.ts` & `exam.test.ts`):
  - Thi ngẫu nhiên: 50 câu, mặc định 35 phút (`2100s`), đúng 1 câu điểm liệt.
  - Hạng B chuyển tiếp: 30 câu, 20 phút, ngưỡng 27 điểm, 1 câu điểm liệt, phân bổ câu thường `8, 1, 1, 1, 9, 9`, giữ chính sách bỏ trống điểm liệt `needs_verification`.
  - Cấu hình sát hạch từ `01/03/2027` tiếp tục ở trạng thái `pending` (bị khóa khi chưa đủ nguồn xác minh).
