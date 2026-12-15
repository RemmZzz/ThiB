import { Check, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AppLink } from '@/app/navigation';
import {
  AnswerOption,
  QuestionFacts,
  QuestionFigures,
  QuestionNavigator,
} from '@/components/questions/QuestionComponents';
import { ConfirmDialog, Modal } from '@/components/ui/Overlays';
import { Button, Card, ErrorState, ProgressBar } from '@/components/ui/Primitives';
import { summarizePractice } from '@/engines/practiceEngine';
import { useBank } from '@/features/bank/bankContext';
import type { PracticeSession } from '@/schemas/learning';
import { useBookmarkStore, useLearningStore } from '@/stores/learningStore';
import { practiceHref, scopeLabel } from './practiceRoutes';

export function PracticeSessionView({ session }: { session: PracticeSession }) {
  const bank = useBank();
  const { bookmarks, toggleBookmark } = useBookmarkStore();
  const update = useLearningStore((s) => s.updatePractice);
  const shortcuts = useLearningStore((s) => s.data.settings.shortcuts !== false);
  const [dialog, setDialog] = useState<'navigator' | 'end' | null>(null);
  const questionId = session.questionIds[session.currentIndex];
  const question = bank.questions.getById(questionId);
  const answer = session.gradedAnswersByQuestionId[questionId];
  const chosen = answer?.optionId ?? session.selectedByQuestionId[questionId];
  const revealed = !!answer && session.revealedQuestionIds.includes(questionId);
  const summary = summarizePractice(session);
  const heading = useRef<HTMLLegendElement>(null);
  const first = session.currentIndex === 0;
  const last = session.currentIndex + 1 === session.questionIds.length;
  const select = (optionId: number) =>
    void update(session.id, { kind: 'select', questionId, optionId });
  const confirm = () => {
    if (chosen !== undefined && !answer)
      void update(session.id, { kind: 'confirm', questionId, optionId: chosen });
  };
  const move = (index: number) => void update(session.id, { kind: 'move', index });

  useEffect(() => {
    heading.current?.focus();
  }, [questionId]);

  useEffect(() => {
    if (!shortcuts) return;
    function onKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        document.querySelector('dialog[open]') ||
        !(event.target instanceof Element) ||
        event.target.closest(
          'input, textarea, select, button, a, summary, [contenteditable], [role=button], [role=slider]',
        )
      )
        return;
      const index = session.currentIndex;
      const key = event.key;
      if (
        /^[1-4]$/.test(key) &&
        !answer &&
        question?.options.some((option) => option.id === Number(key))
      ) {
        event.preventDefault();
        void update(session.id, { kind: 'select', questionId, optionId: Number(key) });
      } else if (key === 'Enter' && chosen !== undefined && !answer) {
        event.preventDefault();
        void update(session.id, { kind: 'confirm', questionId, optionId: chosen });
      } else if ((key === 'ArrowLeft' && !first) || (key === 'ArrowRight' && !last)) {
        event.preventDefault();
        void update(session.id, { kind: 'move', index: index + (key === 'ArrowLeft' ? -1 : 1) });
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [
    answer,
    chosen,
    first,
    last,
    question,
    questionId,
    session.id,
    session.currentIndex,
    shortcuts,
    update,
  ]);

  if (!question)
    return (
      <ErrorState
        title="Không mở được câu hỏi"
        detail="Câu này không có trong ngân hàng hiện tại."
      />
    );
  const navigation = (
    <QuestionNavigator
      items={session.questionIds.map((id, index) => {
        const outcome = session.gradedAnswersByQuestionId[id]?.outcome;
        return {
          id,
          current: index === session.currentIndex,
          answered: !!outcome,
          marked: !!bookmarks[id],
          practiceStatus: outcome ?? (session.selectedByQuestionId[id] ? 'selected' : 'unanswered'),
        };
      })}
      onSelect={(index) => {
        setDialog(null);
        move(index);
      }}
    />
  );
  return (
    <div className="stack practice-session">
      {!navigator.locks && (
        <p className="feedback warn">
          Trình duyệt không hỗ trợ khóa ghi. Hãy ôn tập trong một tab.
        </p>
      )}
      <Card className="stack">
        <div className="row spread">
          <div>
            <h1>Phiên ôn tập</h1>
            <p>{scopeLabel(session.scope, bank.categories)}</p>
          </div>
          <div className="row">
            <AppLink to={practiceHref(session.scope)} className="button secondary">
              Về thiết lập
            </AppLink>
            <Button onClick={() => setDialog('end')}>Kết thúc phiên</Button>
          </div>
        </div>
        <p>
          {summary.answered}/{session.questionIds.length} đã xác nhận · {summary.correct} đúng ·{' '}
          {summary.wrongIds.length} sai · {summary.unansweredIds.length} chưa xác nhận
        </p>
        <ProgressBar
          label="Số câu đã xác nhận"
          value={summary.answered}
          max={session.questionIds.length}
        />
      </Card>
      <div className="practice-grid">
        <div className="stack">
          <Card className="question-card">
            <p className="muted small">
              Câu {session.currentIndex + 1} / {session.questionIds.length} trong phiên
            </p>
            <QuestionFacts
              question={question}
              categoryName={bank.categories.getById(question.categoryId)?.name}
              bookmarked={!!bookmarks[question.id]}
              onBookmark={() => void toggleBookmark(question.id)}
            />
            <fieldset>
              <legend ref={heading} tabIndex={-1}>
                {question.question}
              </legend>
              <div className="stack">
                <QuestionFigures
                  key={question.id}
                  images={bank.questions.imageSources(question)}
                  questionId={question.id}
                  eager
                />
                <div className="options">
                  {question.options.map((option) => {
                    const checked = option.id === chosen;
                    const correct = revealed && question.correctAnswerIds.includes(option.id);
                    const state = correct
                      ? 'correct'
                      : revealed && checked
                        ? 'incorrect'
                        : checked
                          ? 'selected'
                          : 'default';
                    return (
                      <AnswerOption
                        key={option.id}
                        option={option}
                        name={'practice-' + session.id}
                        checked={checked}
                        onSelect={select}
                        disabled={!!answer}
                        state={state}
                      />
                    );
                  })}
                </div>
              </div>
            </fieldset>
            <div role="status">
              {answer &&
                (revealed ? (
                  <p className={'feedback row ' + (answer.outcome === 'correct' ? 'good' : 'bad')}>
                    {answer.outcome === 'correct' ? (
                      <>
                        <Check aria-hidden="true" /> Trả lời chính xác.
                      </>
                    ) : (
                      <>
                        <X aria-hidden="true" /> Trả lời sai.
                      </>
                    )}
                  </p>
                ) : (
                  <p className="feedback">Đã xác nhận. Bạn có thể mở đáp án khi cần.</p>
                ))}
            </div>
            <div className="practice-tools">
              <Button disabled={first} onClick={() => move(session.currentIndex - 1)}>
                Câu trước
              </Button>
              {answer ? (
                !revealed && (
                  <Button onClick={() => void update(session.id, { kind: 'reveal', questionId })}>
                    Xem đáp án
                  </Button>
                )
              ) : (
                <Button variant="primary" disabled={chosen === undefined} onClick={confirm}>
                  Xác nhận đáp án
                </Button>
              )}
              <Button disabled={last} onClick={() => move(session.currentIndex + 1)}>
                Câu tiếp theo
              </Button>
              <Button
                className="practice-mobile-nav"
                aria-haspopup="dialog"
                onClick={() => setDialog('navigator')}
              >
                Danh sách câu
              </Button>
            </div>
          </Card>
        </div>
        <aside className="card stack practice-aside">
          <h2>Danh sách câu</h2>
          <div className="exam-aside-panel">{navigation}</div>
        </aside>
      </div>
      {dialog === 'navigator' && (
        <Modal title="Danh sách câu" onClose={() => setDialog(null)}>
          <div className="exam-aside-panel">{navigation}</div>
        </Modal>
      )}
      {dialog === 'end' && (
        <ConfirmDialog
          title="Kết thúc phiên ôn?"
          confirmLabel="Kết thúc phiên"
          onClose={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null);
            void update(session.id, { kind: 'end' });
          }}
        >
          <p>
            Bạn còn {summary.unansweredIds.length} câu chưa xác nhận. Chỉ câu đã xác nhận được tính
            vào tiến độ.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
