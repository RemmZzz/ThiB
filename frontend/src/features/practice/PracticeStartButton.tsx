import { useState } from 'react';
import { navigate } from '@/app/navigation';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { Button } from '@/components/ui/Primitives';
import type { PracticeStart } from '@/engines/practiceEngine';
import { summarizePractice } from '@/engines/practiceEngine';
import { useLearningStore, usePracticeStore } from '@/stores/learningStore';
import { practiceSessionHref } from './practiceRoutes';

export function PracticeStartButton({
  request,
  label,
  primary,
  disabled,
}: {
  request: PracticeStart;
  label: string;
  primary?: boolean;
  disabled?: boolean;
}) {
  const session = usePracticeStore();
  const begin = useLearningStore((s) => s.beginPractice);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const active = session?.completedAt === null ? session : null;
  const pending =
    active && confirmId === active.id ? summarizePractice(active).unansweredIds.length : 0;

  async function start(expectedActive: string | null) {
    const previousUrl = location.href;
    setBusy(true);
    try {
      const id = await begin(request, expectedActive);
      if (id && location.href === previousUrl) navigate(practiceSessionHref(id));
    } finally {
      setBusy(false);
      setConfirmId(null);
    }
  }

  return (
    <>
      <Button
        variant={primary ? 'primary' : 'secondary'}
        loading={busy}
        disabled={disabled}
        onClick={() => (active ? setConfirmId(active.id) : void start(null))}
      >
        {label}
      </Button>
      {confirmId !== null && (
        <ConfirmDialog
          title="Thay phiên ôn đang mở?"
          confirmLabel="Kết thúc và bắt đầu phiên mới"
          onClose={() => setConfirmId(null)}
          onConfirm={() => {
            if (!busy) void start(confirmId);
          }}
        >
          <p>
            Phiên trước còn {pending} câu chưa xác nhận. Các câu đã chấm vẫn được tính vào tiến độ.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
