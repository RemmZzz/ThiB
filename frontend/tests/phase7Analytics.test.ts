import assert from 'node:assert/strict';
import { describe, expect, it } from 'vitest';
import { startExam, changeExam, finalizeExam, freezeExam } from '@/engines/examEngine';
import {
  defaultHistoryFilters,
  examTrend,
  filterHistory,
  historyPage,
  passRate,
  summarizeExams,
} from '@/engines/examHistory';
import { activitySummary, localDateKey, offsetDay } from '@/engines/learningActivity';
import {
  assessCategory,
  learningAnalytics,
  learningRecommendations,
} from '@/engines/learningAnalytics';
import { currentPractice, changePractice, startPractice } from '@/engines/practiceEngine';
import { recordPracticeAnswer } from '@/engines/progressSummary';
import { deleteHistory } from '@/services/dataManagement';
import { emptyLearning } from '@/services/learningStorage';
import type { ExamResult, LearningState } from '@/schemas/learning';
import { getOfficialExamConfiguration } from '@/config/exams';
import { bank } from './practiceFixture';

const fixtures = () => emptyLearning(bank.version).data;
const questions = bank.questions;
const today = new Date(2026, 11, 10, 12).getTime();

function result(state: LearningState, id: string, count: number, now: number, correct: number) {
  let data = startExam(
    state,
    questions,
    {
      mode: 'random',
      bankVersion: bank.version,
      questionCount: count,
      durationSeconds: null,
      criticalCount: 0,
    },
    id,
    now,
  );
  assert(data.activeExam);
  for (const [index, questionId] of data.activeExam.questionIds.slice(0, correct).entries()) {
    const optionId = questions.getById(questionId)!.correctAnswerIds[0];
    data = changeExam(data, questions, id, { kind: 'move', index }, now + 1);
    data = changeExam(data, questions, id, { kind: 'answer', questionId, optionId }, now + 1);
  }
  return finalizeExam(freezeExam(data, id, now + 2000, 'manual'), questions, id);
}

describe('lịch sử và thống kê đề thi', () => {
  const a = result(fixtures(), 'short', 2, today, 1);
  const b = result(a, 'long', 10, today - 86_400_000, 2);
  const official = getOfficialExamConfiguration(bank.version, today);
  assert(official);
  const c = startExam(b, questions, official, 'official', today);
  const exam = c.activeExam;
  assert(exam);
  let attempted = c;
  for (const [index, questionId] of exam.questionIds.entries()) {
    if (exam.criticalQuestionIds.includes(questionId)) continue;
    attempted = changeExam(attempted, questions, 'official', { kind: 'move', index }, today + 1);
    attempted = changeExam(
      attempted,
      questions,
      'official',
      {
        kind: 'answer',
        questionId,
        optionId: questions.getById(questionId)!.correctAnswerIds[0],
      },
      today + 1,
    );
  }
  const completed = finalizeExam(
    freezeExam(attempted, 'official', today + 6000, 'manual'),
    questions,
    'official',
  );
  const results = Object.values(completed.examHistory.resultsById);

  it('kết hợp loại đề, kết quả và ngày địa phương, sắp xếp theo tỷ lệ chứ không theo điểm', () => {
    expect(
      filterHistory(
        results,
        {
          ...defaultHistoryFilters,
          mode: 'official',
          verdict: 'needs_verification',
          period: 'today',
        },
        today,
      ).filtered.map((r) => r.examId),
    ).toEqual(['official']);
    expect(
      filterHistory(
        results,
        { ...defaultHistoryFilters, mode: 'random', sort: 'highest' },
        today,
      ).filtered.map((r) => r.examId),
    ).toEqual(['short', 'long']);
    expect(
      filterHistory(
        results,
        {
          ...defaultHistoryFilters,
          mode: 'random',
          period: 'custom',
          from: offsetDay(today, -1),
          to: offsetDay(today, -1),
        },
        today,
      ).filtered.map((r) => r.examId),
    ).toEqual(['long']);
    expect(
      filterHistory(
        results,
        {
          ...defaultHistoryFilters,
          period: 'custom',
          from: localDateKey(today),
          to: offsetDay(today, -1),
        },
        today,
      ),
    ).toEqual({ invalid: true, filtered: [] });
  });

  it('phân trang co về trang hợp lệ khi số bản ghi giảm', () => {
    expect(historyPage(results, 2, 2)).toEqual({ index: 1, count: 2, items: [results[2]] });
    expect(historyPage(results.slice(0, 2), 1, 2)).toEqual({
      index: 0,
      count: 1,
      items: results.slice(0, 2),
    });
  });

  it('tách tỷ lệ gộp, trung bình theo đề và kết luận sát hạch', () => {
    const random = summarizeExams(results.slice(0, 2));
    expect(random).toMatchObject({ mean: 0.35, pooled: 0.25, high: 0.5, low: 0.2, unanswered: 9 });
    const all = summarizeExams(results);
    expect(all.official).toEqual({ total: 1, passed: 0, failed: 0, unknown: 1 });
    expect(passRate(all.official)).toBeNull();
    const resolved: ExamResult[] = [
      { ...results[2], verdict: 'passed' },
      { ...results[2], verdict: 'failed' },
      ...results,
    ];
    expect(passRate(summarizeExams(resolved).official)).toBe(0.5);
    expect(summarizeExams([])).toMatchObject({ mean: null, pooled: null, averageMs: null });
    expect(examTrend(results, 1, today)).toMatchObject([{ day: localDateKey(today), count: 2 }]);
  });

  it('xóa kết quả giữ tiến độ, thống kê ngày và chặn tái sử dụng ID', () => {
    const deleted = deleteHistory(completed, ['short']);
    expect(deleted.progress).toBe(completed.progress);
    expect(deleted.activity).toBe(completed.activity);
    expect(deleted.examHistory.deletedById).toEqual({ short: true });
    expect(summarizeExams(Object.values(deleted.examHistory.resultsById)).count).toBe(2);
    expect(startExam(deleted, questions, results[0].config, 'short', today)).toBe(deleted);
  });
});

describe('phân tích học tập', () => {
  it.each([
    [1, 180, 1, 'insufficient'],
    [4, 25, 1, 'insufficient'],
    [5, 25, 0.69, 'improve'],
    [10, 180, 0.7, 'building'],
    [10, 180, 0.849, 'building'],
    [10, 180, 0.85, 'good'],
  ] as const)('phân loại %i/%i câu, tỷ lệ %f', (studied, total, accuracy, status) => {
    expect(assessCategory(studied, total, accuracy).status).toBe(status);
  });

  it('đếm ID duy nhất, mức nắm vững và tỷ lệ theo lượt trên ngân hàng thật', () => {
    const state = fixtures();
    const critical = bank.critical.questionIds[0];
    const regular = questions.getAll().find((item) => !item.isCritical)!;
    const progress = state.progress.byQuestionId;
    for (const outcome of ['wrong', 'correct', 'correct'] as const) {
      progress[critical] = recordPracticeAnswer(progress[critical], {
        questionId: critical,
        optionId: 1,
        answeredAt: today,
        outcome,
      });
    }
    progress[regular.id] = recordPracticeAnswer(undefined, {
      questionId: regular.id,
      optionId: 1,
      answeredAt: today,
      outcome: 'wrong',
    });
    const analytics = learningAnalytics(bank, progress);
    expect(analytics.overall).toMatchObject({
      studied: 2,
      attempts: 4,
      masteredCount: 1,
      reviewCount: 1,
      accuracy: 0.5,
      coverage: 2 / 600,
      mastery: 1 / 600,
    });
    expect(analytics.critical).toMatchObject({
      total: 60,
      studied: 1,
      mastery: 1 / 60,
      everWrong: 1,
      wrong: 1,
    });
    expect(analytics.chapters.map((item) => item.total)).toEqual([180, 25, 58, 37, 185, 115]);
    expect(
      learningRecommendations(bank, state, analytics)
        .slice(0, 2)
        .map((item) => [item.scope, item.count]),
    ).toEqual([
      [{ kind: 'critical', learning: 'unstudied' }, 59],
      [{ kind: 'regular-review' }, 1],
    ]);
    expect(learningRecommendations(bank, fixtures()).every((item) => item.count > 0)).toBe(true);
    expect(learningAnalytics(bank, {}).overall.accuracy).toBe(0);
  });

  it('ghi hoạt động địa phương khi xác nhận, qua nửa đêm và không ghi lại khi mở đáp án', () => {
    const before = new Date(2026, 11, 9, 23, 59).getTime();
    const after = new Date(2026, 11, 10, 0, 1).getTime();
    const base = fixtures();
    base.settings.practice = { order: 'sequential', limit: 3, autoAdvance: true };
    let data = startPractice(
      base,
      questions,
      { scope: { kind: 'all' }, order: 'sequential', limit: 3 },
      'practice',
      before - 100,
      null,
    );
    expect(data.activity).toBeUndefined();
    for (const time of [before, after]) {
      const session = currentPractice(data.progress.practiceSession)!;
      const questionId = session.questionIds[session.currentIndex];
      const optionId = questions.getById(questionId)!.correctAnswerIds[0];
      const selected = changePractice(
        data,
        questions,
        session.id,
        { kind: 'select', questionId, optionId },
        time,
      );
      expect(selected.activity).toBe(data.activity);
      const next = changePractice(
        selected,
        questions,
        session.id,
        { kind: 'confirm', questionId, optionId },
        time,
      );
      expect(
        changePractice(
          next,
          questions,
          session.id,
          { kind: 'confirm', questionId, optionId },
          time,
        ),
      ).toBe(next);
      expect(
        changePractice(next, questions, session.id, { kind: 'reveal', questionId }, time).activity,
      ).toBe(next.activity);
      data = next;
    }
    expect(data.activity?.days[localDateKey(before)]?.practiceAttempts).toBe(1);
    expect(data.activity?.days[localDateKey(after)]?.correctAttempts).toBe(1);
    expect(activitySummary(data.activity, after)).toMatchObject({
      streak: 2,
      latest: localDateKey(after),
    });
    expect(currentPractice(data.progress.practiceSession)?.currentIndex).toBe(2);
  });
});
