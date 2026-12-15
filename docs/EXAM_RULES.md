# Quy tắc đề luyện và mô phỏng sát hạch hạng B

Đối chiếu ngày 01/12/2026. Ngày mở cấu hình dùng múi giờ Việt Nam. Phiên đã bắt đầu luôn dùng snapshot quy tắc và ngân hàng tại lúc tạo.

| Cấu hình | Khoảng ngày | Thông số | Trạng thái trong ThiB |
| --- | --- | --- | --- |
| Đề luyện ThiB | Theo ngân hàng đang phát hành | 50 câu, 35 phút, chính xác 1 câu điểm liệt theo mặc định | Hoạt động và cho tùy chỉnh |
| `b-theory-2025`, phiên bản 1 | 01/06/2025–28/02/2027 | 30 câu, 20 phút, ngưỡng 27/30, một câu điểm liệt riêng | Hoạt động khi ngày và SHA-256 ngân hàng 2025 khớp |
| `b-theory-2027` | Theo mốc văn bản 01/03/2027 | 50 câu, 33 phút, ngưỡng 45/50. Công an TP Cần Thơ công bố bỏ câu hỏi điểm liệt | Khóa trong khi chờ xác minh ngân hàng và phân bổ |

## Nguồn và phạm vi xác minh

- Công văn 2262/CSGT-P5 ban hành ngày 07/05/2025. Mục I, II.1, III.1 và Phụ lục 3 xác định bộ 600 câu, ngày dùng 01/06/2025, quota câu thường theo chương **8, 1, 1, 1, 9, 9** và một câu điểm liệt. ThiB chọn nhóm điểm liệt riêng để không làm lệch quota câu thường. [Công văn của Cục CSGT](https://m.csgt.vn/upload/services/2071319603_H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20s%E1%BB%AD%20d%E1%BB%A5ng%20b%E1%BB%99%20c%C3%A2u%20h%E1%BB%8Fi%20s%C3%A1t%20h%E1%BA%A1ch%20GPLX%20%28CV%202262.07.5.2025%29.pdf#page=2)
- Thông tư 12/2025/TT-BCA ngày 28/02/2025, mục A Phụ lục IV, đặt thời gian 20 phút, 30 câu, ngưỡng 27 điểm và kết luận không đạt nếu chọn sai câu điểm liệt. Câu bỏ trống tính 0 điểm. Văn bản đọc được không quy định rõ hệ quả riêng khi **bỏ trống câu điểm liệt mà vẫn đạt ngưỡng**. ThiB trả `needs_verification` trong trường hợp kết luận phụ thuộc vào điểm chưa rõ này. Dưới ngưỡng điểm đã đủ căn cứ để hiển thị không đạt. [Bản Công báo Phụ lục IV](https://congbao.chinhphu.vn/tai-ve-van-ban-so-12-2025-tt-bca-44366-55281?format=pdf#page=53)
- Thông tư 108/2026/TT-BCA ban hành 29/06/2026, hiệu lực chung 01/07/2026. Khoản 2 và 6 Điều 41 đặt ngày áp dụng nội dung mới 01/03/2027 và duy trì phần lý thuyết cũ đến hết 28/02/2027. Bản tải toàn văn gặp giới hạn dung lượng trong công cụ kiểm tra. Mốc, thời lượng và điểm được đối chiếu với thông tin công khai của UBND phường Phước Bình. Công an TP Cần Thơ công bố các thông số mới và việc bỏ câu điểm liệt. Chưa tìm được hướng dẫn chính thức xác định kho câu và phân bổ phù hợp của cấu hình mới trong đợt này. [Thông tư 108 trên Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-108-2026-tt-bca-470055.htm) · [UBND phường Phước Bình](https://phuocbinh.dongnai.gov.vn/vi/news/thong-tin-tuyen-truyen/tu-ngay-01-3-2027-thay-doi-noi-dung-sat-hach-giay-phep-lai-xe-o-to-1760.html) · [Công an TP Cần Thơ](https://congan.cantho.gov.vn/hoat-dong-cua-cong-an-thanh-pho/hoi-nghi-trien-khai-cac-quy-dinh-moi-ve-cong-tac-sat-hach-cap-giay-phep-lai-xe-co-gioi-duong-bo-9603.html)

Trong khi làm bài ThiB không đánh dấu câu điểm liệt hoặc hiện đáp án. Kết quả mô phỏng chỉ áp dụng các điều kiện của phần lý thuyết mô tả ở trên. Điều kiện về nhận diện, hành vi tại phòng sát hạch và các phần sát hạch khác nằm ngoài phạm vi sản phẩm.
