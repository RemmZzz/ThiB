import { Check, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AppLink } from '@/app/navigation';
import { AnswerOption, QuestionFigures } from '@/components/questions/QuestionComponents';
import { Button, Card, ProgressBar, Select } from '@/components/ui/Primitives';
import { StatisticsCard } from '@/components/ui/StatisticsCard';
import { summarizePractice } from '@/engines/practiceEngine';
import { useBank } from '@/features/bank/bankContext';
import type { PracticeSession } from '@/schemas/learning';
import { PracticeStartButton } from './PracticeStartButton';
import { asPercent, scopeLabel } from './practiceRoutes';

function ReviewQuestion({ session, id }: { session: PracticeSession; id: number }) {
  const { questions } = useBank();
  const [revealed, setRevealed] = useState(session.revealedQuestionIds.includes(id));
  const question = questions.getById(id);
  if (!question) return null;
  const answer = session.gradedAnswersByQuestionId[id];
  const selection = session.selectedByQuestionId[id];
  return (
    <div className="stack">
      <h3>
        Câu {id} · {question.question}
      </h3>
      <QuestionFigures images={questions.imageSources(question)} questionId={id} />
      <p>
        {answer
          ? `Đã xác nhận phương án ${answer.optionId} · ${answer.outcome === 'correct' ? 'Đúng' : 'Sai'}`
          : selection
            ? 'Chưa xác nhận · Đã chọn phương án ' + selection
            : 'Chưa trả lời'}
      </p>
      <div className="options">
        {question.options.map((option) => (
          <AnswerOption
            key={option.id}
            option={option}
            state={
              revealed && question.correctAnswerIds.includes(option.id)
                ? 'correct'
                : revealed && answer?.optionId === option.id && answer.outcome === 'wrong'
                  ? 'incorrect'
                  : (answer?.optionId ?? selection) === option.id
                    ? 'selected'
                    : 'default'
            }
          />
        ))}
      </div>
      <div>
        <Button aria-pressed={revealed} onClick={() => setRevealed(!revealed)}>
          {revealed ? 'Ẩn đáp án' : 'Xem đáp án'}
        </Button>
      </div>
    </div>
  );
}

export function PracticeSummary({ session }: { session: PracticeSession }) {
  const bank = useBank();
  const summary = summarizePractice(session);
  const [reviewId, setReviewId] = useState(session.questionIds[session.currentIndex]);
  const heading = useRef<HTMLHeadingElement>(null);
  const reviewSelect = useRef<HTMLSelectElement>(null);
  const lastAnswer = session.gradedAnswersByQuestionId[session.questionIds[session.currentIndex]];
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const total = session.questionIds.length;
  const seconds = Math.floor(
    ((session.completedAt ?? session.updatedAt) - session.startedAt) / 1000,
  );
  const critical = bank.critical.questionIds.filter(
    (id) => !!session.gradedAnswersByQuestionId[id],
  ).length;
  const reviewGroups = [
    { label: 'Câu trả lời sai', ids: summary.wrongIds },
    { label: 'Câu chưa xác nhận', ids: summary.unansweredIds },
  ];
  return (
    <div className="stack practice-summary">
      <header className="page-head practice-summary-heading">
        <h1 ref={heading} tabIndex={-1}>
          Tổng kết phiên ôn
        </h1>
        <p className="muted">
          {scopeLabel(session.scope, bank.categories)} ·{' '}
          {session.completionReason === 'all-answered'
            ? 'Hoàn thành'
            : session.completionReason === 'replaced'
              ? 'Đã mở phiên mới'
              : 'Kết thúc sớm'}
        </p>
        {session.completionReason === 'all-answered' && lastAnswer && (
          <p
            role="status"
            className={'feedback row ' + (lastAnswer.outcome === 'correct' ? 'good' : 'bad')}
          >
            {lastAnswer.outcome === 'correct' ? (
              <Check aria-hidden="true" />
            ) : (
              <X aria-hidden="true" />
            )}
            Câu {lastAnswer.questionId} vừa xác nhận ·{' '}
            {lastAnswer.outcome === 'correct' ? 'Đúng' : 'Sai'}
          </p>
        )}
      </header>
      <div className="fields practice-summary-metrics">
        <StatisticsCard label="Tổng số câu" value={total} />
        <StatisticsCard label="Đã xác nhận" value={summary.answered} />
        <StatisticsCard label="Đúng" value={summary.correct} />
        <StatisticsCard label="Sai" value={summary.wrongIds.length} />
        <StatisticsCard label="Chưa xác nhận" value={summary.unansweredIds.length} />
        <StatisticsCard label="Điểm liệt đã trả lời" value={critical} />
      </div>
      <Card className="stack">
        <p>
          Hoàn thành {asPercent(summary.answered / total)} · Chính xác{' '}
          {summary.answered ? asPercent(summary.accuracy) : 'chưa có lượt trả lời'}
        </p>
        <ProgressBar label="Hoàn thành phiên" value={summary.answered} max={total} />
        <p className="muted">
          Thời gian ôn {Math.floor(seconds / 60)} phút {seconds % 60} giây
        </p>
        <div className="row">
          <PracticeStartButton
            request={{ fromId: session.id, retry: 'wrong' }}
            label="Ôn lại câu sai"
            disabled={!summary.wrongIds.length}
          />
          <PracticeStartButton
            request={{ fromId: session.id, retry: 'unanswered' }}
            label="Ôn câu chưa xác nhận"
            disabled={!summary.unansweredIds.length}
          />
          <PracticeStartButton
            request={{ fromId: session.id, retry: 'all' }}
            label="Làm lại phiên"
          />
          <AppLink className="button primary" to="/practice">
            Thiết lập phiên mới
          </AppLink>
          <AppLink className="button secondary" to="/">
            Về trang chủ
          </AppLink>
        </div>
      </Card>
      <Card className="stack">
        <h2>Xem lại câu hỏi</h2>
        {reviewGroups.map(({ label, ids }) => (
          <details key={label}>
            <summary>
              {label} ({ids.length})
            </summary>
            {ids.length ? (
              <div className="navigator practice-review-nav">
                {ids.map((id) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => {
                      setReviewId(id);
                      reviewSelect.current?.focus();
                    }}
                  >
                    Câu {id}
                  </button>
                ))}
              </div>
            ) : (
              <p>Không có câu trong nhóm này.</p>
            )}
          </details>
        ))}
        <Select
          ref={reviewSelect}
          label="Câu cần xem"
          value={reviewId}
          onChange={(event) => setReviewId(Number(event.target.value))}
        >
          {session.questionIds.map((id) => (
            <option key={id} value={id}>
              Câu {id}
            </option>
          ))}
        </Select>
        <ReviewQuestion key={reviewId} session={session} id={reviewId} />
      </Card>
    </div>
  );
}
