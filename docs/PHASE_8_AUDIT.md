# Audit Giai đoạn 8

Phạm vi gồm 14 route, React/Zustand, engine, repository, persistence, bộ kiểm thử, build, tài nguyên và chuẩn bị các quy tắc máy chủ. Workspace thiếu metadata Git khả dụng. Baseline trước thay đổi đạt 97 Vitest, 12 Python Validation, 8 Python Unit Test, cùng lint, Prettier, TypeScript và build.

| ID | Bằng chứng và vấn đề | Mức độ | Nguyên nhân | Xử lý | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| A01 | Bản Giai đoạn 7 cần mạng để tải lại navigation/JSON/chunks | P1 | Chưa có worker hoặc bộ offline | Precache build, tải gói ngân hàng riêng và kiểm tra từng byte | PASS trong Chrome/Edge thử nghiệm |
| A02 | Cập nhật lúc có bài thi hoặc hai tab có thể đổi bộ file giữa chừng nếu kích hoạt ngay | P1 | Vòng đời worker độc lập vòng đời phiên | Giữ worker mới ở Waiting, thử snapshot dưới Web Lock và kiểm tra cửa sổ cùng scope | PASS khi thử hai build |
| A03 | Request tài nguyên thiếu có thể nhận HTML SPA tại Vite preview | P1 | HTML fallback rộng | Preview 404 tài nguyên thiếu. Vercel rewrite theo danh sách route và kiểm tra mô phỏng | PASS local. Vercel runtime NOT TESTED |
| A04 | Mỗi tick 250 ms làm cả màn hình Exam dựng lại navigator | P2 | Hook đồng hồ nằm ở màn hình phiên | Tách đồng hồ khỏi màn hình, cập nhật số giây trong component, màn hình chỉ theo dõi hết hạn | PASS hồi quy Exam và offline |
| A05 | Ảnh chưa giữ kích thước trước khi decode | P2 | Kích thước chưa được đưa vào metadata runtime | Dùng metadata kích thước đã đối chiếu từ extraction, thêm width/height và async decode cho ảnh lazy | PASS kiểm tra tỷ lệ và decode |
| A06 | Mở dialog reset và Tab từ nút cuối có thể đưa focus ra khỏi nội dung dialog | P2 | Native dialog cô lập nền nhưng có thể chuyển focus ra vùng trình duyệt | Quay vòng Tab/Shift+Tab ở biên, giữ focus ban đầu và phục hồi focus khi đóng | PASS CDP AX và bàn phím |
| A07 | Lưu cùng cài đặt tăng revision và ghi snapshot | P2 | Luồng mặc định tạo object ngay cả khi cùng giá trị | Giữ snapshot cũ nếu giá trị không đổi, có regression test | PASS Vitest |
| A08 | Tìm theo ID duyệt 600 câu dù có index | P3 | Nhánh tìm ID dùng filter | Tra trực tiếp index repository | PASS kiểm tra ngân hàng và browser |
| A09 | Fetch ngân hàng có thể chờ lâu và lỗi gốc của trình duyệt ít hữu ích | P2 | Request chưa có giới hạn thời gian nội bộ | Thời hạn chờ, abort khi rời luồng, thông báo tiếng Việt và cho thử lại | Lỗi tài nguyên chạy trong kịch bản offline |
| A10 | npm registry trả EACCES, audit endpoint bị chặn, lockfile thiếu mục optional cho `npm ci --offline` | P1 khả năng tái tạo triển khai | Giới hạn mạng và metadata của lockfile | Chẩn đoán trong thư mục riêng. Cài offline Windows bằng npm install thành công và build sạch Windows | BLOCKED cho CI Linux/Vercel và advisory |

Trong các luồng đã kiểm chứng, Practice và Exam vẫn ghi đúng một lần, giữ deadline và đọc được bản lưu cũ. Audit mã ưu tiên các thay đổi nhỏ có tiêu chí kiểm tra. Dữ liệu nguồn, cấu hình sát hạch 2027 và schema lưu trữ học tập giữ nguyên. [Nợ kỹ thuật](TECHNICAL_DEBT.md)
