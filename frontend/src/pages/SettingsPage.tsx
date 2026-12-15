import { useState } from 'react';
import { version } from '../../package.json';
import { Button, Card, Checkbox, Input, Select } from '@/components/ui/Primitives';
import { PageHeading } from '@/components/ui/PageHeading';
import { examDeck } from '@/engines/examEngine';
import { useBank } from '@/features/bank/bankContext';
import { ExamSettingsFields } from '@/features/exams/ExamSettingsFields';
import { LearningDataSettings } from '@/features/settings/LearningDataSettings';
import OfflineSettings from '@/features/pwa/OfflineSettings';
import {
  defaultPracticePreferences,
  practicePreferencesSchema,
  randomExamConfigSchema,
  settingsSchema,
  themeSchema,
} from '@/schemas/learning';
import type { LearningState } from '@/schemas/learning';
import { useLearningStore, useSettingsStore } from '@/stores/learningStore';

function ExamPreferences({ defaults }: { defaults: LearningState['settings']['randomExam'] }) {
  const bank = useBank();
  const save = useLearningStore((s) => s.saveSettings);
  const [draft, setDraft] = useState<typeof defaults | null>(null);
  const values = draft ?? defaults;
  const [status, setStatus] = useState<'saved' | 'invalid' | null>(null);
  const error = useLearningStore((s) => s.readError);
  function update(value: typeof values) {
    setDraft(value);
    setStatus(null);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = settingsSchema.shape.randomExam.safeParse(values);
    const config = randomExamConfigSchema.safeParse({
      mode: 'random',
      bankVersion: bank.version,
      questionCount: values.questionCount,
      criticalCount: values.criticalCount,
      durationSeconds: values.untimed ? null : values.durationSeconds,
    });
    if (!parsed.success || !config.success || !examDeck(bank.questions, config.data).length) {
      setStatus('invalid');
      return;
    }
    if (await save({ randomExam: parsed.data })) {
      setDraft(null);
      setStatus('saved');
    }
  }
  return (
    <form className="card stack" onSubmit={(event) => void submit(event)}>
      <h2>Mặc định đề luyện tập</h2>
      <p className="muted">
        Áp dụng khi mở cấu hình thi ngẫu nhiên. Lối tắt 50 câu dùng cấu hình chuẩn 50 câu, 35 phút
        và 1 câu điểm liệt.
      </p>
      <Checkbox
        label="Không giới hạn thời gian"
        checked={!!values.untimed}
        onChange={(event) =>
          update({
            ...values,
            untimed: event.target.checked,
            durationSeconds: Number.isFinite(values.durationSeconds)
              ? values.durationSeconds
              : defaults.durationSeconds,
          })
        }
      />
      <ExamSettingsFields values={values} onChange={update} />
      {status === 'invalid' && (
        <p className="feedback bad" role="alert">
          Cấu hình chưa khả thi. Kiểm tra số câu, thời gian và số câu điểm liệt.
        </p>
      )}
      {status === 'saved' && (
        <p className="feedback good" role="status">
          Đã lưu cấu hình mặc định.
        </p>
      )}
      <div>
        <Button variant="primary" type="submit" disabled={!!error}>
          Lưu mặc định đề luyện
        </Button>
      </div>
    </form>
  );
}

function PracticePreferences({ settings }: { settings: LearningState['settings'] }) {
  const save = useLearningStore((s) => s.saveSettings);
  const [draft, setDraft] = useState<NonNullable<typeof settings.practice> | null>(null);
  const [draftReveal, setReveal] = useState<typeof settings.practiceAnswerReveal | null>(null);
  const values = draft ?? settings.practice ?? defaultPracticePreferences;
  const reveal = draftReveal ?? settings.practiceAnswerReveal;
  const [status, setStatus] = useState<'saved' | 'invalid' | null>(null);
  const error = useLearningStore((s) => s.readError);
  function setValues(value: typeof values) {
    setDraft(value);
    setStatus(null);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = practicePreferencesSchema.safeParse(values);
    if (!parsed.success) return setStatus('invalid');
    if (await save({ practice: parsed.data, practiceAnswerReveal: reveal })) {
      setDraft(null);
      setReveal(null);
      setStatus('saved');
    }
  }
  return (
    <form className="card stack" onSubmit={(event) => void submit(event)}>
      <h2>Mặc định ôn tập</h2>
      <p className="muted">
        Áp dụng từ phiên mới. Nếu phạm vi có ít câu hơn số đã chọn, phiên dùng số câu hiện có.
      </p>
      <div className="fields">
        <Select
          label="Thứ tự câu"
          value={values.order}
          onChange={(event) =>
            setValues({
              ...values,
              order: event.target.value === 'random' ? 'random' : 'sequential',
            })
          }
        >
          <option value="sequential">Theo thứ tự</option>
          <option value="random">Ngẫu nhiên</option>
        </Select>
        <Input
          label="Số câu mỗi phiên"
          type="number"
          min={1}
          max={600}
          value={values.limit ?? ''}
          placeholder="Toàn bộ"
          hint="Để trống để ôn toàn bộ phạm vi."
          onChange={(event) =>
            setValues({
              ...values,
              limit: event.target.value === '' ? null : event.target.valueAsNumber,
            })
          }
        />
        <Select
          label="Hiển thị đáp án khi ôn"
          value={reveal}
          onChange={(event) => {
            setReveal(event.target.value === 'on_request' ? 'on_request' : 'immediate');
            setStatus(null);
          }}
        >
          <option value="immediate">Sau khi xác nhận</option>
          <option value="on_request">Khi yêu cầu</option>
        </Select>
      </div>
      <Checkbox
        label="Tự chuyển đến câu chưa chấm sau khi xác nhận"
        checked={values.autoAdvance}
        onChange={(event) => setValues({ ...values, autoAdvance: event.target.checked })}
      />
      {status === 'invalid' && (
        <p className="feedback bad" role="alert">
          Chọn từ 1 đến 600 câu hoặc để trống.
        </p>
      )}
      {status === 'saved' && (
        <p className="feedback good" role="status">
          Đã lưu mặc định ôn tập.
        </p>
      )}
      <div>
        <Button variant="primary" type="submit" disabled={!!error}>
          Lưu mặc định ôn tập
        </Button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { settings, setTheme } = useSettingsStore();
  const data = useLearningStore((s) => s.data);
  const save = useLearningStore((s) => s.saveSettings);
  const readError = useLearningStore((s) => s.readError);
  const [resetCount, setResetCount] = useState(0);
  const formKey = (data.generation ?? '') + ':' + resetCount;
  return (
    <>
      <PageHeading title="Cài đặt">
        Tùy chỉnh cách học và quản lý dữ liệu trên thiết bị này.
      </PageHeading>
      <div className="stack">
        {readError && (
          <p className="feedback bad" role="alert">
            {readError}
          </p>
        )}
        <Card className="stack">
          <h2>Giao diện</h2>
          <Select
            label="Giao diện"
            value={settings.theme}
            disabled={!!readError}
            onChange={(event) => {
              const theme = themeSchema.safeParse(event.target.value);
              if (theme.success) void setTheme(theme.data);
            }}
          >
            <option value="system">Theo hệ thống</option>
            <option value="light">Sáng</option>
            <option value="dark">Tối</option>
          </Select>
        </Card>
        <PracticePreferences key={'practice:' + formKey} settings={settings} />
        <ExamPreferences key={'exam:' + formKey} defaults={settings.randomExam} />
        <Card className="stack">
          <h2>Trải nghiệm sử dụng</h2>
          <Checkbox
            label="Bật phím tắt trong phiên ôn và thi"
            checked={settings.shortcuts !== false}
            disabled={!!readError}
            onChange={(event) => void save({ shortcuts: event.target.checked })}
          />
          {settings.shortcuts !== false && (
            <p className="small muted">
              Dùng 1–4 để chọn phương án, mũi tên trái hoặc phải để chuyển câu và Enter để xác nhận
              trong phiên ôn.
            </p>
          )}
          <Checkbox
            label="Giảm hiệu ứng chuyển động"
            checked={!!settings.reducedMotion}
            disabled={!!readError}
            onChange={(event) => void save({ reducedMotion: event.target.checked })}
          />
        </Card>
        <OfflineSettings />
        <LearningDataSettings
          data={data}
          onResetSettings={() => setResetCount((previous) => previous + 1)}
        />
        <Card className="stack">
          <h2>Về ThiB</h2>
          <p>
            ThiB {import.meta.env.VITE_THIB_RELEASE || version} · Ôn lý thuyết giấy phép lái xe hạng
            B · Ngân hàng 2025.
          </p>
          <p className="small muted">
            Dữ liệu học tập được lưu trong trình duyệt trên thiết bị này.
          </p>
        </Card>
      </div>
    </>
  );
}
