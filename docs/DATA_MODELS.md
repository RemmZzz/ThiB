# Mô hình dữ liệu

Các interface dưới đây ghi thiết kế nền tảng. Giai đoạn 5 mở rộng phiên ôn bằng `modelVersion: 2`, snapshot tổng kết gần nhất và lựa chọn cuối tùy chọn trong tiến độ. Schema thực tế và migration được ghi tại [Storage schema](STORAGE_SCHEMA.md).

## Ngân hàng tĩnh

| Trường JSON | Kiểu thực tế | Ràng buộc bộ 2025 |
| --- | --- | --- |
| `id`, `categoryId` | Số nguyên | ID câu 1–600. ID chương 1–6 khớp khoảng ID |
| `question` | Chuỗi | UTF-8 tiếng Việt, nội dung lấy nguyên từ JSON |
| `options` | Mảng đối tượng | 2–4 phần tử, mỗi phần tử có `id` số nguyên cục bộ bắt đầu từ 1 và `text` chuỗi |
| `correctAnswerIds` | Mảng số nguyên | Đúng một phần tử, phải tồn tại trong `options` của cùng câu |
| `isCritical` | Boolean | Đủ 600 giá trị boolean, 60 giá trị `true` |
| `images` | Mảng chuỗi | Có thể rỗng. Đường dẫn tương đối dạng `assets/questions/qNNN-index.jpg` hoặc `.png`, theo thứ tự hiển thị |
| `sourcePages` | Mảng số nguyên | Có ít nhất một phần tử, trang vật lý bắt đầu từ 1 tính cả bìa. Câu hỏi nằm trong trang 4–186 |

`questions.json` và `categories.json` là mảng. `critical_questions.json` là đối tượng nguồn có danh sách ID, được đối chiếu khi đóng gói. Sắp xếp đề theo `questionIds`, hiển thị `options` và `images` đúng thứ tự mảng. Với câu 362, bản đóng gói trình bày nhãn 1 và 2 đúng từng ảnh từ `imageEvidence[].sourceLabel`. Tạo ánh xạ nhãn nhỏ lúc build, giữ JSON gốc và báo cáo ở workspace. Gắn `bankVersion` ổn định cho mỗi bản phát hành dữ liệu và liên kết với SHA-256 của nguồn cùng manifest tài nguyên. Khi nội dung, đáp án hoặc ánh xạ ảnh thay đổi, phát hành phiên bản mới. Trình đọc đường dẫn ảnh dùng base URL của ứng dụng để tải trực tiếp từ route lồng sâu.

```ts
type QuestionId = number;
type OptionId = number;
type CategoryId = 1 | 2 | 3 | 4 | 5 | 6;
type EpochMs = number;
type IsoDate = string; // YYYY-MM-DD theo múi giờ quy tắc
type BankVersion = string;

interface QuestionOption {
  readonly id: OptionId;
  readonly text: string;
}

interface Question {
  readonly id: QuestionId;
  readonly categoryId: CategoryId;
  readonly question: string;
  readonly options: readonly QuestionOption[];
  readonly correctAnswerIds: readonly OptionId[];
  readonly isCritical: boolean;
  readonly images: readonly string[];
  readonly sourcePages: readonly number[];
}

interface Category {
  readonly id: CategoryId;
  readonly startId: QuestionId;
  readonly endId: QuestionId;
  readonly count: number;
  readonly name: string;
}

interface CriticalQuestionList {
  readonly count: number;
  readonly questionIds: readonly QuestionId[];
  readonly source: {
    readonly document: string;
    readonly date: IsoDate;
    readonly appendix: string;
    readonly url: string;
  };
}
```

## Cấu hình và phiên thi

Giai đoạn 6 giữ phong bì v1 và bổ sung trường tùy chọn cho phiên/kết quả hiện có. Đề luyện dùng `null` cho thời lượng và deadline khi không giới hạn. `submitRequestedAt` cố định thời điểm nộp và khóa đáp án trong lúc chờ ghi kết quả. Các mô hình chi tiết xem [Storage Schema](STORAGE_SCHEMA.md) và [Kết quả thi](EXAM_RESULTS.md).

Cấu hình sát hạch là danh mục tĩnh độc lập với tùy chọn của người dùng. Phiên mang bản sao quy tắc đủ để chấm và giải thích lịch sử. Cấu hình đang chờ có thể ghi nhận thông số đã biết và lý do thiếu dữ liệu.

```ts
interface ExamParameters {
  bankVersion: BankVersion;
  questionCount: number;
  durationSeconds: number;
}

interface RandomExamConfig extends ExamParameters {
  mode: 'random';
  criticalCount: number;
}

type CriticalPolicy =
  | { kind: 'none' }
  | { kind: 'fail_on_wrong'; count: number;
      unanswered: 'needs_verification' | 'fail' | 'score_only' };

interface OfficialRuleMetadata {
  mode: 'official';
  ruleId: string;
  effectiveFrom: IsoDate;
  effectiveUntilExclusive: IsoDate | null;
  timeZone: 'Asia/Ho_Chi_Minh';
  sourceUrls: readonly string[];
  verifiedOn: IsoDate;
  questionCount: number;
  durationSeconds: number;
  minCorrect: number;
  criticalPolicy: CriticalPolicy;
}

interface ExamQuota {
  categoryId: CategoryId;
  count: number;
}

type OfficialExamConfig = OfficialRuleMetadata & (
  | { status: 'verified'; bankVersion: BankVersion;
      categoryQuotas: readonly ExamQuota[] }
  | { status: 'pending'; bankVersion: BankVersion | null;
      categoryQuotas: readonly ExamQuota[] | null; pendingReasons: readonly string[] }
);

type ExamConfig = RandomExamConfig | OfficialExamConfig;
type RunnableExamConfig = RandomExamConfig | Extract<OfficialExamConfig, { status: 'verified' }>;

interface ExamAnswer {
  questionId: QuestionId;
  optionId: OptionId;
  answeredAt: EpochMs;
}

interface ExamSession {
  id: string;
  config: RunnableExamConfig;
  replayOfExamId: string | null;
  questionIds: QuestionId[];
  criticalQuestionIds: QuestionId[];
  answersByQuestionId: Partial<Record<QuestionId, ExamAnswer>>;
  reviewQuestionIds: QuestionId[];
  currentIndex: number;
  startedAt: EpochMs;
  expiresAt: EpochMs;
}

type AnswerOutcome = 'correct' | 'wrong' | 'unanswered';
type ExamVerdict = 'practice' | 'passed' | 'failed' | 'needs_verification';

interface ExamResultItem {
  questionId: QuestionId;
  selectedOptionId: OptionId | null;
  correctAnswerIds: OptionId[];
  outcome: AnswerOutcome;
  isBankCritical: boolean;
  isCriticalForExam: boolean;
}

interface ExamResult {
  examId: string;
  config: RunnableExamConfig;
  replayOfExamId: string | null;
  startedAt: EpochMs;
  submittedAt: EpochMs;
  elapsedMs: number;
  submissionReason: 'manual' | 'timeout';
  items: ExamResultItem[];
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  verdict: ExamVerdict;
}

interface ExamHistory {
  resultsById: Partial<Record<string, ExamResult>>;
}
```

`examId = session.id`. `items` giữ thứ tự đề và khóa đáp án đã dùng khi chấm. `criticalQuestionIds` chỉ chứa các ID có hiệu lực theo quy tắc của đề sát hạch. Với đề ngẫu nhiên, phân bổ dựa trên `criticalCount` và kết quả vẫn phân loại câu sai theo `isBankCritical`. Số tổng phải khớp `items`. Tỷ lệ chính xác, danh sách câu điểm liệt sai và lịch sử đã lọc là dữ liệu dẫn xuất.

## Tiến độ, đánh dấu và tùy chọn

```ts
interface QuestionProgress {
  questionId: QuestionId;
  correctCount: number;
  wrongCount: number;
  correctStreak: number;
  lastOutcome: 'correct' | 'wrong';
  lastAnsweredAt: EpochMs;
  lastWrongAt: EpochMs | null;
}

type PracticeScope =
  | { kind: 'all' }
  | { kind: 'category'; categoryId: CategoryId }
  | { kind: 'critical' | 'wrong' | 'bookmarks' };

interface PracticeSession {
  id: string;
  scope: PracticeScope;
  questionIds: QuestionId[];
  currentIndex: number;
  gradedAnswersByQuestionId: Partial<Record<QuestionId, ExamAnswer>>;
  revealedQuestionIds: QuestionId[];
}

interface UserProgress {
  byQuestionId: Partial<Record<QuestionId, QuestionProgress>>;
  practiceSession: PracticeSession | null;
}

interface Bookmark {
  questionId: QuestionId;
  createdAt: EpochMs;
}

interface AppSettings {
  theme: 'light' | 'dark';
  randomExam: { questionCount: number; durationSeconds: number; criticalCount: number };
  practiceAnswerReveal: 'immediate' | 'on_request';
}

interface LearningStateV1 {
  bankVersion: BankVersion;
  settings: AppSettings;
  progress: UserProgress;
  bookmarksByQuestionId: Partial<Record<QuestionId, Bookmark>>;
  activeExam: ExamSession | null;
  examHistory: ExamHistory;
}

interface StorageEnvelopeV1 {
  schemaVersion: 1;
  revision: number;
  updatedAt: EpochMs;
  data: LearningStateV1;
}

interface LearningExportV1 {
  format: 'thib-learning';
  exportedAt: EpochMs;
  state: StorageEnvelopeV1;
}
```

Trong JSON, khóa của `Record<number, T>` được lưu dưới dạng chuỗi số thập phân. Bộ đọc xác thực khóa trùng `questionId` và thuộc ngân hàng tương ứng. Tất cả thời điểm dùng epoch mili giây, thời lượng trong cấu hình dùng giây, và chỉ số câu hiện tại bắt đầu từ 0.

## Hợp đồng LocalStorage

- Khóa cố định `thib.learning`. Phiên bản schema độc lập với phiên bản ngân hàng và `ruleId`. Bản v1 dùng một phong bì cho các thay đổi phải ghi cùng nhau. Chỉ serialize cấu trúc trên. Kho câu hỏi, ảnh, bộ quy tắc phát hành và chỉ số dẫn xuất nằm ngoài bản lưu.
- Luồng đọc parse JSON thành `unknown`, nhận dạng phiên bản, nâng cấp, xác thực hình dạng và tham chiếu rồi hydrate Zustand. Bản không đọc được giữ nguyên trong luồng ghi thường. Xác nhận Replace kiểm tra bản thô vẫn khớp nếu cần khôi phục trên bản lưu lỗi.
- Luồng ghi: đọc revision mới nhất trong khóa ghi, kiểm tra điều kiện, ghi `setItem` một lần và công bố snapshot mới. Lỗi ghi giữ snapshot đã cam kết và cho thử lại. Xóa lịch sử hoặc export giúp giải phóng dung lượng theo quyết định của người dùng.
- Import thay thế nguyên khối sau xác thực và xác nhận. Đối chiếu từng dòng kết quả với cấu hình đã lưu, kiểm tra cấu hình phiên thi đang mở với danh mục hỗ trợ. `revision` sau import lấy từ bản cục bộ cộng 1 và `generation` đổi. Phiên thi đã quá hạn tự chốt sau khi ghi. Tệp import tối đa 16 MiB và dung lượng ghi thực tế phụ thuộc trình duyệt.
- Khi đổi ngân hàng, chỉ chuyển tiến độ bằng ánh xạ phiên bản đã xác minh. Lịch sử giữ số điểm và từng ID đã chọn. Mở nội dung chi tiết hoặc làm lại cần ngân hàng tương thích. Khi thiếu ngân hàng cũ, vẫn hiển thị điểm và ngày từ snapshot.

