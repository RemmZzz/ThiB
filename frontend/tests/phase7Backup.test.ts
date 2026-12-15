// @vitest-environment jsdom
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getOfficialExamConfiguration } from '@/config/exams';
import { changeExam, finalizeExam, freezeExam, startExam } from '@/engines/examEngine';
import { changePractice, startPractice } from '@/engines/practiceEngine';
import { csvCell, createBackup, historyCsv, validateBackup } from '@/services/learningBackup';
import { deleteHistory, resetLearning, updateSettings } from '@/services/dataManagement';
import { emptyLearning, LearningStorage, storageKey } from '@/services/learningStorage';
import { useLearningStore } from '@/stores/learningStore';
import type { LearningState, RandomExamConfig } from '@/schemas/learning';
import { bank } from './practiceFixture';

const questions = bank.questions;
const start = new Date('2026-12-10T00:00:00Z').getTime();
const config: RandomExamConfig = {
  mode: 'random',
  bankVersion: bank.version,
  durationSeconds: 60,
  questionCount: 3,
  criticalCount: 0,
};
const rawBackup = (data: LearningState) => JSON.stringify(createBackup(data, start + 1000));
const validate = (raw: string) => validateBackup(raw, bank.version, questions);
const initial = () => emptyLearning(bank.version).data;

function answerExam(data: LearningState, id: string) {
  const started = startExam(data, questions, config, id, start);
  assert(started.activeExam);
  const questionId = started.activeExam.questionIds[0];
  return changeExam(
    started,
    questions,
    id,
    {
      kind: 'answer',
      questionId,
      optionId: questions.getById(questionId)!.correctAnswerIds[0],
    },
    start + 1,
  );
}

function fixture() {
  let data = initial();
  data = startPractice(
    data,
    questions,
    { scope: { kind: 'all' }, order: 'sequential', limit: 2 },
    'practice',
    start,
    null,
  );
  const optionId = questions.getById(1)!.correctAnswerIds[0];
  data = changePractice(
    data,
    questions,
    'practice',
    { kind: 'select', questionId: 1, optionId },
    start,
  );
  data = changePractice(
    data,
    questions,
    'practice',
    { kind: 'confirm', questionId: 1, optionId },
    start,
  );
  data.bookmarksByQuestionId[1] = { questionId: 1, createdAt: start };
  data = finalizeExam(
    freezeExam(answerExam(data, 'completed'), 'completed', start + 5, 'manual'),
    questions,
    'completed',
  );
  return answerExam(data, 'active');
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('sao lưu và kiểm tra cấu trúc', () => {
  it('giữ đầy đủ snapshot qua JSON, gồm phiên thi và metadata chống nộp lặp', () => {
    const data = deleteHistory(fixture());
    const raw = rawBackup(data);
    expect(JSON.parse(raw)).toMatchObject({
      format: 'thib-backup',
      backupVersion: 1,
      schemaVersion: 1,
      questionBankVersion: bank.version,
    });
    expect(raw).not.toContain('sourcePages');
    expect(raw).not.toContain('assets/questions');
    expect(rawBackup(data)).toBe(raw);
    expect(validate(raw).data).toEqual(JSON.parse(raw).payload);
  });

  it('đọc cấu hình chuyển tiếp đã xác minh và từ chối kích hoạt phiên theo quy tắc tự sửa', () => {
    const rule = getOfficialExamConfiguration(bank.version, start);
    assert(rule);
    const data = startExam(initial(), questions, rule, 'official', start);
    assert(data.activeExam?.config.mode === 'official');
    expect(validate(rawBackup(data)).data.activeExam?.config).toEqual(rule);
    data.activeExam.config.ruleId = 'b-theory-2027';
    expect(() => validate(rawBackup(data))).toThrow(/sát hạch/);
  });

  it('di trú theme v0 đồng thời giữ dữ liệu và không suy diễn ngày học', () => {
    const data = initial();
    const { theme, ...settings } = data.settings;
    expect(theme).toBe('system');
    const raw = JSON.stringify({
      ...createBackup(data),
      schemaVersion: 0,
      payload: { ...data, settings },
    });
    const parsed = validate(raw);
    expect(parsed.data.settings.theme).toBe('system');
    expect(parsed.data.activity).toBeUndefined();
    expect(parsed.warnings).toHaveLength(1);
  });

  it.each([
    ['JSON hỏng', () => '{'],
    ['sai định dạng', () => '{}'],
    [
      'phiên bản tương lai',
      () => JSON.stringify({ ...createBackup(initial()), schemaVersion: 99 }),
    ],
    [
      'ngân hàng khác',
      () => JSON.stringify({ ...createBackup(initial()), questionBankVersion: 'other' }),
    ],
    ['ngày sai', () => JSON.stringify({ ...createBackup(initial()), exportedAt: 'hôm qua' })],
    [
      'khóa trùng',
      () => rawBackup(initial()).replace('"format":', '"format":"thib-backup","format":'),
    ],
    [
      'prototype',
      () => rawBackup(initial()).replace('"payload":{', '"payload":{"\\u005f_proto__":{},'),
    ],
    ['thiếu trường', () => rawBackup(initial()).replace('"settings":', '"missing":')],
    ['tệp lớn', () => ' '.repeat(16 * 1024 * 1024 + 1)],
  ])('từ chối %s', (_name, build) => expect(() => validate(build())).toThrow());

  it.each([
    [
      'ID câu hỏi',
      (data: LearningState) => {
        data.bookmarksByQuestionId[601] = { questionId: 601, createdAt: start };
      },
    ],
    [
      'option ngoài ngân hàng',
      (data: LearningState) => {
        const result = data.examHistory.resultsById.completed;
        const item = result.items.find((target) => target.outcome === 'correct')!;
        const q = questions.getById(item.questionId)!;
        item.selectedOptionId = q.options.length + 1;
      },
    ],
    [
      'trùng Exam ID',
      (data: LearningState) => {
        data.examHistory.resultsById.other = data.examHistory.resultsById.completed;
      },
    ],
    [
      'bộ đếm âm',
      (data: LearningState) => {
        data.progress.byQuestionId[1].correctCount = -1;
      },
    ],
    [
      'sai số đúng',
      (data: LearningState) => {
        data.examHistory.resultsById.completed.correctCount++;
      },
    ],
    [
      'deadline sai',
      (data: LearningState) => {
        data.activeExam!.expiresAt = data.activeExam!.startedAt;
      },
    ],
  ] as const)('từ chối %s', (_name, modify) => {
    const data = fixture();
    modify(data);
    expect(() => validate(rawBackup(data))).toThrow();
  });

  it('loại phiên cũ đã có kết quả và không cộng lại', () => {
    const data = fixture();
    const active = data.activeExam!;
    const frozen = freezeExam(data, active.id, start + 400, 'manual');
    const completed = finalizeExam(frozen, questions, active.id);
    const restored = validate(rawBackup({ ...completed, activeExam: active }));
    expect(restored.data.activeExam).toBeNull();
    expect(restored.warnings).toHaveLength(1);
    expect(restored.data.progress).toEqual(completed.progress);
  });

  it('tạo CSV tiếng Việt với BOM, dùng dấu nháy kép và vô hiệu hóa công thức', () => {
    const record = fixture().examHistory.resultsById.completed;
    expect(historyCsv([record])).toContain('\uFEFF"Exam ID","Loại đề"');
    expect(historyCsv([record])).toContain('"Luyện ngẫu nhiên"');
    expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"');
    expect(csvCell(' =SUM(1,2)')).toBe('"\' =SUM(1,2)"');
    expect(csvCell('@HYPERLINK')).toBe('"\'@HYPERLINK"');
  });
});

describe('giao dịch thay thế và reset', () => {
  it('giữ bản lưu khi quota, retry import hợp lệ và chốt đề hết hạn đúng một lần', async () => {
    const store = useLearningStore.getState();
    store.hydrate(bank.version, questions);
    await store.toggleBookmark(7);
    const before = localStorage.getItem(storageKey);
    const incoming = validate(rawBackup(fixture())).data;
    const deadline = incoming.activeExam?.expiresAt;
    const target = store.prepareRestore();
    const fail = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(await store.restoreBackup(incoming, target)).toBe(false);
    expect(localStorage.getItem(storageKey)).toBe(before);
    expect(useLearningStore.getState().data.bookmarksByQuestionId[7]).toBeDefined();
    fail.mockRestore();
    expect(await store.restoreBackup(incoming, target)).toBe(true);
    expect(useLearningStore.getState().data.activeExam?.expiresAt).toBe(deadline);
    await store.submitExam('active', 'timeout');
    const saved = useLearningStore.getState().data;
    expect(saved.examHistory.resultsById.active.submittedAt).toBe(deadline);
    expect(saved.examHistory.resultsById.active.submissionReason).toBe('timeout');
    await store.submitExam('active', 'timeout');
    store.hydrate(bank.version, questions);
    expect(useLearningStore.getState().data).toEqual(JSON.parse(JSON.stringify(saved)));
  });

  it('chặn revision đã đổi và generation cũ dù phiên được nhập lại cùng ID', async () => {
    const store = useLearningStore.getState();
    store.hydrate(bank.version, questions);
    const data = validate(rawBackup(fixture())).data;
    const staleTarget = store.prepareRestore();
    await store.toggleBookmark(2);
    expect(await store.restoreBackup(data, staleTarget)).toBe(false);
    expect(await store.restoreBackup(data, store.prepareRestore())).toBe(true);
    const a = new LearningStorage(localStorage, bank.version, questions);
    const b = new LearningStorage(localStorage, bank.version, questions);
    const observed = a.read();
    assert(observed.ok);
    const frozen = b.update((snapshot) => freezeExam(snapshot, 'active', start + 800, 'manual'));
    assert(frozen.ok);
    store.hydrate(bank.version, questions);
    expect(await store.restoreBackup(data, store.prepareRestore())).toBe(true);
    const outcome = a.update((snapshot) => finalizeExam(snapshot, questions, 'active'), {
      expectedGeneration: { value: observed.envelope.data.generation },
    });
    expect(outcome).toEqual({ ok: false, reason: 'conflict' });
    expect(useLearningStore.getState().data.activeExam?.submitRequestedAt).toBeUndefined();
  });

  it('chỉ thay bản lưu lỗi sau xác nhận và giữ key khác', async () => {
    const store = useLearningStore.getState();
    localStorage.setItem(storageKey, 'bad');
    localStorage.setItem('unrelated', 'keep');
    store.hydrate(bank.version, questions);
    expect(useLearningStore.getState().readError).toBeTruthy();
    const target = store.prepareRestore();
    localStorage.setItem(storageKey, 'changed');
    expect(await store.restoreBackup(initial(), target)).toBe(false);
    expect(localStorage.getItem(storageKey)).toBe('changed');
    expect(await store.restoreBackup(initial(), store.prepareRestore())).toBe(true);
    localStorage.setItem(storageKey, 'bad again');
    store.hydrate(bank.version, questions);
    expect(await store.resetData('all')).toBe(true);
    expect(useLearningStore.getState().readError).toBeNull();
    expect(localStorage.getItem('unrelated')).toBe('keep');
  });

  it('lưu mặc định qua reload và không đổi đáp án, deadline hoặc danh sách phiên cũ', async () => {
    const store = useLearningStore.getState();
    store.hydrate(bank.version, questions);
    const data = fixture();
    expect(await store.restoreBackup(validate(rawBackup(data)).data, store.prepareRestore())).toBe(
      true,
    );
    const practice = { order: 'random', limit: 12, autoAdvance: true } as const;
    const randomExam = { questionCount: 11, durationSeconds: 300, criticalCount: 2, untimed: true };
    expect(
      await store.saveSettings({ practice, practiceAnswerReveal: 'on_request', randomExam }),
    ).toBe(true);
    for (const invalid of [{ questionCount: 601 }, { durationSeconds: 0 }, { criticalCount: 12 }])
      expect(await store.saveSettings({ randomExam: { ...randomExam, ...invalid } })).toBe(false);
    store.hydrate(bank.version, questions);
    expect(useLearningStore.getState().data.settings).toMatchObject({ practice, randomExam });
    expect(useLearningStore.getState().data.activeExam).toEqual(data.activeExam);
    expect(useLearningStore.getState().data.progress.practiceSession).toMatchObject({
      questionIds: [1, 2],
      answerReveal: 'immediate',
      autoAdvance: false,
    });
    expect(await store.resetData('settings')).toBe(true);
    expect(useLearningStore.getState().data.settings).toEqual(initial().settings);
    expect(useLearningStore.getState().data.progress.byQuestionId).toEqual(
      data.progress.byQuestionId,
    );
  });

  it('reset từng phạm vi và giữ dữ liệu liên quan nhất quán', () => {
    const data = fixture();
    expect(resetLearning(data, 'bookmarks', 'next')).toEqual({
      ...data,
      bookmarksByQuestionId: {},
    });
    expect(resetLearning(data, 'history', 'next')).toEqual(deleteHistory(data));
    const reset = resetLearning(data, 'progress', 'next');
    expect(reset).toMatchObject({
      activeExam: null,
      progress: initial().progress,
      examHistory: data.examHistory,
      bookmarksByQuestionId: data.bookmarksByQuestionId,
    });
    expect(reset.activity).toBeUndefined();
    expect(resetLearning(data, 'all', 'next')).toEqual({ ...initial(), generation: 'next' });
    expect(updateSettings(data, initial().settings).activeExam).toBe(data.activeExam);
  });
});
