// @vitest-environment jsdom
import assert from 'node:assert/strict';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { randomDefaults } from '@/config/exams';
import { changeExam, finalizeExam, freezeExam, startExam } from '@/engines/examEngine';
import { changePractice, startPractice } from '@/engines/practiceEngine';
import type { LearningState, RandomExamConfig } from '@/schemas/learning';
import { emptyLearning, LearningStorage, storageKey } from '@/services/learningStorage';
import { useLearningStore } from '@/stores/learningStore';
import { bank } from './practiceFixture';

const questions = bank.questions;
const config: RandomExamConfig = { ...randomDefaults, bankVersion: bank.version, mode: 'random' };
const read = () => new LearningStorage(localStorage, bank.version, questions).read();

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('đọc phong bì v0 và v1 với phiên thi cũ, giữ Practice, progress, bookmark và tùy chọn', () => {
  const envelope = emptyLearning(bank.version);
  const base = startPractice(
    envelope.data,
    questions,
    { scope: { kind: 'all' }, order: 'sequential', limit: 2 },
    'practice',
    100,
    null,
  );
  const archived = changePractice(base, questions, 'practice', { kind: 'end' }, 200);
  const resumed = startPractice(
    archived,
    questions,
    { scope: { kind: 'critical' }, order: 'sequential', limit: 2 },
    'practice-next',
    201,
    null,
  );
  const data = startExam(resumed, questions, config, 'legacy-exam', 1000);
  const session = data.activeExam;
  assert(session);
  delete session.updatedAt;
  data.progress.byQuestionId[362] = {
    questionId: 362,
    correctCount: 1,
    wrongCount: 1,
    correctStreak: 1,
    lastOutcome: 'correct',
    lastAnsweredAt: 303,
    lastWrongAt: 301,
  };
  data.bookmarksByQuestionId[362] = { questionId: 362, createdAt: 300 };
  const { theme, ...settings } = data.settings;
  const old = JSON.stringify({ ...envelope, schemaVersion: 0, data: { ...data, settings } });
  localStorage.setItem(storageKey, old);
  const restored = read();
  assert(restored.ok);
  expect(restored.envelope.schemaVersion).toBe(1);
  expect(restored.envelope.data).toEqual(data);
  expect(restored.envelope.data.settings.theme).toBe(theme);
  expect(localStorage.getItem(storageKey)).toBe(old);
});

it('từ chối phương án không có thật hoặc deadline không khớp và giữ bản gốc', () => {
  const envelope = emptyLearning(bank.version);
  const data = startExam(envelope.data, questions, config, 'exam', 1000);
  const session = data.activeExam;
  assert(session);
  const id = session.questionIds.find((id) => (questions.getById(id)?.options.length ?? 4) < 4);
  assert(id);
  for (const invalid of [
    { ...session, expiresAt: 5 },
    {
      ...session,
      answersByQuestionId: { [id]: { questionId: id, optionId: 4, answeredAt: 1000 } },
    },
    { ...session, questionIds: [...session.questionIds.slice(1), 601] },
  ]) {
    const raw = JSON.stringify({ ...envelope, data: { ...data, activeExam: invalid } });
    localStorage.setItem(storageKey, raw);
    expect(read()).toEqual({ ok: false, reason: 'corrupt' });
    expect(localStorage.getItem(storageKey)).toBe(raw);
  }
});

it('hai store đọc lại cùng dữ liệu và chỉ lần finalize đầu ghi lịch sử và progress', () => {
  const storage = new LearningStorage(localStorage, bank.version, questions);
  const second = new LearningStorage(localStorage, bank.version, questions);
  const initial = storage.update((state) => startExam(state, questions, config, 'exam', 1000));
  assert(initial.ok && initial.envelope.data.activeExam);
  const id = initial.envelope.data.activeExam.questionIds[0];
  const option = questions.getById(id)?.correctAnswerIds[0];
  assert(option);
  expect(
    storage.update((data) =>
      changeExam(
        data,
        questions,
        'exam',
        { kind: 'answer', questionId: id, optionId: option },
        1100,
      ),
    ).ok,
  ).toBe(true);
  expect(storage.update((data) => freezeExam(data, 'exam', 1200, 'manual')).ok).toBe(true);
  const finish = (state: LearningState) => finalizeExam(state, questions, 'exam');
  const saved = storage.update(finish, { skipUnchanged: true });
  assert(saved.ok);
  expect(second.update(finish, { skipUnchanged: true })).toEqual(saved);
  expect(Object.keys(saved.envelope.data.examHistory.resultsById)).toEqual(['exam']);
  expect(saved.envelope.data.progress.byQuestionId[id].correctCount).toBe(1);
});

it('giữ bản đã khóa nếu kết quả vượt quota và retry sau hydrate không cộng điểm lặp', async () => {
  const store = useLearningStore.getState();
  store.hydrate(bank.version, questions);
  const id = await store.beginExam(config);
  assert(id);
  const qid = useLearningStore.getState().data.activeExam?.questionIds[0];
  assert(qid);
  const option = questions.getById(qid)?.correctAnswerIds[0];
  assert(option);
  await store.updateExam(id, { kind: 'answer', questionId: qid, optionId: option });
  const write = Storage.prototype.setItem;
  const fail = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
    this: Storage,
    key,
    raw,
  ) {
    if (key === storageKey && JSON.parse(raw).data.activeExam === null)
      throw new DOMException('quota', 'QuotaExceededError');
    write.call(this, key, raw);
  });
  await store.submitExam(id, 'manual');
  const frozen = read();
  assert(frozen.ok);
  expect(frozen.envelope.data.activeExam?.submitRequestedAt).toBeDefined();
  expect(frozen.envelope.data.examHistory.resultsById).toEqual({});
  expect(frozen.envelope.data.progress.byQuestionId).toEqual({});
  await store.updateExam(id, { kind: 'answer', questionId: qid, optionId: null });
  expect(read()).toEqual(frozen);
  fail.mockRestore();
  store.hydrate(bank.version, questions);
  await Promise.all([store.submitExam(id, 'manual'), store.submitExam(id, 'manual')]);
  const done = read();
  assert(done.ok);
  expect(done.envelope.data.activeExam).toBeNull();
  expect(done.envelope.data.progress.byQuestionId[qid].correctCount).toBe(1);
  expect(Object.keys(done.envelope.data.examHistory.resultsById)).toEqual([id]);
});
