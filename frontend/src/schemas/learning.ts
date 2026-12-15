import { z } from 'zod';

const uint = z.number().int().nonnegative();
const time = uint.max(8_640_000_000_000_000);
const questionId = z.number().int().min(1).max(600);
const questionKey = z
  .string()
  .regex(/^[1-9]\d{0,2}$/)
  .refine((s) => Number(s) <= 600);
const id = z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
const categoryId = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);
const config = z.strictObject({
  questionCount: questionId,
  durationSeconds: z.number().int().min(60).max(10800),
  criticalCount: z.number().int().min(0).max(60),
});
export const themeSchema = z.enum(['system', 'light', 'dark']);
export const practicePreferencesSchema = z.strictObject({
  order: z.enum(['sequential', 'random']),
  limit: questionId.nullable(),
  autoAdvance: z.boolean(),
});
export const defaultPracticePreferences = {
  order: 'sequential',
  limit: null,
  autoAdvance: false,
} as const;
export const settingsSchema = z
  .strictObject({
    theme: themeSchema,
    randomExam: config.extend({ untimed: z.boolean().optional() }),
    practiceAnswerReveal: z.enum(['immediate', 'on_request']),
    practice: practicePreferencesSchema.optional(),
    shortcuts: z.boolean().optional(),
    reducedMotion: z.boolean().optional(),
  })
  .refine(
    ({ randomExam: r }) =>
      r.criticalCount >= Math.max(0, r.questionCount - 540) &&
      r.criticalCount <= Math.min(60, r.questionCount),
    { path: ['randomExam', 'criticalCount'] },
  );

const questionProgress = z
  .strictObject({
    questionId,
    correctCount: uint,
    wrongCount: uint,
    correctStreak: uint,
    lastOutcome: z.enum(['correct', 'wrong']),
    lastAnsweredAt: time,
    lastWrongAt: time.nullable(),
    lastOptionId: z.number().int().min(1).max(4).optional(),
  })
  .refine(
    (p) =>
      p.correctStreak <= p.correctCount &&
      (p.lastOutcome === 'correct'
        ? p.correctStreak > 0
        : p.correctStreak === 0 && p.wrongCount > 0) &&
      (p.wrongCount === 0
        ? p.lastWrongAt === null
        : p.lastWrongAt !== null && p.lastWrongAt <= p.lastAnsweredAt) &&
      (p.lastOutcome !== 'wrong' || p.lastWrongAt === p.lastAnsweredAt),
  );
const bookmark = z.strictObject({ questionId, createdAt: time });
const answer = z.strictObject({
  questionId,
  optionId: z.number().int().min(1).max(4),
  answeredAt: time,
});
const legacyScope = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('category'), categoryId }),
  z.strictObject({ kind: z.enum(['all', 'critical', 'wrong', 'bookmarks']) }),
]);
export const practiceScopeSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('category'), categoryId }),
  z.strictObject({ kind: z.literal('question'), questionId }),
  z.strictObject({ kind: z.literal('review') }),
  z.strictObject({
    kind: z.enum([
      'all',
      'critical',
      'wrong',
      'review-needed',
      'bookmarks',
      'unstudied',
      'unmastered',
      'regular-review',
    ]),
    learning: z.enum(['unstudied', 'unmastered', 'wrong', 'review-needed']).optional(),
  }),
]);
const questionIds = z
  .array(questionId)
  .min(1)
  .max(600)
  .refine((ids) => new Set(ids).size === ids.length);
const legacyPractice = z
  .strictObject({
    id,
    scope: legacyScope,
    questionIds,
    currentIndex: uint,
    gradedAnswersByQuestionId: z.record(questionKey, answer),
    revealedQuestionIds: z.array(questionId),
  })
  .refine(
    (p) =>
      p.currentIndex < p.questionIds.length &&
      Object.entries(p.gradedAnswersByQuestionId).every(
        ([key, value]) =>
          Number(key) === value.questionId && p.questionIds.includes(value.questionId),
      ) &&
      p.revealedQuestionIds.every((qid) => Object.hasOwn(p.gradedAnswersByQuestionId, qid)),
  );

const practiceAnswer = answer.extend({
  outcome: z.enum(['correct', 'wrong']),
  legacy: z.literal(true).optional(),
});
export const practiceSessionSchema = z
  .strictObject({
    modelVersion: z.literal(2),
    id,
    scope: practiceScopeSchema,
    questionIds,
    currentIndex: uint,
    orderMode: z.enum(['sequential', 'random']),
    selectedByQuestionId: z.record(questionKey, z.number().int().min(1).max(4)),
    gradedAnswersByQuestionId: z.record(questionKey, practiceAnswer),
    revealedQuestionIds: z.array(questionId),
    startedAt: time,
    updatedAt: time,
    completedAt: time.nullable(),
    completionReason: z.enum(['all-answered', 'ended-early', 'replaced']).nullable(),
    answerReveal: settingsSchema.shape.practiceAnswerReveal.optional(),
    autoAdvance: z.boolean().optional(),
  })
  .refine((session) => {
    const ids = new Set(session.questionIds);
    const graded = session.gradedAnswersByQuestionId;
    const allAnswered = Object.keys(graded).length === ids.size;
    return (
      session.currentIndex < ids.size &&
      session.updatedAt >= session.startedAt &&
      (session.completionReason === null) === (session.completedAt === null) &&
      (session.completedAt === null ||
        (session.completedAt >= session.startedAt && session.completedAt <= session.updatedAt)) &&
      (session.completionReason === 'all-answered') === allAnswered &&
      Object.keys(session.selectedByQuestionId).every(
        (key) => ids.has(Number(key)) && !Object.hasOwn(graded, key),
      ) &&
      Object.entries(graded).every(
        ([key, value]) =>
          Number(key) === value.questionId &&
          ids.has(value.questionId) &&
          value.answeredAt >= session.startedAt &&
          value.answeredAt <= (session.completedAt ?? session.updatedAt),
      ) &&
      session.revealedQuestionIds.every((qid) => Object.hasOwn(graded, qid)) &&
      new Set(session.revealedQuestionIds).size === session.revealedQuestionIds.length
    );
  });

const baseConfig = config.extend({
  bankVersion: z.string().min(1),
  rulesVersion: z.literal(1).optional(),
});
export const randomExamConfigSchema = baseConfig
  .extend({
    mode: z.literal('random'),
    durationSeconds: config.shape.durationSeconds.nullable(),
  })
  .refine(
    ({ questionCount, criticalCount }) =>
      criticalCount >= questionCount - 540 && criticalCount <= questionCount,
  );
export const officialExamConfigSchema = baseConfig
  .extend({
    mode: z.literal('official'),
    ruleId: id,
    effectiveFrom: z.iso.date(),
    effectiveUntilExclusive: z.iso.date().nullable(),
    timeZone: z.literal('Asia/Ho_Chi_Minh'),
    sourceUrls: z.array(z.url()).min(1),
    verifiedOn: z.iso.date(),
    minCorrect: uint,
    status: z.literal('verified'),
    categoryQuotas: z.array(z.strictObject({ categoryId, count: uint })),
    criticalPolicy: z.union([
      z.strictObject({ kind: z.literal('none') }),
      z.strictObject({
        kind: z.literal('fail_on_wrong'),
        count: uint,
        unanswered: z.enum(['needs_verification', 'fail', 'score_only']),
      }),
    ]),
  })
  .refine((rule) => {
    const requiredCritical =
      rule.criticalPolicy.kind === 'fail_on_wrong' ? rule.criticalPolicy.count : 0;
    return (
      rule.minCorrect > 0 &&
      rule.minCorrect <= rule.questionCount &&
      rule.criticalCount === requiredCritical &&
      (rule.effectiveUntilExclusive === null ||
        rule.effectiveFrom < rule.effectiveUntilExclusive) &&
      new Set(rule.categoryQuotas.map(({ categoryId }) => categoryId)).size ===
        rule.categoryQuotas.length &&
      rule.categoryQuotas.reduce((sum, quota) => sum + quota.count, requiredCritical) ===
        rule.questionCount
    );
  });
const examConfig = z.union([randomExamConfigSchema, officialExamConfigSchema]);
const exam = z
  .strictObject({
    id,
    config: examConfig,
    replayOfExamId: id.nullable(),
    questionIds,
    criticalQuestionIds: z.array(questionId),
    answersByQuestionId: z.record(questionKey, answer),
    reviewQuestionIds: z.array(questionId),
    currentIndex: uint,
    startedAt: time,
    expiresAt: time.nullable(),
    updatedAt: time.optional(),
    submitRequestedAt: time.optional(),
  })
  .refine(
    (e) =>
      e.currentIndex < e.questionIds.length &&
      e.config.questionCount === e.questionIds.length &&
      e.expiresAt ===
        (e.config.durationSeconds === null
          ? null
          : e.startedAt + e.config.durationSeconds * 1000) &&
      (e.updatedAt === undefined || e.updatedAt >= e.startedAt) &&
      (e.submitRequestedAt === undefined ||
        (e.submitRequestedAt >= (e.updatedAt ?? e.startedAt) &&
          (e.expiresAt === null || e.submitRequestedAt <= e.expiresAt))) &&
      new Set(e.criticalQuestionIds).size === e.criticalQuestionIds.length &&
      new Set(e.reviewQuestionIds).size === e.reviewQuestionIds.length &&
      [...e.criticalQuestionIds, ...e.reviewQuestionIds].every((qid) =>
        e.questionIds.includes(qid),
      ) &&
      Object.entries(e.answersByQuestionId).every(
        ([key, value]) =>
          Number(key) === value.questionId &&
          e.questionIds.includes(value.questionId) &&
          value.answeredAt >= e.startedAt &&
          (e.expiresAt === null || value.answeredAt < e.expiresAt) &&
          (e.updatedAt === undefined || value.answeredAt <= e.updatedAt),
      ),
  );
const examResult = z
  .strictObject({
    examId: id,
    config: examConfig,
    replayOfExamId: id.nullable(),
    startedAt: time,
    submittedAt: time,
    elapsedMs: uint,
    submissionReason: z.enum(['manual', 'timeout']),
    items: z
      .array(
        z.strictObject({
          questionId,
          selectedOptionId: z.number().int().min(1).max(4).nullable(),
          correctAnswerIds: z.array(z.number().int().min(1).max(4)).length(1),
          outcome: z.enum(['correct', 'wrong', 'unanswered']),
          isBankCritical: z.boolean(),
          isCriticalForExam: z.boolean(),
        }),
      )
      .min(1)
      .max(600),
    correctCount: uint,
    wrongCount: uint,
    unansweredCount: uint,
    verdict: z.enum(['practice', 'passed', 'failed', 'needs_verification']),
  })
  .refine(
    (r) =>
      r.config.questionCount === r.items.length &&
      r.elapsedMs === r.submittedAt - r.startedAt &&
      r.items.every(
        (item) =>
          item.outcome ===
          (item.selectedOptionId === null
            ? 'unanswered'
            : item.correctAnswerIds.includes(item.selectedOptionId)
              ? 'correct'
              : 'wrong'),
      ) &&
      (r.config.mode === 'random') === (r.verdict === 'practice') &&
      (r.config.durationSeconds === null
        ? r.submissionReason === 'manual'
        : r.submissionReason === 'timeout'
          ? r.elapsedMs === r.config.durationSeconds * 1000
          : r.elapsedMs < r.config.durationSeconds * 1000) &&
      new Set(r.items.map((item) => item.questionId)).size === r.items.length &&
      r.items.filter((item) => item.outcome === 'correct').length === r.correctCount &&
      r.items.filter((item) => item.outcome === 'wrong').length === r.wrongCount &&
      r.items.filter((item) => item.outcome === 'unanswered').length === r.unansweredCount,
  );

const dailyActivity = z
  .strictObject({
    practiceAttempts: uint,
    examAttempts: uint,
    correctAttempts: uint,
    incorrectAttempts: uint,
    completedExams: uint,
  })
  .refine(
    (day) =>
      day.practiceAttempts + day.examAttempts === day.correctAttempts + day.incorrectAttempts,
  );

export const learningSchema = z
  .strictObject({
    bankVersion: z.string().min(1),
    generation: id.optional(),
    activity: z
      .strictObject({
        startedAt: time,
        days: z.record(z.iso.date(), dailyActivity),
      })
      .optional(),
    settings: settingsSchema,
    progress: z.strictObject({
      byQuestionId: z.record(questionKey, questionProgress),
      practiceSession: z.union([practiceSessionSchema, legacyPractice]).nullable(),
      lastPracticeSession: practiceSessionSchema
        .refine((session) => session.completedAt !== null)
        .optional(),
    }),
    bookmarksByQuestionId: z.record(questionKey, bookmark),
    activeExam: exam.nullable(),
    examHistory: z.strictObject({
      resultsById: z.record(id, examResult),
      deletedById: z.record(id, z.literal(true)).optional(),
    }),
  })
  .refine(
    (s) =>
      Object.entries(s.bookmarksByQuestionId).every(
        ([key, value]) => Number(key) === value.questionId,
      ) &&
      Object.entries(s.progress.byQuestionId).every(
        ([key, value]) => Number(key) === value.questionId,
      ) &&
      Object.entries(s.examHistory.resultsById).every(
        ([key, value]) =>
          key === value.examId && !Object.hasOwn(s.examHistory.deletedById ?? {}, key),
      ) &&
      (!s.progress.lastPracticeSession ||
        s.progress.lastPracticeSession.id !== s.progress.practiceSession?.id) &&
      (!s.activeExam ||
        (s.activeExam.config.bankVersion === s.bankVersion &&
          !Object.hasOwn(s.examHistory.resultsById, s.activeExam.id) &&
          !Object.hasOwn(s.examHistory.deletedById ?? {}, s.activeExam.id))),
  );

export const envelopeSchema = z.strictObject({
  schemaVersion: z.literal(1),
  revision: uint,
  updatedAt: time,
  data: learningSchema,
});

export type Theme = z.infer<typeof themeSchema>;
export type LearningState = z.infer<typeof learningSchema>;
export type LearningEnvelope = z.infer<typeof envelopeSchema>;
export type PracticeScope = z.infer<typeof practiceScopeSchema>;
export type PracticeSession = z.infer<typeof practiceSessionSchema>;
export type PracticeOrder = PracticeSession['orderMode'];
export type QuestionProgress = z.infer<typeof questionProgress>;
export type LegacyPracticeSession = z.infer<typeof legacyPractice>;
export type ExamConfig = z.infer<typeof examConfig>;
export type RandomExamConfig = z.infer<typeof randomExamConfigSchema>;
export type OfficialExamConfig = z.infer<typeof officialExamConfigSchema>;
export type ExamSession = z.infer<typeof exam>;
export type ExamResult = z.infer<typeof examResult>;
