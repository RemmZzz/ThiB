# Kiểm toán Dependency và Tương thích Đa nền tảng (Phase 8.1.3) · ThiB

## 1. Tổng quan cây phụ thuộc

`frontend/package.json` giữ nguyên 19 gói trực tiếp (5 `dependencies` runtime + 14 `devDependencies`), không thêm framework mới và không đổi bất kỳ production dependency nào:

- **Production dependencies (5 gói, giữ nguyên 100%)**: `lucide-react@1.61.0`, `react@19.3.1`, `react-dom@19.3.1`, `zod@4.6.7`, `zustand@5.0.16`.
- **Development dependencies (14 gói)**: `@eslint/js@9.39.5`, `@types/node@24.19.2`, `@types/react@19.3.0`, `@types/react-dom@19.3.0`, `eslint@9.39.5`, `eslint-plugin-react-hooks@7.1.1`, `globals@16.4.0`, `jsdom@21.1.2`, `prettier@3.9.10`, `tailwindcss@4.3.3`, `typescript@5.9.3`, `typescript-eslint@8.73.0` (nâng 1 bản minor từ `8.72.0` để vá lỗ hổng Moderate `minimatch`), `vite@8.3.5`, `vitest@4.1.12`.
- **`engines.node`**: `^20.19.0 || ^22.12.0 || >=24.0.0`.
- **`npm ls --depth=0` và `npm ls --all`**: Exit code `0`, không có missing/invalid/extraneous/unmet peer dependency.

## 2. Phân tích Native Optional Dependencies

Dự án sử dụng Vite 8 (`rolldown@1.2.15` + `vite/node_modules/lightningcss@1.33.0`). Không sử dụng `esbuild` hay `@tailwindcss/oxide` (Tailwind CSS v4 được gọi qua API `compile()` thuần JS trong `vite.config.ts`).

### Trạng thái lockfile ban đầu (`SHA-256: 5E20AA84...2C868B5`)

Lockfile cũ được tạo trong môi trường Windows offline nên chỉ có 260 entry, trong đó phần native optional chỉ có đúng 2 gói `win32-x64-msvc`:

- `node_modules/@rolldown/binding-win32-x64-msvc@1.2.15`
- `node_modules/vite/node_modules/lightningcss-win32-x64-msvc@1.33.0`

Thiếu toàn bộ **25 gói optional theo nền tảng**, khiến `npm ci --include=dev --include=optional` thất bại với mã `EUSAGE` trên cả Windows online lẫn Linux Docker (`exit code 1`):

| Nhóm native / optional | Số gói thiếu trước sửa | Các gói cốt lõi cho Linux / Vercel | Trạng thái sau sửa |
| --- | ---: | --- | --- |
| `@rolldown/binding-*@1.2.15` | 14 | `@rolldown/binding-linux-x64-gnu`, `@rolldown/binding-linux-arm64-gnu`, `@rolldown/binding-linux-x64-musl`, ... | Đầy đủ metadata + `resolved` + `integrity` |
| `lightningcss-*@1.33.0` | 10 | `lightningcss-linux-x64-gnu`, `lightningcss-linux-arm64-gnu`, `lightningcss-linux-x64-musl`, ... | Đầy đủ metadata + `resolved` + `integrity` |
| `fsevents@2.3.3` | 1 | Tùy chọn macOS của `vite@8.3.5` | Đầy đủ metadata + `resolved` + `integrity` |

## 3. Quy trình cập nhật Lockfile và đối chiếu Trước / Sau

Toàn bộ thay đổi được thử nghiệm trước trong thư mục cách ly độc lập và xác minh bằng `docker build --no-cache -f frontend/Dockerfile.verify` trên Linux glibc trước khi áp dụng về workspace:

1. **Bổ sung metadata đa nền tảng**: `npm install --package-lock-only` thêm đúng 25 gói native optional (`ADDED: 25, REMOVED: 0, CHANGED: 0`).
2. **Xử lý lỗ hổng bảo mật tối thiểu** (không dùng `--force`, không nâng cấp hàng loạt):
   - Transitive devDependencies tự động vá qua `npm audit fix --package-lock-only`:
     - `cross-spawn`: `7.0.6` → `7.1.2` (vá 1 Critical + 2 High).
     - `ws`: `8.22.2` → `8.23.2` (vá 1 High).
   - 1 direct devDependency duy nhất nâng minor tương thích trong cùng major `8.x`:
     - `typescript-eslint`: `8.72.0` → `8.73.0` (kéo theo nhóm `@typescript-eslint/*@8.73.0`, `minimatch: 10.2.6 → 11.0.13`, `brace-expansion: 5.0.12 → 5.1.4`, `ignore: 7.0.14 → 7.0.18`, vá sạch 7 chuỗi Moderate).

| Thuộc tính `frontend/package-lock.json` | Trước Giai đoạn 8.1 | Sau Giai đoạn 8.1 |
| --- | --- | --- |
| `lockfileVersion` | `3` | `3` |
| SHA-256 | `5E20AA847BB688108BDFB9C102172D2A84C7D0F1E119C8067BA256F652C868B5` | `37FD812D3BF3602B7C257ECE5D8AAB470FB973ADC17583DA9A339CB883040D84` |
| Đường dẫn Windows / `file:` / credentials trong URL | 0 | 0 |
| `npm ci` trên Windows sạch (thư mục riêng) | FAIL (`EUSAGE`) | **PASS** (exit 0, 261 gói) |
| `npm ci` trên Linux glibc sạch (`node:24-bookworm-slim`) | FAIL (`EUSAGE`) | **PASS** (exit 0, 261 gói) |
| Native binary load trên Linux (`rolldown` + `lightningcss`) | Không cài được | **PASS** (`LINUX_NATIVE_OK linux x64 function function`) |
| `npm audit --omit=dev` | 0 lỗ hổng | **0 lỗ hổng** |
| `npm audit` (toàn bộ) | 9 lỗ hổng (1C, 1H, 7M) | **0 lỗ hổng** |

Kiểm tra tự động tương thích lockfile đa nền tảng đã được khóa vào unit test `frontend/tests/releaseReadiness.test.ts`.
