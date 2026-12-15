import { useEffect, useRef, useState } from 'react';
import { AppLink, navigate } from '@/app/navigation';
import {
  AnswerOption,
  QuestionFigures,
  QuestionNavigator,
} from '@/components/questions/QuestionComponents';
import { ConfirmDialog, Modal } from '@/components/ui/Overlays';
import { Button, Card, ErrorState, ProgressBar } from '@/components/ui/Primitives';
import { useBank } from '@/features/bank/bankContext';
import { ExamLayout } from '@/layouts/Shell';
import type { ExamSession } from '@/schemas/learning';
import { useLearningStore } from '@/stores/learningStore';
import { ExamClockDisplay, examLabel } from './ExamControls';
import { useExamLocked } from './useExamClock';

export function ExamSessionView({ session }: { session: ExamSession }) {
  const { questions } = useBank();
  const update = useLearningStore((s) => s.updateExam);
  const submit = useLearningStore((s) => s.submitExam);
  const pending = useLearningStore((s) => s.examSubmission);
  const error = useLearningStore((s) => s.error);
  const shortcuts = useLearningStore((s) => s.data.settings.shortcuts !== false);
  const deadlineLocked = useExamLocked(session);
  const [dialog, setDialog] = useState<'submit' | 'exit' | 'navigator' | null>(null);
  const heading = useRef<HTMLLegendElement>(null);
  const questionId = session.questionIds[session.currentIndex];
  const question = questions.getById(questionId);
  const locked = pending?.id === session.id || deadlineLocked;
  const selected = session.answersByQuestionId[questionId]?.optionId;
  const answers = Object.keys(session.answersByQuestionId).length;
  const first = session.currentIndex === 0;
  const last = session.currentIndex + 1 === session.questionIds.length;
  const move = (index: number) => void update(session.id, { kind: 'move', index });
  const choose = (optionId: number | null) =>
    void update(session.id, { kind: 'answer', questionId, optionId });
  const marked = session.reviewQuestionIds.includes(questionId);
  const title = examLabel(session.config.mode);

  useEffect(() => {
    heading.current?.focus();
  }, [questionId]);
  useEffect(() => {
    if (!shortcuts) return;
    const keydown = (event: KeyboardEvent) => {
      if (
        locked ||
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        document.querySelector('dialog[open]') ||
        !(event.target instanceof Element) ||
        event.target.closest(
          'input, textarea, select, a, button, summary, [contenteditable], [role=button], [role=slider]',
        )
      )
        return;
      const key = event.key;
      if (/^[1-4]$/.test(key) && question?.options.some((option) => option.id === Number(key))) {
        event.preventDefault();
        void update(session.id, { kind: 'answer', questionId, optionId: Number(key) });
      } else if ((key === 'ArrowLeft' && !first) || (key === 'ArrowRight' && !last)) {
        event.preventDefault();
        void update(session.id, {
          kind: 'move',
          index: session.currentIndex + (key === 'ArrowRight' ? 1 : -1),
        });
      }
    };
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [
    locked,
    first,
    last,
    question,
    questionId,
    session.currentIndex,
    session.id,
    shortcuts,
    update,
  ]);

  const navigation = (
    <QuestionNavigator
      items={session.questionIds.map((id, index) => ({
        id,
        current: index === session.currentIndex,
        answered: !!session.answersByQuestionId[id],
        marked: session.reviewQuestionIds.includes(id),
        disabled: locked,
      }))}
      onSelect={(index) => {
        setDialog(null);
        move(index);
      }}
    />
  );

  return (
    <ExamLayout
      title={title}
      exit={<Button onClick={() => setDialog('exit')}>Thoát</Button>}
      timer={<ExamClockDisplay session={session} />}
      actions={
        <Button variant="primary" disabled={locked} onClick={() => setDialog('submit')}>
          Nộp bài
        </Button>
      }
    >
      <div className="stack">
        <div className="page-head exam-page-heading">
          <h1>{title}</h1>
          <p>
            {answers}/{session.questionIds.length} đã chọn · {session.reviewQuestionIds.length} cần
            xem lại
          </p>
          <ProgressBar label="Tiến độ trả lời" value={answers} max={session.questionIds.length} />
        </div>
        {locked && (
          <Card className="stack">
            <h2>{error ? 'Chưa lưu được kết quả' : 'Đang chốt bài thi'}</h2>
            <p>Đáp án đã được khóa. Khi lưu thành công, ThiB sẽ mở trang kết quả.</p>
            {error && (
              <div className="row">
                <Button
                  variant="primary"
                  onClick={() => void submit(session.id, pending?.trigger ?? 'manual')}
                >
                  Thử lưu lại
                </Button>
                <AppLink to="/history">Mở lịch sử thi</AppLink>
              </div>
            )}
          </Card>
        )}
        <div className="exam-grid">
          {question ? (
            <Card className="question-card">
              <div className="row spread">
                <p className="muted small">
                  Câu {session.currentIndex + 1}/{session.questionIds.length}
                  {session.config.mode === 'random' && ' · ID ' + questionId}
                </p>
                <Button
                  disabled={locked}
                  aria-pressed={marked}
                  onClick={() => void update(session.id, { kind: 'mark', questionId })}
                >
                  {marked ? 'Bỏ dấu xem lại' : 'Đánh dấu xem lại'}
                </Button>
              </div>
              <fieldset>
                <legend ref={heading} tabIndex={-1}>
                  {question.question}
                </legend>
                <div className="stack">
                  <QuestionFigures
                    key={question.id}
                    images={questions.imageSources(question)}
                    questionId={question.id}
                    eager
                  />
                  <div className="options">
                    {question.options.map((option) => (
                      <AnswerOption
                        key={option.id}
                        name={'exam-' + session.id}
                        option={option}
                        checked={option.id === selected}
                        disabled={locked}
                        state={option.id === selected ? 'selected' : 'default'}
                        onSelect={choose}
                      />
                    ))}
                  </div>
                </div>
              </fieldset>
              <div className="exam-tools">
                <Button disabled={locked || first} onClick={() => move(session.currentIndex - 1)}>
                  Câu trước
                </Button>
                {selected !== undefined && (
                  <Button disabled={locked} onClick={() => choose(null)}>
                    Bỏ lựa chọn
                  </Button>
                )}
                <Button disabled={locked || last} onClick={() => move(session.currentIndex + 1)}>
                  Câu tiếp theo
                </Button>
                <Button
                  className="mobile-exam"
                  disabled={locked}
                  aria-haspopup="dialog"
                  onClick={() => setDialog('navigator')}
                >
                  Danh sách câu
                </Button>
              </div>
            </Card>
          ) : (
            <ErrorState title="Không tìm thấy câu hỏi" />
          )}
          <aside className="card stack exam-aside">
            <h2>Danh sách câu</h2>
            <div className="exam-aside-panel">{navigation}</div>
          </aside>
        </div>
      </div>
      {dialog === 'navigator' && !locked && (
        <Modal title="Danh sách câu" onClose={() => setDialog(null)}>
          <div className="exam-aside-panel">{navigation}</div>
        </Modal>
      )}
      {dialog === 'submit' && !locked && (
        <ConfirmDialog
          title="Nộp bài thi?"
          confirmLabel="Xác nhận nộp bài"
          onClose={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null);
            void submit(session.id, 'manual');
          }}
          cancelLabel="Tiếp tục làm bài"
        >
          <p>
            {session.questionIds.length} câu · {answers} đã trả lời ·{' '}
            {session.questionIds.length - answers} bỏ trống · {session.reviewQuestionIds.length}{' '}
            đánh dấu.
          </p>
          <div>
            <ExamClockDisplay session={session} />
          </div>
        </ConfirmDialog>
      )}
      {dialog === 'exit' && (
        <ConfirmDialog
          title="Rời bài thi?"
          confirmLabel="Về trang chủ"
          onClose={() => setDialog(null)}
          onConfirm={() => navigate('/')}
        >
          <p>
            Đáp án hiện tại vẫn được lưu.{' '}
            {session.expiresAt !== null && 'Thời gian tiếp tục tính khi rời bài.'}
          </p>
        </ConfirmDialog>
      )}
    </ExamLayout>
  );
}
