// @vitest-environment jsdom
import assert from 'node:assert/strict';
import { afterEach, expect, it, vi } from 'vitest';
import { changePractice, currentPractice, startPractice } from '@/engines/practiceEngine';
import type { LearningState } from '@/schemas/learning';
import { emptyLearning, LearningStorage, storageKey } from '@/services/learningStorage';
import { useLearningStore } from '@/stores/learningStore';
import { bank } from './practiceFixture';

const q = bank.questions;
const create = (data: LearningState) =>
  startPractice(
    data,
    q,
    { scope: { kind: 'all' }, order: 'sequential', limit: 2 },
    'session-1',
    10,
    null,
  );
const optionId = q.getById(1)?.correctAnswerIds[0] ?? 0;
const select = (data: LearningState) =>
  changePractice(data, q, 'session-1', { kind: 'select', questionId: 1, optionId }, 11);
const confirm = (data: LearningState) =>
  changePractice(data, q, 'session-1', { kind: 'confirm', questionId: 1, optionId }, 12);
const storage = () => new LearningStorage(localStorage, bank.version, q);

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('khôi phục nháp, vị trí và khóa xác nhận lặp qua hai đối tượng storage', () => {
  const first = storage();
  const second = storage();
  expect(first.update(create).ok).toBe(true);
  expect(first.update(select).ok).toBe(true);
  expect(
    first.update((data) => changePractice(data, q, 'session-1', { kind: 'move', index: 1 }, 11)).ok,
  ).toBe(true);
  const draft = second.read();
  assert(draft.ok);
  expect(currentPractice(draft.envelope.data.progress.practiceSession)).toMatchObject({
    id: 'session-1',
    currentIndex: 1,
    selectedByQuestionId: { 1: optionId },
  });
  expect(draft.envelope.data.progress.byQuestionId).toEqual({});
  expect(
    first.update((data) => changePractice(data, q, 'session-1', { kind: 'move', index: 0 }, 11)).ok,
  ).toBe(true);
  const saved = first.update(confirm);
  assert(saved.ok);
  expect(second.update(confirm, { skipUnchanged: true })).toEqual(saved);
  expect(saved.envelope.data.progress.byQuestionId[1].correctCount).toBe(1);
});

it('giữ bản nháp và tiến độ cũ nếu ghi xác nhận bị quota, retry chỉ cộng một lần', () => {
  expect(storage().update(create).ok).toBe(true);
  expect(storage().update(select).ok).toBe(true);
  const raw = localStorage.getItem(storageKey);
  const port = {
    getItem: () => raw,
    setItem: () => {
      throw new DOMException('full', 'QuotaExceededError');
    },
  };
  expect(new LearningStorage(port, bank.version, q).update(confirm)).toEqual({
    ok: false,
    reason: 'quota',
  });
  expect(localStorage.getItem(storageKey)).toBe(raw);
  const saved = storage().update(confirm);
  assert(saved.ok);
  expect(saved.envelope.data.progress.byQuestionId[1].correctCount).toBe(1);
  expect(
    currentPractice(saved.envelope.data.progress.practiceSession)?.gradedAnswersByQuestionId[1]
      .optionId,
  ).toBe(optionId);
});

it('phát hiện xung đột revision và chặn ghi khi transaction nhìn thấy snapshot thay đổi', () => {
  expect(storage().update(create).ok).toBe(true);
  expect(storage().update(select, { expectedRevision: 0 })).toEqual({
    ok: false,
    reason: 'conflict',
  });
  const raw = localStorage.getItem(storageKey);
  const setItem = vi.fn();
  const getItem = vi.fn().mockReturnValueOnce(raw).mockReturnValueOnce(null);
  expect(new LearningStorage({ getItem, setItem }, bank.version, q).update(select)).toEqual({
    ok: false,
    reason: 'conflict',
  });
  expect(setItem).not.toHaveBeenCalled();
});

it('migrate phiên cũ, giữ bookmark và bộ đếm đã lưu, không chấm lại đáp án đã ghi', () => {
  const old = emptyLearning(bank.version);
  old.data.progress.byQuestionId[1] = {
    questionId: 1,
    correctCount: 1,
    wrongCount: 0,
    correctStreak: 1,
    lastOutcome: 'correct',
    lastAnsweredAt: 4,
    lastWrongAt: null,
  };
  old.data.bookmarksByQuestionId[2] = { questionId: 2, createdAt: 1 };
  old.data.progress.practiceSession = {
    id: 'session-1',
    scope: { kind: 'all' },
    questionIds: [1, 2],
    currentIndex: 0,
    gradedAnswersByQuestionId: { 1: { questionId: 1, optionId, answeredAt: 4 } },
    revealedQuestionIds: [1],
  };
  const raw = JSON.stringify(old);
  localStorage.setItem(storageKey, raw);
  const migrated = storage().read();
  assert(migrated.ok);
  expect(currentPractice(migrated.envelope.data.progress.practiceSession)).toMatchObject({
    modelVersion: 2,
    gradedAnswersByQuestionId: { 1: { outcome: 'correct', legacy: true } },
  });
  expect(migrated.envelope.data.bookmarksByQuestionId).toEqual(old.data.bookmarksByQuestionId);
  expect(migrated.envelope.data.progress.byQuestionId).toEqual(old.data.progress.byQuestionId);
  expect(localStorage.getItem(storageKey)).toBe(raw);
  expect(storage().update(confirm, { skipUnchanged: true })).toEqual(migrated);
  expect(
    storage().update((data) => changePractice(data, q, 'session-1', { kind: 'move', index: 1 }, 10))
      .ok,
  ).toBe(true);
  expect(
    JSON.parse(localStorage.getItem(storageKey) ?? '').data.progress.practiceSession.modelVersion,
  ).toBe(2);
});

it('từ chối phiên hỏng và giữ nguyên bản lưu, gồm đáp án ngoài câu, vị trí sai và cập nhật một phần', () => {
  const initial = emptyLearning(bank.version);
  for (const problem of [
    'invalid-option',
    'invalid-index',
    'empty-session',
    'invalid-id',
    'partial',
  ] as const) {
    const data = confirm(select(create(initial.data)));
    const session = currentPractice(data.progress.practiceSession);
    assert(session);
    if (problem === 'invalid-option') session.selectedByQuestionId[2] = 5;
    if (problem === 'invalid-index') session.currentIndex = 3;
    if (problem === 'empty-session') session.questionIds = [];
    if (problem === 'invalid-id') session.questionIds[0] = 601;
    if (problem === 'partial') data.progress.byQuestionId = {};
    const raw = JSON.stringify({ ...initial, data });
    localStorage.setItem(storageKey, raw);
    expect(storage().read()).toEqual({ ok: false, reason: 'corrupt' });
    expect(storage().update(confirm)).toEqual({ ok: false, reason: 'corrupt' });
    expect(localStorage.getItem(storageKey)).toBe(raw);
  }
  const single = startPractice(
    initial.data,
    q,
    { scope: { kind: 'question', questionId: 362 }, order: 'sequential' },
    'only-362',
    10,
    null,
  );
  const session = currentPractice(single.progress.practiceSession);
  assert(session);
  session.selectedByQuestionId[362] = 4;
  localStorage.setItem(storageKey, JSON.stringify({ ...initial, data: single }));
  expect(storage().read()).toEqual({ ok: false, reason: 'corrupt' });
});

it('tuần tự hóa nhiều lần xác nhận qua Web Locks và khóa bản lưu khi localStorage bị chặn', async () => {
  let queue = Promise.resolve();
  const request = vi.fn((_name: string, run: () => unknown) => {
    const result = queue.then(run);
    queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  });
  vi.stubGlobal('navigator', { locks: { request } });
  const store = useLearningStore.getState();
  store.hydrate(bank.version, q);
  const id = await store.beginPractice(
    { scope: { kind: 'all' }, order: 'sequential', limit: 2 },
    null,
  );
  assert(id);
  await store.updatePractice(id, { kind: 'select', questionId: 1, optionId });
  await Promise.all(
    Array.from({ length: 8 }, () =>
      store.updatePractice(id, { kind: 'confirm', questionId: 1, optionId }),
    ),
  );
  expect(request).toHaveBeenCalledTimes(10);
  expect(useLearningStore.getState().data.progress.byQuestionId[1].correctCount).toBe(1);
  expect(
    new LearningStorage(
      {
        getItem() {
          throw new Error();
        },
        setItem: vi.fn(),
      },
      bank.version,
      q,
    ).read(),
  ).toEqual({ ok: false, reason: 'unavailable' });
});
