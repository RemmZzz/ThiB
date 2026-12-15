import { useId } from 'react';
import { Input } from '@/components/ui/Primitives';
import type { LearningState } from '@/schemas/learning';

type Defaults = LearningState['settings']['randomExam'];

export function ExamSettingsFields({
  values,
  onChange,
}: {
  values: Defaults;
  onChange?: (v: Defaults) => void;
}) {
  const hint = useId();
  const minCritical = Math.max(0, values.questionCount - 540);
  const maxCritical = Math.min(60, values.questionCount);
  const shared = onChange ? { required: true } : { readOnly: true };
  return (
    <>
      <div className="fields">
        <Input
          {...shared}
          type="number"
          label="Số câu hỏi"
          min={1}
          max={600}
          value={Number.isFinite(values.questionCount) ? values.questionCount : ''}
          onChange={(e) => onChange?.({ ...values, questionCount: e.target.valueAsNumber })}
        />
        <Input
          {...shared}
          type="number"
          label="Thời gian (phút)"
          disabled={values.untimed}
          required={!!onChange && !values.untimed}
          min={1}
          max={180}
          value={Number.isFinite(values.durationSeconds) ? values.durationSeconds / 60 : ''}
          onChange={(e) => onChange?.({ ...values, durationSeconds: e.target.valueAsNumber * 60 })}
        />
        <Input
          {...shared}
          type="number"
          label="Số câu điểm liệt"
          min={0}
          max={60}
          aria-describedby={hint}
          value={Number.isFinite(values.criticalCount) ? values.criticalCount : ''}
          onChange={(e) => onChange?.({ ...values, criticalCount: e.target.valueAsNumber })}
        />
      </div>
      <p id={hint} className="muted small">
        {Number.isInteger(values.questionCount) &&
        values.questionCount >= 1 &&
        values.questionCount <= 600
          ? `Với ${values.questionCount} câu, số câu điểm liệt có thể từ ${minCritical} đến ${maxCritical}.`
          : 'Chọn tổng số câu từ 1 đến 600.'}
      </p>
    </>
  );
}
