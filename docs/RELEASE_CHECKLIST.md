# Release Checklist · ThiB v1.0.0

## 1. Trước khi phát hành (Pre-Release)

- [x] Toàn bộ chức năng cốt lõi (Dashboard, Ngân hàng 600 câu, Practice, Exam 50 câu & Hạng B chuyển tiếp, Lịch sử, Thống kê, Cài đặt, Backup/Restore JSON, Export CSV, Light/Dark/System) hoạt động đúng.
- [x] Dữ liệu nguồn vẹn toàn: 600 câu hỏi, 600 đáp án, 60 câu điểm liệt, 319 ảnh, 6 chương; Python Validation `12/12` PASS; Python Unit Test `8/8` PASS.
- [x] `package.json` và `package-lock.json` đồng bộ phiên bản `1.0.0`, khóa đủ 25 gói native optional đa nền tảng, `npm ci` PASS trên Linux glibc sạch và Windows sạch.
- [x] `npm audit --omit=dev` và `npm audit` đạt `0 vulnerabilities` trên cả Windows và Linux.
- [x] TypeScript strict, ESLint, Prettier, toàn bộ Vitest (`113/113`) PASS trên cả Windows và Linux Docker.
- [x] Production build tái tạo được (reproducible), không phụ thuộc đường dẫn Windows, không lộ secret.
- [x] `CHANGELOG.md`, `RELEASE_NOTES.md`, `README.md`, `USER_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `ROLLBACK_GUIDE.md`, `MAINTENANCE_GUIDE.md` và `FINAL_ACCEPTANCE_CHECKLIST.md` hoàn chỉnh.
- [ ] **Xác nhận pháp lý/bản quyền nội dung**: Chủ dự án rà soát quyền sử dụng công khai bộ 600 câu hỏi và hình ảnh nguồn trước khi công bố rộng rãi (không tự thêm license cho tài liệu bên thứ ba).
- [ ] **Phê duyệt GO từ Chủ dự án** cho việc merge nhánh `release/phase-9` vào `main`, tạo tag `v1.0.0` và phát hành GitHub Release.

## 2. Khi phát hành (Release Execution — chỉ chạy sau khi được phê duyệt)

- [ ] Merge PR từ `release/phase-9` vào `main` sau khi GitHub Actions `.github/workflows/verify.yml` chạy xanh.
- [ ] Xác nhận Vercel Production triển khai commit mới nhất từ `main` với trạng thái `Ready`.
- [ ] Tạo Git tag `v1.0.0` và GitHub Release kèm nội dung từ `RELEASE_NOTES.md`.

## 3. Sau khi phát hành (Post-Release Verification)

- [ ] Chạy `cd frontend && node scripts/verify-production-http.mjs` đối chiếu `https://thi-b.vercel.app/`:
  - `offline-manifest.json` hiển thị `"appVersion": "1.0.0"` và `build` hash mới.
  - 14/14 route trả `200 HTML`, 6/6 static asset thiếu trả `404`.
  - Security headers (`CSP`, `HSTS`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`) và `Cache-Control` đúng chuẩn.
  - 350/350 tài nguyên khớp SHA-256 và `322/322` khớp nguồn.
- [ ] Kiểm tra luồng cập nhật Service Worker từ bản `0.1.0` đang cài trên trình duyệt sang `1.0.0` không làm mất dữ liệu học tập.
- [ ] Theo dõi Vercel logs và thực hiện kiểm thử bổ sung trên thiết bị vật lý (Android/iOS), Firefox, Safari và screen reader.
