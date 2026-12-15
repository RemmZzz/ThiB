# Báo cáo Toàn vẹn Dữ liệu Production (Phase 9) · ThiB

## 1. Đối chiếu số lượng bắt buộc

| Tiêu chí | Yêu cầu | Kết quả thực tế | Trạng thái |
| --- | ---: | ---: | --- |
| Câu hỏi | 600 | 600 (ID liên tục `1..600`, không trùng) | **PASS** |
| Đáp án | 600 | 600 (mỗi câu đúng 1 đáp án hợp lệ, giữ nguyên thứ tự phương án) | **PASS** |
| Câu điểm liệt | 60 | 60 (khớp giữa `questions.json` và `critical_questions.json`) | **PASS** |
| Hình ảnh minh họa | 319 | 319 (273 JPEG + 46 PNG, liên kết đúng câu, khớp tên phân biệt hoa/thường) | **PASS** |
| Chương | 6 | 6 (phân bổ: `180, 25, 58, 37, 185, 115`) | **PASS** |
| 7 cặp câu trùng chữ khác ảnh | 7 | Giữ nguyên ID riêng: `[389,396], [392,393], [395,397], [419,420], [462,463], [480,481], [567,568]` | **PASS** |
| Python Validation (`scripts/validate.py`) | 12/12 | 12/12 PASS (exit 0) | **PASS** |
| Python Unit Tests (`tests/test_questions.py`) | 8/8 | 8/8 PASS (`0.308s`, exit 0) | **PASS** |

## 2. Đối chiếu SHA-256 xuyên suốt 6 lớp môi trường (bao gồm Vercel Production thật)

- **PDF nguồn (`186 trang`)**: SHA-256 `7A9505AC9110A316160B403BFE06C119C810724A2834794926DF170524DAC9BB`.
- **Bank Version**: `2025:a93836648aa2f047f386d09050bfe3f9590c9db852c253c3c919984c0e0037f6` (`bankCacheVersion: 4834aab80b0712c6606e`).
- **Bảo vệ byte trên Git đa nền tảng**: `.gitattributes` khóa `-text` cho `data/*.json` và `reports/extraction_report.json` (`EXACT_BYTE_IN_GIT = true`), đảm bảo Vercel Linux checkout giữ nguyên từng byte.

| Thành phần | SHA-256 chuẩn | 1. Source (`data/`, `assets/`) | 2. Frontend `public/` | 3. Local & Linux `dist/` | 4. Local Preview | 5. Vercel Production (`https://thi-b.vercel.app/`) | 6. Offline Cache Storage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `questions.json` (457.837 B) | `04ae41aa05b6...fed71` | Khớp | Khớp | Khớp | Khớp | Khớp | Khớp |
| `categories.json` (923 B) | `d5655aa827f8...284ae` | Khớp | Khớp | Khớp | Khớp | Khớp | Khớp |
| `critical_questions.json` (934 B) | `8ee1a22464c1...1a032` | Khớp | Khớp | Khớp | Khớp | Khớp | Khớp |
| `bank-metadata.json` | Khớp `offline-manifest.json` | — | Khớp | Khớp | Khớp | Khớp | Khớp |
| 319 hình ảnh (5.178.095 B) | Khớp 319/319 SHA-256 | 319/319 | 319/319 | 319/319 | 319/319 | **319/319** | **319/319 + `Image.decode()` PASS** |

Bằng chứng tự động lưu tại `reports/phase9/integrity/production-http-and-data.json` (`verifiedProductionAssets: 350/350`, `sourceMatchedFiles: 322/322`, `failures: []`).
