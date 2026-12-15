# Báo cáo Giai đoạn 7 · ThiB

## A. Tổng quan

Giai đoạn 7 hoàn thiện Lịch sử thi, Thống kê, Đề xuất ôn tập, Cài đặt, Sao lưu và Quản lý lưu trữ trên SPA hiện hữu. Trang chủ dùng số liệu thật và giữ các lối tắt. Workspace không có metadata Git khả dụng, vì vậy kiểm tra thay đổi dựa trên tệp và SHA-256. Kiểm thử thiết bị vật lý, screen reader và kiểm thử nhiều trình duyệt vẫn mở.

## B. Chức năng

| Chức năng | Trạng thái | Bằng chứng và ghi chú |
| --- | --- | --- |
| Lịch sử, lọc và xem lại | Hoàn thành | Vitest kiểm tra ngày, sắp xếp, phân trang và xóa. Chrome thao tác lọc, mở đáp án và làm lại |
| Thống kê, hoạt động và đề xuất | Hoàn thành | Vitest đối chiếu mẫu số và ngưỡng. Chrome kiểm tra dữ liệu rỗng, chỉ số và đồ thị |
| Mặc định và trải nghiệm | Hoàn thành | Lưu sau reload, áp dụng cho phiên mới và giữ phiên hiện hành |
| JSON, CSV và khôi phục | Hoàn thành | Chrome kiểm tra Blob, preview, hủy, round trip, tệp lỗi, phiên quá hạn và quota |
| Reset và nhiều tab | Hoàn thành | Kiểm tra từng nhóm, khóa ghi, snapshot cũ và phiên cùng ID sau Replace |
| Trang chủ và responsive | Hoàn thành | Dữ liệu thật, 14 route, ma trận 7 độ rộng và 3 chế độ giao diện |

## C. Lịch sử thi

Bộ lọc kết hợp loại đề, kết luận và thời gian địa phương. Khoảng tùy chỉnh kiểm tra thứ tự ngày. Có năm cách sắp xếp, trang 10/20/50 bài và xuất CSV theo bộ lọc. Thẻ lịch sử dùng trang kết quả hiện có để xem chi tiết hoặc đáp án. Xóa giữ tiến độ và hoạt động theo ngày, đồng thời lưu dấu ID đã ghi nhận. Làm lại mở đề tương thích với ID mới. [Lịch sử thi](EXAM_HISTORY.md)

## D. Thống kê và phân tích

Tiến độ đếm ID duy nhất trong ngân hàng. Độ chính xác tích lũy dựa trên lượt đúng/sai. Chỉ số Exam tách trung bình tỷ lệ của từng bài với tỷ lệ gộp trên tổng số câu, gồm cả câu bỏ trống. Tỷ lệ đạt mô phỏng chỉ tính các kết luận xác định, có bộ chọn ID cấu hình. Các biểu đồ dùng kết quả thật theo ngày, đủ số liệu dạng chữ, và giữ ngày trống. Sáu chương và 60 câu điểm liệt lấy từ ngân hàng. Đề xuất ưu tiên điểm liệt, câu sai và phạm vi cần cải thiện. Hoạt động theo ngày chỉ bắt đầu ở giao dịch mới, giữ thống kê tích lũy cũ. [Thống kê](STATISTICS_ENGINE.md) · [Phân tích học tập](LEARNING_ANALYTICS.md)

## E. Cài đặt

Có Sáng/Tối/Theo hệ thống, thứ tự và số câu ôn, phản hồi đáp án, tự chuyển câu, cấu hình đề luyện, phím tắt và giảm chuyển động. Mặc định giữ ôn lần lượt toàn phạm vi, xem đáp án sau xác nhận, tự chuyển tắt, và đề luyện 50 câu/35 phút/1 câu điểm liệt. Tắt giới hạn giờ lưu được. Điều khiển thử tính khả thi của đề qua Exam Engine. Phiên đang làm giữ phạm vi, cấu hình và deadline. [Cài đặt](SETTINGS.md)

## F. Sao lưu và khôi phục

JSON dùng định dạng `thib-backup` phiên bản 1. CSV UTF-8 BOM dùng để đọc lịch sử. Import giới hạn 16 MiB, chặn phiên bản/ngân hàng không phù hợp, khóa trùng, khóa nguy hiểm và dữ liệu sai. Xem trước đối chiếu phạm vi Replace và cho tải bản hiện tại. Vòng xuất, reset rồi nhập kiểm tra các trường nghiệp vụ khớp, với revision và thế hệ cục bộ được cấp mới. Phiên quá hạn giữ deadline và nộp sau lần ghi import thành công. Chrome kiểm tra Blob tải từ giao diện trong profile thử nghiệm. [Sao lưu và khôi phục](BACKUP_RESTORE.md)

## G. Lưu trữ

Schema v1 giữ khả năng đọc bản v0 và v1 trước Giai đoạn 7. Các trường mới được thêm theo dạng tùy chọn. Xóa lịch sử, đánh dấu, reset tùy chọn, reset tiến độ và xóa toàn bộ có phạm vi riêng. Reset tiến độ giữ kết quả thi cũ, hủy các phiên và xóa hoạt động theo ngày. Xóa toàn bộ cần nhập cụm từ xác nhận. Khi quota đầy, bản cam kết giữ nguyên. Web Locks tuần tự hóa giao dịch, revision bảo vệ bản xem trước, và thế hệ dữ liệu chặn hành động cũ sau Replace hoặc reset. [Quản lý lưu trữ](STORAGE_MANAGEMENT.md) · [Schema](STORAGE_SCHEMA.md)

## H. Giao diện

Tiếp tục dùng Design System, thẻ thích ứng, modal native, nhãn kết quả bằng chữ, focus khi xem đáp án, thao tác Escape và phục hồi focus. Kiểm tra 320, 375, 390, 768, 1024, 1440 và 1920 px. Số liệu của biểu đồ có dạng văn bản tương đương. Kiểm thử dựa trên Chrome desktop với viewport mô phỏng.

- [Ảnh Trang chủ 320 px](../reports/phase7/dashboard-dark-320.jpg)
- [Ảnh bộ lọc lịch sử 320 px](../reports/phase7/history-filters-dark-320.jpg)
- [Ảnh xu hướng thi 320 px](../reports/phase7/statistics-trend-dark-320.jpg)
- [Ảnh quản lý lưu trữ 1440 px](../reports/phase7/storage-management-light-1440.jpg)
- [Ảnh xem trước bản sao 320 px](../reports/phase7/import-dark-320.jpg)
- [Ảnh xác nhận xóa toàn bộ 1440 px](../reports/phase7/reset-light-1440.jpg)

## I. Kiểm thử

| Hạng mục | Kết quả |
| --- | --- |
| Baseline | 60/60 Vitest trước sửa |
| Vitest | 97/97 đạt, gồm 60 cũ và 37 mới, 0 thất bại |
| Kiểm tra múi giờ bổ sung | 12/12 ca phân tích chạy với `TZ=America/New_York` |
| TypeScript strict, ESLint, Prettier | Đạt |
| Build production | Đạt. Vẫn có cảnh báo `use client` của Lucide |
| Python | 12/12 validation và 8/8 unit test |
| Chrome trên dev và production preview | Luồng Giai đoạn 7, hồi quy Practice và Exam, 14 route, favicon, Back/Forward và ảnh |
| Ma trận Chrome trên production | 126 lượt Giai đoạn 7, 210 lượt Practice và 126 lượt Exam |

Chrome 159 chạy qua DevTools Protocol và profile thử nghiệm riêng. Tiến trình headless mặc định dừng tại `Page.enable` trong môi trường này. Các lượt nghiệm thu dùng cờ cục bộ `THIB_CHROME_NO_SANDBOX=1` đã có trong harness. Với 170 bài và snapshot UTF-8 1.248.053 byte, lịch sử render đúng giới hạn 10 hoặc 50 thẻ. Lượt xác nhận Practice đo qua CDP mất 19 ms trong lần chạy này. Biểu đồ ghi nhớ nhóm dữ liệu, hộp nhập chỉ giữ snapshot đã kiểm tra, và URL xuất được thu hồi.

## J. Dữ liệu

Bộ 2025 giữ 600 câu, 600 đáp án, 60 câu điểm liệt, 319 ảnh, 6 chương và PDF nguồn 186 trang. So sánh từng byte cho ba JSON và 319 ảnh giữa nguồn, `dist` và production preview đạt. Python tiếp tục đối chiếu bảy cặp câu trùng chữ và khác hình theo ID.

SHA-256 `frontend/package-lock.json` trước và sau triển khai trùng nhau

```
5E20AA847BB688108BDFB9C102172D2A84C7D0F1E119C8067BA256F652C868B5
```

## K. Nợ kỹ thuật

Giữ các dependency đang cài. Registry `EACCES`, hạn chế metadata của `npm ci --offline`, cảnh báo Lucide và danh sách thư viện còn chờ được theo dõi riêng. Khi thiếu Web Locks chỉ hỗ trợ một tab ghi. Quota và chi phí tuần tự hóa LocalStorage phụ thuộc trình duyệt và kích cỡ snapshot. Kiểm thử screen reader và thiết bị thực vẫn mở. Cấu hình sát hạch từ 01/03/2027 tiếp tục ở trạng thái chờ xác minh. Trạng thái đủ điểm nhưng bỏ trống câu điểm liệt của cấu hình chuyển tiếp vẫn là Chưa xác định. [Nợ kỹ thuật](TECHNICAL_DEBT.md)

## L. Tệp bàn giao

- Engine mới `examHistory.ts`, `learningAnalytics.ts`, `learningActivity.ts`. Hai trang riêng `HistoryPage.tsx`, `StatisticsPage.tsx` thay phần màn hình gộp cũ.
- Service mới `learningBackup.ts`, `dataManagement.ts`. Schema, LearningStorage và Zustand dùng chung giao dịch với Exam/Practice.
- `SettingsPage.tsx`, `LearningDataSettings.tsx`, `ExamTrends.tsx` và `LearningRecommendations.tsx` bổ sung luồng giao diện. Trang chủ, route kết quả và các màn hình ôn/thi dùng chung các tích hợp này.
- `phase7Analytics.test.ts`, `phase7Backup.test.ts`, `verify-phase7-browser.mjs` và ảnh trong `reports/phase7/`.
- Tài liệu nghiệp vụ mới gồm [Lịch sử](EXAM_HISTORY.md), [Thống kê](STATISTICS_ENGINE.md), [Phân tích](LEARNING_ANALYTICS.md), [Cài đặt](SETTINGS.md), [Sao lưu](BACKUP_RESTORE.md) và [Lưu trữ](STORAGE_MANAGEMENT.md). Tài liệu sẵn có được chỉnh ở các mục liên quan.

## M. Chạy và kiểm tra

```powershell
Set-Location D:\ThiB\frontend
npm.cmd run dev -- --host 127.0.0.1
```

Tạo và nộp một đề, sau đó mở **Lịch sử thi** để lọc, xem lại đáp án hoặc xuất CSV. Mở **Thống kê** để kiểm tra đường xu hướng và lối vào đề xuất. Trong **Cài đặt**, đổi mặc định rồi mở cấu hình phiên mới. Xuất JSON ở **Dữ liệu và sao lưu** trước khi thử Replace hoặc reset trên profile thử nghiệm. Đọc phần đối chiếu trước khi xác nhận. Các thao tác kiểm thử phá hủy chỉ chạy với dữ liệu riêng.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:run
npm.cmd run format:check
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4174 --strictPort
```

Với preview đang chạy, dùng terminal khác để chạy Chrome.

```powershell
Set-Location D:\ThiB\frontend
$env:THIB_PREVIEW = 'http://127.0.0.1:4174'
$env:THIB_SCREENSHOTS = 'D:\ThiB\reports\phase7'
node scripts/verify-phase7-browser.mjs
```

## N. Chuẩn bị Giai đoạn 8

Đề xuất kiểm thử E2E đa trình duyệt, chạy luồng với screen reader và thiết bị thật, đo bundle/lazy loading và hiệu năng với snapshot lớn. Sau đó đánh giá PWA, hỗ trợ ngoại tuyến và phiên bản cache tài nguyên ngân hàng.
