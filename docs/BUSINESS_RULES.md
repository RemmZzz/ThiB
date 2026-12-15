# Quy tắc nghiệp vụ

## BR01 · Ngân hàng và tìm kiếm

ID câu hỏi duy nhất trong phiên bản ngân hàng. Các phương án giữ thứ tự và ID gốc, gồm cả văn bản tham chiếu phương án khác. Tìm ID bằng số nguyên đầy đủ hoặc tiền tố “Câu”. Tìm văn bản theo chuỗi đã chuyển chữ thường, bỏ dấu kết hợp, chuyển “đ” thành “d” và gộp khoảng trắng. Dùng bản sao cho chỉ mục tìm kiếm. Lọc chương và điểm liệt theo giao của điều kiện. Lượt xem, xem đáp án ở ngân hàng và đánh dấu chưa tạo lần trả lời.

## BR02 · Luyện tập và tiến độ

Lượt ôn giữ danh sách ID có thứ tự, vị trí hiện tại và các câu đã chấm. Lưu một lượt ôn có thể tiếp tục. Khi đổi phạm vi, người dùng xác nhận thay thế lượt hiện tại. Thao tác xác nhận đáp án ghi đúng một lần trả lời cho câu và khóa lựa chọn của câu trong lượt đó. Điều hướng trước khi xác nhận cho phép bỏ qua câu. Chế độ phản hồi tức thì báo kết quả sau khi chấm. Chế độ xem theo yêu cầu vẫn chấm và lưu tại thời điểm xác nhận, chỉ hiển thị đáp án khi người học yêu cầu.

Giai đoạn 5 lưu cả lựa chọn chưa xác nhận. Phiên tự kết thúc khi xác nhận hết câu hoặc kết thúc sớm sau xác nhận. Lượt ôn dùng tiến độ học tập. Câu thường đạt nắm vững sau hai lần đúng liên tiếp như câu điểm liệt. Câu cần ôn lại có kết quả gần nhất sai. Câu từng sai vẫn có trong danh sách sau khi khắc phục. Xem [Tiến độ học tập](LEARNING_PROGRESS.md) và [Practice Engine](PRACTICE_ENGINE.md).

Trong bài thi, chỉ lựa chọn cuối tại thời điểm nộp đóng góp vào tiến độ. Câu bỏ trống được ghi trong kết quả, và không tăng bộ đếm lần trả lời. Khi chấm đúng, tăng số đúng và chuỗi đúng. Khi chấm sai, tăng số sai, đặt chuỗi đúng về 0 và ghi thời điểm sai. Sau khi xem đáp án, việc điều hướng hoặc tải lại không ghi thêm lần trả lời.

## BR03 · Chỉ số

| Chỉ số | Định nghĩa đề xuất cho ThiB |
| --- | --- |
| Đã ôn | Số ID có ít nhất một lần trả lời đã chấm, từ ôn hoặc thi |
| Chưa ôn | Số ID trong phạm vi trừ số đã ôn |
| Đã trả lời đúng | Số ID từng có ít nhất một lần đúng |
| Tiến độ chương | Số ID đã ôn chia cho tổng số câu trong chương |
| Thường sai | ID có ít nhất hai lần sai và kết quả gần nhất là sai |
| Danh sách câu sai | Mọi ID từng sai, ưu tiên câu gần nhất còn sai, rồi số lần sai giảm dần, lần sai gần nhất mới trước và ID tăng dần |
| Nắm vững câu điểm liệt | Câu thuộc nhóm 60 có ít nhất hai lần đúng liên tiếp. Sai một lần đặt lại chuỗi đúng |
| Độ chính xác học tập | Tổng lần đúng chia cho tổng lần trả lời đã chấm. Chưa có lượt thì hiển thị chưa có dữ liệu |
| Tỷ lệ bài thi | Số câu đúng chia cho tổng câu trong đề, gồm câu bỏ trống trong mẫu số |

Hiển thị bài gần nhất theo thời điểm nộp và biểu đồ theo thời điểm hoàn thành có lọc chế độ. Xóa lịch sử ảnh hưởng danh sách kết quả, bài gần nhất và biểu đồ lịch sử. Bộ đếm tiến độ tích lũy được quản lý bằng thao tác đặt lại tiến độ.

## BR04 · Đề ngẫu nhiên

Mặc định sản phẩm đề xuất **50 câu, 35 phút, 1 câu từ nhóm điểm liệt**. Chấp nhận 1–600 câu, 1–180 phút, và số nguyên câu điểm liệt (k) thỏa `max(0, n - normalPoolSize) <= k <= min(n, criticalPoolSize)`. Với bộ 2025, hai tập có 540 và 60 phần tử. Cấu hình ngoài khoảng yêu cầu sửa trước khi bắt đầu.

Trộn bản sao từng tập bằng Fisher–Yates từ cuối về đầu, ở chỉ số `i` chọn đều `j` trong `[0,i]`. Lấy đủ số câu từng tập, ghép rồi trộn chung và lưu mảng ID theo thứ tự. Engine nhận hàm sinh số ngẫu nhiên để kiểm tra được từng bước. Chấm 1 điểm cho đáp án đúng, 0 cho sai hoặc bỏ qua và hiển thị điểm luyện tập.

## BR05 · Sát hạch lý thuyết hạng B

Đối chiếu ngày **30/11/2026**. Ngày chọn cấu hình tính theo `Asia/Ho_Chi_Minh`, với ngày bắt đầu bao gồm và ngày kết thúc loại trừ.

| Cấu hình | Khoảng áp dụng | Câu | Thời lượng | Ngưỡng và câu điểm liệt |
| --- | --- | ---: | ---: | --- |
| `b-theory-2025` | 01/06/2025 đến hết 28/02/2027, với bộ 600 câu 2025 | 30 | 20 phút | Từ 27 điểm, đúng quy định về câu điểm liệt. Đề có 1 câu điểm liệt, chọn sai câu này làm kết quả không đạt |
| `b-theory-2027` | Từ 01/03/2027 theo lộ trình đã ban hành | 50 | 33 phút | Từ 45 điểm. Công an TP Cần Thơ công bố bỏ quy tắc câu điểm liệt trong cấu trúc mới. Cấu hình ThiB chờ xác minh kho câu và phân bổ |

Thông tư 108/2026/TT-BCA có hiệu lực chung từ 01/07/2026. Điều 41 quy định mốc 01/03/2027 cho nội dung sát hạch mới, đồng thời duy trì mục A Phụ lục IV của Thông tư 12/2025/TT-BCA đến hết 28/02/2027. Đối chiếu thời lượng và ngưỡng hạng B ở mục A Phụ lục IV của Thông tư 12 và phần A Phụ lục III của Thông tư 108. [Công báo Thông tư 108](https://congbao.chinhphu.vn/van-ban/thong-tu-so-108-2026-tt-bca-470055.htm) · [Phụ lục Thông tư 12 tại CSDL quốc gia](https://vbpl.vn/FileData/TW/Lists/vbpq/Attachments/175618/VanBanGoc_PL%20TT%2012-TT-BCA.%202025.pdf) · [Thông tin triển khai của Công an TP Cần Thơ](https://congan.cantho.gov.vn/hoat-dong-cua-cong-an-thanh-pho/hoi-nghi-trien-khai-cac-quy-dinh-moi-ve-cong-tac-sat-hach-cap-giay-phep-lai-xe-co-gioi-duong-bo-9603.html) · [Đối chiếu mốc chuyển tiếp và ngưỡng hạng B của UBND xã Phước Bình](https://phuocbinh.dongnai.gov.vn/vi/news/thong-tin-tuyen-truyen/tu-ngay-01-3-2027-thay-doi-noi-dung-sat-hach-giay-phep-lai-xe-o-to-1760.html).

### Phân bổ đề đến hết 28/02/2027

| Nguồn rút | Chương I | Chương II | Chương III | Chương IV | Chương V | Chương VI | Tập điểm liệt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Số câu | 8 | 1 | 1 | 1 | 9 | 9 | 1 |
| Số ID ứng viên | 133 | 23 | 47 | 37 | 185 | 115 | 60 |

Mục II.1 Công văn 2262 liệt kê 29 câu theo chủ đề và một câu về mất an toàn nghiêm trọng. ThiB thực thi bằng bảy tập rời nhau: sáu tập lọc `isCritical === false` theo chương và một tập `isCritical === true` trên toàn ngân hàng. Câu điểm liệt vẫn giữ chương gốc để thống kê. Tổng số câu, số câu mỗi tập, phiên bản ngân hàng và ID duy nhất được kiểm tra trước khi mở phiên. [Công văn 2262/CSGT-P5, mục I, II.1 và Phụ lục III](https://www.csgt.vn/upload/services/2071319603_H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20s%E1%BB%AD%20d%E1%BB%A5ng%20b%E1%BB%99%20c%C3%A2u%20h%E1%BB%8Fi%20s%C3%A1t%20h%E1%BA%A1ch%20GPLX%20%28CV%202262.07.5.2025%29.pdf).

### Nội dung cần xác minh

- Nguồn trên xác nhận hệ quả khi **chọn sai** câu điểm liệt. Cách xử lý riêng khi **bỏ trống** câu này và vẫn đạt ít nhất 27 điểm chưa được xác minh. ThiB ghi câu đó là bỏ trống, tính 0 điểm và trả `needs_verification` trong trường hợp quyết định đạt phụ thuộc vào quy tắc này. Điểm dưới 27 đã đủ để kết luận không đạt.
- Chưa tìm thấy phân bổ theo chủ đề hoặc xác nhận bộ 600 câu hiện tại là kho áp dụng cho cấu trúc 2027. Đăng ký mốc và thông số đã biết, giữ `b-theory-2027` ở trạng thái `pending`. Đề 50 câu của M04 luôn mang nhãn luyện tập.
- Lịch sử và phiên đã mở giữ bộ quy tắc tại thời điểm bắt đầu. Làm lại đề cũ dùng nhãn ôn lại theo quy tắc lưu trong lịch sử, kể cả khi quy tắc đó đã qua mốc áp dụng. Đánh giá của ứng dụng chỉ dành cho phần thi thử lý thuyết.

## BR06 · Phiên thi, thời hạn và ghi kết quả

Giai đoạn 6 triển khai đề luyện và mô phỏng cấu hình chuyển tiếp. Đề luyện có thể không giới hạn giờ. Người dùng có thể bỏ một phiên đang mở khi tạo đề khác sau xác nhận, giữ tiến độ đã cam kết. Cơ chế khóa/nộp và trạng thái quy tắc xem tại [Exam Engine](EXAM_ENGINE.md) và [Quy tắc đề](EXAM_RULES.md).

Chỉ một phiên thi mở tại một thời điểm. Tạo bài ghi ID, thứ tự đề và thời hạn tuyệt đối. Giao diện tính thời gian còn lại từ hạn nộp và đồng hồ hiện tại. Khi tải lại, quay lại tab hoặc thao tác, đối chiếu hạn trước khi cho sửa câu. Sau hạn, chốt bằng dữ liệu đã lưu và tính thời gian đến đúng hạn. Khi trình duyệt đã đóng, hoàn tất tự nộp ở lần truy cập kế tiếp. Chủ động nộp có xác nhận và hiển thị số câu bỏ trống.

Khóa phiên sau nộp. Thao tác nộp lặp trả cùng kết quả, không cộng lại tiến độ. Lưu kết quả, cập nhật tiến độ và xóa phiên mở trong cùng lần ghi. Làm lại đề tạo ID mới và thời hạn mới, dùng cùng dãy ID, thứ tự và cấu hình nếu ngân hàng tương thích.

## BR07 · Cài đặt và dữ liệu học tập

Import v1 dùng chính sách thay thế sau đọc, kiểm tra, xem tóm tắt và xác nhận. Export gồm tùy chọn, tiến độ, đánh dấu, phiên, lịch sử, hoạt động theo ngày và dấu ID đã ghi nhận. Đặt lại tiến độ xóa bộ đếm tích lũy, hoạt động và các phiên, giữ lịch sử thi, đánh dấu và cài đặt. Xóa lịch sử là thao tác riêng và giữ tiến độ cùng hoạt động. Các thao tác cùng dùng lớp lưu trữ và chỉ báo hoàn thành khi ghi thành công. [Quản lý lưu trữ](STORAGE_MANAGEMENT.md)

