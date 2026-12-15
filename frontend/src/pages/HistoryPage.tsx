import { useMemo, useRef, useState } from 'react';
import { AppLink } from '@/app/navigation';
import { PageHeading } from '@/components/ui/PageHeading';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
} from '@/components/ui/Primitives';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { StatisticsCard } from '@/components/ui/StatisticsCard';
import { getOfficialExamConfiguration } from '@/config/exams';
import { examAccuracy } from '@/engines/examEngine';
import {
  defaultHistoryFilters,
  filterHistory,
  formatDuration,
  historyPage,
  historySorts,
  passRate,
  summarizeExams,
} from '@/engines/examHistory';
import type { HistoryFilters } from '@/engines/examHistory';
import { localDateKey } from '@/engines/learningActivity';
import { useBank } from '@/features/bank/bankContext';
import { ExamStartButton, examLabel, examResultHref } from '@/features/exams/ExamControls';
import { examNow } from '@/features/exams/examClock';
import { PracticeStartButton } from '@/features/practice/PracticeStartButton';
import { asPercent, formatDateTime } from '@/features/practice/practiceRoutes';
import { examSubmissionLabel, examVerdictLabel } from '@/services/dataManagement';
import { downloadText, historyCsv } from '@/services/learningBackup';
import { useHistoryStore, useLearningStore } from '@/stores/learningStore';

export function HistoryPage() {
  const bank = useBank();
  const history = useHistoryStore();
  const readError = useLearningStore((s) => s.readError);
  const remove = useLearningStore((s) => s.removeExamResult);
  const [target, setTarget] = useState<string | null>(null);
  const [filters, setFilters] = useState(defaultHistoryFilters);
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState('');
  const status = useRef<HTMLParagraphElement>(null);
  const results = useMemo(() => Object.values(history), [history]);
  const summary = useMemo(() => summarizeExams(results), [results]);
  const today = localDateKey(Date.now());
  const { filtered, invalid } = useMemo(
    () => filterHistory(results, filters, new Date(today + 'T12:00:00').getTime()),
    [filters, results, today],
  );
  const visible = historyPage(filtered, page, pageSize);
  const official = getOfficialExamConfiguration(bank.version, examNow());
  const selected = target && Object.hasOwn(history, target) ? history[target] : null;
  const change = (key: keyof HistoryFilters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(0);
  };
  const clear = () => {
    setFilters(defaultHistoryFilters);
    setPage(0);
  };
  const pass = passRate(summary.official);

  return (
    <>
      <PageHeading title="Lịch sử thi">Xem lại kết quả thi đã lưu trên thiết bị này.</PageHeading>
      {readError ? (
        <ErrorState
          title="Không tải được lịch sử"
          detail={readError}
          onRetry={() => useLearningStore.getState().hydrate(bank.version, bank.questions)}
        />
      ) : (
        <div className="stack">
          <div className="row">
            <AppLink className="button primary" to="/exam/random">
              Tạo đề thi mới
            </AppLink>
            {results.length > 0 && (
              <Button
                disabled={!filtered.length}
                onClick={() => {
                  try {
                    downloadText(
                      'thib-lich-su-' + today + '.csv',
                      historyCsv(filtered),
                      'text/csv;charset=utf-8',
                    );
                    setNotice('Đã yêu cầu tải CSV.');
                  } catch {
                    setNotice('Không thể tải CSV. Hãy thử lại.');
                  }
                }}
              >
                Xuất CSV theo bộ lọc
              </Button>
            )}
          </div>
          <div className="fields phase-metrics">
            <StatisticsCard label="Bài thi đã lưu" value={summary.count} />
            <StatisticsCard label="Đề luyện ngẫu nhiên" value={summary.random} />
            <StatisticsCard label="Đề mô phỏng sát hạch" value={summary.official.total} />
            <StatisticsCard
              label="Chính xác trung bình"
              value={summary.mean === null ? '—' : asPercent(summary.mean, true)}
            />
            <StatisticsCard
              label="Chính xác cao nhất"
              value={summary.high === null ? '—' : asPercent(summary.high, true)}
            />
            <StatisticsCard
              label="Tỷ lệ đạt trong số đề mô phỏng có kết luận"
              value={pass === null ? '—' : asPercent(pass, true)}
            />
          </div>
          <p className="muted">
            Mô phỏng sát hạch · {summary.official.passed} đạt · {summary.official.failed} không đạt
            · {summary.official.unknown} chưa xác định.
          </p>
          {results.length > 0 ? (
            <>
              <details className="card phase-details" open>
                <summary>Bộ lọc và sắp xếp</summary>
                <div className="stack phase-details-body">
                  <div className="fields">
                    <Select
                      label="Loại đề"
                      value={filters.mode}
                      onChange={(e) => change('mode', e.target.value)}
                    >
                      <option value="">Tất cả</option>
                      <option value="random">Luyện ngẫu nhiên</option>
                      <option value="official">Mô phỏng sát hạch</option>
                    </Select>
                    <Select
                      label="Kết quả"
                      value={filters.verdict}
                      onChange={(e) => change('verdict', e.target.value)}
                    >
                      <option value="">Tất cả</option>
                      {Object.entries(examVerdictLabel).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                    <Select
                      label="Thời gian hoàn thành"
                      value={filters.period}
                      onChange={(e) => change('period', e.target.value)}
                    >
                      <option value="">Tất cả thời gian</option>
                      <option value="today">Hôm nay</option>
                      <option value="week">7 ngày gần đây</option>
                      <option value="month">30 ngày gần đây</option>
                      <option value="current">Tháng này</option>
                      <option value="custom">Khoảng ngày tùy chỉnh</option>
                    </Select>
                    <Select
                      label="Sắp xếp"
                      value={filters.sort}
                      onChange={(e) => change('sort', e.target.value)}
                    >
                      {Object.entries(historySorts).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                    {filters.period === 'custom' && (
                      <>
                        <Input
                          label="Từ ngày"
                          type="date"
                          value={filters.from}
                          aria-invalid={invalid}
                          aria-describedby={invalid ? 'history-date-error' : undefined}
                          onChange={(e) => change('from', e.target.value)}
                        />
                        <Input
                          label="Đến ngày"
                          type="date"
                          value={filters.to}
                          aria-invalid={invalid}
                          aria-describedby={invalid ? 'history-date-error' : undefined}
                          onChange={(e) => change('to', e.target.value)}
                        />
                      </>
                    )}
                    <Select
                      label="Bài thi mỗi trang"
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPage(0);
                      }}
                    >
                      {[10, 20, 50].map((size) => (
                        <option key={size}>{size}</option>
                      ))}
                    </Select>
                  </div>
                  {invalid && (
                    <p role="alert" id="history-date-error" className="feedback bad">
                      Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.
                    </p>
                  )}
                  <div>
                    <Button onClick={clear}>Xóa bộ lọc</Button>
                  </div>
                </div>
              </details>
              <p role="status" ref={status} tabIndex={-1}>
                {filtered.length} bài thi phù hợp
              </p>
              {!invalid && !filtered.length && (
                <EmptyState
                  title="Không có bài phù hợp"
                  detail="Thử thay đổi bộ lọc hoặc khoảng ngày."
                  action={<Button onClick={clear}>Xóa bộ lọc</Button>}
                />
              )}
              {visible.items.map((result) => {
                const sameBank = result.config.bankVersion === bank.version;
                const replay =
                  sameBank &&
                  (result.config.mode === 'random' || official?.ruleId === result.config.ruleId);
                const href = examResultHref(result.examId);
                return (
                  <Card key={result.examId} className="stack history-record">
                    <div className="row spread">
                      <div>
                        <h2>{examLabel(result.config.mode)}</h2>
                        <time dateTime={new Date(result.submittedAt).toISOString()}>
                          {formatDateTime(result.submittedAt)}
                        </time>
                      </div>
                      <Badge
                        variant={
                          result.verdict === 'passed'
                            ? 'good'
                            : result.verdict === 'failed'
                              ? 'bad'
                              : result.verdict === 'needs_verification'
                                ? 'warn'
                                : ''
                        }
                      >
                        {examVerdictLabel[result.verdict]}
                      </Badge>
                    </div>
                    <dl className="history-facts">
                      <div>
                        <dt>Điểm</dt>
                        <dd>
                          {result.correctCount}/{result.items.length}
                        </dd>
                      </div>
                      <div>
                        <dt>Chính xác</dt>
                        <dd>{asPercent(examAccuracy(result), true)}</dd>
                      </div>
                      <div>
                        <dt>Đúng / Sai / Bỏ trống</dt>
                        <dd>
                          {result.correctCount} / {result.wrongCount} / {result.unansweredCount}
                        </dd>
                      </div>
                      <div>
                        <dt>Thời gian làm bài</dt>
                        <dd>{formatDuration(result.elapsedMs)}</dd>
                      </div>
                      <div>
                        <dt>Nộp bài</dt>
                        <dd>{examSubmissionLabel[result.submissionReason]}</dd>
                      </div>
                      {result.config.mode === 'official' && (
                        <div>
                          <dt>Quy tắc</dt>
                          <dd>{result.config.ruleId}</dd>
                        </div>
                      )}
                    </dl>
                    {!sameBank && <p className="muted">Bài dùng phiên bản ngân hàng cũ.</p>}
                    <div className="row">
                      <AppLink className="button secondary" to={href}>
                        Xem kết quả
                      </AppLink>
                      <AppLink className="button secondary" to={href + '?review=1'}>
                        Xem lại đáp án
                      </AppLink>
                      {replay && (
                        <ExamStartButton
                          config={result.config}
                          replayId={result.examId}
                          label="Làm lại đề"
                        />
                      )}
                      {sameBank && !!result.wrongCount && (
                        <PracticeStartButton
                          request={{ examId: result.examId, retry: 'wrong' }}
                          label="Ôn lại câu sai"
                        />
                      )}
                      {sameBank && !!result.unansweredCount && (
                        <PracticeStartButton
                          request={{ examId: result.examId, retry: 'unanswered' }}
                          label="Ôn câu bỏ trống"
                        />
                      )}
                      <Button onClick={() => setTarget(result.examId)}>Xóa kết quả</Button>
                    </div>
                  </Card>
                );
              })}
              <Pagination
                page={visible.index + 1}
                totalPages={visible.count}
                onChange={(next) => {
                  setPage(next - 1);
                  status.current?.focus();
                }}
              />
            </>
          ) : (
            <EmptyState
              title="Chưa có bài thi"
              detail="Kết quả sẽ xuất hiện sau khi bạn nộp bài thi đầu tiên."
            />
          )}
          {notice && <p role="status">{notice}</p>}
        </div>
      )}
      {selected && (
        <ConfirmDialog
          title="Xóa kết quả bài thi?"
          confirmLabel="Xóa kết quả"
          danger
          onClose={() => setTarget(null)}
          onConfirm={() => {
            void remove(selected.examId).then((ok) => {
              if (!ok) return;
              setPage(visible.index);
              setTarget(null);
              setNotice('Đã xóa kết quả bài thi.');
              status.current?.focus();
            });
          }}
        >
          <p>
            {examLabel(selected.config.mode)} hoàn thành lúc {formatDateTime(selected.submittedAt)},
            đạt {selected.correctCount}/{selected.items.length} điểm.
          </p>
          <p>
            Kết quả sẽ bị xóa khỏi lịch sử và chỉ có thể lấy lại từ bản sao lưu phù hợp. Tiến độ
            tích lũy và hoạt động theo ngày được giữ.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
