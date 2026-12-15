import { useState } from 'react';
import { AppLink, navigate } from '@/app/navigation';
import { ExamTimer } from '@/components/questions/QuestionComponents';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { Button, Card } from '@/components/ui/Primitives';
import { isExamLocked, remainingExamMs } from '@/engines/examEngine';
import type { ExamConfig, ExamSession } from '@/schemas/learning';
import { useExamStore, useLearningStore } from '@/stores/learningStore';
import { useExamClock } from './useExamClock';

export const examHref = (id: string) => '/exam/session/' + id;
export const examResultHref = (id: string) => '/exam/result/' + id;
export const examLabel = (mode: ExamConfig['mode']) =>
  mode === 'official' ? 'Thi thử hạng B' : 'Đề luyện tập';

export function ExamClockDisplay({ session }: { session: ExamSession }) {
  const now = useExamClock(session.expiresAt !== null && session.submitRequestedAt === undefined);
  const ms = remainingExamMs(session, session.submitRequestedAt ?? now);
  return ms === null ? (
    <span className="timer">Không giới hạn</span>
  ) : (
    <ExamTimer seconds={ms / 1000} />
  );
}

export function ActiveExamNotice() {
  const session = useExamStore();
  const pending = useLearningStore((s) => s.examSubmission);
  const now = useExamClock(session?.expiresAt != null);
  if (!session) return null;
  const locked = isExamLocked(session, now) || pending?.id === session.id;
  return (
    <Card className="stack">
      <h2>{locked ? 'Bài thi đang chờ lưu' : 'Bài thi đang làm dở'}</h2>
      <div className="row">
        <p>
          {examLabel(session.config.mode)} · {Object.keys(session.answersByQuestionId).length}/
          {session.questionIds.length} đã trả lời
        </p>
        <ExamClockDisplay session={session} />
      </div>
      <div>
        <AppLink className="button primary" to={examHref(session.id)}>
          {locked ? 'Mở bài để kiểm tra' : 'Tiếp tục bài thi'}
        </AppLink>
      </div>
    </Card>
  );
}

export function ExamStartButton({
  config,
  replayId,
  label,
}: {
  config?: ExamConfig;
  replayId?: string;
  label: string;
}) {
  const active = useExamStore();
  const begin = useLearningStore((s) => s.beginExam);
  const pending = useLearningStore((s) => s.examSubmission);
  const [replace, setReplace] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function start(replaceId?: string) {
    if (!config || busy) return;
    const url = location.href;
    setBusy(true);
    try {
      const id = await begin(config, replaceId, replayId);
      if (id && location.href === url) navigate(examHref(id));
    } finally {
      setBusy(false);
      setReplace(null);
    }
  }
  return (
    <>
      <Button
        variant="primary"
        loading={busy}
        disabled={!config || !!pending || active?.submitRequestedAt !== undefined}
        onClick={() => (active ? setReplace(active.id) : void start())}
      >
        {label}
      </Button>
      {replace !== null && (
        <ConfirmDialog
          title="Thay bài thi đang mở?"
          confirmLabel="Bỏ bài cũ và bắt đầu"
          onClose={() => setReplace(null)}
          onConfirm={() => {
            void start(replace);
          }}
        >
          <p>Bài cũ sẽ kết thúc mà không chấm điểm. Bạn có thể hủy để tiếp tục bài đang làm.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
