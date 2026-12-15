import { useEffect, useState } from 'react';
import { Button, Card, ProgressBar } from '@/components/ui/Primitives';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { installPwa, offlineOperation, pwaAvailable, registerPwa, usePwa } from './pwaClient';
import type { OfflineStatus } from './pwaClient';

function asMiB(bytes: number) {
  return (
    new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(bytes / 1048576) + ' MiB'
  );
}

export default function OfflineSettings() {
  const { registration, controlled, online, waiting, install, installed, error } = usePwa();
  const worker = registration?.active;
  const [status, setStatus] = useState<OfflineStatus | null>(null);
  const [progress, setProgress] = useState<{ cached: number; total: number } | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [usage, setUsage] = useState<{ used?: number; quota?: number; persistent?: boolean }>({});
  useEffect(() => {
    if (!worker) return;
    let current = true;
    const refresh = () => {
      void offlineOperation('STATUS')
        .then((result) => {
          if (current) setStatus(result);
        })
        .catch(() => {
          if (current) setStatus(null);
        });
      const storage = navigator.storage;
      if (storage) {
        void Promise.all([storage.estimate?.(), storage.persisted?.()])
          .then(([estimate, persistent]) => {
            if (current) setUsage({ used: estimate?.usage, quota: estimate?.quota, persistent });
          })
          .catch(() => {});
      }
    };
    refresh();
    window.addEventListener('focus', refresh);
    const visible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', visible);
    return () => {
      current = false;
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [worker, controlled, online]);

  async function perform(operation: 'DOWNLOAD' | 'REMOVE' | 'STATUS') {
    if (busy) return;
    setBusy(true);
    setProblem('');
    setProgress(null);
    try {
      const result = await offlineOperation(operation, (cached, total) =>
        setProgress({ cached, total }),
      );
      setStatus(result);
      setConfirm(false);
    } catch (failure) {
      setProblem(
        failure instanceof Error ? failure.message : 'Không hoàn thành thao tác ngoại tuyến.',
      );
      try {
        setStatus(await offlineOperation('STATUS'));
      } catch {
        setStatus(null);
      }
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  if (!import.meta.env.PROD) return null;
  const label = progress
    ? 'Đang tải gói ngoại tuyến'
    : status?.ready
      ? 'Sẵn sàng học ngoại tuyến'
      : status?.downloading
        ? 'Đang tải ở tab khác'
        : status && status.data > 0
          ? 'Gói ngoại tuyến chưa đầy đủ'
          : status
            ? 'Chưa tải gói ngoại tuyến'
            : 'Đang kiểm tra dữ liệu ngoại tuyến';
  return (
    <Card className="stack">
      <h2>Học ngoại tuyến và cài đặt ứng dụng</h2>
      {!pwaAvailable() ? (
        <p>
          Dùng ThiB qua HTTPS hoặc localhost với trình duyệt hỗ trợ Service Worker để tải ngoại
          tuyến.
        </p>
      ) : (
        <>
          <p className="muted">
            {online ? 'Trình duyệt báo có kết nối.' : 'Đang ngoại tuyến.'}
            {waiting && ' Đã có bản cập nhật.'}
          </p>
          <p role="status">
            <strong>{error ? 'Dịch vụ ngoại tuyến chưa khởi động được' : label}</strong>
          </p>
          {(progress || status) && (
            <ProgressBar
              label="Tệp ngoại tuyến đã xác minh"
              value={progress?.cached ?? status?.cached ?? 0}
              max={progress?.total ?? status?.total ?? 1}
            />
          )}
          {progress && (
            <p>
              {progress.cached}/{progress.total} tệp ·{' '}
              {Math.round((100 * progress.cached) / progress.total)}%
            </p>
          )}
          {status && (
            <>
              <p>
                {status.shell}/{status.shellTotal} tệp ứng dụng · {status.data}/{status.dataTotal}{' '}
                tệp ngân hàng và ảnh · Khoảng {asMiB(status.bytes)} khi tải đủ.
              </p>
              <p className="muted small">Bản {status.build}</p>
            </>
          )}
          {usage.used !== undefined && (
            <p className="small muted">
              Ước tính cho origin này {asMiB(usage.used)}
              {usage.quota !== undefined && ' trên ' + asMiB(usage.quota)}.
              {usage.persistent && ' Trình duyệt đang cấp lưu trữ bền vững.'}
            </p>
          )}
          {problem && (
            <p role="alert" className="feedback bad">
              {problem}
            </p>
          )}
          {status?.ready && !controlled && (
            <p>Tải lại một lần để tab này bắt đầu dùng cache ngoại tuyến.</p>
          )}
          <div className="row">
            <Button
              variant="primary"
              disabled={!worker || busy || (status?.downloading ?? false)}
              onClick={() => void perform('DOWNLOAD')}
            >
              {status?.ready ? 'Kiểm tra và sửa gói ngoại tuyến' : 'Tải gói ngoại tuyến'}
            </Button>
            <Button disabled={!worker || busy} onClick={() => void perform('STATUS')}>
              Kiểm tra cache
            </Button>
            <Button disabled={!worker || busy || !status?.data} onClick={() => setConfirm(true)}>
              Xóa gói ngoại tuyến
            </Button>
            {error && (
              <Button onClick={() => void registerPwa()}>Thử lại dịch vụ ngoại tuyến</Button>
            )}
            {status?.ready && !controlled && (
              <Button onClick={() => location.reload()}>Tải lại ThiB</Button>
            )}
          </div>
          {!installed && install && (
            <div>
              <Button
                onClick={() => {
                  void installPwa().catch(() =>
                    setProblem('Trình duyệt chưa thể mở hộp thoại cài đặt.'),
                  );
                }}
              >
                Cài đặt ThiB
              </Button>
            </div>
          )}
          {installed ? (
            <p>ThiB đã được cài trên trình duyệt này.</p>
          ) : (
            !install && (
              <p className="small muted">
                Trên iPhone hoặc iPad, mở ThiB trong Safari và dùng Chia sẻ → Thêm vào màn hình
                chính.
              </p>
            )
          )}
        </>
      )}
      {confirm && (
        <ConfirmDialog
          title="Xóa gói ngoại tuyến?"
          confirmLabel="Xóa gói ngoại tuyến"
          onClose={() => {
            if (!busy) setConfirm(false);
          }}
          confirmDisabled={busy}
          onConfirm={() => void perform('REMOVE')}
        >
          <p>
            ThiB gỡ các tệp ngân hàng và ảnh đã tải. Tệp ứng dụng, tiến độ, lịch sử, đánh dấu, các
            phiên và cài đặt được giữ. Khi cần, hãy tải gói lại bằng kết nối mạng.
          </p>
          {problem && <p role="alert">{problem}</p>}
        </ConfirmDialog>
      )}
    </Card>
  );
}
