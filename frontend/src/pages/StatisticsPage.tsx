import { useMemo, useState } from 'react';
import { AppLink } from '@/app/navigation';
import { PageHeading } from '@/components/ui/PageHeading';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Pagination,
  ProgressBar,
  Select,
} from '@/components/ui/Primitives';
import { StatisticsCard } from '@/components/ui/StatisticsCard';
import { formatDuration, historyPage, passRate, summarizeExams } from '@/engines/examHistory';
import { activitySummary } from '@/engines/learningActivity';
import { learningAnalytics, learningRecommendations } from '@/engines/learningAnalytics';
import { useBank } from '@/features/bank/bankContext';
import { ExamTrends } from '@/features/exams/ExamTrends';
import { LearningRecommendations } from '@/features/practice/LearningRecommendations';
import { asPercent, formatDateTime, practiceHref } from '@/features/practice/practiceRoutes';
import { useHistoryStore, useLearningStore } from '@/stores/learningStore';
import type { LearningState } from '@/schemas/learning';

const ratio = (value: number | null) =>
  value === null ? 'Chưa có dữ liệu' : asPercent(value, true);

function DailyActivity({ activity }: { activity: LearningState['activity'] }) {
  const [page, setPage] = useState(0);
  const { dates, streak, latest } = activitySummary(activity);
  const visible = historyPage(dates, page, 10);
  return (
    <Card className="stack">
      <h2>Hoạt động học tập theo ngày</h2>
      {activity && latest ? (
        <>
          <p>
            Thu thập từ {formatDateTime(activity.startedAt)}. Ngày hoạt động gần nhất {latest}.
            Chuỗi hiện tại {streak} ngày.
          </p>
          <div className="stack">
            {visible.items.map((date) => {
              const day = activity.days[date];
              return (
                <p className="stat-row" key={date}>
                  <time dateTime={date}>{date.split('-').reverse().join('/')}</time> ·{' '}
                  {day.practiceAttempts} lượt ôn · {day.examAttempts} lượt trả lời trong đề ·{' '}
                  {day.correctAttempts} đúng · {day.incorrectAttempts} sai · {day.completedExams}{' '}
                  bài đã nộp
                </p>
              );
            })}
            <Pagination
              page={visible.index + 1}
              totalPages={visible.count}
              onChange={(next) => setPage(next - 1)}
            />
          </div>
        </>
      ) : (
        <p className="muted">
          Bắt đầu ghi theo ngày từ lượt ôn xác nhận hoặc bài thi đã nộp tiếp theo.
        </p>
      )}
      <p className="small muted">
        Các lượt học trước khi bắt đầu thu thập nằm trong tiến độ tích lũy. Xóa lịch sử thi vẫn giữ
        hoạt động theo ngày.
      </p>
    </Card>
  );
}

export function StatisticsPage() {
  const bank = useBank();
  const data = useLearningStore((s) => s.data);
  const readError = useLearningStore((s) => s.readError);
  const history = useHistoryStore();
  const [rule, setRule] = useState('');
  const analytics = useMemo(
    () => learningAnalytics(bank, data.progress.byQuestionId),
    [bank, data.progress.byQuestionId],
  );
  const { overall, critical, chapters, priority, needsAttention } = analytics;
  const recommendations = useMemo(
    () => learningRecommendations(bank, data, analytics),
    [bank, data, analytics],
  );
  const results = useMemo(() => Object.values(history), [history]);
  const exams = useMemo(() => summarizeExams(results), [results]);
  const official = exams.officialByRule.get(rule) ?? exams.official;

  return (
    <>
      <PageHeading title="Thống kê">Theo dõi tiến độ tích lũy và kết quả thi đang lưu.</PageHeading>
      {readError ? (
        <ErrorState
          title="Không tải được thống kê"
          detail={readError}
          onRetry={() => useLearningStore.getState().hydrate(bank.version, bank.questions)}
        />
      ) : (
        <div className="stack">
          <h2>Tổng quan học tập</h2>
          <div className="fields phase-metrics">
            <StatisticsCard label="Trong ngân hàng" value={overall.total} />
            <StatisticsCard label="Đã học" value={overall.studied} />
            <StatisticsCard label="Chưa học" value={overall.unstudied} />
            <StatisticsCard label="Đã nắm vững" value={overall.masteredCount} />
            <StatisticsCard label="Đang học" value={overall.learning} />
            <StatisticsCard label="Cần ôn lại" value={overall.reviewCount} />
            <StatisticsCard label="Lượt trả lời" value={overall.attempts} />
            <StatisticsCard label="Lượt đúng" value={overall.correct} />
            <StatisticsCard label="Lượt sai" value={overall.wrong} />
            <StatisticsCard
              label="Chính xác tích lũy"
              value={ratio(overall.attempts ? overall.accuracy : null)}
            />
            <StatisticsCard label="Hoàn thành ngân hàng" value={ratio(overall.coverage)} />
            <StatisticsCard label="Tỷ lệ nắm vững" value={ratio(overall.mastery)} />
          </div>
          <Card className="stack">
            <div className="row spread">
              <h2>Kết quả thi đã lưu</h2>
              <AppLink to="/history">Xem lịch sử</AppLink>
            </div>
            <div className="fields phase-metrics">
              <StatisticsCard label="Tổng số bài thi" value={exams.count} />
              <StatisticsCard label="Tổng số câu qua các đề" value={exams.total} />
              <StatisticsCard
                label="Câu đúng / sai / bỏ trống"
                value={exams.correct + ' / ' + exams.wrong + ' / ' + exams.unanswered}
              />
              <StatisticsCard label="Trung bình tỷ lệ theo đề" value={ratio(exams.mean)} />
              <StatisticsCard label="Tỷ lệ đúng gộp theo câu" value={ratio(exams.pooled)} />
              <StatisticsCard label="Cao nhất" value={ratio(exams.high)} />
              <StatisticsCard label="Thấp nhất" value={ratio(exams.low)} />
              <StatisticsCard
                label="Thời gian làm bài trung bình"
                value={
                  exams.averageMs === null ? 'Chưa có dữ liệu' : formatDuration(exams.averageMs)
                }
              />
              <StatisticsCard label="Nộp thủ công" value={exams.manual} />
              <StatisticsCard label="Tự nộp" value={exams.timeout} />
            </div>
            <h3>Mô phỏng sát hạch</h3>
            <Select
              label="Phiên bản cấu hình sát hạch"
              value={exams.officialByRule.has(rule) ? rule : ''}
              onChange={(event) => setRule(event.target.value)}
            >
              <option value="">Tất cả phiên bản</option>
              {[...exams.officialByRule.keys()].map((id) => (
                <option key={id}>{id}</option>
              ))}
            </Select>
            <p>
              {official.total} bài · {official.passed} đạt · {official.failed} không đạt ·{' '}
              {official.unknown} chưa xác định
            </p>
            <p>Tỷ lệ đạt trong số bài có kết luận xác định · {ratio(passRate(official))}</p>
          </Card>
          <ExamTrends results={results} />
          <Card className="stack">
            <h2>Tiến độ theo chương</h2>
            <p className="muted">
              Đánh giá dùng ngưỡng học tập của ThiB.{' '}
              {priority.length > 0 &&
                'Ưu tiên ' + priority.map((chapter) => chapter.category.name).join(', ') + '.'}
            </p>
            {chapters.map((chapter) => (
              <section className="stack stat-row" key={chapter.category.id}>
                <div className="row spread">
                  <h3>{chapter.category.name}</h3>
                  <Badge
                    variant={
                      chapter.assessment.status === 'good'
                        ? 'good'
                        : chapter.assessment.status === 'improve'
                          ? 'warn'
                          : ''
                    }
                  >
                    {chapter.assessment.label}
                  </Badge>
                </div>
                <p>
                  {chapter.studied}/{chapter.total} đã học · {chapter.unstudied} chưa học ·{' '}
                  {chapter.masteredCount} nắm vững · {chapter.reviewCount} cần ôn lại
                </p>
                <ProgressBar
                  label={chapter.category.name}
                  value={chapter.studied}
                  max={chapter.total}
                />
                <p>
                  {chapter.attempts} lượt · Chính xác{' '}
                  {ratio(chapter.attempts ? chapter.accuracy : null)} · Hoàn thành{' '}
                  {ratio(chapter.coverage)} · Nắm vững {ratio(chapter.mastery)}
                </p>
                <p className="small muted">{chapter.assessment.reason}</p>
                <div>
                  <AppLink
                    className="button secondary"
                    to={practiceHref({ kind: 'category', categoryId: chapter.category.id })}
                  >
                    Ôn tập chương này
                  </AppLink>
                </div>
              </section>
            ))}
          </Card>
          <Card className="stack">
            <h2>Câu điểm liệt</h2>
            <ProgressBar label="Điểm liệt đã học" value={critical.studied} max={critical.total} />
            <p>
              {critical.studied}/{critical.total} đã học · {critical.unstudied} chưa học ·{' '}
              {critical.masteredCount} nắm vững · {critical.reviewCount} cần ôn lại
            </p>
            <p>
              Chính xác {ratio(critical.attempts ? critical.accuracy : null)} · {critical.everWrong}{' '}
              câu từng sai · {critical.wrong} lượt sai
            </p>
            <div className="row">
              <AppLink className="button secondary" to="/practice?scope=critical">
                Ôn toàn bộ câu điểm liệt
              </AppLink>
              {critical.unstudied > 0 && (
                <AppLink
                  className="button secondary"
                  to="/practice?scope=critical&learning=unstudied"
                >
                  Ôn câu điểm liệt chưa học
                </AppLink>
              )}
              {critical.reviewCount > 0 && (
                <AppLink
                  className="button secondary"
                  to="/practice?scope=critical&learning=review-needed"
                >
                  Ôn câu điểm liệt cần cải thiện
                </AppLink>
              )}
            </div>
          </Card>
          <Card className="stack">
            <h2>Câu hỏi cần cải thiện</h2>
            {!needsAttention.length ? (
              <EmptyState
                title="Chưa có câu cần ôn lại"
                detail="Câu có kết quả gần nhất là sai sẽ xuất hiện ở đây."
              />
            ) : (
              <>
                <p>
                  {needsAttention.length} câu có kết quả gần nhất là sai. Ưu tiên câu điểm liệt và
                  câu sai nhiều lần.
                </p>
                <ul>
                  {needsAttention.slice(0, 5).map((entry) => (
                    <li key={entry.questionId}>
                      <AppLink
                        to={practiceHref({ kind: 'question', questionId: entry.questionId })}
                      >
                        Ôn câu {entry.questionId}
                      </AppLink>{' '}
                      · {entry.wrongCount} lượt sai
                    </li>
                  ))}
                </ul>
                <AppLink to="/practice?scope=review-needed">Ôn tất cả câu cần cải thiện</AppLink>
              </>
            )}
          </Card>
          <DailyActivity activity={data.activity} />
          <LearningRecommendations items={recommendations} />
        </div>
      )}
    </>
  );
}
