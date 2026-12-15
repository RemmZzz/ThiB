import { criticalSource, transitionSource } from './sources';
import { officialExamConfigSchema } from '@/schemas/learning';

export const preservedTheorySource =
  'https://congbao.chinhphu.vn/tai-ve-van-ban-so-12-2025-tt-bca-44366-55281?format=pdf#page=53';
export const futureGuidance =
  'https://congan.cantho.gov.vn/hoat-dong-cua-cong-an-thanh-pho/hoi-nghi-trien-khai-cac-quy-dinh-moi-ve-cong-tac-sat-hach-cap-giay-phep-lai-xe-co-gioi-duong-bo-9603.html';
const verifiedBank = '2025:a93836648aa2f047f386d09050bfe3f9590c9db852c253c3c919984c0e0037f6';

export const randomDefaults = { questionCount: 50, durationSeconds: 35 * 60, criticalCount: 1 };

export const officialRules = [
  {
    ruleId: 'b-theory-2025',
    status: 'verified',
    effectiveFrom: '2025-06-01',
    effectiveUntilExclusive: '2027-03-01',
    timeZone: 'Asia/Ho_Chi_Minh',
    questionCount: 30,
    durationSeconds: 1200,
    minCorrect: 27,
    criticalPolicy: { kind: 'fail_on_wrong', count: 1, unanswered: 'needs_verification' },
    categoryQuotas: [8, 1, 1, 1, 9, 9],
    sourceUrls: [criticalSource, transitionSource, preservedTheorySource],
  },
  {
    ruleId: 'b-theory-2027',
    status: 'pending',
    effectiveFrom: '2027-03-01',
    effectiveUntilExclusive: null,
    timeZone: 'Asia/Ho_Chi_Minh',
    questionCount: 50,
    durationSeconds: 1980,
    minCorrect: 45,
    criticalPolicy: { kind: 'none' },
    categoryQuotas: null,
    sourceUrls: [transitionSource, futureGuidance],
    pendingReasons: ['Chưa xác minh ngân hàng câu hỏi và phân bổ chủ đề.'],
  },
] as const;

export function getVerifiedOfficialRule(dateInVietnam: string) {
  return officialRules.find(
    (rule) =>
      rule.status === 'verified' &&
      dateInVietnam >= rule.effectiveFrom &&
      dateInVietnam < rule.effectiveUntilExclusive,
  );
}

export function examDateInVietnam(now: number) {
  return new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(now);
}

export function getOfficialExamConfiguration(bankVersion: string, now: number) {
  if (bankVersion !== verifiedBank) return undefined;
  const rule = getVerifiedOfficialRule(examDateInVietnam(now));
  if (!rule || rule.status !== 'verified') return undefined;
  const result = officialExamConfigSchema.safeParse({
    ...rule,
    mode: 'official',
    rulesVersion: 1,
    bankVersion,
    verifiedOn: '2026-12-01',
    criticalCount: rule.criticalPolicy.count,
    categoryQuotas: rule.categoryQuotas.map((count, index) => ({ categoryId: index + 1, count })),
  });
  return result.success ? result.data : undefined;
}
