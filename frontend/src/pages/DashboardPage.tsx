import { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  ClipboardCheck,
  Grid2X2,
  List,
  Pencil,
  Route,
  Shield,
  SlidersHorizontal,
  TriangleAlert,
  CircleX,
} from 'lucide-react';
import { AppLink } from '@/app/navigation';
import { ProgressBar, Card } from '@/components/ui/Primitives';
import { StatisticsCard } from '@/components/ui/StatisticsCard';
import { summarizeProgress } from '@/engines/progressSummary';
import { summarizePractice } from '@/engines/practiceEngine';
import { useBank } from '@/features/bank/bankContext';
import { ActiveExamNotice } from '@/features/exams/ExamControls';
import { examAccuracy } from '@/engines/examEngine';
import { learningRecommendations } from '@/engines/learningAnalytics';
import { LearningRecommendations } from '@/features/practice/LearningRecommendations';
import { asPercent, practiceSessionHref, scopeLabel } from '@/features/practice/practiceRoutes';
import { DashboardLayout } from '@/layouts/Shell';
import {
  useBookmarkStore,
  useHistoryStore,
  useLastPracticeStore,
  useLearningStore,
  usePracticeStore,
  useProgressStore,
} from '@/stores/learningStore';

const chapterShort = [
  'Quy tắc giao thông',
  'Văn hóa giao thông',
  'Kỹ thuật lái xe',
  'Cấu tạo và sửa chữa',
  'Báo hiệu đường bộ',
  'Sa hình và tình huống',
];
const chapterIcons = [Route, Shield, Pencil, SlidersHorizontal, TriangleAlert, Grid2X2];

export default function DashboardPage() {
  const bank = useBank();
  const progress = useProgressStore();
  const history = useHistoryStore();
  const state = useLearningStore((s) => s.data);
  const { bookmarks } = useBookmarkStore();
  const session = usePracticeStore();
  const last = useLastPracticeStore();
  const active = session?.completedAt === null ? session : null;
  const recent = active ? last : (session ?? last);
  const categories = bank.categories.getAll();
  const total = bank.questions.getAll().length;
  const summary = useMemo(
    () => summarizeProgress(progress, categories, bank.critical.questionIds),
    [progress, categories, bank.critical.questionIds],
  );
  const recommendations = useMemo(
    () => learningRecommendations(bank, state).slice(0, 2),
    [bank, state],
  );
  const percent = Math.round((summary.studied * 100) / total);
  const results = useMemo(
    () => Object.values(history).sort((a, b) => b.submittedAt - a.submittedAt),
    [history],
  );
  const latest = results[0];
  const goals = [
    {
      to: '/practice?scope=critical',
      label: 'Ôn câu điểm liệt',
      value: `${summary.criticalStudied}/${bank.critical.count} đã học`,
      Icon: TriangleAlert,
    },
    { to: '/practice?scope=wrong', label: 'Ôn câu sai', value: summary.everWrong, Icon: CircleX },
    {
      to: '/practice?scope=bookmarks',
      label: 'Ôn câu đã đánh dấu',
      value: Object.keys(bookmarks).length,
      Icon: Bookmark,
    },
  ];

  return (
    <DashboardLayout>
      <section className="hero">
        <div className="hero-text">
          <h1>Ôn lý thuyết lái xe hạng B</h1>
          <p>
            Ôn theo {categories.length} chương, luyện câu điểm liệt và thi thử với bộ {total} câu
            hỏi năm 2025.
          </p>
          <div className="row">
            <AppLink
              className="button primary"
              to={active ? practiceSessionHref(active.id) : '/practice'}
            >
              <ArrowRight aria-hidden="true" />
              {active ? 'Tiếp tục phiên ôn' : 'Ôn toàn bộ'}
            </AppLink>
            <AppLink className="button secondary" to="/practice?view=chapters">
              <ArrowRight aria-hidden="true" />
              Ôn theo chương
            </AppLink>
            <AppLink className="button secondary" to="/exam/random?default=1">
              Thi ngẫu nhiên 50 câu
            </AppLink>
            <AppLink className="button secondary" to="/exam/official">
              Thi thử hạng B
            </AppLink>
            {active && (
              <AppLink className="button secondary" to="/practice">
                Ôn toàn bộ
              </AppLink>
            )}
          </div>
        </div>
        <div
          className="dial"
          style={{ background: `conic-gradient(#85b7ff ${percent}%, #456094 0)` }}
        >
          <strong>{percent}%</strong>
          <small>Đã ôn</small>
        </div>
      </section>
      <div className="tiles" aria-label="Tiến độ học tập">
        <StatisticsCard label="Tổng số câu hỏi" value={total} icon={<BookOpen />} />
        <StatisticsCard label="Câu đã ôn" value={summary.studied} icon={<Pencil />} />
        <StatisticsCard label="Câu chưa ôn" value={total - summary.studied} icon={<List />} />
        <StatisticsCard
          label="Câu từng trả lời đúng"
          value={summary.everCorrect}
          icon={<Check />}
        />
        <StatisticsCard label="Bài thi đã nộp" value={results.length} icon={<ClipboardCheck />} />
        <StatisticsCard label="Câu đã nắm vững" value={summary.masteredCount} />
        <StatisticsCard label="Câu cần ôn lại" value={summary.reviewCount} />
        <StatisticsCard label="Câu đã đánh dấu" value={Object.keys(bookmarks).length} />
        <StatisticsCard
          label="Chính xác theo lượt"
          value={summary.attempts ? asPercent(summary.accuracy) : 'Chưa có dữ liệu'}
        />
        <StatisticsCard
          label="Điểm liệt đã nắm vững"
          value={summary.mastered + '/' + bank.critical.count}
        />
      </div>
      <div className="dashboard-grid">
        <Card>
          <div className="section-title">
            <h2>Tiến độ theo chương</h2>
            <AppLink to="/statistics">Xem thống kê chi tiết</AppLink>
          </div>
          <div className="chapters">
            {summary.chapters.map(({ category, studied, attempts, accuracy }, i) => {
              const Icon = chapterIcons[i];
              return (
                <AppLink key={category.id} className="chapter" to={`/practice/${category.id}`}>
                  <div className="row">
                    <span className="chapter-icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <span className="chapter-text">{chapterShort[i]}</span>
                  </div>
                  <ProgressBar label={category.name} value={studied} max={category.count} />
                  <small>
                    {studied} / {category.count} câu ·{' '}
                    {attempts ? asPercent(accuracy) + ' chính xác' : 'Chưa có lượt trả lời'}
                  </small>
                </AppLink>
              );
            })}
          </div>
        </Card>
        <div className="stack">
          <ActiveExamNotice />
          <Card>
            <div className="section-title">
              <h2>Ôn theo mục tiêu</h2>
            </div>
            {goals.map(({ to, label, value, Icon }) => (
              <AppLink key={to} to={to} className="jump">
                <Icon aria-hidden="true" />
                <span>{label}</span>
                <span className="end">{value}</span>
                <ChevronRight aria-hidden="true" />
              </AppLink>
            ))}
          </Card>
          {(active || recent) && (
            <Card className="stack">
              <h2>{active ? 'Phiên đang học dở' : 'Phiên ôn gần nhất'}</h2>
              {active && (
                <p>
                  {scopeLabel(active.scope, bank.categories)} · {summarizePractice(active).answered}
                  /{active.questionIds.length} đã xác nhận
                </p>
              )}
              {active && (
                <AppLink to={practiceSessionHref(active.id)}>
                  Tiếp tục từ câu {active.currentIndex + 1}
                </AppLink>
              )}
              {recent && (
                <AppLink to={practiceSessionHref(recent.id)}>
                  Xem tổng kết phiên gần nhất · {summarizePractice(recent).answered}/
                  {recent.questionIds.length} câu
                </AppLink>
              )}
            </Card>
          )}
          <Card className="stack">
            <div className="row spread">
              <h2>Kết quả thi gần nhất</h2>
              <AppLink to="/history">Xem lịch sử</AppLink>
            </div>
            {latest ? (
              <AppLink className="jump" to={`/exam/result/${latest.examId}`}>
                <ChartNoAxesCombined aria-hidden="true" />
                {latest.correctCount}/{latest.items.length} điểm
                <ChevronRight aria-hidden="true" />
              </AppLink>
            ) : (
              <p className="muted">Kết quả sẽ xuất hiện sau khi bạn nộp bài thi đầu tiên.</p>
            )}
            {results.length > 1 && (
              <p className="muted">
                Hai bài gần nhất theo thứ tự làm bài · {asPercent(examAccuracy(results[1]))} →{' '}
                {asPercent(examAccuracy(results[0]))}
              </p>
            )}
          </Card>
          <LearningRecommendations items={recommendations} />
        </div>
      </div>
    </DashboardLayout>
  );
}
