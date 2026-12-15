# Xác minh PWA, Service Worker, Offline và Update trên Linux Artifact (Phase 8.1.9) · ThiB

## 1. Phạm vi và tách bạch môi trường kiểm thử

Toàn bộ kiểm thử trong tài liệu này chạy trực tiếp trên **production artifact được build sạch bên trong Docker Linux glibc**, KHÔNG sử dụng `dist` build từ Windows:

- **Build Environment**: Docker Linux glibc (`node:24-bookworm-slim`, `x86_64`, `GLIBC 2.36`, Node `v24.24.0`, npm `11.21.3`)
  - Linux Build A: `75b68043d1a8108a0799` (353 tệp, 6.366.154 B)
  - Linux Build B (cập nhật hai bản): `aa7da101bddbd3a2bb6d` (`VITE_THIB_RELEASE=0.1.0-linux-update`, cùng `bankCacheVersion: 4834aab80b0712c6606e`)
- **Serving Environment**: Local loopback Node HTTP server (`frontend/scripts/verify-linux-artifact.mjs`) mô phỏng chính xác toàn bộ `rewrites` và `headers` của `frontend/vercel.json`, hỗ trợ ngắt mạng hoàn toàn ở tầng server lẫn CDP.
- **Browser Environment**:
  - Chrome `159.0.8154.58` headless (profile riêng, sạch) — bằng chứng: `reports/phase8_1/linux-artifact-chrome.json`
  - Microsoft Edge `159.0.4402.55` headless (profile riêng, sạch) — bằng chứng: `reports/phase8_1/linux-artifact-edge.json`

## 2. Service Worker Registration và Precache Manifest

| Tiêu chí | Kết quả (Chrome & Edge) | Bằng chứng |
| --- | --- | --- |
| Đăng ký Service Worker | PASS | `navigator.serviceWorker.controller.scriptURL === origin + '/service-worker.js'`, scope `/`, MIME `text/javascript`, không bị rewrite HTML, 0 lỗi CSP, không có registration loop |
| Web App Manifest & Installability | PASS | `Page.getAppManifest` không có lỗi critical; `Page.getInstallabilityErrors` trả `[]` |
| Precache Manifest tự sinh từ Linux build | PASS | `schema: 1`, `appVersion: "0.1.0"`, `27` tệp shell + `323` tệp dữ liệu = `350` tài nguyên; không duplicate, không thiếu entry, không hardcode chunk Windows |
| Cache Versioning | PASS | Tách biệt `thib-pwa:%2F:shell:1:<build>` và `thib-pwa:%2F:bank:1:4834aab80b0712c6606e` |
| Cache Integrity | PASS | Kiểm tra SHA-256 trên cả `fetch()` offline lẫn `caches.match()` cho đủ 350/350 tài nguyên; không cache 404 hay HTML fallback |

## 3. Kiểm thử Offline đầy đủ trên Linux Build A

| Chức năng kiểm thử khi ngắt mạng | Chrome 159 | Edge 159 | Bằng chứng |
| --- | --- | --- | --- |
| Tải gói offline và nhận controller | PASS | PASS | Hiển thị `Sẵn sàng học ngoại tuyến`, 350/350 tài nguyên |
| Reload trang khi mất mạng hoàn toàn | PASS | PASS | Mở lại `/settings` từ SW cache không lỗi mạng |
| Toàn bộ 350 tài nguyên khớp SHA-256 & 319/319 ảnh giải mã (`Image.decode()`) | PASS | PASS | 319/319 ảnh có `naturalWidth > 0` |
| Dashboard & Ngân hàng câu hỏi | PASS | PASS | Mở `/` và `/questions` offline |
| Ôn tập (Practice) & ảnh đôi | PASS | PASS | Câu 362 hiển thị đủ 2 ảnh, xác nhận đáp án, tăng `correctCount = 1` |
| Thi thử 50 câu (Exam) | PASS | PASS | Đủ 50 câu duy nhất, chọn đáp án, reload giữ nguyên `expiresAt` và đáp án, nộp bài và chấm đúng |
| Lịch sử thi & Thống kê | PASS | PASS | Mở `/history` và `/statistics` hiển thị xu hướng kết quả thi |
| Backup JSON Export → Restore → Reload | PASS | PASS | JSON export khớp snapshot, khôi phục thành công, giữ nguyên sau `Page.reload()` |
| Đóng hẳn trình duyệt & mở lại khi offline | PASS | PASS | Bài thi đang làm, lựa chọn và `expiresAt` bảo toàn 100% |

## 4. Kiểm thử Application Update hai bản Linux (Build A → Build B)

| Kịch bản Update (`75b68043d1a8108a0799` → `aa7da101bddbd3a2bb6d`) | Chrome 159 | Edge 159 | Bằng chứng |
| --- | --- | --- | --- |
| Phát hiện bản Linux Build B mới | PASS | PASS | `registration.update()` đưa worker mới vào trạng thái Waiting |
| Trì hoãn khi đang có phiên thi | PASS | PASS | Ẩn nút `Cập nhật ThiB`, hiện thông báo đợi kết thúc phiên, không tự reload, giữ nguyên đáp án & deadline |
| Trì hoãn khi còn tab thứ hai trong scope | PASS | PASS | Báo `Chưa thể cập nhật`, giữ nguyên bản hiện hành và snapshot |
| Cập nhật an toàn khi còn một tab rảnh | PASS | PASS | Hiển thị phiên bản `0.1.0-linux-update`, bảo toàn 100% snapshot học tập |
| Dọn cache shell cũ & tái dùng cache ngân hàng | PASS | PASS | Shell `75b68043d1a8108a0799` bị xóa, shell `aa7da101bddbd3a2bb6d` tồn tại, bank `4834aab80b0712c6606e` được tái sử dụng |
| Mở kết quả thi offline trên Linux Build B | PASS | PASS | Truy cập `/exam/result/<id>` khi ngắt mạng thành công, `browserErrors: []` |

## 5. Giới hạn còn mở cho Giai đoạn 9

- Cài đặt PWA thực tế trên hệ điều hành (Android, iOS Safari, desktop OS), Firefox và Safari/WebKit chưa kiểm thử trong môi trường Windows hiện tại.
- Vòng đời Service Worker qua HTTPS và CDN thực tế sẽ được kiểm chứng lại trên Vercel Preview ở Giai đoạn 9.
