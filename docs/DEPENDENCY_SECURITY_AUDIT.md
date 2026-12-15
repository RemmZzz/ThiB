# Kiểm toán Bảo mật Dependency (Phase 8.1.7) · ThiB

## 1. Kết quả kiểm tra trước khi xử lý (Baseline Audit)

Khi registry npm truy cập được trực tiếp, chạy đầy đủ `npm audit --omit=dev` và `npm audit` trên trạng thái Giai đoạn 8 (báo cáo JSON lưu tại `reports/phase8_1/npm-audit-before-all.json` và `reports/phase8_1/npm-audit-before-prod.json`):

- **Production dependencies (`npm audit --omit=dev`)**: **0 lỗ hổng** (exit code `0`) — toàn bộ 5 gói runtime (`react`, `react-dom`, `zustand`, `zod`, `lucide-react`) và 9 gói production trong lockfile hoàn toàn sạch.
- **Toàn bộ dependencies (`npm audit`)**: Phát hiện **9 mục advisory** (1 Critical, 1 High, 7 Moderate) thuộc hoàn toàn nhóm `devDependencies` (lint/test-time, không đóng gói vào runtime bundle):

| Package | Phiên bản trước | Severity | Advisory IDs | Đường dẫn phụ thuộc | Vào runtime bundle? | Biện pháp xử lý |
| --- | --- | --- | --- | --- | --- | --- |
| `cross-spawn` | `7.0.6` | **Critical** (và 2 High) | `GHSA-ghv9-86vm-4v8m`, `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f` | `eslint@9.39.5` → `cross-spawn@^7.0.6` (dev/lint) | Không | Vá transitive tương thích `7.0.6 → 7.1.2` (không dùng `--force`) |
| `ws` | `8.22.2` | **High** | `GHSA-37g9-w4hg-h9qr` | `jsdom@21.1.2` → `ws@^8.13.0` (dev/test) | Không | Vá transitive tương thích `8.22.2 → 8.23.2` (không dùng `--force`) |
| `minimatch` (kéo theo 6 chuỗi `@typescript-eslint/*`) | `10.2.6` (nested trong `@typescript-eslint/typescript-estree@8.72.0`) | **Moderate** (7 mục tổng trong cây) | `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4` | `typescript-eslint@8.72.0` → `@typescript-eslint/typescript-estree@8.72.0` → `minimatch@^10.2.2` (dev/lint) | Không | Nâng tối thiểu 1 bản minor devDep `typescript-eslint: 8.72.0 → 8.73.0` (dùng `minimatch: 11.0.13`) |

## 2. Tổng hợp kết quả Trước và Sau xử lý

| Severity | Phát hiện (Trước) | Đã xử lý | Còn lại (Sau) | Phạm vi ảnh hưởng |
| --- | ---: | ---: | ---: | --- |
| Critical | 1 | 1 | **0** | Dev/Lint (`cross-spawn`) |
| High | 1 | 1 | **0** | Dev/Test (`ws`) |
| Moderate | 7 | 7 | **0** | Dev/Lint (`minimatch` + chuỗi `@typescript-eslint/*`) |
| Low | 0 | 0 | **0** | — |
| **Tổng cộng (All)** | **9** | **9** | **0** | **PASS (Windows & Linux)** |
| **Production (`--omit=dev`)** | **0** | **0** | **0** | **PASS (Windows & Linux)** |

## 3. Xác minh sau khi vá

- Không sử dụng `npm audit fix --force`; không nâng cấp hàng loạt dependency; không chạm vào bất kỳ production dependency nào.
- Đã lưu bằng chứng JSON UTF-8 sau sửa tại `reports/phase8_1/npm-audit-after-all.json` và `reports/phase8_1/npm-audit-after-prod.json`.
- Đã chạy lại kiểm chứng đầy đủ sau khi vá:
  - Clean `npm ci` + `npm audit` trên Windows sạch: **0 vulnerabilities** (`exit 0`).
  - Clean `npm ci` + `npm audit` trên Linux Docker (`node:24-bookworm-slim`): **0 vulnerabilities** (`exit 0`).
  - TypeScript Strict, ESLint, Prettier, 108/108 Vitest, Production Build, PWA & Offline Verification trên Linux artifact: **PASS 100%**.
