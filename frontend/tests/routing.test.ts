import { expect, it } from 'vitest';
import { getVerifiedOfficialRule, officialRules, randomDefaults } from '@/config/exams';
import { resolveRoute } from '@/config/routes';

export const routeSamples = [
  '/',
  '/questions',
  '/practice',
  '/practice/5',
  '/exam/random',
  '/exam/official',
  '/exam/session/test',
  '/exam/result/test',
  '/critical-questions',
  '/wrong-questions',
  '/bookmarks',
  '/history',
  '/statistics',
  '/settings',
];

it('phân giải đủ 14 route và dùng shell bài thi riêng', () => {
  expect(new Set(routeSamples.map((path) => resolveRoute(path).id)).size).toBe(14);
  expect(resolveRoute('/exam/session/test')).toMatchObject({ shell: 'exam', params: 'test' });
  expect(resolveRoute('/exam/result/test').shell).toBe('app');
  expect(resolveRoute('/practice/9')).toMatchObject({ id: 'invalid', fallback: '/practice' });
  expect(resolveRoute('/exam/result/%20').id).toBe('invalid');
  expect(resolveRoute('/missing').id).toBe('missing');
});

it('giữ đề luyện riêng và không mở cấu hình 2027 chưa xác minh', () => {
  expect(randomDefaults).toEqual({ questionCount: 50, durationSeconds: 2100, criticalCount: 1 });
  expect(getVerifiedOfficialRule('2027-02-28')?.categoryQuotas).toEqual([8, 1, 1, 1, 9, 9]);
  expect(getVerifiedOfficialRule('2027-03-01')).toBeUndefined();
  expect(officialRules[1].status).toBe('pending');
  expect(officialRules[0].criticalPolicy.unanswered).toBe('needs_verification');
});
