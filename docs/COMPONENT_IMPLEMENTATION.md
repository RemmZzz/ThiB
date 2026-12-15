# Component frontend giai đoạn 4

Đã triển khai 32 component trong đặc tả và 5 thành phần bố cục bổ sung. Cấu hình biến thể dùng TypeScript và ưu tiên HTML native.

| Nhóm | Component |
| --- | --- |
| Điều khiển và bề mặt | Button, IconButton, Card, GlassCard, Badge, Input, SearchInput, Select, Checkbox, RadioButton, Switch |
| Phản hồi và điều hướng | Modal, ConfirmDialog, Toast, Tooltip, Tabs, ProgressBar, Pagination, Skeleton, EmptyState, ErrorState |
| Shell theo đặc tả | Sidebar, Header, BottomNavigation |
| Câu hỏi và kết quả | QuestionCard, AnswerOption, QuestionImage, ImageViewer, QuestionNavigator, ExamTimer, ExamResultCard, StatisticsCard |
| Bố cục bổ sung | AppLayout, DashboardLayout, ExamLayout, MobileDrawer, PageContainer |

CSS variables cho ba lựa chọn theme, cỡ chữ, giãn dòng, màu trạng thái, viền, bo góc, bóng, lớp chồng và blur được chuyển từ prototype. Header dùng kính nhẹ, bài thi dùng bề mặt đặc. Font theo thứ tự Be Vietnam Pro nếu khả dụng, Segoe UI và system-ui. Icon dùng Lucide đã cài. Animation giữ ở mức phản hồi nhẹ và tôn trọng reduced motion.

QuestionCard nhận câu hỏi đã kiểm tra và dữ liệu ảnh có nhãn. Có thể mở đáp án, đánh dấu và phóng ảnh. Đọc tài liệu nguồn về nhãn đôi câu 362. Điều khiển bài thi như QuestionNavigator, ExamTimer và AnswerOption sẵn sàng nhận props từ engine trong giai đoạn sau. Chúng không tự tạo hoặc chấm bài. Các nhóm lọc ngắn dùng nút native có `aria-pressed`. Dialog native xử lý Escape và phục hồi focus; trạng thái sai, đúng và xem lại có cả nhãn hoặc icon.

Đối chiếu [UI/UX](ui-ux/COMPONENT_LIBRARY.md) và [khả năng truy cập](ui-ux/ACCESSIBILITY.md) khi mở rộng biến thể.

