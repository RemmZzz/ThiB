import { practiceScopeSchema } from '@/schemas/learning';
import type { PracticeScope } from '@/schemas/learning';
import type { CategoryRepository } from '@/repositories/CategoryRepository';

export const scopeLabels = {
  all: 'Toàn bộ câu hỏi',
  critical: 'Câu điểm liệt',
  wrong: 'Câu từng trả lời sai',
  'review-needed': 'Câu cần ôn lại',
  'regular-review': 'Câu thường cần ôn lại',
  bookmarks: 'Câu đã đánh dấu',
  unstudied: 'Câu chưa học',
  unmastered: 'Câu chưa nắm vững',
};

export function scopeLabel(scope: PracticeScope, categories: CategoryRepository): string {
  if (scope.kind === 'category')
    return categories.getById(scope.categoryId)?.name ?? 'Ôn theo chương';
  if (scope.kind === 'question') return 'Câu ' + scope.questionId;
  if (scope.kind === 'review') return 'Ôn lại từ tổng kết';
  return scopeLabels[scope.kind] + (scope.learning ? ' · ' + scopeLabels[scope.learning] : '');
}

export function scopeFromUrl(
  categoryId: number | undefined,
  params: URLSearchParams,
): PracticeScope | null {
  const questionId = params.get('questionId');
  const input =
    categoryId !== undefined
      ? { kind: 'category', categoryId }
      : questionId !== null
        ? {
            kind: 'question',
            questionId: /^\d+$/.test(questionId) ? Number(questionId) : undefined,
          }
        : { kind: params.get('scope') ?? 'all', learning: params.get('learning') ?? undefined };
  const parsed = practiceScopeSchema.safeParse(input);
  return parsed.success && parsed.data.kind !== 'review' ? parsed.data : null;
}

export function practiceHref(scope: PracticeScope) {
  if (scope.kind === 'category') return '/practice/' + scope.categoryId;
  if (scope.kind === 'question') return '/practice?questionId=' + scope.questionId;
  if (scope.kind === 'review') return '/practice';
  const params = new URLSearchParams();
  if (scope.kind !== 'all') params.set('scope', scope.kind);
  if (scope.learning) params.set('learning', scope.learning);
  return params.size ? '/practice?' + params : '/practice';
}

export const practiceSessionHref = (id: string) => '/practice?session=' + id;
const percentWithDecimal = new Intl.NumberFormat('vi-VN', {
  style: 'percent',
  maximumFractionDigits: 1,
});
export const asPercent = (fraction: number, decimal = false) =>
  decimal ? percentWithDecimal.format(fraction) : Math.round(fraction * 100) + '%';
export const formatDateTime = (time: number) =>
  new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(time);
