# Hướng dẫn Triển khai (Deployment Guide) · ThiB

## 1. Kiến trúc triển khai

ThiB là ứng dụng Single Page Application (SPA) thuần frontend, không sử dụng backend server, cơ sở dữ liệu máy chủ hay biến môi trường chứa secret. Toàn bộ dữ liệu ngân hàng 600 câu hỏi và 319 ảnh được đóng gói tĩnh tại bước build và phục vụ qua CDN của Vercel.

## 2. Cấu hình dự án Vercel chuẩn

| Thiết lập | Giá trị bắt buộc |
| --- | --- |
| Git Repository | `https://github.com/RemmZzz/ThiB.git` |
| Production Branch | `main` |
| Framework Preset | `Vite` |
| Root Directory | `frontend` |
| Include source files outside of the Root Directory | **Bắt buộc bật (`Enabled`)** |
| Node.js Version | `24.x` (thỏa `engines.node: "^20.19.0 \|\| ^22.12.0 \|\| >=24.0.0"`) |
| Install Command | `npm ci --include=dev --include=optional` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

> [!IMPORTANT]
> Script `frontend/scripts/sync-data.mjs` (chạy tự động qua `prebuild`) đọc `../data/questions.json`, `../data/categories.json`, `../data/critical_questions.json`, `../assets/questions/` (319 ảnh) và `../reports/extraction_report.json`. Vì vậy tùy chọn **Include source files outside of the Root Directory** trên Vercel phải luôn được bật. Tệp `.gitattributes` khóa nguyên vẹn từng byte của 3 JSON nguồn và `extraction_report.json` (`-text`) để bảo đảm `bankVersion` thống nhất giữa Windows và Linux.

## 3. Quy trình phát hành 12 bước

1. **Tạo nhánh làm việc**: Developer tạo nhánh mới từ `main` (ví dụ `feat/...`, `fix/...`, `release/...`), không push trực tiếp thay đổi chưa kiểm chứng lên `main`.
2. **Kiểm tra cục bộ**: Chạy Python data validation (`12/12`), Python unit tests (`8/8`), `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:run`, `npm audit --omit=dev` và Linux Docker verification (`docker build --no-cache -f frontend/Dockerfile.verify .`).
3. **Tạo Pull Request** vào `main`.
4. **GitHub Actions CI**: Chờ workflow `.github/workflows/verify.yml` hoàn thành xanh cả hai job (`Python Data Validation & Unit Tests` và `Linux Clean Install, Audit & Production Build`).
5. **Vercel Preview Deployment**: Vercel tự động tạo URL Preview cho PR.
6. **Preview Smoke Test**: Chạy kiểm tra tự động `THIB_PROD_URL=<preview-url> node frontend/scripts/verify-production-http.mjs` và kiểm thử luồng Practice, Exam, PWA, Offline trên Preview.
7. **Code Review**: Rà soát thay đổi mã nguồn, `vercel.json`, `package-lock.json` và tài liệu.
8. **Phê duyệt**: Chủ dự án xác nhận đủ điều kiện phát hành (GO).
9. **Merge vào `main`**: Kích hoạt Vercel Production Deployment.
10. **Post-deployment Smoke Test**: Chạy `node frontend/scripts/verify-production-http.mjs` và kiểm tra trực tiếp `https://thi-b.vercel.app/` (14 route, 404 static missing, headers CSP/HSTS/Cache-Control, `offline-manifest.json`, 350 tài nguyên khớp SHA-256).
11. **Theo dõi lỗi**: Kiểm tra Vercel Deployment Logs, browser console và phản hồi người dùng về tải gói offline / cập nhật Service Worker.
12. **Rollback (nếu phát sinh sự cố P0/P1)**: Thực hiện theo [Hướng dẫn Rollback](ROLLBACK_GUIDE.md).
