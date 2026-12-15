import assert from 'node:assert/strict';
import { describe, expect, it } from 'vitest';
import {
  changePractice,
  currentPractice,
  eligibleQuestions,
  gradeAnswer,
  selectPracticeIds,
  startPractice,
  summarizePractice,
} from '@/engines/practiceEngine';
import { filterQuestions } from '@/engines/questionFiltering';
import {
  isMastered,
  needsReview,
  recordPracticeAnswer,
  summarizeProgress,
} from '@/engines/progressSummary';
import type { LearningState, PracticeScope } from '@/schemas/learning';
import { emptyLearning } from '@/services/learningStorage';
import { bank } from './practiceFixture';

const questions = bank.questions;
const seed = () => emptyLearning(bank.version).data;
const getSession = (data: LearningState) => {
  const session = currentPractice(data.progress.practiceSession);
  assert(session);
  return session;
};
const criticalId = bank.critical.questionIds[0];

function start(
  state = seed(),
  scope: PracticeScope = { kind: 'all' },
  limit?: number,
  id = 'practice-1',
) {
  return startPractice(state, questions, { scope, order: 'sequential', limit }, id, 1, null);
}
function answer(state: LearningState, correct: boolean, now = 2) {
  const session = getSession(state);
  const questionId = session.questionIds[session.currentIndex];
  const question = questions.getById(questionId);
  assert(question);
  const optionId = correct
    ? question.correctAnswerIds[0]
    : question.options.find((option) => !question.correctAnswerIds.includes(option.id))?.id;
  assert(optionId);
  const selected = changePractice(
    state,
    questions,
    session.id,
    { kind: 'select', questionId, optionId },
    now,
  );
  return changePractice(
    selected,
    questions,
    session.id,
    { kind: 'confirm', questionId, optionId },
    now + 1,
  );
}

describe('phạm vi và thứ tự phiên ôn', () => {
  it('giữ đủ 600 ID, gồm cả câu giống văn bản với ảnh riêng', () => {
    const session = getSession(start());
    expect(session.questionIds).toEqual(Array.from({ length: 600 }, (_, index) => index + 1));
    expect(session.questionIds).toEqual(expect.arrayContaining([389, 396]));
    expect(session.currentIndex).toBe(0);
    expect(session.gradedAnswersByQuestionId).toEqual({});
  });

  it('lấy chính xác từng chương, nhóm điểm liệt và một câu cụ thể', () => {
    for (const category of bank.categories.getAll()) {
      const session = getSession(start(seed(), { kind: 'category', categoryId: category.id }));
      expect(session.questionIds).toHaveLength(category.count);
      expect(session.questionIds[0]).toBe(category.startId);
      expect(session.questionIds.at(-1)).toBe(category.endId);
    }
    expect(getSession(start(seed(), { kind: 'critical' })).questionIds).toEqual(
      bank.critical.questionIds,
    );
    expect(getSession(start(seed(), { kind: 'question', questionId: 362 })).questionIds).toEqual([
      362,
    ]);
  });

  it('phân biệt câu từng sai đã khắc phục, câu cần ôn, chưa học và chưa nắm vững', () => {
    let state = answer(start(seed(), { kind: 'question', questionId: criticalId }), false);
    state = answer(start(state, { kind: 'question', questionId: 2 }, 1, 'second'), false);
    state = answer(start(state, { kind: 'question', questionId: 2 }, 1, 'third'), true);
    state = answer(start(state, { kind: 'question', questionId: 2 }, 1, 'fourth'), true);
    const ids = (scope: PracticeScope) =>
      eligibleQuestions(questions, state, scope).map((question) => question.id);
    expect(ids({ kind: 'wrong' })).toEqual([2, criticalId].sort((a, b) => a - b));
    expect(ids({ kind: 'review-needed' })).toEqual([criticalId]);
    expect(ids({ kind: 'unstudied' })).toHaveLength(598);
    expect(ids({ kind: 'unmastered' })).toHaveLength(599);
    expect(ids({ kind: 'critical', learning: 'review-needed' })).toEqual([criticalId]);
  });

  it('chụp ID đánh dấu, không thay phiên khi danh sách đánh dấu đổi', () => {
    const state = seed();
    state.bookmarksByQuestionId[362] = { questionId: 362, createdAt: 1 };
    const next = start(state, { kind: 'bookmarks' });
    expect(getSession(next).questionIds).toEqual([362]);
    expect(
      eligibleQuestions(questions, { ...next, bookmarksByQuestionId: {} }, { kind: 'bookmarks' }),
    ).toEqual([]);
    expect(getSession(next).questionIds).toEqual([362]);
  });

  it('từ chối phạm vi rỗng hoặc số câu ngoài giới hạn', () => {
    const state = seed();
    expect(start(state, { kind: 'bookmarks' })).toBe(state);
    for (const limit of [0, -1, 2.5, 601, NaN])
      expect(start(state, { kind: 'all' }, limit)).toBe(state);
    expect(getSession(start(state, { kind: 'all' }, 20)).questionIds).toHaveLength(20);
  });

  it('trộn Fisher–Yates xác định và giữ mảng nguồn lẫn thứ tự phương án', () => {
    const source = Object.freeze(questions.getAll().slice(0, 4));
    const original = source.map((question) => [
      question.id,
      question.options.map((option) => option.id),
    ]);
    expect(selectPracticeIds(source, 'random', undefined, () => 0)).toEqual([2, 3, 4, 1]);
    expect(selectPracticeIds([...source, source[0]], 'sequential')).toEqual([1, 2, 3, 4]);
    expect(
      source.map((question) => [question.id, question.options.map((option) => option.id)]),
    ).toEqual(original);
  });
});

describe('xác nhận, tiến độ và tổng kết', () => {
  it('so sánh đúng tập ID, từ chối lựa chọn trùng hoặc ngoài câu', () => {
    const question = questions.getById(362);
    assert(question);
    expect(gradeAnswer(question, question.correctAnswerIds)).toBe('correct');
    expect(gradeAnswer(question, [])).toBeNull();
    expect(gradeAnswer(question, [4])).toBeNull();
    expect(gradeAnswer(question, [1, 1])).toBeNull();
    expect(gradeAnswer({ ...question, correctAnswerIds: [1, 2] }, [2, 1])).toBe('correct');
  });

  it('lưu lựa chọn nháp và vị trí, chỉ cập nhật tiến độ sau xác nhận đúng một lần', () => {
    const action = {
      kind: 'select',
      questionId: 1,
      optionId: questions.getById(1)?.correctAnswerIds[0] ?? 0,
    } as const;
    const state = start(seed(), { kind: 'all' }, 2);
    const confirm = { ...action, kind: 'confirm' } as const;
    expect(changePractice(state, questions, 'practice-1', confirm, 2)).toBe(state);
    expect(changePractice(state, questions, 'practice-1', { ...action, questionId: 601 }, 2)).toBe(
      state,
    );
    expect(changePractice(state, questions, 'practice-1', { ...action, optionId: 10 }, 2)).toBe(
      state,
    );
    const selected = changePractice(state, questions, 'practice-1', action, 2);
    expect(selected.progress.byQuestionId).toEqual({});
    const move = (data: LearningState, index: number) =>
      changePractice(data, questions, 'practice-1', { kind: 'move', index }, 3);
    const returned = move(move(selected, 1), 0);
    expect(getSession(returned).selectedByQuestionId[1]).toBe(action.optionId);
    const graded = changePractice(returned, questions, 'practice-1', confirm, 4);
    expect(changePractice(graded, questions, 'practice-1', confirm, 5)).toBe(graded);
    expect(changePractice(graded, questions, 'practice-1', action, 5)).toBe(graded);
    expect(graded.progress.byQuestionId[1]).toMatchObject({
      correctCount: 1,
      wrongCount: 0,
      correctStreak: 1,
      lastOptionId: action.optionId,
    });
  });

  it('tôn trọng chế độ xem theo yêu cầu và khóa kết quả khi hoàn thành', () => {
    const state = start();
    state.settings.practiceAnswerReveal = 'on_request';
    const graded = answer(state, true);
    expect(getSession(graded).revealedQuestionIds).toEqual([]);
    expect(
      changePractice(graded, questions, 'practice-1', { kind: 'reveal', questionId: 1 }, 2).progress
        .practiceSession?.revealedQuestionIds,
    ).toEqual([1]);
    const completed = answer(start(seed(), { kind: 'question', questionId: 1 }), true);
    expect(getSession(completed).completionReason).toBe('all-answered');
    expect(answer(completed, true)).toBe(completed);
    expect(summarizePractice(getSession(completed))).toMatchObject({
      answered: 1,
      correct: 1,
      accuracy: 1,
      unansweredIds: [],
    });
  });

  it('tính mastery trên chuỗi đúng, lần sai giữ lịch sử và đặt chuỗi về 0', () => {
    let state = seed();
    for (const [index, correct] of [true, true, false, true].entries()) {
      state = answer(
        start(state, { kind: 'question', questionId: criticalId }, 1, 'id-' + index),
        correct,
        index + 2,
      );
      const p = state.progress.byQuestionId[criticalId];
      expect(isMastered(p)).toBe(index === 1);
      expect(needsReview(p)).toBe(index === 2);
      expect(p.correctCount + p.wrongCount).toBe(index + 1);
    }
    expect(state.progress.byQuestionId[criticalId]).toMatchObject({
      correctCount: 3,
      wrongCount: 1,
      correctStreak: 1,
    });
    const summary = summarizeProgress(
      state.progress.byQuestionId,
      bank.categories.getAll(),
      bank.critical.questionIds,
    );
    expect(summary).toMatchObject({
      studied: 1,
      attempts: 4,
      accuracy: 0.75,
      mastered: 0,
      reviewCount: 0,
    });
    expect(summary.chapters.reduce((n, item) => n + item.studied, 0)).toBe(1);
    expect(
      summarizeProgress({}, bank.categories.getAll(), bank.critical.questionIds),
    ).toMatchObject({ studied: 0, attempts: 0, accuracy: 0 });
  });

  it('kết thúc sớm, giữ số sai/chưa xác nhận và làm lại bằng ID mới', () => {
    const graded = answer(start(seed(), { kind: 'all' }, 2), false);
    const ended = changePractice(graded, questions, 'practice-1', { kind: 'end' }, 10);
    expect(summarizePractice(getSession(ended))).toEqual({
      answered: 1,
      correct: 0,
      wrongIds: [1],
      unansweredIds: [2],
      accuracy: 0,
    });
    const retry = startPractice(
      ended,
      questions,
      { fromId: 'practice-1', retry: 'wrong' },
      'retry',
      11,
      null,
    );
    expect(getSession(retry)).toMatchObject({
      id: 'retry',
      questionIds: [1],
      gradedAnswersByQuestionId: {},
    });
    expect(retry.progress.byQuestionId).toBe(ended.progress.byQuestionId);
    expect(retry.progress.lastPracticeSession?.id).toBe('practice-1');
    const empty = changePractice(start(), questions, 'practice-1', { kind: 'end' }, 10);
    expect(summarizePractice(getSession(empty))).toMatchObject({ answered: 0, accuracy: 0 });
  });

  it('chỉ thay phiên sau xác nhận đúng ID đang mở và giữ phiên đã thay để tổng kết', () => {
    const ongoing = start(seed(), { kind: 'all' }, 2);
    const request = { scope: { kind: 'critical' }, order: 'sequential' } as const;
    expect(startPractice(ongoing, questions, request, 'new', 4, null)).toBe(ongoing);
    const changed = startPractice(ongoing, questions, request, 'new', 4, 'practice-1');
    expect(changed.progress.lastPracticeSession).toMatchObject({
      id: 'practice-1',
      completionReason: 'replaced',
    });
    expect(getSession(changed).id).toBe('new');
  });
});

it('kết hợp tìm không dấu chữ Đ, chương, tiến độ, điểm liệt, đánh dấu và bỏ qua ID ngoài kho', () => {
  const state = seed();
  state.progress.byQuestionId[389] = recordPracticeAnswer(undefined, {
    questionId: 389,
    optionId: 1,
    outcome: 'wrong',
    answeredAt: 1,
  });
  state.bookmarksByQuestionId[389] = { questionId: 389, createdAt: 1 };
  const query = new URLSearchParams({
    q: '  ĐƯỜNG   HAI CHIỀU ',
    category: '5',
    critical: 'no',
    studied: 'review',
    bookmarked: 'yes',
    questionId: '601',
  });
  expect(
    filterQuestions(
      questions,
      'questions',
      query,
      state.progress.byQuestionId,
      state.bookmarksByQuestionId,
    ).map((question) => question.id),
  ).toEqual([389]);
});
