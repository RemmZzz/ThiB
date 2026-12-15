import { useEffect, useRef, useState } from 'react';
import { AppLink, useLocation } from '@/app/navigation';
import {
  AnswerOption,
  ExamResultCard,
  QuestionFacts,
  QuestionFigures,
} from '@/components/questions/QuestionComponents';
import {
  Badge,
  Card,
  EmptyState,
  Pagination,
  ProgressBar,
  Select,
} from '@/components/ui/Primitives';
import { getOfficialExamConfiguration } from '@/config/exams';
import { examStatistics } from '@/engines/examEngine';
import { useBank } from '@/features/bank/bankContext';
import { PracticeStartButton } from '@/features/practice/PracticeStartButton';
import { asPercent } from '@/features/practice/practiceRoutes';
import type { ExamResult } from '@/schemas/learning';
import { useBookmarkStore } from '@/stores/learningStore';
import { ExamStartButton, examLabel } from './ExamControls';
import { examNow } from './examClock';

const outcomes = { correct: 'Đúng', wrong: 'Sai', unanswered: 'Bỏ trống' };
const pageSize = 5;

export function ExamResultView({ result }: { result: ExamResult }) {
  const bank = useBank();
  const { params } = useLocation();
  const review = params.get('review') === '1';
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!review) return;
    const frame = requestAnimationFrame(() => heading.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [review]);
  const { bookmarks, toggleBookmark } = useBookmarkStore();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const summary = examStatistics(result);
  const sameBank = result.config.bankVersion === bank.version;
  const official = result.config.mode === 'official' ? result.config : null;
  const activeRule = official && getOfficialExamConfiguration(bank.version, examNow());
  const canReplay = sameBank && (!official || activeRule?.ruleId === official.ruleId);
  const seconds = Math.floor(result.elapsedMs / 1000);
  const critical = (item: ExamResult['items'][number]) =>
    official ? item.isCriticalForExam : item.isBankCritical;
  const items = result.items
    .map((item, index) => ({ item, position: index + 1 }))
    .filter(
      ({ item }) =>
        filter === 'all' ||
        filter === item.outcome ||
        (critical(item) &&
          (filter === 'critical' || (filter === 'critical-missed' && item.outcome !== 'correct'))),
    );
  const reasons = official && [
    ...(result.correctCount < official.minCorrect
      ? ['Điểm thấp hơn ngưỡng ' + official.minCorrect + '.']
      : []),
    ...(summary.criticalWrong ? ['Đã chọn sai câu điểm liệt.'] : []),
    ...(result.verdict === 'failed' &&
    summary.criticalUnanswered &&
    official.criticalPolicy.kind === 'fail_on_wrong' &&
    official.criticalPolicy.unanswered === 'fail'
      ? ['Đã bỏ trống câu điểm liệt.']
      : []),
    ...(result.verdict === 'needs_verification'
      ? ['Chưa xác minh cách kết luận khi bỏ trống câu điểm liệt và đủ điểm.']
      : []),
  ];

  return (
    <div className="stack">
      <p>
        {examLabel(result.config.mode)} ·{' '}
        {result.submissionReason === 'timeout' ? 'Tự động nộp khi hết giờ' : 'Chủ động nộp bài'}
      </p>
      <ExamResultCard
        correct={result.correctCount}
        wrong={result.wrongCount}
        unanswered={result.unansweredCount}
        verdict={result.verdict}
      />
      <Card className="stack">
        <h2>Điểm và cấu hình</h2>
        <p>
          Độ chính xác toàn đề {asPercent(summary.accuracy)} · Hoàn thành{' '}
          {asPercent(summary.completion)}
        </p>
        <ProgressBar
          label="Tỷ lệ đúng trên toàn đề"
          value={result.correctCount}
          max={summary.total}
        />
        <p>
          {seconds >= 60 ? Math.floor(seconds / 60) + ' phút ' : ''}
          {seconds % 60} giây làm bài ·
          {result.config.durationSeconds === null
            ? ' Không giới hạn'
            : ' Giới hạn ' + result.config.durationSeconds / 60 + ' phút'}
        </p>
        <p>
          Điểm liệt · {summary.criticalCorrect} đúng · {summary.criticalWrong} sai ·{' '}
          {summary.criticalUnanswered} bỏ trống
        </p>
        {official && (
          <p>
            Quy tắc {official.ruleId} · Ngưỡng {official.minCorrect} điểm
          </p>
        )}
        {reasons && reasons.length > 0 && (
          <ul>
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
        <details>
          <summary>Phiên bản ngân hàng</summary>
          <p>{result.config.bankVersion}</p>
        </details>
        {!sameBank && (
          <p className="feedback warn">
            Phiên bản ngân hàng của bài cũ khác bản đang mở. Điểm và chi tiết phương án đã lưu vẫn
            được giữ.
          </p>
        )}
        {official && !canReplay && (
          <p className="feedback warn">
            Cấu hình sát hạch của bài cũ hiện không khả dụng để làm lại.
          </p>
        )}
        <div className="row">
          {sameBank && (
            <a className="button secondary" href="#answer-review">
              Xem lại đáp án
            </a>
          )}
          <PracticeStartButton
            request={{ examId: result.examId, retry: 'wrong' }}
            label="Ôn lại câu sai"
            disabled={!sameBank || !result.wrongCount}
          />
          <PracticeStartButton
            request={{ examId: result.examId, retry: 'unanswered' }}
            label="Ôn câu bỏ trống"
            disabled={!sameBank || !result.unansweredCount}
          />
          <ExamStartButton
            config={canReplay ? result.config : undefined}
            replayId={result.examId}
            label="Làm lại đề"
          />
          <AppLink className="button secondary" to={official ? '/exam/official' : '/exam/random'}>
            Tạo đề mới
          </AppLink>
          <AppLink className="button secondary" to="/">
            Về trang chủ
          </AppLink>
        </div>
      </Card>
      <section className="stack" id="answer-review">
        <h2 ref={heading} tabIndex={-1}>
          Xem lại đáp án
        </h2>
        <Card>
          <Select
            label="Lọc câu trong bài"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            <option value="correct">Câu đúng</option>
            <option value="wrong">Câu sai</option>
            <option value="unanswered">Câu bỏ trống</option>
            <option value="critical">Câu điểm liệt</option>
            <option value="critical-missed">Điểm liệt sai hoặc bỏ trống</option>
          </Select>
        </Card>
        <p className="muted" role="status">
          {items.length} câu
        </p>
        {!items.length && <EmptyState title="Chưa có câu trong nhóm này" />}
        {items.slice((page - 1) * pageSize, page * pageSize).map(({ item, position }) => {
          const question = sameBank ? bank.questions.getById(item.questionId) : undefined;
          return (
            <article className="card question-card" key={item.questionId}>
              {question && (
                <QuestionFacts
                  question={question}
                  categoryName={bank.categories.getById(question.categoryId)?.name}
                  bookmarked={!!bookmarks[question.id]}
                  onBookmark={() => void toggleBookmark(question.id)}
                />
              )}
              <div className="row">
                <small>
                  Câu {position} trong đề · ID {item.questionId}
                </small>
                <Badge
                  variant={
                    item.outcome === 'correct' ? 'good' : item.outcome === 'wrong' ? 'bad' : 'warn'
                  }
                >
                  {outcomes[item.outcome]}
                </Badge>
                {critical(item) && <Badge variant="warn">Điểm liệt trong bộ câu</Badge>}
              </div>
              {question && (
                <>
                  <h3>{question.question}</h3>
                  <QuestionFigures
                    questionId={question.id}
                    images={bank.questions.imageSources(question)}
                  />
                  <div className="options">
                    {question.options.map((option) => (
                      <AnswerOption
                        key={option.id}
                        option={option}
                        state={
                          item.correctAnswerIds.includes(option.id)
                            ? 'correct'
                            : option.id === item.selectedOptionId
                              ? 'incorrect'
                              : 'default'
                        }
                      />
                    ))}
                  </div>
                </>
              )}
              <p className="small">
                Bạn chọn {item.selectedOptionId ?? '—'} · Đáp án đã lưu{' '}
                {item.correctAnswerIds.join(', ')}
              </p>
            </article>
          );
        })}
        <Pagination
          page={page}
          totalPages={Math.ceil(items.length / pageSize)}
          onChange={setPage}
        />
      </section>
    </div>
  );
}
