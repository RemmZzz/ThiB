import assert from 'node:assert/strict';
import { expect, it } from 'vitest';
import { getOfficialExamConfiguration, randomDefaults } from '@/config/exams';
import {
  changeExam,
  examDeck,
  examResult,
  examStatistics,
  finalizeExam,
  freezeExam,
  remainingExamMs,
  startExam,
} from '@/engines/examEngine';
import { startPractice } from '@/engines/practiceEngine';
import { createExamClock } from '@/features/exams/examClock';
import type { ExamConfig, LearningState, RandomExamConfig } from '@/schemas/learning';
import { emptyLearning } from '@/services/learningStorage';
import { bank } from './practiceFixture';

const startAt = Date.parse('2026-12-01T04:00:00Z');
const repo = bank.questions;
const initial = () => emptyLearning(bank.version).data;
const random: RandomExamConfig = {
  ...randomDefaults,
  mode: 'random',
  bankVersion: bank.version,
  rulesVersion: 1,
};
const official = () => {
  const config = getOfficialExamConfiguration(bank.version, startAt);
  assert(config);
  return config;
};
const sessionOf = (state: LearningState) => {
  assert(state.activeExam);
  return state.activeExam;
};
function start(config: ExamConfig = random, state = initial(), id = 'exam-1') {
  return startExam(state, repo, config, id, startAt, { random: () => 0.42 });
}
function answer(state: LearningState, index: number, correct: boolean, at = startAt + 100) {
  const session = sessionOf(state);
  const questionId = session.questionIds[index];
  const question = repo.getById(questionId);
  assert(question);
  const optionId = correct
    ? question.correctAnswerIds[0]
    : question.options.find((option) => !question.correctAnswerIds.includes(option.id))?.id;
  assert(optionId);
  const moved = changeExam(state, repo, session.id, { kind: 'move', index }, at);
  return changeExam(moved, repo, session.id, { kind: 'answer', questionId, optionId }, at);
}
function submit(state: LearningState, at = startAt + 999) {
  const { id } = sessionOf(state);
  return finalizeExam(freezeExam(state, id, at, 'manual'), repo, id);
}

it('lấy đúng 50 ID duy nhất và chính xác một câu điểm liệt bằng RNG xác định', () => {
  const snapshot = JSON.stringify(repo.getAll());
  const deck = examDeck(repo, random, () => 0.42);
  expect(deck).toEqual(examDeck(repo, random, () => 0.42));
  expect(deck).toHaveLength(50);
  expect(new Set(deck).size).toBe(50);
  expect(deck.filter((id) => repo.getById(id)?.isCritical)).toHaveLength(1);
  expect(JSON.stringify(repo.getAll())).toBe(snapshot);
  expect(examDeck(repo, { ...random, questionCount: 600, criticalCount: 60 })).toEqual(
    expect.arrayContaining([389, 396]),
  );
});

it('chặn số câu rỗng, thời lượng ngoài giới hạn hoặc số điểm liệt không khả thi', () => {
  const data = initial();
  for (const config of [
    { ...random, questionCount: 0 },
    { ...random, questionCount: 50.1 },
    { ...random, questionCount: 600, criticalCount: 1 },
    { ...random, criticalCount: 51 },
    { ...random, durationSeconds: 1 },
    { ...random, bankVersion: 'other' },
  ])
    expect(start(config, data)).toBe(data);
  const exam = sessionOf(start({ ...random, questionCount: 100, criticalCount: 0 }));
  expect(exam.questionIds.every((id) => !repo.getById(id)?.isCritical)).toBe(true);
});

it('xác minh cấu hình theo ngày Việt Nam và ngân hàng, khóa cấu hình 2027', () => {
  expect(getOfficialExamConfiguration(bank.version, startAt)?.durationSeconds).toBe(1200);
  expect(getOfficialExamConfiguration('other', startAt)).toBeUndefined();
  for (const value of ['2025-05-31T16:59:59Z', '2027-02-28T17:00:00Z', '2027-06-01T00:00:00Z'])
    expect(getOfficialExamConfiguration(bank.version, Date.parse(value))).toBeUndefined();
  expect(
    getOfficialExamConfiguration(bank.version, Date.parse('2027-02-28T16:59:59Z')),
  ).toBeDefined();
  const invalid = { ...official(), effectiveFrom: '2027-01-01' };
  expect(start(invalid).activeExam).toBeNull();
  expect(
    start({ ...official(), status: 'pending' } as unknown as ExamConfig).activeExam,
  ).toBeNull();
});

it('phân bổ 29 câu thường theo chương và lấy riêng một câu điểm liệt', () => {
  const rule = official();
  const session = sessionOf(start(rule));
  expect(session.questionIds).toHaveLength(30);
  expect(session.criticalQuestionIds).toHaveLength(1);
  const ordinary = session.questionIds.filter((id) => !repo.getById(id)?.isCritical);
  expect(
    bank.categories
      .getAll()
      .map(
        (category) => ordinary.filter((id) => repo.getById(id)?.categoryId === category.id).length,
      ),
  ).toEqual([8, 1, 1, 1, 9, 9]);
  const limited = {
    getAll: () => repo.getAll().filter((question) => question.categoryId !== 6),
    getById: (id: number) => repo.getById(id),
  };
  expect(examDeck(limited, rule)).toEqual([]);
  expect(start({ ...rule, categoryQuotas: rule.categoryQuotas.slice(1) }).activeExam).toBeNull();
  rule.categoryQuotas[0].count = 0;
  expect(session.config.mode === 'official' && session.config.categoryQuotas[0].count).toBe(8);
});

it('chọn, đổi, bỏ, di chuyển và đánh dấu mà chưa cập nhật tiến độ hay bookmark', () => {
  const data = start();
  const original = sessionOf(data);
  const id = original.questionIds[0];
  const picked = answer(data, 0, true);
  const changed = answer(picked, 0, false);
  expect(sessionOf(changed).answersByQuestionId[id].optionId).not.toBe(
    sessionOf(picked).answersByQuestionId[id].optionId,
  );
  const mark = changeExam(
    changed,
    repo,
    original.id,
    { kind: 'mark', questionId: id },
    startAt + 200,
  );
  expect(sessionOf(mark).reviewQuestionIds).toEqual([id]);
  expect(mark.bookmarksByQuestionId).toEqual({});
  const cleared = changeExam(
    mark,
    repo,
    original.id,
    { kind: 'answer', questionId: id, optionId: null },
    startAt + 201,
  );
  expect(sessionOf(cleared).answersByQuestionId).toEqual({});
  expect(cleared.progress.byQuestionId).toEqual({});
  expect(
    changeExam(
      cleared,
      repo,
      original.id,
      { kind: 'answer', questionId: id, optionId: 99 },
      startAt + 202,
    ),
  ).toBe(cleared);
});

it('hạn 35/20 phút và không giới hạn đều tính từ timestamp, không từ số nhịp UI', () => {
  expect(remainingExamMs(sessionOf(start()), startAt + 53120)).toBe(35 * 60000 - 53120);
  expect(remainingExamMs(sessionOf(start(official())), startAt + 40000)).toBe(20 * 60000 - 40000);
  const exam = start({ ...random, durationSeconds: null });
  expect(remainingExamMs(sessionOf(exam), startAt + 8e7)).toBeNull();
  expect(freezeExam(exam, 'exam-1', startAt + 8e7, 'timeout')).toBe(exam);
  expect(examResult(submit(exam, startAt + 8e7), 'exam-1')?.submissionReason).toBe('manual');
});

it('đồng hồ không lùi trong tab và tiếp tục cập nhật khi wall clock nhảy tới', () => {
  let wall = 10000;
  let tick = 0;
  const clock = createExamClock(
    () => wall,
    () => tick,
  );
  expect(clock()).toBe(10000);
  wall -= 5000;
  tick += 400;
  expect(clock()).toBe(10400);
  wall = 19000;
  expect(clock()).toBe(19000);
});

it('khóa đáp án tại deadline và nộp timeout với thời lượng chốt tại hạn', () => {
  const data = answer(start(), 0, true);
  const exam = sessionOf(data);
  assert(exam.expiresAt !== null);
  const late = changeExam(
    data,
    repo,
    exam.id,
    { kind: 'answer', questionId: exam.questionIds[0], optionId: null },
    exam.expiresAt,
  );
  expect(late).toBe(data);
  expect(freezeExam(data, exam.id, exam.expiresAt - 1, 'timeout')).toBe(data);
  const frozen = freezeExam(data, exam.id, exam.expiresAt + 60000, 'manual');
  expect(freezeExam(frozen, exam.id, exam.expiresAt + 60001, 'timeout')).toBe(frozen);
  const saved = finalizeExam(frozen, repo, exam.id);
  expect(examResult(saved, exam.id)).toMatchObject({
    correctCount: 1,
    submittedAt: exam.expiresAt,
    elapsedMs: 2100000,
    submissionReason: 'timeout',
  });
  expect(finalizeExam(saved, repo, exam.id)).toBe(saved);
  expect(changeExam(saved, repo, exam.id, { kind: 'move', index: 1 }, exam.expiresAt)).toBe(saved);
});

it('mẫu số là toàn đề và chỉ lựa chọn có đáp án mới tạo tiến độ', () => {
  const data = start({ ...random, questionCount: 4 });
  const first = sessionOf(data).questionIds;
  const final = submit(answer(answer(data, 0, true), 1, false));
  const result = examResult(final, 'exam-1');
  assert(result);
  expect(result).toMatchObject({
    correctCount: 1,
    wrongCount: 1,
    unansweredCount: 2,
    verdict: 'practice',
  });
  expect(examStatistics(result)).toMatchObject({
    total: 4,
    answered: 2,
    accuracy: 0.25,
    completion: 0.5,
  });
  expect(Object.keys(final.progress.byQuestionId).map(Number).sort()).toEqual(
    first.slice(0, 2).sort(),
  );
  expect(final.progress.byQuestionId[first[1]].lastOutcome).toBe('wrong');
});

it('chấm toàn đúng, toàn sai và bỏ trống, lưu tổng điểm nhất quán', () => {
  for (const mode of ['correct', 'wrong', 'unanswered']) {
    let data = start({ ...random, questionCount: 4 });
    if (mode !== 'unanswered')
      for (let i = 0; i < 4; i++) data = answer(data, i, mode === 'correct');
    const result = examResult(submit(data), 'exam-1');
    assert(result);
    expect(result.correctCount + result.wrongCount + result.unansweredCount).toBe(4);
    expect(result.items.every((item) => item.outcome === mode)).toBe(true);
  }
});

it('sát hạch xử lý 26/27 điểm và ba trường hợp điểm liệt từ snapshot', () => {
  for (const [score, critical, verdict] of [
    [26, 'unanswered', 'failed'],
    [27, 'unanswered', 'needs_verification'],
    [27, 'wrong', 'failed'],
    [27, 'correct', 'passed'],
    [30, 'correct', 'passed'],
  ] as const) {
    let state = start(official());
    let ordinaryCorrect = score - Number(critical === 'correct');
    sessionOf(state).questionIds.forEach((id, index) => {
      if (repo.getById(id)?.isCritical) {
        if (critical !== 'unanswered') state = answer(state, index, critical === 'correct');
      } else if (ordinaryCorrect-- > 0) state = answer(state, index, true);
    });
    expect(examResult(submit(state), 'exam-1')).toMatchObject({ correctCount: score, verdict });
  }
});

it('phải xác nhận thay phiên và replay giữ thứ tự, xóa nháp, tạo deadline mới', () => {
  const first = answer(start(), 0, true);
  expect(start(random, first, 'other')).toBe(first);
  expect(
    startExam(first, repo, random, 'other', startAt + 1, { replaceId: 'exam-1' }).activeExam?.id,
  ).toBe('other');
  const history = submit(first);
  const repeat = startExam(history, repo, random, 'retry', startAt + 1000, { replayId: 'exam-1' });
  expect(sessionOf(repeat)).toMatchObject({
    id: 'retry',
    replayOfExamId: 'exam-1',
    questionIds: sessionOf(first).questionIds,
    answersByQuestionId: {},
    expiresAt: startAt + 2101000,
  });
  expect(repeat.examHistory).toBe(history.examHistory);
  const repeated = submit(answer(repeat, 0, true, startAt + 1100), startAt + 2000);
  const qid = sessionOf(repeat).questionIds[0];
  expect(repeated.progress.byQuestionId[qid]).toMatchObject({ correctCount: 2, correctStreak: 2 });
});

it('tạo phiên Practice từ đúng danh sách câu sai hoặc bỏ trống của kết quả', () => {
  const data = answer(start({ ...random, questionCount: 3 }), 0, false);
  const final = submit(data);
  const [wrong, ...unanswered] = sessionOf(data).questionIds;
  expect(
    startPractice(final, repo, { examId: 'exam-1', retry: 'wrong' }, 'practice', startAt, null)
      .progress.practiceSession?.questionIds,
  ).toEqual([wrong]);
  expect(
    startPractice(final, repo, { examId: 'exam-1', retry: 'unanswered' }, 'practice', startAt, null)
      .progress.practiceSession?.questionIds,
  ).toEqual(unanswered);
});
