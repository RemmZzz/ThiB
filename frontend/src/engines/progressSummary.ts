import type { Category } from '@/types/bank';
import type { LearningState, QuestionProgress } from '@/schemas/learning';

type Progress = LearningState['progress']['byQuestionId'];

export const masteryStreak = 2;
export const isMastered = (progress?: QuestionProgress) =>
  (progress?.correctStreak ?? 0) >= masteryStreak;
export const needsReview = (progress?: QuestionProgress) => progress?.lastOutcome === 'wrong';

export function learningStatus(progress?: QuestionProgress) {
  if (!progress) return 'Chưa học';
  if (needsReview(progress)) return 'Cần ôn lại';
  if (isMastered(progress)) return 'Đã nắm vững';
  return progress.correctCount > 0 ? 'Đã từng trả lời đúng' : 'Đã trả lời';
}

export function recordPracticeAnswer(
  previous: QuestionProgress | undefined,
  answer: {
    questionId: number;
    optionId: number;
    answeredAt: number;
    outcome: QuestionProgress['lastOutcome'];
  },
): QuestionProgress {
  const correct = answer.outcome === 'correct';
  const answeredAt = Math.max(answer.answeredAt, previous?.lastAnsweredAt ?? 0);
  return {
    questionId: answer.questionId,
    correctCount: (previous?.correctCount ?? 0) + Number(correct),
    wrongCount: (previous?.wrongCount ?? 0) + Number(!correct),
    correctStreak: correct ? (previous?.correctStreak ?? 0) + 1 : 0,
    lastOutcome: answer.outcome,
    lastAnsweredAt: answeredAt,
    lastWrongAt: correct ? (previous?.lastWrongAt ?? null) : answeredAt,
    lastOptionId: answer.optionId,
  };
}

export function summarizeEntries(entries: readonly QuestionProgress[]) {
  const correct = entries.reduce((sum, item) => sum + item.correctCount, 0);
  const attempts = entries.reduce((sum, item) => sum + item.correctCount + item.wrongCount, 0);
  return {
    studied: entries.length,
    attempts,
    correct,
    accuracy: attempts ? correct / attempts : 0,
    masteredCount: entries.filter(isMastered).length,
    reviewCount: entries.filter(needsReview).length,
  };
}

export function summarizeProgress(
  progress: Progress,
  categories: readonly Category[],
  criticalIds: readonly number[],
) {
  const entries = Object.values(progress);
  return {
    ...summarizeEntries(entries),
    everCorrect: entries.filter((p) => p.correctCount > 0).length,
    everWrong: entries.filter((p) => p.wrongCount > 0).length,
    oftenWrong: entries.filter((p) => p.wrongCount >= 2 && p.lastOutcome === 'wrong').length,
    mastered: criticalIds.filter((id) => isMastered(progress[id])).length,
    criticalStudied: criticalIds.filter((id) => Object.hasOwn(progress, id)).length,
    chapters: categories.map((category) => ({
      category,
      ...summarizeEntries(
        entries.filter((p) => p.questionId >= category.startId && p.questionId <= category.endId),
      ),
    })),
  };
}
