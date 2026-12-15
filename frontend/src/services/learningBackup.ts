import { z } from 'zod';
import { version } from '../../package.json';
import { examVerdict, validExamDeck } from '@/engines/examEngine';
import { localDateKey } from '@/engines/learningActivity';
import { getOfficialExamConfiguration } from '@/config/exams';
import type { QuestionRepository } from '@/repositories/QuestionRepository';
import type { LearningState, ExamResult } from '@/schemas/learning';
import { emptyLearning, LearningStorage, storageMessages } from './learningStorage';
import { examSubmissionLabel, examVerdictLabel } from './dataManagement';

export const backupSizeLimit = 16 * 1024 * 1024;
export const storageSchemaVersion = 1;
const backupHeader = z.strictObject({
  format: z.literal('thib-backup'),
  backupVersion: z.literal(1),
  schemaVersion: z.union([z.literal(0), z.literal(storageSchemaVersion)]),
  appVersion: z.string().max(80).optional(),
  questionBankVersion: z.string().min(1),
  exportedAt: z.iso.datetime(),
  payload: z.record(z.string(), z.unknown()),
});

export function createBackup(payload: LearningState, now = Date.now()) {
  return {
    format: 'thib-backup',
    backupVersion: 1,
    schemaVersion: storageSchemaVersion,
    appVersion: version,
    questionBankVersion: payload.bankVersion,
    exportedAt: new Date(now).toISOString(),
    payload,
  };
}

function safeKeys(raw: string) {
  // JSON.parse has already checked the grammar. The scanner checks names before
  // duplicate properties can be hidden by JSON.parse's last-value semantics.
  const stack: (Set<string> | null)[] = [];
  const property = /\s*:/y;
  for (const match of raw.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/gs)) {
    const token = match[0];
    if (token === '{') stack.push(new Set());
    else if (token === '[') stack.push(null);
    else if (token === '}' || token === ']') stack.pop();
    else {
      property.lastIndex = match.index + token.length;
      if (!property.test(raw)) continue;
      const key = JSON.parse(token) as string;
      const parent = stack.at(-1);
      if (!parent || parent.has(key) || ['__proto__', 'constructor', 'prototype'].includes(key))
        return false;
      parent.add(key);
    }
  }
  return true;
}

export function validateBackup(raw: string, bankVersion: string, bank: QuestionRepository) {
  if (new TextEncoder().encode(raw).length > backupSizeLimit)
    throw new Error('Tệp sao lưu vượt quá 16 MiB.');
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('Tệp JSON không hợp lệ.');
  }
  if (!safeKeys(raw)) throw new Error('Tệp chứa khóa trùng lặp hoặc khóa không được hỗ trợ.');
  const header = backupHeader.safeParse(value);
  if (!header.success) throw new Error('Định dạng hoặc phiên bản tệp sao lưu không được hỗ trợ.');
  const { payload, schemaVersion, exportedAt, questionBankVersion } = header.data;
  if (questionBankVersion !== bankVersion) throw new Error(storageMessages.bank);
  const at = Date.parse(exportedAt);
  if (!Number.isFinite(at)) throw new Error('Ngày tạo bản sao không hợp lệ.');
  const decoder = new LearningStorage(
    { getItem: () => null, setItem: () => {} },
    bankVersion,
    bank,
  );
  const warnings: string[] = [];
  if (schemaVersion === 0)
    warnings.push(
      'Bản lưu phiên bản 0 được chuyển sang phiên bản 1, với giao diện Theo hệ thống nếu chưa có lựa chọn.',
    );
  if (
    payload.activeExam &&
    typeof payload.activeExam === 'object' &&
    'id' in payload.activeExam &&
    typeof payload.activeExam.id === 'string' &&
    payload.examHistory &&
    typeof payload.examHistory === 'object' &&
    'resultsById' in payload.examHistory &&
    payload.examHistory.resultsById &&
    typeof payload.examHistory.resultsById === 'object' &&
    Object.hasOwn(payload.examHistory.resultsById, payload.activeExam.id)
  ) {
    const duplicate = decoder.decode({
      schemaVersion: 1,
      revision: 0,
      updatedAt: at,
      data: { ...emptyLearning(bankVersion).data, activeExam: payload.activeExam },
    });
    if (!duplicate.ok) throw new Error('Phiên thi đi kèm kết quả không hợp lệ.');
    payload.activeExam = null;
    warnings.push('Bỏ phiên thi đã có kết quả trong bản sao.');
  }
  const parsed = decoder.decode({ schemaVersion, revision: 0, updatedAt: at, data: payload });
  if (!parsed.ok) throw new Error('Không thể đọc bản sao. ' + storageMessages[parsed.reason]);
  const data = parsed.envelope.data;
  const active = data.activeExam;
  if (active?.config.mode === 'official') {
    const verified = getOfficialExamConfiguration(bankVersion, active.startedAt);
    if (
      !verified ||
      JSON.stringify({ ...active.config, rulesVersion: 1 }) !== JSON.stringify(verified)
    )
      throw new Error('Phiên thi dùng cấu hình sát hạch không khả dụng.');
  }
  for (const [id, result] of Object.entries(data.examHistory.resultsById)) {
    if (
      result.config.bankVersion !== bankVersion ||
      !validExamDeck(
        bank,
        result.config,
        result.items.map((item) => item.questionId),
      ) ||
      result.verdict !== examVerdict(result.config, result.correctCount, result.items) ||
      result.items.some((item) => {
        const question = bank.getById(item.questionId);
        return (
          !question ||
          question.correctAnswerIds[0] !== item.correctAnswerIds[0] ||
          item.isBankCritical !== question.isCritical ||
          item.isCriticalForExam !==
            (result.config.mode === 'official' &&
              result.config.criticalPolicy.kind === 'fail_on_wrong' &&
              question.isCritical) ||
          (item.selectedOptionId !== null &&
            !question.options.some((option) => option.id === item.selectedOptionId))
        );
      })
    )
      throw new Error('Kết quả bài thi ' + id + ' không khớp với đề đã lưu.');
  }
  if (data.activity) {
    const totals = Object.values(data.activity.days).reduce(
      (sum, day) => ({
        correct: sum.correct + day.correctAttempts,
        wrong: sum.wrong + day.incorrectAttempts,
      }),
      { correct: 0, wrong: 0 },
    );
    const entries = Object.values(data.progress.byQuestionId);
    if (
      totals.correct > entries.reduce((sum, entry) => sum + entry.correctCount, 0) ||
      totals.wrong > entries.reduce((sum, entry) => sum + entry.wrongCount, 0)
    )
      throw new Error('Số lượt theo ngày vượt bộ đếm tiến độ tích lũy.');
  }
  return { data, exportedAt: at, schemaVersion, warnings };
}

export function backupFilename(now = Date.now()) {
  const date = new Date(now);
  const clock = [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((part) => String(part).padStart(2, '0'))
    .join('');
  return 'thib-backup-' + localDateKey(now) + '-' + clock + '.json';
}

export function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function downloadBackup(data: LearningState) {
  const now = Date.now();
  downloadText(
    backupFilename(now),
    JSON.stringify(createBackup(data, now)),
    'application/json;charset=utf-8',
  );
}

export function csvCell(value: string | number) {
  const text = String(value);
  const safe =
    typeof value === 'string' && /^[\s\uFEFF]*[=+\-@\t\r\n]/u.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function historyCsv(results: readonly ExamResult[]) {
  const headers = [
    'Exam ID',
    'Loại đề',
    'Ngày hoàn thành (UTC)',
    'Tổng số câu',
    'Câu đúng',
    'Câu sai',
    'Câu bỏ trống',
    'Tỷ lệ chính xác (%)',
    'Thời gian làm bài (giây)',
    'Kết quả',
    'Hình thức nộp bài',
  ];
  const rows = results.map((result) => [
    result.examId,
    result.config.mode === 'official' ? 'Mô phỏng sát hạch' : 'Luyện ngẫu nhiên',
    new Date(result.submittedAt).toISOString(),
    result.items.length,
    result.correctCount,
    result.wrongCount,
    result.unansweredCount,
    Number(((result.correctCount * 100) / result.items.length).toFixed(2)),
    result.elapsedMs / 1000,
    examVerdictLabel[result.verdict],
    examSubmissionLabel[result.submissionReason],
  ]);
  return '\uFEFF' + [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}
