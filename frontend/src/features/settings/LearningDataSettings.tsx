import { useMemo, useRef, useState } from 'react';
import { Button, Card, Input } from '@/components/ui/Primitives';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { summarizeEntries } from '@/engines/progressSummary';
import { useBank } from '@/features/bank/bankContext';
import { formatDateTime } from '@/features/practice/practiceRoutes';
import { storageUsage } from '@/services/dataManagement';
import type { ResetScope } from '@/services/dataManagement';
import {
  backupSizeLimit,
  downloadBackup,
  storageSchemaVersion,
  validateBackup,
} from '@/services/learningBackup';
import { useLearningStore } from '@/stores/learningStore';
import type { RestoreTarget } from '@/stores/learningStore';
import type { LearningState } from '@/schemas/learning';

const resets: Record<ResetScope, { label: string; detail: string }> = {
  settings: {
    label: 'Đặt lại cài đặt',
    detail:
      'Khôi phục giao diện và các tùy chọn mặc định. Tiến độ, đánh dấu, lịch sử và phiên đang mở được giữ.',
  },
  history: {
    label: 'Xóa lịch sử thi',
    detail:
      'Xóa các kết quả đã lưu. Tiến độ tích lũy, hoạt động theo ngày, đánh dấu và phiên đang mở được giữ.',
  },
  bookmarks: {
    label: 'Xóa đánh dấu',
    detail: 'Xóa toàn bộ câu đã đánh dấu. Tiến độ, lịch sử và các phiên được giữ.',
  },
  progress: {
    label: 'Đặt lại tiến độ học tập',
    detail:
      'Xóa số lượt đúng/sai, nắm vững và hoạt động theo ngày. Phiên ôn, tổng kết ôn và bài thi đang mở sẽ bị hủy. Lịch sử thi, đánh dấu và cài đặt được giữ.',
  },
  all: {
    label: 'Xóa toàn bộ dữ liệu học tập',
    detail:
      'Xóa tiến độ, lịch sử thi, đánh dấu, phiên ôn và thi, hoạt động theo ngày và cài đặt. Ngân hàng câu hỏi vẫn có thể sử dụng.',
  },
};
const confirmPhrase = 'XÓA DỮ LIỆU';
const size = (bytes: number) =>
  bytes < 1024
    ? bytes + ' B'
    : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(bytes / 1024) + ' KiB';
const themeName = { system: 'Theo hệ thống', light: 'Sáng', dark: 'Tối' };

function snapshotFacts(data: LearningState) {
  const progress = summarizeEntries(Object.values(data.progress.byQuestionId));
  const { settings } = data;
  const { randomExam, practice } = settings;
  return [
    ['Câu đã học', progress.studied],
    ['Câu nắm vững', progress.masteredCount],
    ['Câu cần ôn lại', progress.reviewCount],
    ['Đánh dấu', Object.keys(data.bookmarksByQuestionId).length],
    ['Bài thi đã lưu', Object.keys(data.examHistory.resultsById).length],
    ['Phiên ôn đang lưu', data.progress.practiceSession?.id ?? 'Không có'],
    ['Phiên thi đang lưu', data.activeExam?.id ?? 'Không có'],
    ['Giao diện', themeName[settings.theme]],
    [
      'Mặc định ôn tập',
      (practice?.limit ?? 'Toàn bộ') +
        ' · ' +
        (practice?.order === 'random' ? 'ngẫu nhiên' : 'theo thứ tự'),
    ],
    [
      'Mặc định thi thử',
      randomExam.questionCount +
        ' câu · ' +
        (randomExam.untimed ? 'không giới hạn' : randomExam.durationSeconds / 60 + ' phút') +
        ' · ' +
        randomExam.criticalCount +
        ' điểm liệt',
    ],
    [
      'Phản hồi ôn tập',
      (settings.practiceAnswerReveal === 'on_request' ? 'Xem khi yêu cầu' : 'Xem sau xác nhận') +
        (practice?.autoAdvance ? ' · Tự chuyển câu' : ' · Chuyển câu thủ công'),
    ],
    [
      'Trải nghiệm',
      (settings.shortcuts === false ? 'Tắt phím tắt' : 'Bật phím tắt') +
        (settings.reducedMotion ? ' · Giảm chuyển động' : ' · Chuyển động mặc định'),
    ],
  ];
}

export function LearningDataSettings({
  data,
  onResetSettings,
}: {
  data: LearningState;
  onResetSettings: () => void;
}) {
  const bank = useBank();
  const readError = useLearningStore((s) => s.readError);
  const restore = useLearningStore((s) => s.restoreBackup);
  const reset = useLearningStore((s) => s.resetData);
  const [preview, setPreview] = useState<
    | (ReturnType<typeof validateBackup> & {
        size: number;
        target: RestoreTarget;
      })
    | null
  >(null);
  const [resetScope, setResetScope] = useState<ResetScope | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const chooser = useRef<HTMLInputElement>(null);
  const usage = useMemo(() => storageUsage(data), [data]);

  function exportCurrent() {
    if (useLearningStore.getState().readError) return;
    try {
      downloadBackup(useLearningStore.getState().data);
      setNotice({ text: 'Đã yêu cầu tải bản sao JSON.' });
    } catch {
      setNotice({ text: 'Không thể tải bản sao. Hãy thử lại.', error: true });
    }
  }

  async function selectFile(file: File) {
    setNotice(null);
    if (file.size > backupSizeLimit) {
      setNotice({ text: 'Tệp sao lưu vượt quá 16 MiB.', error: true });
      return;
    }
    setBusy(true);
    try {
      const backup = validateBackup(await file.text(), bank.version, bank.questions);
      setPreview({
        ...backup,
        size: file.size,
        target: useLearningStore.getState().prepareRestore(),
      });
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : 'Không đọc được tệp.',
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function run(action: () => Promise<boolean>, message: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      if (await action()) {
        setPreview(null);
        setResetScope(null);
        setNotice({ text: message });
      } else {
        setNotice({
          text: useLearningStore.getState().error ?? 'Không lưu được thay đổi.',
          error: true,
        });
      }
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  const current = useMemo(() => (preview ? snapshotFacts(data) : []), [data, preview]);
  return (
    <>
      <Card className="stack">
        <h2>Dữ liệu và sao lưu</h2>
        <p>
          Sao lưu JSON giữ tiến độ, phiên đang mở, lịch sử thi và cài đặt. Bạn có thể chuyển bản sao
          giữa các thiết bị dùng cùng phiên bản ngân hàng.
        </p>
        <div className="row">
          <Button variant="primary" disabled={!!readError || busy} onClick={exportCurrent}>
            Xuất bản sao JSON
          </Button>
          <Button disabled={busy} onClick={() => chooser.current?.click()}>
            Nhập bản sao JSON
          </Button>
          <input
            ref={chooser}
            type="file"
            hidden
            accept=".json,application/json"
            aria-label="Chọn tệp sao lưu JSON"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void selectFile(file);
            }}
          />
        </div>
        {notice && (
          <p
            role={notice.error ? 'alert' : 'status'}
            className={notice.error ? 'feedback bad' : 'feedback good'}
          >
            {notice.text}
          </p>
        )}
      </Card>
      <Card className="stack">
        <h2>Quản lý lưu trữ</h2>
        <dl className="history-facts">
          <div>
            <dt>Dung lượng ThiB ước tính</dt>
            <dd>{size(usage.total)}</dd>
          </div>
          <div>
            <dt>Lịch sử và dấu ghi nhận đã xóa</dt>
            <dd>
              {size(usage.history)} · {Object.keys(data.examHistory.resultsById).length} bài
            </dd>
          </div>
          <div>
            <dt>Tiến độ học tập</dt>
            <dd>{size(usage.progress)}</dd>
          </div>
          <div>
            <dt>Đánh dấu</dt>
            <dd>{size(usage.bookmarks)}</dd>
          </div>
          <div>
            <dt>Cài đặt</dt>
            <dd>{size(usage.settings)}</dd>
          </div>
          <div>
            <dt>Phiên ôn và thi</dt>
            <dd>{size(usage.sessions)}</dd>
          </div>
          <div>
            <dt>Hoạt động theo ngày</dt>
            <dd>{size(usage.activity)}</dd>
          </div>
          <div>
            <dt>Phiên bản lưu trữ</dt>
            <dd>{storageSchemaVersion}</dd>
          </div>
        </dl>
        <p className="small muted">
          Ước tính theo JSON UTF-8 của ThiB. Hạn mức LocalStorage phụ thuộc trình duyệt. Bạn có thể
          xuất bản sao rồi xóa bớt lịch sử để giảm dung lượng.
        </p>
        {!navigator.locks && (
          <p className="feedback warn">
            Trình duyệt này hỗ trợ chỉnh sửa dữ liệu ThiB trong một tab. Hãy đóng các tab ThiB khác
            trước khi ghi dữ liệu.
          </p>
        )}
      </Card>
      <Card className="stack settings-danger">
        <h2>Đặt lại và xóa dữ liệu</h2>
        <p>Chọn phạm vi cần đặt lại. Các thao tác xóa chỉ có thể khôi phục từ bản sao phù hợp.</p>
        <div className="row">
          {(Object.entries(resets) as [ResetScope, (typeof resets)[ResetScope]][]).map(
            ([scope, item]) => (
              <Button
                key={scope}
                disabled={busy}
                onClick={() => {
                  setConfirmation('');
                  setNotice(null);
                  setResetScope(scope);
                }}
              >
                {item.label}
              </Button>
            ),
          )}
        </div>
      </Card>
      {preview && (
        <ConfirmDialog
          title="Xem trước bản sao lưu"
          confirmLabel="Thay thế dữ liệu"
          danger
          confirmDisabled={busy}
          onClose={() => {
            if (!busy) setPreview(null);
          }}
          onConfirm={() =>
            void run(
              () => restore(preview.data, preview.target),
              'Đã khôi phục dữ liệu từ bản sao.',
            )
          }
        >
          <p data-initial-focus tabIndex={-1}>
            Tạo lúc {formatDateTime(preview.exportedAt)} · Schema {preview.schemaVersion} ·{' '}
            {size(preview.size)}
          </p>
          <p className="small">{preview.data.bankVersion}</p>
          <p>Toàn bộ dữ liệu học tập và cài đặt trên thiết bị này sẽ được thay bằng bản sao.</p>
          {preview.target.unreadable !== undefined && (
            <p className="feedback warn">
              Bản lưu hiện tại không đọc được và sẽ bị thay thế khi xác nhận.
            </p>
          )}
          {data.activeExam && (
            <p className="feedback warn">
              Bài thi đang mở trên thiết bị sẽ bị thay thế theo bản sao.
            </p>
          )}
          {preview.data.activeExam?.expiresAt != null && (
            <p>
              Bài thi trong bản sao giữ hạn nộp {formatDateTime(preview.data.activeExam.expiresAt)}.
              Bài quá hạn được nộp sau khi khôi phục.
            </p>
          )}
          {preview.warnings.map((warning) => (
            <p key={warning} className="feedback warn">
              {warning}
            </p>
          ))}
          <dl className="history-facts preview-facts">
            {snapshotFacts(preview.data).map(([label, value], index) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
                {current[index][1] !== value && <small>Hiện tại · {current[index][1]}</small>}
              </div>
            ))}
          </dl>
          <div>
            <Button disabled={!!readError || busy} onClick={exportCurrent}>
              Sao lưu dữ liệu hiện tại
            </Button>
          </div>
          {notice?.error && (
            <p className="feedback bad" role="alert">
              {notice.text}
            </p>
          )}
        </ConfirmDialog>
      )}
      {resetScope && (
        <ConfirmDialog
          title={resets[resetScope].label + '?'}
          confirmLabel={resets[resetScope].label}
          danger={resetScope !== 'settings'}
          confirmDisabled={busy || (resetScope === 'all' && confirmation !== confirmPhrase)}
          onClose={() => {
            if (!busy) setResetScope(null);
          }}
          onConfirm={() =>
            void run(
              async () => {
                const ok = await reset(resetScope);
                if (ok && resetScope === 'settings') onResetSettings();
                return ok;
              },
              'Đã thực hiện ' + resets[resetScope].label.toLowerCase() + '.',
            )
          }
        >
          <p>{resets[resetScope].detail}</p>
          {resetScope === 'all' && (
            <Input
              label={'Nhập ' + confirmPhrase + ' để xác nhận'}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          )}
          <div>
            <Button disabled={!!readError || busy} onClick={exportCurrent}>
              Sao lưu trước khi tiếp tục
            </Button>
          </div>
          {notice?.error && (
            <p className="feedback bad" role="alert">
              {notice.text}
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}
