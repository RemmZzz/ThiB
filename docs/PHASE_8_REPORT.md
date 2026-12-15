# Báo cáo nghiệm thu Giai đoạn 8 · ThiB

## A. Tổng quan

Đã triển khai PWA, phiên bản cache, tải gói ngoại tuyến, cập nhật hai build, kiểm thử 14 route, cải thiện hiệu năng và khả năng truy cập, cùng cấu hình dự kiến cho Vercel. Nghiệm thu production local trên Windows là PASS trong các luồng đã kiểm. Trạng thái sẵn sàng triển khai là **PARTIAL** do cài sạch Linux/Vercel và kiểm tra advisory dependency bị chặn. Screen reader và thiết bị vật lý vẫn chờ kiểm thử.

## B. Audit và sửa lỗi

| ID | Vấn đề | Mức độ | Nguyên nhân | Giải pháp | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| A01–A02 | Reload offline thiếu và cập nhật có thể ảnh hưởng phiên | P1 | Thiếu shell cache và kiểm soát vòng đời | SHA-256, cache theo build, Waiting, kiểm tra phiên và tab dưới khóa ghi | PASS local |
| A03 | Tài nguyên thiếu có thể nhận HTML fallback | P1 | Rewrite rộng | Preview trả 404, Vercel rewrite theo route | PASS local, Vercel runtime NOT TESTED |
| A04–A05 | Tick Exam dựng lại giao diện, ảnh chưa giữ kích thước | P2 | Hook ở thân Exam, metadata chưa có width/height | Tách đồng hồ, cấp kích thước ảnh từ extraction | PASS |
| A06 | Tab rời vùng điều khiển ở biên dialog reset | P2 | Hành vi native ở nút cuối | Quay vòng focus và phục hồi nút mở | PASS AX và bàn phím |
| A07–A09 | Ghi cài đặt thừa, tìm ID duyệt mảng, fetch thiếu giới hạn | P2/P3 | Nhánh ghi và tải hiện có | Bỏ ghi khi bằng nhau, dùng index ID, timeout/abort và phục hồi | PASS |
| A10 | Advisory và cài sạch trên host đích | P1 triển khai | Registry EACCES, metadata native thiếu | Chẩn đoán độc lập, build sạch Windows thành công | BLOCKED trên Linux/Vercel và advisory |

Chi tiết tại [Audit](PHASE_8_AUDIT.md).

## C. E2E Testing

Chrome kiểm tra 14 route, 378 lượt trong ma trận, route sâu, Back/Forward và khôi phục scroll. Ba kịch bản hồi quy smoke Practice, Exam và Giai đoạn 7 đều qua. Ba lượt offline gồm Chrome, Edge và Chrome dưới base con. Kịch bản cập nhật dùng hai build thật. Các luồng đặt lại và khôi phục chạy trong profile riêng. [Chrome](../reports/phase8/e2e/chrome.json) · [Offline](../reports/phase8/offline/offline.json) · [Update](../reports/phase8/offline/update.json)

## D. Cross-browser

| Trình duyệt | Phiên bản | Môi trường | Kết quả | Giới hạn |
| --- | --- | --- | --- | --- |
| Chrome | 159.0.8154.58 | Windows, headless, profile riêng | PASS 378 lượt, hồi quy, AX, offline/restart và update | Thiết bị và UI hệ điều hành chưa kiểm |
| Edge | 158.0.4370.61 | Windows, headless, profile riêng | PASS 84 lượt trên 14 route và offline/restart | Ma trận thu gọn 3 chiều rộng, 2 theme |
| Firefox | — | — | NOT TESTED | Chưa có bản chạy kiểm thử |
| Safari, WebKit, Chrome Android, Safari iOS | — | — | NOT TESTED | Thiếu trình duyệt hoặc thiết bị thật |

## E. Responsive UI/UX

Chrome chạy 320, 375, 390, 414, 768, 1024, 1280, 1440, 1920 px với Sáng, Tối và Theo hệ thống. Kiểm thêm 640×360 ngang và reflow 320×480 CSS px ở DPR 2. Safe-area của thiết bị và zoom trình duyệt thật chưa kiểm. [Ảnh nghiệm thu](../reports/phase8/screenshots/)

## F. Performance Optimization

| Chỉ số | Trước | Sau | Phương pháp |
| --- | ---: | ---: | --- |
| Dist | 6.149.441 B | 6.366.154 B | Dung lượng tệp |
| JS gzip | 157.514 B | 180.252 B | Gzip từng JS, gồm worker khi có |
| LCP Trang chủ | 384 ms | 384 ms | Trung vị 3 lượt CDP |
| LCP Ngân hàng | 372 ms | 368 ms | Trung vị 3 lượt CDP |
| CLS | 0,000040 | 0,000040 | Layout Shift trong cửa sổ đo |

PWA thêm khoảng 217 kB dist và khoảng 13,4 kB truyền ban đầu ở mẫu Trang chủ. Số giây đồng hồ cập nhật ở component riêng. Chrome ghi được bộ thử 500 bài. Quota từ chối bộ 1.000 bài và snapshot trước giữ nguyên. [Báo cáo hiệu năng](PERFORMANCE_REPORT.md)

## G. Accessibility

Đã thử DOM, AX tree, Tab, skip link, phím chọn đáp án, focus dialog, Escape, tương phản mẫu, vùng chạm và reduced motion. Các mẫu tỷ lệ tương phản đều trên 4,5:1. Đồng hồ tách thông báo mốc khỏi số giây. NVDA, VoiceOver, TalkBack và axe-core chưa chạy. Mô tả tương đương cho ảnh vẫn cần thẩm định. [Báo cáo accessibility](ACCESSIBILITY_REPORT.md)

## H. Security

Backup kiểm tra khóa nguy hiểm, khóa lặp, ID/option và giới hạn 16 MiB. CSV escape và vô hiệu tiền tố công thức. Worker xác minh scope, MIME, byte và SHA-256. CSP và các header được kiểm trong preview. Advisory dependency BLOCKED do endpoint npm. [Báo cáo bảo mật](SECURITY_REPORT.md)

## I. PWA

Có manifest, icon PNG 192/512/maskable, Apple Touch 180 và favicon. Chrome và Edge kiểm tra điều kiện cài Chromium. Có nút dùng prompt nếu trình duyệt cung cấp, kiểm tra standalone và hướng dẫn iOS. Cài thật trên OS và iOS chưa thử. Đã kiểm tra offline với base `/thib/`. [Kiến trúc PWA](PWA_ARCHITECTURE.md)

## J. Service Worker

Worker native và precache manifest được sinh sau build. Cài shell trước, tải dữ liệu theo yêu cầu, phục vụ cùng build, tải lại đúng byte nếu có mạng và xử lý thiếu tệp theo loại request. Production đăng ký worker. [Service Worker](SERVICE_WORKER.md)

## K. Offline

Chrome và Edge tải đủ 27 tệp shell và 323 tệp ngân hàng. So SHA-256 qua offline fetch lẫn Cache Storage và giải mã đủ 319 ảnh. Practice, Exam, History, Statistics, Settings, Backup, deep link, reload và đóng/mở lại browser đã chạy qua proxy ngắt đường đến preview. [Kiểm thử ngoại tuyến](OFFLINE_TEST_REPORT.md)

## L. Cache Management

Cài đặt hiện tiến độ theo tệp thật, dung lượng ước tính, nút kiểm tra, tải/sửa và xóa gói. Xóa gói giữ dữ liệu học. Ca thiếu ảnh, JSON hoặc chunk có thông báo và phục hồi. Cache quota được kiểm thêm qua worker harness. [Quản lý cache](CACHE_MANAGEMENT.md)

## M. Application Update

Hai bản production dùng cùng origin mô phỏng. Kiểm giữ phiên thi, trì hoãn với hai tab, chấp nhận khi an toàn, bảo toàn snapshot, tái dùng cache ngân hàng và dọn shell cũ. Bản mới mở được kết quả offline. [Chiến lược cập nhật](APP_UPDATE_STRATEGY.md)

## N. Kiểm thử tổng thể

| Loại kiểm thử | Tổng số | Đạt | Thất bại | Trạng thái |
| --- | ---: | ---: | ---: | --- |
| Vitest | 105 | 105 | 0 | PASS, 97 cũ và 8 mới |
| Python Validation | 12 | 12 | 0 | PASS |
| Python Unit Test | 8 | 8 | 0 | PASS |
| Ma trận Chrome | 378 | 378 | 0 | PASS |
| Ma trận Edge | 84 | 84 | 0 | PASS phạm vi thu gọn |
| Hồi quy smoke Practice/Exam/Giai đoạn 7 | 3 | 3 | 0 | PASS |
| Offline Chrome/Edge/base con | 3 | 3 | 0 | PASS |
| Update hai build | 1 | 1 | 0 | PASS |
| AX và bàn phím | 1 | 1 | 0 | PASS theo mẫu |
| TypeScript strict, ESLint, Prettier, build | 4 | 4 | 0 | PASS |
| Advisory dependency và clean install đích | 2 | 0 | — | BLOCKED |
| Thiết bị vật lý, screen reader, Lighthouse, INP | — | — | — | NOT TESTED |

## O. Data Integrity

Giữ 600 câu, 600 đáp án, 60 câu điểm liệt, 319 ảnh, 6 chương và 14 route. Ba JSON và 319 ảnh khớp byte giữa nguồn, frontend, dist, preview và cache offline. Mỗi tệp có SHA-256 trong manifest. PDF nguồn có SHA-256 `7A9505AC9110A316160B403BFE06C119C810724A2834794926DF170524DAC9BB`.

Lockfile trước/sau có cùng SHA-256 `5E20AA847BB688108BDFB9C102172D2A84C7D0F1E119C8067BA256F652C868B5`. Dependency giữ nguyên.

## P. Vercel Readiness

Đã chuẩn bị build, output, rewrite route, cache và security headers. Mô phỏng local trả 404 cho asset thiếu và phục vụ HTML cho route sâu. Cài offline Windows trong thư mục riêng thành công và tái tạo đúng fingerprint build. `npm ci --offline` thất bại vì mục native theo nền tảng. Cần xác minh cài sạch và build môi trường đích trước deployment. [Chuẩn bị Vercel](VERCEL_READINESS.md)

## Q. Nợ kỹ thuật

Đã xử lý vòng render đồng hồ, cache sai bản, asset fallback rộng ở preview và focus dialog. Đã giảm thiểu giao tranh cập nhật giữa các tab. Vẫn còn quota LocalStorage theo nền tảng, fallback một tab nếu thiếu Web Locks, cảnh báo Lucide, cài sạch Linux/Vercel, audit advisory, kiểm thử thiết bị và đọc màn hình, mô tả ảnh và quy tắc 2027. [Nợ kỹ thuật](TECHNICAL_DEBT.md)

## R. Tệp bàn giao

| Tệp | Thay đổi | Mục đích |
| --- | --- | --- |
| `frontend/pwa/service-worker.js`, `scripts/build-offline.mjs` | Mới | Worker và precache theo build |
| `public/manifest.webmanifest`, `public/icons/*`, `public/robots.txt` | Mới | Metadata và nhận diện |
| `src/features/pwa/*` | Mới | Offline, cache, cài đặt, cập nhật |
| `src/app/*`, `SettingsPage.tsx`, `Overlays.tsx` | Cập nhật | Đăng ký, phục hồi, cài đặt và focus |
| `src/features/exams/*`, `QuestionComponents.tsx`, repository/schema/sync | Cập nhật | Đồng hồ, kích thước ảnh, tìm ID và timeout |
| `learningStore.ts`, `dataManagement.ts`, `storage.test.ts` | Cập nhật | Giữ snapshot khi cài đặt trùng |
| `vercel.json`, `vite.config.ts`, `index.html`, `package.json` | Mới/cập nhật | Build, rewrite, header, metadata và lệnh |
| `tests/pwa.test.ts`, `scripts/verify-*-browser.mjs`, `measure-production.mjs` | Mới/cập nhật | Kiểm thử PWA, offline, UI và đo |
| `docs/`, `reports/phase8/` | Mới/cập nhật | Nghiệm thu và chứng cứ |

## S. Hướng dẫn chạy

```powershell
Set-Location D:\ThiB\frontend
npm.cmd run dev -- --host 127.0.0.1
```

```powershell
Set-Location D:\ThiB\frontend
npm.cmd run test:run
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4181 --strictPort
```

Mở terminal khác khi preview đang chạy.

```powershell
Set-Location D:\ThiB\frontend
$env:THIB_PREVIEW = 'http://127.0.0.1:4181'
npm.cmd run test:browser
npm.cmd run test:accessibility
npm.cmd run test:offline
npm.cmd run test:update
npm.cmd run measure:production
```

Trong preview, mở **Cài đặt → Học ngoại tuyến và cài đặt ứng dụng** để tải, kiểm tra hoặc xóa gói. Tải lại nếu tab chưa được worker điều khiển. Các bài kiểm thử dùng profile riêng. Môi trường này dùng cờ tiến trình Chrome của harness `THIB_CHROME_NO_SANDBOX=1` khi headless mặc định bị treo tại CDP.

## T. Checklist 50 tiêu chí

| STT | Tiêu chí | Trạng thái và bằng chứng |
| ---: | --- | --- |
| 1 | 600 câu | PASS · Python và hash |
| 2 | 600 đáp án | PASS · Python |
| 3 | 60 câu liệt | PASS · Python và đề thi |
| 4 | 319 ảnh | PASS · SHA-256 và decode ảnh |
| 5 | 6 chương | PASS · repository và thống kê |
| 6 | 14 route | PASS · Chrome và Edge |
| 7 | Practice | PASS · hồi quy và offline |
| 8 | Exam | PASS · hồi quy và offline |
| 9 | History | PASS · lọc, xóa và offline |
| 10 | Statistics | PASS · công thức và offline |
| 11 | Settings | PASS · mặc định cho phiên mới và reload |
| 12 | Backup/Restore | PASS · validation, preview, quota và khôi phục offline |
| 13 | Bảo toàn dữ liệu học tập | PASS · lỗi ghi, cache, update và khôi phục |
| 14 | Chống cộng tiến độ lặp | PASS · Vitest và hai tab |
| 15 | Chống nộp bài lặp | PASS · hồi quy Exam |
| 16 | Giữ deadline khi reload | PASS · reload và restart offline |
| 17 | Responsive | PASS · ma trận CSS px và viewport thấp. Thiết bị thật chưa kiểm |
| 18 | Light/Dark/System | PASS · Chrome |
| 19 | Keyboard | PASS · nhập đáp án, Tab, skip link và Escape |
| 20 | Accessibility audit | PASS · audit DOM/AX có phạm vi. Screen reader chưa kiểm |
| 21 | Performance Before/After | PASS · số liệu local. Lighthouse và INP chưa đo |
| 22 | Runtime trong luồng thử | PASS · các kịch bản đạt, lỗi chủ động được kiểm soát |
| 23 | Tài nguyên trong luồng thử | PASS · kiểm đủ nội dung, MIME và lỗi 404 |
| 24 | Manifest | PASS · schema kiểm cục bộ và điều kiện cài Chromium |
| 25 | Service Worker | PASS · install, activate, fetch |
| 26 | Cache versioning | PASS · hai build và cache độc lập với scope |
| 27 | Tải offline | PASS · Chrome và Edge |
| 28 | Xác minh đủ dữ liệu offline | PASS · 350 tài nguyên và 319 ảnh decode |
| 29 | Ôn offline | PASS |
| 30 | Thi thử offline | PASS |
| 31 | Chấm điểm offline | PASS · thủ công và hết hạn |
| 32 | Tiến độ offline | PASS · xác nhận và đọc sau restart |
| 33 | Lịch sử, thống kê offline | PASS |
| 34 | Reload và deep link offline | PASS |
| 35 | Update bảo vệ bài đang làm | PASS · trì hoãn khi thi và hai tab |
| 36 | Dọn cache an toàn | PASS · giữ cache ngoài scope và dữ liệu học |
| 37 | Quota | PASS · Worker harness và LocalStorage Chromium |
| 38 | Trải nghiệm cài PWA | PARTIAL · điều kiện cài Chromium đạt, OS/iOS thực chưa thử |
| 39 | TypeScript strict | PASS |
| 40 | ESLint | PASS |
| 41 | Prettier | PASS |
| 42 | Vitest | PASS · 105/105 |
| 43 | Python Validation | PASS · 12/12 |
| 44 | Python Unit Test | PASS · 8/8 |
| 45 | Production Build | PASS |
| 46 | Production Preview | PASS |
| 47 | Chuẩn bị Vercel | PASS · cấu hình và mô phỏng local, host thật NOT TESTED |
| 48 | Clean install hoặc ghi rõ blocker | PASS · build sạch Windows đạt, CI Linux/Vercel BLOCKED |
| 49 | Nợ kỹ thuật | PASS · đã cập nhật |
| 50 | Tài liệu nghiệm thu | PASS · tài liệu và bằng chứng kèm phạm vi |

## U. Chuẩn bị Giai đoạn 9

Cần cài sạch và audit trên Linux/Vercel với registry đã được phép, xác minh rewrite/header trên host đích và kiểm thử thiết bị đích theo phạm vi phát hành. Sau deployment được ủy quyền, đối chiếu 14 route, file tĩnh, CSP, cache-control, điều kiện cài đặt, offline lần đầu và cập nhật giữa hai bản. Giai đoạn 8 hoàn tất kiểm thử local và cấu hình dự kiến.
