# Design System ThiB

ThiB dùng Modern Minimalism với nền xanh xám, chữ xanh đen và một màu chủ đạo. Màn hình tổng quan có vùng giới thiệu xanh navy và vòng tiến độ thật. Liquid Glass được giới hạn ở header và thẻ tổng quan tùy ngữ cảnh. Khu vực đọc câu, làm bài và hình ảnh dùng bề mặt đặc. Viền và bóng nhẹ giúp phân lớp, màu và khoảng trống tạo thứ bậc.

## Màu theo vai trò

| Token | Light | Dark | Dùng cho |
| --- | --- | --- | --- |
| `--bg` | #F8FAFC | #0F172A | Nền trang |
| `--surface` | #FFFFFF | #18243A | Thẻ, dialog và nội dung |
| `--raised` | #F1F5F9 | #22304A | Nền phụ, hover, đường dẫn tiến độ |
| `--ink` | #101B33 | #F1F5F9 | Chữ chính |
| `--muted` | #475569 | #B9C7DC | Chữ phụ và nhãn |
| `--line` | #DCE4EF | #34445E | Đường phân cách trang trí |
| `--control` | #78889F | #8294AD | Viền trường nhập và phương án |
| `--blue` | #2153CC | #2455C9 | Nút chính với chữ trắng |
| `--blue-hover` | #1E40AF | #2146A8 | Hover nút chính |
| `--secondary` | #5146C3 | #B9B4FF | Nhấn phụ và chuỗi biểu đồ phụ khi triển khai |
| `--link`, `--focus` | #2153CC | #A9C6FF | Liên kết, viền focus và thanh tiến độ |
| `--blue-soft` | #E9F0FF | #233B68 | Lựa chọn, mục điều hướng hiện tại |
| `--green` / `--green-bg` | #166534 / #EAF8EE | #A0EFB8 / #163728 | Đúng hoặc đạt |
| `--red` / `--red-bg` | #B91C1C / #FFEDED | #FFB4B4 / #462433 | Sai, lỗi hoặc thao tác xóa |
| `--amber` / `--amber-bg` | #854D0E / #FFF4DB | #FFD58C / #473621 | Điểm liệt, hết giờ, cần xác minh |
| `--hero` / `--hero-ink` | #132B5A / #F6F9FF | #1B3562 / #F6F9FF | Vùng giới thiệu tổng quan |

Màu đề xuất #2563EB và các tông trạng thái được điều chỉnh theo vai trò để chữ thường đạt mục tiêu 4,5:1. Ảnh biển báo và sa hình hiển thị trên nền trắng ngay cả ở theme tối. Giữ màu của tệp nguồn. Hình tròn tiến độ dùng hai màu phẳng theo phần trăm, chữ và số thể hiện giá trị tương đương.

## Chữ và khoảng cách

- Font ưu tiên **Be Vietnam Pro**. Prototype dùng font này nếu đã cài trên thiết bị, sau đó dùng Segoe UI, system-ui, sans-serif. Bản triển khai có thể tự lưu trữ font với bộ ký tự tiếng Việt.
- Tiêu đề trang dùng 26–40 px, weight 750, line-height 1,22. Tiêu đề khu vực 19 px, weight 700, line-height 1,38. Câu hỏi dùng khoảng 18–22 px, weight 700, line-height khoảng 1,48.
- Văn bản và phương án 16 px, weight 400, line-height 1,56. Nhãn nút và chữ phụ 14 px, weight 400–650. Chữ badge khoảng 12,5 px, weight 650. Đồng hồ và số thống kê dùng chữ số cùng bề rộng.
- Thang spacing 4, 8, 12, 16, 20, 24, 32, 40, 48 px. Padding thẻ 14–22 px. Gutter trang 16–40 px. Bo 8 px cho field và badge, 12 px cho button, 18 px cho card/dialog, 24 px cho hero.
- Bóng mặc định dùng lớp 2/4 px opacity 5% và 10/24 px opacity 4%. Dark dùng 6/22 px opacity 18%. Glass dùng nền 94–95% opacity, blur 12 px và màu nền đặc dự phòng.
- Transition 150 ms ease-out cho nền và viền. Reduced motion bỏ transition và cuộn mượt. Icon sản phẩm dùng Lucide 20 px, nét khoảng 1,8 px. Prototype dùng icon nét đơn nội bộ.
- Lớp chồng dùng nội dung 0, sidebar điều hướng câu 10, header/bottom navigation 20, toast 30, skip link 50. Native dialog nằm trong top layer. Breakpoint dùng 480, 768, 954 và 1200 px. [Responsive design](RESPONSIVE_DESIGN.md).

## Token theo trạng thái

| State | Hiển thị |
| --- | --- |
| Default | Bề mặt đặc, viền theo vai trò, chữ chính |
| Hover | Nền `--raised` hoặc nút chính đậm hơn |
| Active | Giữ phản hồi viền/nền trong lúc kích hoạt, nút có lựa chọn dùng `aria-pressed` khi phù hợp |
| Focus | Outline 3 px và offset 3 px. Focus radio bao quanh vùng phương án |
| Disabled | Giảm opacity, có lý do bằng chữ ở cấu hình bị khóa |
| Loading | Skeleton theo kích thước dự kiến, hoặc trạng thái chữ khi tác vụ ngắn |
| Empty | Tiêu đề rõ, nguyên nhân ngắn và hành động tiếp theo |
| Error | Icon hoặc nhãn lỗi và hành động sửa/thử lại |
| Selected | Radio được chọn hoặc viền xanh và nền nhạt. Trạng thái điều hướng có `aria-current` |
| Correct / Incorrect | Nhãn “Đáp án đúng”, “Bạn chọn · Sai” và icon kiểm hoặc dấu X |
| Unanswered | Viền đứt trong navigator, tên truy cập chứa “chưa trả lời” |
| Bookmarked | Icon bookmark và trạng thái nhấn cùng nhãn thêm/bỏ đánh dấu |

