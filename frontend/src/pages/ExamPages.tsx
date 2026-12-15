import { useEffect, useState } from 'react';
import { AppLink, navigate, useLocation } from '@/app/navigation';
import { PageHeading } from '@/components/ui/PageHeading';
import { Badge, Card, EmptyState, Input, Select } from '@/components/ui/Primitives';
import { StatisticsCard } from '@/components/ui/StatisticsCard';
import {
  examDateInVietnam,
  getOfficialExamConfiguration,
  officialRules,
  randomDefaults,
} from '@/config/exams';
import { useBank } from '@/features/bank/bankContext';
import {
  ActiveExamNotice,
  ExamStartButton,
  examHref,
  examResultHref,
} from '@/features/exams/ExamControls';
import { ExamSessionView } from '@/features/exams/ExamSessionView';
import { ExamResultView } from '@/features/exams/ExamResultView';
import { examNow } from '@/features/exams/examClock';
import { ExamLayout } from '@/layouts/Shell';
import { randomExamConfigSchema } from '@/schemas/learning';
import { useExamStore, useLearningStore, useSettingsStore } from '@/stores/learningStore';
import { examResult } from '@/engines/examEngine';

const countOptions = [10, 20, 30, 50, 100];
const timeOptions = [15, 20, 30, 35, 45, 60];
const numeric = (value: string) => (value.trim() ? Number(value) : NaN);

export function RandomExamPage() {
  const { params } = useLocation();
  const { settings } = useSettingsStore();
  const defaults = params.get('default') === '1' ? randomDefaults : settings.randomExam;
  return (
    <RandomSetup key={params.get('default') === '1' ? 'default' : 'saved'} defaults={defaults} />
  );
}

function RandomSetup({ defaults }: { defaults: typeof randomDefaults & { untimed?: boolean } }) {
  const bank = useBank();
  const [count, setCount] = useState(
    countOptions.includes(defaults.questionCount) ? String(defaults.questionCount) : 'custom',
  );
  const [customCount, setCustomCount] = useState(String(defaults.questionCount));
  const [time, setTime] = useState(
    defaults.untimed
      ? 'none'
      : timeOptions.includes(defaults.durationSeconds / 60)
        ? String(defaults.durationSeconds / 60)
        : 'custom',
  );
  const [customTime, setCustomTime] = useState(String(defaults.durationSeconds / 60));
  const [critical, setCritical] = useState(String(defaults.criticalCount));
  const questionCount = numeric(count === 'custom' ? customCount : count);
  const durationSeconds =
    time === 'none' ? null : numeric(time === 'custom' ? customTime : time) * 60;
  const criticalCount = numeric(critical);
  const total = bank.questions.getAll().length;
  const minCritical = Math.max(0, questionCount - (total - bank.critical.count));
  const maxCritical = Math.min(questionCount, bank.critical.count);
  const parsed = randomExamConfigSchema.safeParse({
    bankVersion: bank.version,
    rulesVersion: 1,
    mode: 'random',
    questionCount,
    durationSeconds,
    criticalCount,
  });
  return (
    <>
      <PageHeading title="Thi ngẫu nhiên">Xem cấu hình đề luyện tập trước khi làm bài.</PageHeading>
      <div className="stack">
        <ActiveExamNotice />
        <Card className="stack">
          <div className="row spread">
            <h2>Cấu hình đề</h2>
            <Badge variant="info">Đề luyện tập</Badge>
          </div>
          <p>Bộ {total} câu năm 2025. Đây là đề luyện tập của ThiB.</p>
          <div className="fields">
            <Select label="Số câu" value={count} onChange={(event) => setCount(event.target.value)}>
              {countOptions.map((value) => (
                <option key={value} value={value}>
                  {value} câu
                </option>
              ))}
              <option value="custom">Tùy chỉnh</option>
            </Select>
            <Select
              label="Thời gian"
              value={time}
              onChange={(event) => setTime(event.target.value)}
            >
              {timeOptions.map((value) => (
                <option key={value} value={value}>
                  {value} phút
                </option>
              ))}
              <option value="none">Không giới hạn</option>
              <option value="custom">Tùy chỉnh</option>
            </Select>
            <Input
              label="Chính xác số câu điểm liệt"
              type="number"
              min={0}
              max={bank.critical.count}
              value={critical}
              onChange={(event) => setCritical(event.target.value)}
            />
            {count === 'custom' && (
              <Input
                label="Số câu tùy chỉnh"
                type="number"
                min={1}
                max={total}
                value={customCount}
                onChange={(event) => setCustomCount(event.target.value)}
              />
            )}
            {time === 'custom' && (
              <Input
                label="Số phút tùy chỉnh"
                type="number"
                min={1}
                max={180}
                value={customTime}
                onChange={(event) => setCustomTime(event.target.value)}
              />
            )}
          </div>
          <p className="muted" role="status">
            {Number.isInteger(questionCount) && questionCount >= 1 && questionCount <= total
              ? 'Với ' +
                questionCount +
                ' câu, chọn từ ' +
                minCritical +
                ' đến ' +
                maxCritical +
                ' câu điểm liệt.'
              : 'Chọn số nguyên từ 1 đến ' + total + ' câu.'}
            {durationSeconds !== null &&
              (!Number.isInteger(durationSeconds) ||
                durationSeconds < 60 ||
                durationSeconds > 10800) &&
              ' Thời gian hợp lệ từ 1 đến 180 phút.'}
          </p>
          <p>
            Bạn có thể đổi hoặc bỏ lựa chọn trước khi nộp. Đề có giới hạn giờ tự nộp khi hết hạn.
          </p>
          {!navigator.locks && (
            <p className="feedback warn">Hãy làm bài và cập nhật dữ liệu học tập trong một tab.</p>
          )}
          <div>
            <ExamStartButton
              config={parsed.success ? parsed.data : undefined}
              label="Bắt đầu làm bài"
            />
          </div>
          <div>
            <AppLink className="button secondary" to="/settings">
              Đổi cấu hình mặc định
            </AppLink>
          </div>
        </Card>
        <Card className="row spread">
          <h2>Thi thử theo cấu trúc hạng B</h2>
          <AppLink className="button secondary" to="/exam/official">
            Xem cấu hình hạng B
          </AppLink>
        </Card>
      </div>
    </>
  );
}

export function OfficialExamPage() {
  const bank = useBank();
  const [current, future] = officialRules;
  const now = examNow();
  const date = examDateInVietnam(now);
  const inEffect = date >= current.effectiveFrom && date < current.effectiveUntilExclusive;
  const config = getOfficialExamConfiguration(bank.version, now);
  return (
    <>
      <PageHeading title="Thi thử hạng B">
        Cấu hình phần lý thuyết theo quy định áp dụng tại Việt Nam.
      </PageHeading>
      <div className="stack">
        <ActiveExamNotice />
        <Card className="stack">
          <div className="row spread">
            <h2>Cấu trúc hạng B · 2025</h2>
            <Badge variant={inEffect ? 'good' : 'warn'}>
              {inEffect ? 'Đang áp dụng' : 'Ngoài thời gian áp dụng'}
            </Badge>
          </div>
          <p className="muted">01/06/2025 – 28/02/2027 · {current.ruleId}</p>
          {config && <p className="muted small">Đối chiếu nguồn ngày 01/12/2026.</p>}
          <div className="fields">
            <StatisticsCard label="Số câu" value={current.questionCount} />
            <StatisticsCard label="Thời gian" value={`${current.durationSeconds / 60} phút`} />
            <StatisticsCard
              label="Điểm tối thiểu"
              value={`${current.minCorrect}/${current.questionCount}`}
            />
          </div>
          <p>
            Đề có {current.criticalPolicy.count} câu điểm liệt. Chọn sai câu này thì không đạt.
            Trường hợp bỏ trống và đủ điểm đang chờ xác minh.
          </p>
          <details>
            <summary>Phân bổ và nguồn quy định</summary>
            <p>Câu thường theo sáu chương: {current.categoryQuotas.join(', ')}.</p>
            <a href={current.sourceUrls[0]}>Công văn 2262/CSGT-P5</a> ·{' '}
            <a href={current.sourceUrls[1]}>Thông tư 108/2026/TT-BCA</a> ·{' '}
            <a href={current.sourceUrls[2]}>Mục A Phụ lục IV Thông tư 12/2025/TT-BCA</a>
          </details>
          {config ? (
            <div>
              <ExamStartButton config={config} label="Bắt đầu thi thử hạng B" />
            </div>
          ) : (
            <div className="row">
              <p>Cấu hình này hiện chưa khả dụng.</p>
              <AppLink to="/exam/random">Mở đề luyện tập</AppLink>
            </div>
          )}
        </Card>
        <Card className="stack">
          <div className="row spread">
            <h2>Cấu trúc từ 01/03/2027</h2>
            <Badge variant="warn">Chờ xác minh</Badge>
          </div>
          <p>
            {future.questionCount} câu · {future.durationSeconds / 60} phút · Từ {future.minCorrect}
            /{future.questionCount} điểm · Bỏ quy tắc điểm liệt.
          </p>
          <p className="muted">{future.pendingReasons[0]}</p>
          <div>
            <a href={future.sourceUrls[0]}>Nguồn và điều khoản chuyển tiếp</a>
            {' · '}
            <a href={future.sourceUrls[1]}>Thông tin triển khai của Công an TP Cần Thơ</a>
          </div>
        </Card>
      </div>
    </>
  );
}

export function ExamSessionPage({ id }: { id: string }) {
  const session = useExamStore();
  const result = useLearningStore((s) => examResult(s.data, id));
  useEffect(() => {
    if (result) navigate(examResultHref(id), { replace: true });
  }, [id, result]);
  if (session?.id === id) return <ExamSessionView key={id} session={session} />;
  return (
    <ExamLayout title="Làm bài">
      <PageHeading title="Làm bài" />
      {result ? (
        <EmptyState
          title="Bài thi đã nộp"
          action={
            <AppLink className="button primary" to={examResultHref(id)}>
              Xem kết quả
            </AppLink>
          }
        />
      ) : (
        <EmptyState
          title="Không tìm thấy bài thi"
          detail="Chưa có phiên thi với mã này trên thiết bị."
          action={
            <AppLink className="button secondary" to="/exam/random">
              Về cấu hình đề luyện
            </AppLink>
          }
        />
      )}
    </ExamLayout>
  );
}

export function ExamResultPage({ id }: { id: string }) {
  const result = useLearningStore((s) => examResult(s.data, id));
  const deleted = useLearningStore((s) => Object.hasOwn(s.data.examHistory.deletedById ?? {}, id));
  const active = useExamStore();
  return (
    <>
      <PageHeading title="Kết quả bài thi" />
      {result ? (
        <ExamResultView key={id} result={result} />
      ) : (
        <EmptyState
          title={
            active?.id === id
              ? 'Bài thi chưa nộp'
              : deleted
                ? 'Kết quả đã bị xóa'
                : 'Không tìm thấy kết quả'
          }
          detail={
            deleted
              ? 'Kết quả đã được gỡ khỏi lịch sử. Tiến độ đã ghi trước đó được giữ.'
              : 'Bài thi này chưa xuất hiện trong lịch sử trên thiết bị.'
          }
          action={
            <AppLink
              className="button secondary"
              to={active?.id === id ? examHref(id) : '/history'}
            >
              {active?.id === id ? 'Tiếp tục bài thi' : 'Về lịch sử thi'}
            </AppLink>
          }
        />
      )}
    </>
  );
}
