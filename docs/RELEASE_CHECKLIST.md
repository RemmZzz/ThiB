# Release Checklist · ThiB v1.0.0

## 1. Trước khi phát hành (Pre-Release)

- [x] Toàn bộ chức năng cốt lõi (Dashboard, Ngân hàng 600 câu, Practice, Exam 50 câu & Hạng B chuyển tiếp, Lịch sử, Thống kê, Cài đặt, Backup/Restore JSON, Export CSV, Light/Dark/System) hoạt động đúng.
- [x] Dữ liệu nguồn vẹn toàn: 600 câu hỏi, 600 đáp án, 60 câu điểm liệt, 319 ảnh, 6 chương; Python Validation `12/12` PASS; Python Unit Test `8/8` PASS.
- [x] `package.json` và `package-lock.json` đồng bộ phiên bản `1.0.0`, khóa đủ 25 gói native optional đa nền tảng, `npm ci` PASS trên Linux glibc sạch và Windows sạch.
- [x] `npm audit --omit=dev` và `npm audit` đạt `0 vulnerabilities` trên cả Windows và Linux.
- [x] TypeScript strict, ESLint, Prettier, toàn bộ Vitest (`113/113`) PASS trên cả Windows và Linux Docker.
- [x] Production build tái tạo được (reproducible), không phụ thuộc đường dẫn Windows, không lộ secret.
- [x] `CHANGELOG.md`, `RELEASE_NOTES.md`, `README.md`, `USER_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `ROLLBACK_GUIDE.md`, `MAINTENANCE_GUIDE.md` và `FINAL_ACCEPTANCE_CHECKLIST.md` hoàn chỉnh.
- [x] **Xác nhận pháp lý/bản quyền nội dung**: Chủ dự án đã xác nhận quyền phân phối công khai dữ liệu nguồn.
- [x] **Phê duyệt GO từ Chủ dự án** cho việc merge nhánh `release/phase-9` vào `main`, tạo tag `v1.0.0` và phát hành GitHub Release.

## 2. Khi phát hành (Release Execution)

- [x] Merge PR #1 (`https://github.com/RemmZzz/ThiB/pull/1`) từ `release/phase-9` vào `main` (`4848dc0`) sau khi GitHub Actions Run `49588862413` chạy xanh.
- [x] Xác nhận GitHub Actions Run `49589096838` trên `main` và Vercel Production Deployment (`GLVUU57VtfxvMBKN8TejMnAebydj`) hoàn tất trạng thái `success`.
- [x] Tạo annotated tag `v1.0.0` trên commit `4848dc0` và phát hành GitHub Release (`https://github.com/RemmZzz/ThiB/releases/tag/v1.0.0`) kèm nội dung từ `RELEASE_NOTES.md`.

## 3. Sau khi phát hành (Post-Release Verification)

- [x] Chạy `cd frontend && node scripts/verify-production-http.mjs` đối chiếu `https://thi-b.vercel.app/`:
  - `offline-manifest.json` hiển thị `"appVersion": "1.0.0"` và `build: "c6bb5c442d7748efdb0e"`.
  - 14/14 route trả `200 HTML`, 6/6 static asset thiếu trả `404`.
  - Security headers (`CSP`, `HSTS`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`) và `Cache-Control` đúng chuẩn.
  - 350/350 tài nguyên khớp SHA-256 và `322/322` khớp nguồn.
- [x] Chạy Post-deploy Production E2E & Offline trên `v1.0.0` bằng Chrome 159 & Edge 159 (`prod-chrome-v1.json`, `prod-edge-v1.json`, `0` lỗi console/network) và kiểm tra luồng cập nhật Service Worker `0.1.0 → 1.0.0` (`update-0.1.0-to-1.0.0.json`).
- [ ] Tiếp tục theo dõi vận hành và bổ sung kiểm thử trên thiết bị vật lý (Android/iOS), Firefox, Safari và screen reader trong vòng bảo trì sau phát hành.
