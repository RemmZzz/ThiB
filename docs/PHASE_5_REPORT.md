# Báo cáo giai đoạn 5 · Ôn tập lý thuyết ThiB

## A. Tổng quan

Đợt nghiệm thu ngày 01/12/2026. Frontend dùng ngân hàng 2025 để tra cứu, mở phiên ôn, chấm sau xác nhận, lưu tiến độ và xem tổng kết. Giữ 14 route, Design System, ba chế độ giao diện và bộ dependency hiện có. Bản thử dùng LocalStorage theo origin. Workspace kiểm tra không có thư mục Git.

## B. Chức năng

| Chức năng | Trạng thái | Kiểm tra | Ghi chú |
| --- | --- | --- | --- |
| Question Bank | Đã triển khai | Tìm tiếng Việt, giao bộ lọc, đặt lại và phân trang theo query | Tra cứu đáp án độc lập với lần trả lời |
| Phạm vi và Practice Engine | Đã triển khai | 600 ID, sáu chương, 60 câu điểm liệt, nhóm câu sai, bookmark, chưa học, chưa nắm vững, ôn một câu, giới hạn và Fisher–Yates | Thứ tự ID chụp khi mở phiên |
| Phiên ôn và chấm | Đã triển khai | Chọn, đổi lựa chọn, bỏ qua, xác nhận, chuyển câu, mở đáp án, thao tác lặp, StrictMode và hai tab | Chấm bằng ID phương án của ngân hàng |
| Critical Questions | Đã triển khai | Mở nhóm 60 câu, luyện riêng và đối chiếu chuỗi đúng/sai | Hai lần đúng liên tiếp để nắm vững |
| Wrong Questions | Đã triển khai | Tự xuất hiện sau khi sai, trả lời đúng lại giữ bộ đếm sai | Sắp xếp theo lượt sai hoặc trả lời gần nhất |
| Bookmarks | Đã triển khai | Thêm ở ngân hàng, mở từ trang Đánh dấu, bỏ ngay trong phiên, tải lại | Bỏ đánh dấu giữ ID trong phiên đã mở |
| Lưu và khôi phục | Đã triển khai | Vị trí, nháp, xác nhận, legacy, lỗi quota, bản lưu hỏng và xung đột | Hai tab trong môi trường Web Locks, cảnh báo khi thiếu khóa |
| Tổng kết | Đã triển khai | Hoàn tất, kết thúc sớm, chưa chấm câu nào, xem và tạo phiên làm lại | Tách tỷ lệ hoàn thành và chính xác |
| Dashboard và thống kê học tập | Đã triển khai | Tiến độ theo ID, cập nhật sau khi chấm, hiển thị số liệu theo chương | Số bài thi đọc lịch sử thi riêng |

## C. Nghiệp vụ

`practiceEngine.ts` giữ nghiệp vụ thuần. `gradeAnswer` so tập ID với đáp án và từ chối ID phương án sai. Tạo phiên, chuyển vị trí, chọn nháp, xác nhận và kết thúc đều đi qua Zustand và Storage Service. Khóa phiên–câu và một lần ghi snapshot bảo đảm idempotency trong chế độ Web Locks. Phiên mới tạo ID mới. Progress cập nhật đúng một lần sau khi ghi thành công. Hai lần đúng liên tiếp áp dụng cho cả câu thường và câu điểm liệt. Câu cần ôn lại dựa trên kết quả gần nhất. Câu đã khắc phục giữ lịch sử sai.

Phong bì v1 giữ `modelVersion: 2` trong phiên mới. Migration xử lý phiên ôn cũ, giữ bookmark và bộ đếm. Bản lưu giữ phiên hiện tại và tối đa một tổng kết trước. Chi tiết tại [Practice Engine](PRACTICE_ENGINE.md), [Tiến độ học tập](LEARNING_PROGRESS.md) và [Storage Schema](STORAGE_SCHEMA.md).

## D. Giao diện và accessibility

Các màn hình gồm Trang chủ, Ngân hàng, chọn chương/phạm vi, phiên ôn, Câu điểm liệt, Câu trả lời sai, Đánh dấu và tổng kết. Navigator nằm cạnh câu trên desktop và mở qua hộp thoại ở màn hình hẹp. Hình ảnh dùng tỷ lệ gốc, tải lười trong danh sách và tải ưu tiên trong phiên. Hộp xem ảnh có zoom, Escape và phục hồi focus. Phiên ôn dùng radio nguyên bản, legend, tên nút và thông báo kết quả. Phím tắt số 1–4, Enter và mũi tên chỉ hoạt động trong ngữ cảnh phù hợp.

Ảnh đại diện từ Chrome headless trên Windows. Các kích thước là viewport mô phỏng.

- [Phiên ôn tối 320 px](../reports/phase5/practice-320-dark.jpg)
- [Phiên ôn sáng 1440 px](../reports/phase5/practice-1440-light.jpg)
- [Tổng kết sáng 390 px](../reports/phase5/summary-390-light.jpg)
- [Hộp xem ảnh tối 375 px](../reports/phase5/image-375-dark.jpg)

## E. Kiểm thử

| Hạng mục | Kết quả |
| --- | --- |
| Baseline | 22/22 Vitest và 8/8 unit test Python |
| TypeScript strict, ESLint, Prettier | Đạt |
| Vitest | 22 test cũ + 21 test mới, 43 đạt, 0 thất bại |
| Vite dev và production build | Chạy được, build đạt với cảnh báo `use client` đã biết của Lucide |
| Production preview | 14 route HTTP 200, favicon đúng MIME |
| Chrome headless | Smoke test trên dev đạt. Production preview đạt 210 lượt kiểm tra màn hình thuộc giai đoạn 5, cùng các kiểm tra hộp thoại, lỗi và nhiều tab |
| Python | 12/12 validation, 8/8 unit test |

Chrome 158.0.8127.38 chạy qua CDP và dùng profile riêng. Bản Windows trong môi trường này không khởi tạo renderer ở cấu hình headless mặc định. Script chạy local với cờ `THIB_CHROME_NO_SANDBOX=1` cho riêng tiến trình Chrome thử nghiệm, giữ cấu hình bảo mật Windows. Smoke test chạy trên Vite dev, ma trận chạy trên production preview.

- Đã kiểm tra 320, 375, 390, 768, 1024, 1440 và 1920 px ở Sáng, Tối và Theo hệ thống. Chế độ theo hệ thống phản hồi khi đổi kiểu màu mô phỏng sáng và tối ở từng kích thước.
- Đo bounding box, vùng tương tác, thanh điều hướng cố định, phần cuối trang, tỷ lệ ảnh, tràn ngang và hộp thoại. Kiểm tra thêm câu và phương án dài, câu có 2–4 phương án, ảnh đôi, câu sa hình và danh sách rỗng. Đối chiếu bốn ảnh đại diện và thu gọn các thẻ chỉ số tổng kết ở màn hình nhỏ.
- Kịch bản tương tác kiểm tra xác nhận liên tiếp, chọn nháp rồi tải lại, làm lại câu sai, mastery điểm liệt, bookmark, ảnh lỗi, quota, bản lưu phiên hỏng, Back/Forward và hai tab cùng xác nhận. Hai tab chỉ tạo một lượt chấm. Lượt cuối ghi nhận 0 lỗi JavaScript và 0 phản hồi HTTP lỗi ngoài dự kiến.

## F. Dữ liệu

| Hạng mục | Số lượng |
| --- | --- |
| Câu hỏi | 600 |
| Đáp án kiểm chứng | 600 |
| Câu điểm liệt | 60 |
| Ảnh | 319 |
| Chương | 6 |

Tệp JSON đóng gói và ảnh qua HTTP khớp từng byte với `data/` và `assets/questions/`. Đối chiếu Python giữ bảy cặp trùng văn bản, thứ tự phương án và liên kết ảnh. Sync dùng script sẵn có.

## G. Nợ kỹ thuật và quyết định

Không đổi dependency hay SHA-256 lockfile. Hạn chế npm, năm thư viện còn thiếu và cảnh báo build được theo dõi tại [nợ kỹ thuật](TECHNICAL_DEBT.md). Thiết bị vật lý, screen reader và mô tả tương đương đã thẩm định cho câu phụ thuộc hình ảnh chưa nghiệm thu. Khi trình duyệt thiếu Web Locks, phạm vi bảo đảm là một tab chỉnh sửa, có phát hiện xung đột quan sát được. Ngưỡng mastery cho câu thường và việc giữ một tổng kết liền trước là quyết định của giai đoạn 5.

## H. Tệp bàn giao

| Tệp | Thay đổi |
| --- | --- |
| `frontend/src/engines/practiceEngine.ts`, `questionFiltering.ts` | Tạo engine phiên, chấm và bộ lọc |
| `frontend/src/features/practice/practiceRoutes.ts`, `PracticeStartButton.tsx`, `PracticeSessionView.tsx`, `PracticeSummary.tsx` | Tạo cấu hình URL, xác nhận mở phiên, màn hình làm bài và tổng kết |
| `frontend/src/engines/progressSummary.ts`, `schemas/learning.ts`, `services/learningStorage.ts`, `stores/learningStore.ts`, `app/App.tsx` | Mở rộng progress, schema, migration, ghi nhất quán và hydrate |
| `frontend/src/pages/PracticePage.tsx`, `QuestionBankPage.tsx`, `DashboardPage.tsx`, `ActivityPages.tsx` | Nối nghiệp vụ ôn và thống kê vào trang |
| `frontend/src/components/questions/QuestionComponents.tsx`, `components/ui/Primitives.tsx`, `repositories/QuestionRepository.ts`, `styles/main.css` | Tái sử dụng phương án, ảnh, metadata và navigator, bổ sung bố cục |
| `frontend/tests/practice.test.ts`, `practiceStorage.test.ts`, `practiceUi.test.tsx`, `practiceFixture.ts` | Thêm kiểm thử bằng dữ liệu thật |
| `frontend/scripts/verify-practice-browser.mjs`, `reports/phase5/` | Thêm kịch bản CDP và ảnh đại diện |
| `docs/PRACTICE_ENGINE.md`, `LEARNING_PROGRESS.md`, `STORAGE_SCHEMA.md`, `TECHNICAL_DEBT.md`, `PHASE_5_REPORT.md` | Tạo tài liệu bàn giao |
| `docs/BUSINESS_RULES.md`, `DATA_MODELS.md`, `ROUTING.md`, `TEST_PLAN.md`, `ui-ux/ACCESSIBILITY.md`, `frontend/README.md` | Cập nhật quy ước và hướng dẫn liên quan |

## I. Chạy và sử dụng

```powershell
Set-Location D:\ThiB\frontend
npm.cmd run dev -- --host 127.0.0.1
```

- **Trang chủ → Ôn toàn bộ** mở thiết lập với 600 câu. **Ôn theo chương** mở danh sách sáu chương.
- **Câu điểm liệt** mở 60 câu hoặc nhóm theo trạng thái. **Câu trả lời sai** có nhóm từng sai và cần ôn. **Đánh dấu** có nút ôn danh sách và từng câu.
- Chọn đáp án rồi bấm **Xác nhận đáp án**. Thử chuyển câu đã chọn nháp, tải lại và đối chiếu vị trí/lựa chọn. **Tiếp tục phiên ôn** trên Trang chủ mở đúng phiên.
- **Kết thúc phiên** báo số câu chưa xác nhận rồi mở tổng kết. Từ đó có thể xem đáp án, làm lại sai/chưa xác nhận hoặc toàn phiên. Trở về Trang chủ để xem số câu đã học, độ chính xác và tiến độ từng chương.

## J. Chuẩn bị giai đoạn 6

Có thể tái sử dụng `AnswerOption`, `QuestionFigures`, `QuestionNavigator`, `ConfirmDialog`, `QuestionRepository`, `gradeAnswer`, chọn ID bằng Fisher–Yates, quy tắc cập nhật tiến độ và giao dịch của `LearningStorage`. Exam Engine cần quy tắc phân bổ đề, deadline, nộp idempotent, khôi phục và lịch sử riêng. Trước khi triển khai cấu hình sát hạch tương lai cần xác minh ngân hàng, phân bổ, ngày hiệu lực và cách xử lý câu điểm liệt bỏ trống. Quy tắc sát hạch hiện có được giữ theo tài liệu.
