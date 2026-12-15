import { isMastered, needsReview } from './progressSummary';
import type { LearningState, QuestionProgress } from '@/schemas/learning';
import type { QuestionRepository } from '@/repositories/QuestionRepository';

export type QuestionView = 'questions' | 'critical' | 'wrong' | 'bookmarks';
export const learningFilters = [
  ['yes', 'Đã học'],
  ['no', 'Chưa học'],
  ['wrong', 'Từng trả lời sai'],
  ['review', 'Cần ôn lại'],
  ['resolved', 'Đã khắc phục'],
  ['mastered', 'Đã nắm vững'],
  ['unmastered', 'Chưa nắm vững'],
] as const;

function matchesLearning(progress: QuestionProgress | undefined, filter: string | null) {
  switch (filter) {
    case 'yes':
      return !!progress;
    case 'no':
      return !progress;
    case 'wrong':
      return (progress?.wrongCount ?? 0) > 0;
    case 'review':
      return needsReview(progress);
    case 'resolved':
      return (progress?.wrongCount ?? 0) > 0 && !needsReview(progress);
    case 'mastered':
      return isMastered(progress);
    case 'unmastered':
      return !isMastered(progress);
    default:
      return true;
  }
}

export function filterQuestions(
  repository: QuestionRepository,
  kind: QuestionView,
  query: URLSearchParams,
  progress: LearningState['progress']['byQuestionId'],
  bookmarks: LearningState['bookmarksByQuestionId'],
) {
  const search = query.get('q') ?? '';
  const category = query.get('category');
  const critical = query.get('critical');
  const learning = query.get('studied');
  const bookmark = query.get('bookmarked');
  const rawId = query.get('questionId') ?? '';
  const focused = /^\d+$/.test(rawId) ? repository.getById(Number(rawId)) : undefined;
  const filtered = repository.search(search).filter((question) => {
    const p = progress[question.id];
    return (
      (kind !== 'critical' || question.isCritical) &&
      (kind !== 'wrong' || (p?.wrongCount ?? 0) > 0) &&
      (kind !== 'bookmarks' || !!bookmarks[question.id]) &&
      (!category || !/^[1-6]$/.test(category) || question.categoryId === Number(category)) &&
      (!focused || question.id === focused.id) &&
      (critical !== 'yes' || question.isCritical) &&
      (critical !== 'no' || !question.isCritical) &&
      (bookmark !== 'yes' || !!bookmarks[question.id]) &&
      (bookmark !== 'no' || !bookmarks[question.id]) &&
      matchesLearning(p, learning)
    );
  });
  const sort = query.get('sort');
  if (kind === 'wrong') {
    filtered.sort((a, b) => {
      const x = progress[a.id],
        y = progress[b.id];
      return sort === 'recent'
        ? y.lastAnsweredAt - x.lastAnsweredAt || a.id - b.id
        : y.wrongCount - x.wrongCount || y.lastAnsweredAt - x.lastAnsweredAt || a.id - b.id;
    });
  }
  if (kind === 'bookmarks' && sort === 'recent')
    filtered.sort((a, b) => bookmarks[b.id].createdAt - bookmarks[a.id].createdAt || a.id - b.id);
  return filtered;
}
