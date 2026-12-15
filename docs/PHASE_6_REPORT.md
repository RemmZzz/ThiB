# Báo cáo giai đoạn 6 · Exam Engine ThiB

## A. Tổng quan

Nghiệm thu ngày 01/12/2026. ThiB hỗ trợ đề luyện, mô phỏng sát hạch lý thuyết hạng B trong khoảng chuyển tiếp, đồng hồ, nộp thủ công/tự động, kết quả, xem lại đáp án, làm lại đề và lịch sử cơ bản. Giai đoạn 6 giữ 14 route, Design System, ngân hàng 2025 và luồng Practice. Cấu hình 2027 và kết luận riêng cho câu điểm liệt bỏ trống đủ ngưỡng còn chờ xác minh.

## B. Chức năng

| Chức năng | Triển khai | Kiểm tra |
| --- | --- | --- |
| Thi ngẫu nhiên | Mặc định 50 câu, 35 phút, chính xác một câu điểm liệt. Có cấu hình tùy chỉnh và không giới hạn | Kiểm tra ID duy nhất, pool, RNG xác định, tính khả thi và giới hạn |
| Phiên thi | Đổi/bỏ đáp án, xem lại, chuyển câu, lưu trước khi rời màn hình | Kiểm tra khôi phục đúng thứ tự đề, vị trí, lựa chọn và dấu xem lại |
| Đồng hồ và nộp | Deadline tuyệt đối, nộp khi hết giờ, xác nhận trước khi nộp tay | Kiểm tra thời điểm ranh giới, modal, route khác, reload, lùi đồng hồ và hai tab |
| Kết quả | Chấm từ snapshot, trạng thái đúng/sai/bỏ trống, lọc xem lại và phóng ảnh | Kiểm tra điểm, mẫu số, lịch sử, bookmark và tiến độ sau nộp |
| Ôn lại và replay | Tạo Practice từ câu sai/bỏ trống, làm lại đề theo đúng thứ tự cũ | Kiểm tra ID mới, đáp án trống, deadline mới và giữ lịch sử trước |
| Lịch sử và Dashboard | Điểm gần nhất, tỷ lệ đúng trung bình theo bài, số bài lưu và mở lại phiên | Dữ liệu lấy từ Store, các lượt Practice giữ bộ đếm riêng |
| Hạng B chuyển tiếp | 30 câu, 20 phút, 27 điểm, một câu điểm liệt riêng | Kiểm tra 6 nhóm, ngày, phiên bản ngân hàng và trạng thái chưa xác định |

## C. Exam Engine

Engine chọn ID bằng Fisher–Yates trong các tập rời nhau. Khi tạo phiên, lưu snapshot quy tắc và thứ tự. Đáp án nháp và đánh dấu xem lại ghi vào cùng phiên. Nộp khóa trước rồi cam kết kết quả, progress và lịch sử một lần. Deadline thắng nếu đã tới hạn khi lần khóa đầu tiên được xử lý. Kết quả dùng examId làm khóa duy nhất. Lỗi quota giữ phiên khóa và hỗ trợ retry. [Exam Engine](EXAM_ENGINE.md)

## D. Quy tắc sát hạch

Công văn 2262/CSGT-P5 xác nhận bộ 600 câu áp dụng 01/06/2025 và phân bổ hạng B. Mục A Phụ lục IV Thông tư 12/2025 xác nhận 30 câu/20 phút/27 điểm và hệ quả khi chọn sai điểm liệt. Thông tư 108/2026 ban hành 29/06/2026, hiệu lực chung 01/07/2026. Mốc chuyển tiếp 01/03/2027 được đối chiếu với thông tin của cơ quan nhà nước. ThiB bật cấu hình chuyển tiếp đến hết 28/02/2027 và khóa bản 2027 do thiếu căn cứ về kho câu và quota. [Nguồn chính thức, phạm vi và giới hạn truy cập](EXAM_RULES.md)

## E. Chấm điểm

Mỗi câu đúng được một điểm. Sai hoặc bỏ trống được 0 điểm. Tỷ lệ đúng dùng tổng số câu toàn đề. Đề luyện hiển thị kết quả luyện tập. Đề hạng B không đạt nếu dưới 27 điểm hoặc chọn sai điểm liệt. Khi đủ ngưỡng nhưng bỏ trống điểm liệt, ThiB hiển thị “Chưa xác định”. Chỉ các câu đã chọn cập nhật Learning Progress và Wrong Questions. Xem kết quả và reload giữ nguyên bộ đếm. [Kết quả thi](EXAM_RESULTS.md)

## F. Giao diện

Các màn hình gồm Dashboard, hai trang cấu hình, phiên thi, navigator, xác nhận nộp, kết quả, xem lại và lịch sử. Exam Layout dùng bề mặt đặc. Navigator ở cạnh trên desktop và trong hộp thoại ở màn hình hẹp. Hình ảnh giữ đúng thứ tự, tỷ lệ, nhãn và khả năng phóng to. Phím số 1–4 và mũi tên hoạt động khi focus phù hợp. Nút nộp có bước xác nhận và cảnh báo thời gian theo ngưỡng. Escape đóng hộp thoại và trình xem ảnh.

Chrome đã chạy 126 lượt màn hình trong ma trận 6 trang × 7 chiều rộng × 3 theme, cộng kiểm tra modal, xem lại, hit test, tràn ngang, vùng tương tác và phần cuối trang. Chiều rộng thử gồm 320, 375, 390, 768, 1024, 1440 và 1920 px. Chế độ Theo hệ thống được thử với cả môi trường sáng và tối. Đã xem năm ảnh chụp đại diện.

- [Thiết lập 390 px](../reports/phase6/setup-390-light.jpg)
- [Phiên thi tối 320 px](../reports/phase6/session-320-dark.jpg)
- [Phiên thi sáng 1440 px](../reports/phase6/session-1440-light.jpg)
- [Xác nhận nộp 375 px](../reports/phase6/submit-375-dark.jpg)
- [Kết quả 390 px](../reports/phase6/result-390-light.jpg)

## G. Kiểm thử

| Hạng mục | Kết quả |
| --- | --- |
| Baseline | 43/43 Vitest |
| Vitest | 43 cũ + 17 mới, 60/60 đạt, 0 thất bại |
| TypeScript strict, ESLint, Prettier, Vite build | Đạt, có cảnh báo `use client` đã biết của Lucide |
| Chrome headless 158.0.8127.38 | Smoke test Exam trên dev, kịch bản Exam và ma trận trên production preview, regression Practice đạt |
| Routing | 14 route, direct URL, Back/Forward, ID lỗi, phiên chưa nộp và favicon đều được kiểm tra |
| Python | 12/12 validation, 8/8 unit test |

Các kịch bản Chrome chạy trên profile riêng qua CDP, với cờ `THIB_CHROME_NO_SANDBOX=1` cho tiến trình Chrome cục bộ như giai đoạn 5. Dev chạy ở cổng 5174 và preview ở 4174. Đã kiểm tra hai tab nộp cùng ID với Web Locks, thời điểm nộp trùng timeout, hết giờ ở Dashboard và sau tải lại bằng clock mô phỏng, lỗi quota sau ghi dấu khóa, retry và không giới hạn giờ. Bài sát hạch thử đạt 27 điểm khi bỏ trống điểm liệt có trạng thái chưa xác định. Kịch bản giả lập ngày 01/03/2027 cho thấy cấu hình chưa khả dụng. Đề 600 câu dùng để kiểm tra ảnh tín hiệu, biển báo, sa hình, ảnh đôi và lỗi tải ảnh. Lượt cuối ghi nhận 0 lỗi JavaScript hoặc HTTP ngoài dự kiến.

Một lượt CDP chuyển trang từ `frozen` sang `active` sau 2,2 giây giữ nguyên deadline và cập nhật đồng hồ từ 35:00 xuống 34:58.

## H. Dữ liệu và lưu trữ

Ngân hàng có 600 câu, 600 đáp án, 60 câu điểm liệt, 319 ảnh và sáu chương. Sync dùng `sync-data.mjs` và giữ bảy cặp trùng văn bản theo ID riêng. Ba JSON và 319 ảnh trong `dist` và qua HTTP production preview đều khớp từng byte với nguồn. SHA-256 của `package-lock.json` giống baseline. Phong bì v1 giữ Practice, tổng kết trước, settings và bookmark, hỗ trợ phiên thi cũ có thời hạn số và đề mới không giới hạn. Đề đã nộp lưu config và đáp án tại thời điểm chấm. [Storage Schema](STORAGE_SCHEMA.md)

## I. Nợ kỹ thuật

Kho câu và quota đề 2027 chưa xác nhận. Câu điểm liệt bỏ trống đủ điểm vẫn chưa có căn cứ kết luận. Web Locks dùng để tuần tự hóa nhiều tab, còn môi trường không có Web Locks chỉ hỗ trợ một tab ghi. Khi trình duyệt từ chối cả dấu khóa, yêu cầu nộp thủ công chưa ghi chỉ có trong bộ nhớ tab. Thay đổi đồng hồ giữa các lần tải có thể ảnh hưởng thời gian. Kiểm thử thiết bị vật lý, screen reader và mô tả tương đương cho ảnh thị giác vẫn mở. Nợ dependency, npm và Lucide được giữ trong [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).

## J. Tệp bàn giao

| Nhóm | Tệp và mục đích |
| --- | --- |
| Engine mới | `frontend/src/engines/examEngine.ts` sinh đề, quản lý phiên, khóa, chấm và tổng hợp |
| Feature mới | `frontend/src/features/exams/ExamControls.tsx`, `ExamSessionView.tsx`, `ExamResultView.tsx`, `examClock.ts`, `useExamClock.ts` |
| Tích hợp | `config/exams.ts`, `schemas/learning.ts`, `stores/learningStore.ts`, `services/learningStorage.ts`, `engines/practiceEngine.ts`, `app/App.tsx` |
| Trang và component | `pages/ExamPages.tsx`, `DashboardPage.tsx`, `ActivityPages.tsx`, `layouts/Shell.tsx`, `components/questions/QuestionComponents.tsx`, `components/ui/Overlays.tsx`, `styles/main.css` |
| Kiểm thử | `frontend/tests/exam.test.ts`, `examStorage.test.ts`, `frontend/scripts/verify-exam-browser.mjs`, `chrome-cdp.mjs`. Kịch bản Practice tái sử dụng CDP chung |
| Tài liệu | `EXAM_ENGINE.md`, `EXAM_RULES.md`, `EXAM_RESULTS.md`, báo cáo này và các cập nhật schema, tiến độ, routing, quy tắc, kế hoạch kiểm thử, nợ kỹ thuật, README |

## K. Hướng dẫn chạy

```powershell
Set-Location D:\ThiB\frontend
npm.cmd run dev -- --host 127.0.0.1
```

Chọn **Thi ngẫu nhiên 50 câu** từ Trang chủ, kiểm tra mặc định và bắt đầu. Thử chọn, đổi, đánh dấu và tải lại để xác nhận bài được giữ. Chọn **Nộp bài** rồi xác nhận, hoặc để đề có giờ hết hạn. Từ kết quả lọc đáp án, chọn **Ôn lại câu sai** hoặc **Làm lại đề**. Trang **Thi thử hạng B** hiển thị cấu hình hoạt động và cấu hình chờ xác minh. Để kiểm tra timeout mà không đợi 35 phút, dùng thời gian tùy chỉnh một phút.

## L. Chuẩn bị giai đoạn 7

Dùng `ExamResult` và `examStatistics` cho bộ lọc lịch sử và chuỗi độ chính xác. Mở rộng cài đặt đề luyện khi cần lưu mặc định không giới hạn, quản lý kết quả và xác thực import/export theo phiên bản ngân hàng. Định nghĩa dung lượng, cách xuất dữ liệu hỏng, đối chiếu kết quả và cập nhật chương trình thống kê trước khi bổ sung thao tác quản lý dữ liệu.
