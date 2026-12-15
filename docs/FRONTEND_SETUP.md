# Thiết lập frontend

## Môi trường đã dùng

| Công cụ | Phiên bản |
| --- | --- |
| Node.js | 24.19.0 |
| npm | 11.17.0 |
| Git | 2.45.1.windows.1, workspace hiện chưa có metadata repository |
| Python | 3.13.12 trong `.venv` |
| Vite / Vitest | 8.3.5 / 4.1.12 |

Dùng Node.js 24 đã kiểm. Cài offline với kiểm tra engine npm. Trên máy có registry, chạy theo [README frontend](../frontend/README.md). Workspace hiện nhận `EACCES` khi npm gọi npmjs.org. Các gói thực sự dùng được khóa trong `frontend/package-lock.json`.

## Lệnh phát triển

```powershell
Set-Location D:\ThiB\frontend
npm.cmd install --offline --engine-strict --no-audit --no-fund
npm.cmd run sync:data
npm.cmd run dev -- --host 127.0.0.1
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:run
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1
```

`npm run sync:data` chạy tự động trước dev, test và build. Script so sánh SHA-256 với báo cáo đối với từng ảnh nguồn, kiểm tra ID, số lượng và liên kết. Các bản JSON của runtime được chép nguyên byte. Metadata bản phát hành chứa fingerprint của ba JSON và ảnh cùng nhãn gốc cần hiển thị. Kết quả build nằm ở `frontend/dist/`.

Cache Windows thiếu React Router, Framer Motion/Motion, Recharts, React Testing Library, Playwright và các plugin Vite chính thức cho React/Tailwind. Vite biên dịch TSX bằng thiết lập TypeScript. Tailwind 4 biên dịch các utility nền tảng qua API compile cục bộ. Luồng thao tác UI đang kiểm bằng Vitest, React act và jsdom.

