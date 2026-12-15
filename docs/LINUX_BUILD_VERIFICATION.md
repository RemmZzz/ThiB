# Xác minh Clean Install và Production Build trên Linux (Phase 8.1.4–8.1.6) · ThiB

## 1. Môi trường Linux được lựa chọn

Theo thứ tự ưu tiên, Docker Desktop Linux Engine (`29.6.2`) trên máy chủ đã sẵn sàng với chế độ Linux containers (`OSType=linux`, `Arch=x86_64`), ưu tiên ảnh Linux glibc để sát môi trường Vercel hơn Alpine/musl:

- **Base image**: `node:24-bookworm-slim` (`sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8`)
- **Hệ điều hành**: Debian GNU/Linux 12 (`bookworm`), `x86_64`, `GLIBC 2.36`
- **Node.js / npm**: `v24.24.0` / `11.21.3` (thỏa `engines.node: "^20.19.0 || ^22.12.0 || >=24.0.0"`)
- **Dockerfile kiểm chứng**: `frontend/Dockerfile.verify` kết hợp `.dockerignore` (không copy `node_modules/`, `dist/`, `.venv/`, `.env*`, PDF nguồn, `public/data/`, `public/assets/`)
- **Bối cảnh sạch**: Không dùng `node_modules` Windows, không dùng `dist` Windows, không dùng npm cache Windows, không chạy privileged container, không mount Docker socket.

## 2. Kết quả Clean Install (`npm ci`) Trước và Sau cập nhật Lockfile

| Lần chạy | Lockfile SHA-256 | Lệnh | Exit Code | Kết quả |
| --- | --- | --- | ---: | --- |
| Trước sửa (`thib-verify-before`) | `5E20AA84...2C868B5` | `npm ci --include=dev --include=optional --no-audit --no-fund` | `1` | **FAIL (`EUSAGE`)**: thiếu 25 gói native/optional (`@rolldown/binding-*`, `lightningcss-*`, `fsevents`) |
| Sau sửa — Build #1 | `37FD812D...3040D84` | `npm ci --include=dev --include=optional --no-audit --no-fund` | `0` | **PASS**: `added 261 packages in 8s`, `npm ls --depth=0` exit 0 |
| Sau sửa — Build #2 (độc lập) | `37FD812D...3040D84` | `npm ci --include=dev --include=optional --no-audit --no-fund` | `0` | **PASS**: `added 261 packages in 7s`, `npm ls --depth=0` exit 0 |
| Sau sửa — Final Regression | `37FD812D...3040D84` | `npm ci --include=dev --include=optional --no-audit --no-fund` | `0` | **PASS**: `added 261 packages in 7s`, `npm ls --depth=0` exit 0 |

## 3. Xác minh Native Dependencies trên Linux

- Cài đặt thực tế trong `/workspace/frontend/node_modules`:
  - `@rolldown/binding-linux-x64-gnu@1.2.15`
  - `vite/node_modules/lightningcss` + `lightningcss-linux-x64-gnu@1.33.0`
- Kiểm chứng nạp runtime bằng Node.js bên trong container:
  `LINUX_NATIVE_OK linux x64 function function` (`rolldown.rolldown` và `lightningcss.transform` nạp thành công).

## 4. Kết quả Linux Production Build và Regression trong Container

| Bước kiểm tra trong `Dockerfile.verify` | Lệnh thực tế | Kết quả (Build #1 / #2 / Final) |
| --- | --- | --- |
| Native binary load | `node -e "...rolldown...lightningcss..."` | PASS (`LINUX_NATIVE_OK linux x64`) |
| TypeScript Strict | `npm run typecheck` (`tsc --noEmit`) | PASS (exit 0) |
| ESLint | `npm run lint` (`eslint .`) | PASS (exit 0) |
| Prettier | `npm run format:check` (`prettier --check .`) | PASS (exit 0) |
| Vitest | `npm run test:run` (`vitest run`) | PASS — 14 file, **108/108 tests** (gồm toàn bộ 105 baseline + 3 release readiness) |
| Production Build + PWA | `npm run build` (`sync:data` → `typecheck` → `vite build` → `build-offline.mjs`) | PASS (`✓ built in 327–424ms`, `PWA 75b68043d1a8108a0799 · 27 tệp ứng dụng · 323 tệp ngân hàng và ảnh`) |
| Dependency Security Audit | `npm audit --omit=dev && npm audit` | PASS (`found 0 vulnerabilities` cho cả prod và all) |

### Lỗi cấu hình phát hiện và xử lý trong quá trình xác minh

1. **Khác biệt `NODE_ENV=development` trong bản thử nghiệm `Dockerfile.verify` đầu tiên**: đặt `ENV NODE_ENV=development` khiến `vite build` đóng gói nhánh development lớn hơn (`index-*.js` 446 kB thay vì 250 kB). Đã loại bỏ `ENV NODE_ENV=development` khỏi `Dockerfile.verify` (vì `npm ci --include=dev --include=optional` đã tự cài `devDependencies`). Sau khi sửa, bundle Linux thu về chuẩn production `250.14 kB` (`gzip: 79.83 kB`).
2. **Kiểm tra đa nền tảng (Cross-platform Paths & Line Endings)**: toàn bộ 12 script trong `frontend/scripts/` dùng `LF`; không phát hiện đường dẫn Windows (`D:\`, `C:\`), `cmd.exe`, hay `powershell` trong `src/`, `tests/`, hoặc `scripts/`.
3. **Cảnh báo build còn giữ nguyên**: 2 cảnh báo `[MODULE_LEVEL_DIRECTIVE]` về `"use client"` trong `lucide-react` từ Rolldown (không ảnh hưởng runtime SPA, đồng nhất với Windows).

## 5. Xác minh khả năng tái tạo (Reproducibility) và quét Bundle

So sánh SHA-256 từng tệp giữa 2 lần clean build Linux độc lập (`--no-cache`) và bản build Windows:

| Tập artifact | Số tệp | Tổng dung lượng file | Build Hash | Bank Cache Version | Số tệp khác SHA-256 |
| --- | ---: | ---: | --- | --- | ---: |
| Linux Clean Build #1 | 353 | 6.366.154 B | `75b68043d1a8108a0799` | `4834aab80b0712c6606e` | — (chuẩn đối chiếu) |
| Linux Clean Build #2 | 353 | 6.366.154 B | `75b68043d1a8108a0799` | `4834aab80b0712c6606e` | **0 / 353** |
| Windows Production Build | 353 | 6.366.154 B | `75b68043d1a8108a0799` | `4834aab80b0712c6606e` | **0 / 353** |

Quét toàn bộ tệp văn bản trong Linux `dist` (`HTML`, `JS`, `CSS`, `JSON`, `webmanifest`, `SVG`, `TXT`): **0 lỗi** (`WIN_DRIVE: 0`, `LOCALHOST: 0`, `PRIVATE_KEY: 0`, `SECRET_TOKEN: 0`). Log đầy đủ lưu tại `reports/phase8_1/linux-build-1.log`, `reports/phase8_1/linux-build-2.log`, và `reports/phase8_1/linux-build-final.log`.
