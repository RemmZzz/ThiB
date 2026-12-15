# ThiB · Ứng dụng Ôn và Thi thử Lý thuyết GPLX Hạng B (Bộ 600 câu 2025)

**ThiB** là ứng dụng web **Single Page Application (Frontend-only, PWA, Offline-first)** hỗ trợ ôn tập và thi thử lý thuyết giấy phép lái xe ô tô hạng B theo bộ **600 câu hỏi năm 2025** (600 đáp án, 60 câu điểm liệt, 319 ảnh minh họa, 6 chương). Không sử dụng backend, không yêu cầu đăng nhập; toàn bộ dữ liệu học tập được lưu cục bộ trên thiết bị người dùng và hỗ trợ sao lưu/khôi phục JSON.

- **Production URL**: [https://thi-b.vercel.app/](https://thi-b.vercel.app/)
- **Phiên bản hiện tại**: `v1.0.0`
- **Tài liệu nhanh**: [Hướng dẫn sử dụng](docs/USER_GUIDE.md) · [Changelog](CHANGELOG.md) · [Release Notes v1.0.0](RELEASE_NOTES.md) · [Báo cáo nghiệm thu Giai đoạn 9](docs/PHASE_9_REPORT.md) · [Báo cáo phát hành v1.0.0](docs/FINAL_RELEASE_REPORT.md)

## 1. Tính năng nổi bật

- **Ngân hàng 600 câu hỏi**: tìm kiếm có dấu & không dấu, tìm theo số câu, lọc 6 chương / điểm liệt / câu sai / đánh dấu, phóng to ảnh biển báo & sa hình, xem đáp án không ảnh hưởng tiến độ.
- **Ôn tập (Practice Engine)**: ôn toàn bộ, theo chương, 60 câu điểm liệt, câu sai, câu chưa học, câu đánh dấu; tự động lưu & khôi phục phiên ôn; quy tắc nắm vững 2 lần đúng liên tiếp.
- **Thi thử (Exam Engine)**: đề luyện ngẫu nhiên 50 câu (35 phút, 1 câu điểm liệt, Fisher–Yates không trùng câu) hoặc tùy chỉnh / không giới hạn thời gian; mô phỏng thi thử hạng B chuyển tiếp đã xác minh (30 câu, 20 phút, ngưỡng 27/30, 1 câu điểm liệt, phân bổ `8, 1, 1, 1, 9, 9`); đồng hồ theo deadline tuyệt đối và tự động nộp bài khi hết giờ.
- **Quản lý học tập**: Lịch sử thi, Thống kê & Learning Analytics, Đề xuất ôn tập, Xuất CSV, Sao lưu/Khôi phục JSON, Light/Dark/System Mode.
- **PWA & Học ngoại tuyến**: Native Service Worker với cache phân phiên bản theo build và ngân hàng, xác thực MIME/kích thước/SHA-256 cho từng tài nguyên, học và thi thử hoàn toàn offline, cập nhật an toàn không gián đoạn bài thi.

## 2. Cấu trúc thư mục

| Đường dẫn | Vai trò |
| --- | --- |
| `frontend/` | Ứng dụng React 19, TypeScript Strict, Vite 8, Tailwind CSS 4, Zustand, Zod, PWA & kiểm thử Vitest ([frontend/README.md](frontend/README.md)) |
| `data/` | 3 tệp JSON nguồn đã nghiệm thu: `questions.json`, `categories.json`, `critical_questions.json` |
| `assets/questions/` | 319 ảnh minh họa gốc (273 JPEG, 46 PNG) |
| `documents/` & PDF gốc | Tài liệu PDF nguồn 186 trang (SHA-256 `7A9505AC...4DAC9BB`) |
| `scripts/` & `tests/` | Trình trích xuất, xác thực dữ liệu Python (`12/12` checks) và unit test (`8/8`) dùng thư viện chuẩn |
| `.github/workflows/verify.yml` | GitHub Actions CI chạy kiểm tra Python + Linux clean install, `npm audit`, test & build |
| `docs/` & `reports/` | Bộ tài liệu thiết kế, vận hành, bảo trì và bằng chứng nghiệm thu các giai đoạn 1–9 |

## 3. Khởi chạy và kiểm thử cục bộ

### Frontend (Node.js 24 LTS)

```powershell
Set-Location D:\ThiB\frontend
npm.cmd ci --include=dev --include=optional
npm.cmd run dev -- --host 127.0.0.1
```

Kiểm tra chất lượng, bảo mật và production build:

```powershell
Set-Location D:\ThiB\frontend
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd run test:run
npm.cmd audit --omit=dev
npm.cmd audit
npm.cmd run build
```

### Xác minh Linux Clean Install & Build (Docker)

```powershell
Set-Location D:\ThiB
docker build --no-cache --progress=plain -f frontend/Dockerfile.verify -t thib-linux-verify .
```

### Xác thực dữ liệu nguồn Python (Python 3.10+, kiểm trên 3.13.12)

```powershell
Set-Location D:\ThiB
.\.venv\Scripts\python.exe -B -X utf8 -m scripts.validate
.\.venv\Scripts\python.exe -B -X utf8 -m unittest discover -s tests -v
```

### Đối chiếu tài liệu gốc Giai đoạn 1

Các phương án đúng được trích xuất từ 888 đoạn gạch chân vector trên 183 trang PDF và đối chiếu cùng 60 ID điểm liệt trong [Phụ lục III Công văn 2262/CSGT-P5 ngày 07/05/2025](https://www.csgt.vn/upload/services/2071319603_H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20s%E1%BB%AD%20d%E1%BB%A5ng%20b%E1%BB%99%20c%C3%A2u%20h%E1%BB%8Fi%20s%C3%A1t%20h%E1%BA%A1ch%20GPLX%20%28CV%202262.07.5.2025%29.pdf). Toàn bộ 7 cặp câu cùng văn bản nhưng khác hình minh họa (`[389,396], [392,393], [395,397], [419,420], [462,463], [480,481], [567,568]`) được giữ nguyên theo ID gốc.

## 4. Tài liệu vận hành & Nghiệm thu

- [Hướng dẫn sử dụng (User Guide)](docs/USER_GUIDE.md)
- [Hướng dẫn triển khai (Deployment Guide)](docs/DEPLOYMENT_GUIDE.md)
- [Hướng dẫn Rollback (Rollback Guide)](docs/ROLLBACK_GUIDE.md)
- [Hướng dẫn bảo trì (Maintenance Guide)](docs/MAINTENANCE_GUIDE.md)
- [Release Checklist v1.0.0](docs/RELEASE_CHECKLIST.md)
- [Final Acceptance Checklist](docs/FINAL_ACCEPTANCE_CHECKLIST.md)
- [Nợ kỹ thuật & Giới hạn đã biết](docs/TECHNICAL_DEBT.md)
