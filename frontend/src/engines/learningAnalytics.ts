import type { LearningState, PracticeScope, QuestionProgress } from '@/schemas/learning';
import type { QuestionBank } from '@/repositories/bankRepository';
import { eligibleQuestions } from './practiceEngine';
import { summarizeEntries } from './progressSummary';

export const assessmentThresholds = { sample: 10, coverage: 0.2, improve: 0.7, good: 0.85 };

export function assessCategory(studied: number, total: number, accuracy: number) {
  const threshold = Math.min(
    assessmentThresholds.sample,
    Math.ceil(total * assessmentThresholds.coverage),
  );
  if (!total || studied < threshold)
    return {
      status: 'insufficient',
      label: 'Chưa đủ dữ liệu',
      reason: 'Cần học ít nhất ' + threshold + ' câu khác nhau.',
    } as const;
  if (accuracy < assessmentThresholds.improve)
    return {
      status: 'improve',
      label: 'Cần cải thiện',
      reason: 'Độ chính xác dưới 70% sau khi đủ số câu đã học.',
    } as const;
  if (accuracy < assessmentThresholds.good)
    return {
      status: 'building',
      label: 'Đang củng cố',
      reason: 'Độ chính xác từ 70% đến dưới 85%.',
    } as const;
  return {
    status: 'good',
    label: 'Kết quả tốt',
    reason: 'Độ chính xác từ 85% sau khi đủ số câu đã học.',
  } as const;
}

function summarizeScope(total: number, entries: QuestionProgress[]) {
  const summary = summarizeEntries(entries);
  return {
    ...summary,
    total,
    unstudied: total - summary.studied,
    learning: summary.studied - summary.masteredCount - summary.reviewCount,
    wrong: summary.attempts - summary.correct,
    everWrong: entries.filter((entry) => entry.wrongCount > 0).length,
    coverage: total ? summary.studied / total : 0,
    mastery: total ? summary.masteredCount / total : 0,
  };
}

export function learningAnalytics(
  bank: QuestionBank,
  progress: LearningState['progress']['byQuestionId'],
) {
  const questions = bank.questions.getAll();
  const entries: QuestionProgress[] = [];
  const critical: QuestionProgress[] = [];
  const byCategory = new Map<number, QuestionProgress[]>();
  for (const question of questions) {
    const entry = progress[question.id];
    if (!entry) continue;
    entries.push(entry);
    if (question.isCritical) critical.push(entry);
    const group = byCategory.get(question.categoryId) ?? [];
    group.push(entry);
    byCategory.set(question.categoryId, group);
  }
  const chapters = bank.categories.getAll().map((category) => {
    const summary = summarizeScope(category.count, byCategory.get(category.id) ?? []);
    return {
      category,
      ...summary,
      assessment: assessCategory(summary.studied, summary.total, summary.accuracy),
    };
  });
  const priority = chapters
    .filter((item) => item.assessment.status === 'improve')
    .sort(
      (a, b) =>
        a.accuracy - b.accuracy ||
        b.reviewCount - a.reviewCount ||
        a.mastery - b.mastery ||
        a.coverage - b.coverage,
    );
  const needsAttention = entries
    .filter((entry) => entry.lastOutcome === 'wrong')
    .sort(
      (a, b) =>
        Number(!!bank.questions.getById(b.questionId)?.isCritical) -
          Number(!!bank.questions.getById(a.questionId)?.isCritical) ||
        b.wrongCount - a.wrongCount ||
        b.lastAnsweredAt - a.lastAnsweredAt,
    );
  return {
    overall: summarizeScope(questions.length, entries),
    critical: summarizeScope(bank.critical.count, critical),
    chapters,
    priority,
    needsAttention,
  };
}

export interface Recommendation {
  title: string;
  reason: string;
  count: number;
  scope?: PracticeScope;
}

export function learningRecommendations(
  bank: QuestionBank,
  state: LearningState,
  analytics = learningAnalytics(bank, state.progress.byQuestionId),
) {
  const result: Recommendation[] = [];
  function add(scope: PracticeScope, title: string, reason: string) {
    const count = eligibleQuestions(bank.questions, state, scope).length;
    if (count) result.push({ title, reason, count, scope });
  }
  add(
    { kind: 'critical', learning: 'review-needed' },
    'Ôn lại câu điểm liệt',
    'Kết quả gần nhất của các câu này là sai.',
  );
  add(
    { kind: 'critical', learning: 'unstudied' },
    'Học câu điểm liệt mới',
    'Các câu này chưa có lượt trả lời được xác nhận.',
  );
  add({ kind: 'regular-review' }, 'Ôn lại câu thường', 'Kết quả gần nhất của các câu này là sai.');
  for (const { category, accuracy, reviewCount } of analytics.priority)
    add(
      { kind: 'category', categoryId: category.id },
      category.name,
      'Độ chính xác ' + Math.round(accuracy * 100) + '%, có ' + reviewCount + ' câu cần ôn lại.',
    );
  add({ kind: 'unstudied' }, 'Mở rộng phạm vi ôn tập', 'Tiếp tục với những câu bạn chưa học.');
  add(
    { kind: 'unmastered' },
    'Củng cố câu chưa nắm vững',
    'Nắm vững mỗi câu bằng hai lượt đúng liên tiếp.',
  );
  if (analytics.overall.total >= 50)
    result.push({
      title: 'Thi ngẫu nhiên 50 câu',
      reason: 'Luyện làm bài với đề gồm nhiều chương.',
      count: 50,
    });
  return result;
}
