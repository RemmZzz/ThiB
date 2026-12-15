# Kiểm toán Baseline trước triển khai (Phase 8.1.1) · ThiB

## 1. Trạng thái Git và cấu trúc Release Candidate

| Hạng mục | Kết quả kiểm tra thực tế |
| --- | --- |
| Thư mục làm việc | `D:\ThiB` |
| Trạng thái Git | **Chưa khởi tạo repository** (`fatal: not a git repository (or any of the parent directories): .git`) |
| Nhánh / Commit / Remote | Không có (cần khởi tạo Git trong bước chuẩn bị Giai đoạn 9 trước khi kết nối Vercel/GitHub Actions) |
| `.gitignore` gốc | Bỏ qua `.venv/`, `__pycache__/`, `*.py[cod]`, `.pytest_cache/` (không chặn dữ liệu nguồn `data/`, `assets/questions/`, `reports/extraction_report.json`) |
| `frontend/.gitignore` | Bỏ qua `node_modules/`, `dist/`, `public/data/`, `public/assets/questions/`, `.npm-offline/`, `coverage/` (an toàn vì `sync:data` tái tạo `public/data/` và `public/assets/questions/` trước dev/test/build) |

## 2. Môi trường kiểm chứng

| Thành phần | Windows Host | Linux Docker Verification Container |
| --- | --- | --- |
| Hệ điều hành | Microsoft Windows NT 10.0.26100.0 (`AMD64`) | Debian GNU/Linux 12 (`bookworm`, `x86_64`, `GLIBC 2.36`) |
| Image / Engine | Docker Desktop 29.6.2 (`OSType=linux`, `Arch=x86_64`) | `node:24-bookworm-slim` (`sha256:115c0283...`) |
| Node.js | `v24.19.0` | `v24.24.0` |
| npm | `11.17.0` | `11.21.3` |
| Python | `3.13.12` (`.venv` & hệ thống) | Không cần cho frontend production build |
| Git | `2.45.1.windows.1` | Không cần cho frontend production build |
| Trình duyệt kiểm thử | Chrome `159.0.8154.58`, Microsoft Edge `159.0.4402.55` | Kiểm thử artifact Linux qua HTTP loopback bằng Chrome & Edge |
| Vercel CLI | Không cài đặt (`NOT_FOUND`) | Không dùng deploy thật trong 8.1 |
| Dung lượng đĩa trống | `D:\` 179,27 GB · `C:\` 46,37 GB | Không gian container sạch |
| Quyền đọc/ghi | `D:\ThiB` và `%TEMP%` đọc/ghi bình thường (`TEMP_RW=OK`, `WORKSPACE_RW=OK`) | Toàn quyền trong `/workspace` |

> [!NOTE]
> Phát hiện quyền sở hữu cục bộ trên Windows: các thư mục được sinh từ Giai đoạn 4–8 (`frontend/dist/`, `frontend/node_modules/`) mang chủ sở hữu `DESKTOP-AH7UC6A\CodexSandboxOffline` và chỉ cấp quyền `BUILTIN\Users:(RX,W)` (không có quyền `Delete/rmdir` cho tài khoản `Admin` non-elevated). Do đó lệnh `vite build` mặc định vào `dist` cũ bị `EPERM` tại bước `emptyOutDir`, trong khi build vào `--outDir` mới hoặc trong container Linux sạch đều thành công 100% và khớp từng byte. Không tự ý chạy quyền Administrator hay sửa ACL diện rộng.

## 3. Xác minh Baseline Giai đoạn 8 (trước khi chỉnh sửa)

| Hạng mục | Baseline Giai đoạn 8 | Kết quả xác minh lại | Exit Code | Trạng thái |
| --- | --- | --- | ---: | --- |
| Python Validation | 12/12 PASS | 12/12 PASS (600 câu, 600 đáp án, 60 điểm liệt, 319 ảnh, 6 chương) | 0 | PASS |
| Python Unit Test | 8/8 PASS | 8/8 PASS (`0.275s`) | 0 | PASS |
| TypeScript Strict (`tsc --noEmit`) | PASS | PASS | 0 | PASS |
| ESLint (`eslint .`) | PASS | PASS | 0 | PASS |
| Prettier (`prettier --check .`) | PASS | PASS | 0 | PASS |
| Vitest (`vitest run`) | 105/105 PASS | 13 file, 105/105 PASS (`2.83s`) | 0 | PASS |
| Windows Production Build (`--outDir` sạch) | 6.366.154 B | 353 tệp, 6.366.154 B, build `75b68043d1a8108a0799` | 0 | PASS |
| SHA-256 `package-lock.json` ban đầu | `5E20AA84...2C868B5` | `5E20AA847BB688108BDFB9C102172D2A84C7D0F1E119C8067BA256F652C868B5` | 0 | PASS |
| SHA-256 PDF nguồn | `7A9505AC...4DAC9BB` | `7A9505AC9110A316160B403BFE06C119C810724A2834794926DF170524DAC9BB` | 0 | PASS |

Baseline chức năng, dữ liệu và kiểm thử của Giai đoạn 8 hoàn toàn nguyên vẹn trước khi xử lý các blocker triển khai.
