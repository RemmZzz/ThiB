import { useState } from 'react';
import { Button } from '@/components/ui/Primitives';
import { useLearningStore } from '@/stores/learningStore';
import { applyPwaUpdate, hasActiveLearning, usePwa } from './pwaClient';

export function PwaUpdateNotice() {
  const { waiting } = usePwa();
  const active = useLearningStore((store) => hasActiveLearning(store.data));
  const bankVersion = useLearningStore((store) => store.data.bankVersion);
  const [dismissed, setDismissed] = useState<ServiceWorker | null>(null);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  if (!waiting || waiting === dismissed) return null;
  return (
    <aside className="pwa-update card row" aria-label="Bản cập nhật ThiB">
      <div role="status">
        {feedback ||
          (active
            ? 'Đã có bản mới. Bạn có thể cập nhật sau khi kết thúc phiên đang làm.'
            : 'Đã có phiên bản ThiB mới.')}
      </div>
      {!active && (
        <Button
          loading={busy}
          onClick={() => {
            setBusy(true);
            void applyPwaUpdate(bankVersion)
              .then((started) => {
                if (!started)
                  setFeedback(
                    'Chưa thể cập nhật. Hãy kết thúc phiên và đóng các tab ThiB khác. Bạn cũng có thể mở lại ThiB sau.',
                  );
              })
              .catch(() => setFeedback('Chưa tải được bản cập nhật. Hãy thử lại.'))
              .finally(() => setBusy(false));
          }}
        >
          Cập nhật ThiB
        </Button>
      )}
      <Button
        onClick={() => {
          setDismissed(waiting);
          setFeedback('');
        }}
      >
        Để sau
      </Button>
    </aside>
  );
}
