# Báo cáo Tương thích Trình duyệt và Thiết bị (Phase 9) · ThiB

## 1. Ma trận kiểm thử trình duyệt thực tế trên `https://thi-b.vercel.app/`

| Trình duyệt / Engine | Phiên bản | Môi trường | Phạm vi đã kiểm thử | Kết quả | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| **Google Chrome (Chromium)** | `159.0.8154.58` | Windows 11 (`AMD64`), headless profile sạch | Full Production E2E, 294 Responsive views (7 widths × 3 themes × 14 routes), Landscape `640×360`, Reflow `320×480 DPR 2`, Accessibility AX Tree, Storage Stress (0–1.000 bài), PWA/Offline (350/350 SHA-256, 319/319 decode), Lighthouse Mobile & Desktop, SW Update `0.1.0 → 1.0.0` | **PASS** (`0` console/network errors) | Đầy đủ bằng chứng tại `reports/phase9/e2e/prod-chrome.json` & `lighthouse/` |
| **Microsoft Edge (Chromium)** | `159.0.4402.55` | Windows 11 (`AMD64`), headless profile sạch | Full Production E2E (Dashboard, Question Bank, Practice, Exam 50q & Official B, History, Statistics, Backup/Restore, Storage Stress 0–1.000 bài), PWA/Offline (350/350 SHA-256, 319/319 decode, restart offline) | **PASS** (`0` console/network errors) | Bằng chứng tại `reports/phase9/e2e/prod-edge.json` |
| **Mozilla Firefox (Gecko)** | — | Không cài trên máy kiểm thử | — | **NOT RUN** | Cần bổ sung trước hoặc sau phát hành rộng rãi |
| **Safari / WebKit (macOS & iOS)** | — | Không có thiết bị macOS/iOS | — | **NOT RUN** | Hướng dẫn cài PWA thủ công iOS đã có sẵn trong Cài đặt & User Guide |
| **Chrome Android (thiết bị vật lý)** | — | Không có thiết bị Android vật lý | Đã mô phỏng Mobile qua Lighthouse (Moto G Power) và viewport `320/375/390px` | **PARTIAL** (chỉ lab/emulation) | Cần smoke test cảm ứng & cài đặt thực tế trên điện thoại thật |
| **Screen Readers (NVDA / VoiceOver / TalkBack)** | — | Chưa chạy trên máy kiểm thử | Đã kiểm tra DOM, Accessibility Tree, bàn phím, focus trap, contrast và Lighthouse A11y (`100/100`) | **NOT RUN** | Ghi nhận trong Known Limitations & Technical Debt |

## 2. Kết luận tương thích

- Trên nhóm trình duyệt Chromium (Chrome 159 & Edge 159), ThiB đạt **PASS 100%** cho toàn bộ chức năng, responsive, PWA, offline và update.
- Không tuyên bố Firefox, Safari/WebKit, thiết bị vật lý hay screen reader đã được nghiệm thu. Các hạng mục này được công bố minh bạch trong [RELEASE_NOTES.md](../RELEASE_NOTES.md) và [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).
