# Thư viện component

Các component dùng chung chia sẻ token ở [Design system](DESIGN_SYSTEM.md). Cột trạng thái liệt kê biến thể tương tác riêng của component. Focus dùng vòng 3 px, keyboard dùng điều khiển native khi có thể, văn bản giữ chiều rộng linh hoạt. Những component chưa có ngữ cảnh cần dùng trong prototype được đặc tả để triển khai sau.

| Component | Variants và sizes | States và accessibility | Responsive |
| --- | --- | --- | --- |
| Button | Primary, secondary, ghost, danger. Mặc định 44 px, lớn 48 px | Hover, active, focus, disabled, loading. Giữ label khi bận, button có type | Nhãn dài wrap, CTA chính có thể rộng toàn dòng |
| IconButton | Neutral, toggle, danger. Mục tiêu 44/48 px, icon 20 px | Hover, focus, pressed, disabled. `aria-label` mô tả hành động, SVG ẩn với AT | Chừa lề cho nút gần nhau, giữ vùng chạm |
| Card | Default, interactive, quiet. Padding 14–22 px | Default, hover/focus nếu toàn thẻ là link, error/empty theo nội dung. Tiêu đề dùng heading | Dùng min-width 0, break dòng |
| GlassCard | Header surface, summary. Blur 12 px | Fallback đặc, kiểm tra tương phản trên nền xấu nhất | Bề mặt đặc khi cuộn đọc/navigator trong bài |
| Badge | Neutral, info, success, danger, warning. Chữ khoảng 12,5 px | Nhãn và icon cho trạng thái, mặc định không nhận focus | Wrap cùng nhóm hoặc rơi xuống dòng |
| Input | Text, number, file. Cao tối thiểu 44 px | Default, focus, disabled, invalid; label và `aria-describedby` cho lỗi | Full width, nhập số dùng controls native |
| SearchInput | ID/text, cho xóa. Cao 44 px | Đang nhập, có kết quả, rỗng, lỗi. Dùng nhãn và vùng thông báo số kết quả | Chiếm cột lớn hoặc cả hàng |
| Select | Native single select, cao 44 px | Default, focus, selected, disabled, invalid. Label liên kết | Chiếm chiều ngang trường, tùy chọn đủ nghĩa |
| Checkbox | Đơn, nhóm. Ô 19–20 px, hàng 44 px | Checked, mixed nếu nhóm có chọn một phần, disabled. Label click được | Xếp dọc khi chật |
| RadioButton | Native, dùng riêng hoặc trong AnswerOption | Checked, focus, disabled, dùng fieldset/legend và mũi tên | Hàng tối thiểu 44 px, chữ xuống dòng |
| Switch | Theme setting nhị phân tùy ngữ cảnh. Track 44 × 24 px, mục tiêu 44 px | On/off, focus, disabled. Dùng checkbox hoặc `role=switch` có tên | Dùng Select cho ba chế độ theme |
| Modal | Form, viewer, navigation. Rộng tối đa 560/1000 px | Open, busy, close/Escape, focus trap và phục hồi focus | Chừa 12 px mỗi bên, scroll nội bộ |
| ConfirmDialog | Nộp, thay lượt, hành động xóa. Hai nút tối thiểu 44 px | Focus Hủy, Enter kích hoạt nút đang focus, lỗi lưu giữ trạng thái trước | Hai nút wrap |
| Toast | Info, success, error. Tối đa 400 px | Vùng thông báo phù hợp và có lỗi inline cho thao tác chặn. Tránh lặp | Trên thanh dưới, chừa safe area |
| Tooltip | Gợi ý nút/icon. Tối đa 240 px | Có thể dismiss; hiện qua hover/focus. Tên truy cập riêng trên control | Dùng nhãn nhìn thấy khi thao tác bằng chạm |
| Tabs | Chuyển chế độ hoặc lọc. Cao tối thiểu 44 px | Trang lọc dùng link và `aria-current`. Tab thật dùng tablist, roving focus và panel | Wrap hoặc xếp cột ngắn |
| ProgressBar | Tiến độ học/chương/thi, dày 8 px | Có tên và giá trị native, đi kèm số đếm chữ | Full width |
| Pagination | Trước, sau, trang hiện tại | Đầu/cuối disabled. Sau đổi trang đưa focus về số kết quả | Giữ hai nút và số trang, có wrap |
| Skeleton | Thẻ, list, row | Decorative, container `aria-busy`. Reduced motion giữ tĩnh | Khớp kích thước viewport |
| EmptyState | Chưa có dữ liệu, lọc rỗng | Tiêu đề, lý do và CTA. Icon trang trí | Căn giữa, cho CTA wrap |
| ErrorState | Lỗi ảnh, dữ liệu, lưu | Báo lỗi bằng chữ, giữ phần nội dung hợp lệ; có sửa/thử lại | Inline hoặc card, tránh dialog lặp |
| Sidebar | 244 px mở, 76 px rail | Current, hover, focus và collapse. Tên link vẫn tồn tại ở rail | Ẩn dưới 768 px |
| Header | App, exam. Cao 64 px | Nhãn tìm, theme, thu gọn. Đồng hồ chỉ thông báo theo ngưỡng | Gọn ở mobile, exam dùng bề mặt đặc |
| BottomNavigation | 5 mục, tối thiểu 68 px + safe area | `aria-current`, focus, nút mở điều hướng có nhãn | Chỉ dùng dưới 768 px |
| QuestionCard | Browse, practice, exam, result. Padding 14–22 px | Giữ ID, ảnh, phương án. Vùng câu có tên; đáp án chỉ hiện đúng chế độ | Một trục đọc, mở rộng theo nội dung |
| AnswerOption | Static, radio, selected, correct, incorrect. Cao tối thiểu 48 px | Có số phương án, radio hoặc mô tả đúng/sai. Focus toàn hàng | Chữ Việt xuống dòng, giữ mục tiêu chạm |
| QuestionImage | Ảnh đơn, nhóm có nhãn | Loading/lỗi, tên ảnh và nút phóng to. Giữ thứ tự và tỉ lệ | Không kéo méo; có thể xuống dòng từng ảnh |
| ImageViewer | Fit, zoom | Native dialog, zoom toggle và vùng cuộn có tên; Escape | Max 1000 px, zoom cuộn trong vùng ảnh |
| QuestionNavigator | Rail/panel, modal. Ô tối thiểu 44 px | Chưa trả lời, đã trả lời, xem lại, hiện tại. Tên chứa vị trí và trạng thái | Grid tự chia cột, modal dưới 954 px |
| ExamTimer | Bình thường, cảnh báo, hết hạn | Chữ số tabular, nhãn thời gian, thông báo mốc. Màu và chữ | Ở header, không đẩy tràn ngang |
| ExamResultCard | Luyện tập, đạt, không đạt, cần xác minh | Giải thích verdict, khối điểm và nút làm lại, lỗi khi không tìm thấy dữ liệu | Chỉ số từ 2–5 cột tùy bề rộng |
| StatisticsCard | Số, phần trăm, biểu đồ và danh sách giá trị | Có nhãn/mẫu số, chưa có dữ liệu và bảng/danh sách cho AT | Bố cục co giãn, giảm số chuỗi hiển thị cùng lúc |

