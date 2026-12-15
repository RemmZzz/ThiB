# Báo cáo giai đoạn 4

Nền tảng React trong `frontend/` chạy được trên Windows x64. Đã giữ PDF, ngân hàng, báo cáo, tài liệu giai đoạn 2–3 và prototype ở vị trí cũ. Dashboard tính từ dữ liệu thật, tài khoản mới có số lần ôn và số bài thi bằng 0.

## Nghiệm thu giai đoạn 4.1 · 01/12/2026

### Dependency và cài đặt lại

- Node.js 24.19.0 và npm 11.17.0. `npm ls --depth=0` xác nhận đủ **19 dependency trực tiếp** (5 runtime, 14 dev).
- `npm ping` tới `registry.npmjs.org` vẫn trả `EACCES`. Cache thiếu dữ liệu cài đặt React Router, Framer Motion, Recharts, React Testing Library và Playwright. Cache chỉ có metadata của `@playwright/test`, thiếu gói và các dependency Playwright cần để chạy. Frontend tiếp tục dùng History API, CSS, các thành phần thống kê hiện có, Vitest và jsdom. Việc tích hợp năm thư viện còn chờ nguồn cài đặt.
- Đã thử cài sạch trong bản sao chỉ chứa hai manifest. `npm ci --offline --engine-strict --no-audit --no-fund` trả `EUSAGE` vì lockfile thiếu các mục dependency tùy chọn theo nền tảng của Rolldown, Lightning CSS và `fsevents`. Trên cùng bản sao, `npm install --offline --engine-strict --no-audit --no-fund` cài **260 gói**. SHA-256 của lockfile sau cài trùng bản gốc. `frontend/node_modules` và `frontend/package-lock.json` vẫn ở nguyên vị trí.

### Sửa lỗi

- Đường dẫn có dấu `/` cuối đồng bộ trạng thái mục điều hướng và đưa focus vào ô tìm kiếm khi có `focus=search`.
- Từ khóa trong URL giữ nguyên dấu `?` sau dấu phân cách query. `questionId` ngoài ngân hàng được bỏ qua để bộ lọc hợp lệ tiếp tục hoạt động.
- Tab trình duyệt tải favicon theo biểu tượng ThiB hiện có. Bổ sung kiểm thử hồi quy Vitest cho ba trường hợp URL.

### Kết quả kiểm tra

| Hạng mục | Kết quả |
| --- | --- |
| TypeScript, ESLint, Prettier | Đạt |
| Vitest | **22/22** trên 5 tệp |
| Production build | Đạt. Rolldown vẫn cảnh báo về chỉ thị `use client` trong Lucide React |
| Route, responsive và theme | Chrome headless 158.0.8127.38 qua Chrome DevTools Protocol trên production preview. **294 lượt mở trực tiếp**, gồm 14 route × 7 chiều rộng × 3 chế độ giao diện. Đã kiểm tra thêm route sai tham số và route không tồn tại |
| Ngân hàng 2025 | Python đạt **12/12 kiểm tra dữ liệu**, **8/8 unit test**. Đủ **600 câu, 60 câu điểm liệt, 319 ảnh, 6 chương**. Ba JSON nguồn và 319 ảnh trên production preview có MIME phù hợp và khớp từng byte với nguồn |
| Hình ảnh trên trình duyệt | Chrome giải mã đủ 319 ảnh từ production preview. Ba ảnh rộng nhất (câu 301, 308, 325) giữ đúng tỷ lệ và nằm trong thẻ câu hỏi ở 320 px. Hai câu 389 và 396 có cùng văn bản vẫn xuất hiện riêng khi tìm kiếm |

Đã đối chiếu ảnh chụp Trang chủ, Cài đặt, Ngân hàng câu hỏi và hộp xem ảnh tại **320, 375, 390, 768, 1024, 1440 và 1920 px**. Ma trận đo tràn ngang của trang, sidebar, header và hộp thoại. Kết quả đạt trên các màn hình đã kiểm, gồm phần cuối Cài đặt khi cuộn với thanh điều hướng dưới. Vùng phóng to ảnh cuộn trong hộp xem. Câu 362 giữ hai ảnh và nhãn đúng thứ tự.

Đã kiểm tra lưu Sáng, Tối và Theo hệ thống qua lần tải lại. Theo hệ thống phản hồi khi kiểu màu mô phỏng đổi giữa sáng và tối. Điều hướng qua drawer, sidebar và lịch sử trình duyệt hoạt động. Nút tìm kiếm chuyển focus đúng, phím Escape đóng hộp xem và trả focus về ảnh. Luồng mở đáp án, đánh dấu và mở lại từ trang Đánh dấu chạy thành công. Lượt kiểm tra cuối ghi nhận 0 lỗi JavaScript và 0 phản hồi HTTP lỗi trong các luồng đã thử. Kết quả trực quan dùng Chrome headless Windows với viewport mô phỏng.

Ứng dụng giữ phạm vi nền tảng của giai đoạn 4. Giai đoạn 5 và các luồng nghiệp vụ tương ứng vẫn đang chờ triển khai.

## Phiên bản đã kiểm

| Nhóm | Phiên bản |
| --- | --- |
| Toolchain | Node.js 24.19.0, npm 11.17.0, Git 2.45.1.windows.1, Python 3.13.12 |
| Runtime UI | React và React DOM 19.3.1, Zustand 5.0.16, Lucide React 1.61.0 |
| Công cụ build | Vite 8.3.5, TypeScript 5.9.3, Tailwind CSS 4.3.3 |
| Validation và test | Zod 4.6.7, Vitest 4.1.12, jsdom 21.1.2 |
| Chất lượng mã | ESLint 9.39.5, typescript-eslint 8.72.0, Prettier 3.9.10 |

npm registry trả `EACCES`. Cài offline với `--engine-strict` thành công. Đã kiểm lại cài sạch **260 gói** từ package-lock và cache có sẵn. `npm ci` hiện không qua do thiếu metadata của các binary tùy chọn theo nền tảng như Rolldown/Lightning CSS và fsevents. Lệnh chạy lại đã kiểm thành công là `npm install --offline --engine-strict --no-audit --no-fund`.

## Deliverable

- **14 route**, có đường dẫn tải trực tiếp, tiêu đề, tham số đã kiểm, trang lỗi, Suspense và Error Boundary. Layout ứng dụng có sidebar thu gọn, điều hướng tablet/mobile và drawer. Exam Layout dùng bề mặt đặc.
- **32 component trong thư viện UI/UX và 5 thành phần bố cục bổ sung**. Ngân hàng hỗ trợ tìm, lọc, xem đáp án, dấu trang và mở ảnh. Sáng, Tối và Theo hệ thống dùng cùng nền lưu trữ version 1. Khóa `thib.learning` tách khỏi dữ liệu prototype.
- **600 câu, 60 câu điểm liệt, 319 ảnh và 6 chương**. Sync kiểm 319 hash ảnh và liên kết trang nguồn. Giữ bảy cặp câu cùng văn bản và ảnh riêng, cùng nhãn hai ảnh câu 362.
- Cấu hình luyện mặc định 50 câu, 35 phút, một câu điểm liệt. Cấu hình thi thử hạng B có phiên bản, nguồn và mốc ngày. Cấu hình 2027 còn chờ kho câu và phân bổ. Câu điểm liệt bỏ trống đủ ngưỡng tiếp tục mang trạng thái cần xác minh.

## Kết quả xác minh ban đầu của giai đoạn 4

| Hạng mục | Kết quả |
| --- | --- |
| TypeScript strict | Đạt |
| ESLint / Prettier | Đạt |
| Vitest | **21/21** trên 5 tệp |
| Python | **12/12 validation, 8/8 unit test**, đọc từ dữ liệu giai đoạn 1 |
| Vite dev | Chạy tại loopback. 14 route HTTP 200, 319 URL ảnh có MIME phù hợp |
| Vite production build | Đạt, output `frontend/dist/`. Rolldown cảnh báo chỉ thị `use client` trong Lucide React |
| Vite production preview | 14 route HTTP 200, ba JSON và 319 ảnh khớp từng byte với nguồn |
| Responsive và theme | Test quy tắc CSS tại 320, 375, 390, 768, 1024, 1440, 1920 px, cấu trúc layout qua jsdom, theme và lưu lại qua unit test. Chrome/Edge headless dừng ở GPU với mã `-1073741790`, nên chưa có xác minh layout hoặc ảnh chụp trên trình duyệt |

## Chênh lệch với prototype và phần còn mở

Prototype có mô phỏng một lượt ôn, sinh đề, chấm, lịch sử và import/export. React giai đoạn này ưu tiên giới hạn nghiệp vụ của yêu cầu. Các màn hình tương ứng trình bày cấu hình, dữ liệu có thật hoặc trạng thái đang phát triển. Theme System theo UI/UX giai đoạn 3 được bổ sung vào schema nền tảng.

Ở giai đoạn 4, router dùng adapter History API và kiểm thử UI dùng React act với jsdom. Tailwind dùng API compile của gói có sẵn, Vite biên dịch TSX từ `tsconfig`. Phần nghiệm thu trực quan được kiểm tra lại ở giai đoạn 4.1.

## Tệp bàn giao và giai đoạn 5

- `frontend/` có cấu hình npm/Vite/TypeScript/ESLint/Prettier, [README](../frontend/README.md), script sync, mã `src/`, unit test, và package-lock. [Cấu trúc nguồn](FRONTEND_ARCHITECTURE.md) · [Danh mục component](COMPONENT_IMPLEMENTATION.md).
- Các tài liệu mới gồm [FRONTEND_SETUP.md](FRONTEND_SETUP.md), [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md), [COMPONENT_IMPLEMENTATION.md](COMPONENT_IMPLEMENTATION.md) và báo cáo này.
- Giai đoạn 5 ưu tiên ngân hàng và lượt ôn theo phạm vi, chấm sau xác nhận, lưu tiến độ, luyện câu sai/điểm liệt và phục hồi lượt ôn. Khi có nguồn cài đặt, các hạng mục thư viện còn mở gồm thay adapter bằng React Router, tích hợp Motion và Recharts ở vị trí phù hợp, chuyển test UI sang React Testing Library và chạy lại ma trận responsive với Playwright.

