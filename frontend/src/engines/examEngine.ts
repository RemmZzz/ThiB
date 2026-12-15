import type { QuestionRepository } from '@/repositories/QuestionRepository';
import { officialExamConfigSchema, randomExamConfigSchema } from '@/schemas/learning';
import type { ExamConfig, ExamResult, ExamSession, LearningState } from '@/schemas/learning';
import { gradeAnswer, selectPracticeIds } from './practiceEngine';
import { recordPracticeAnswer } from './progressSummary';
import { recordActivity } from './learningActivity';

type Bank = Pick<QuestionRepository, 'getAll' | 'getById'>;
export const examResult = (data: LearningState, id: string): ExamResult | undefined =>
  Object.hasOwn(data.examHistory.resultsById, id) ? data.examHistory.resultsById[id] : undefined;
export const wasExamRecorded = (data: LearningState, id: string) =>
  !!examResult(data, id) || Object.hasOwn(data.examHistory.deletedById ?? {}, id);

export function validExamDeck(bank: Bank, config: ExamConfig, ids: readonly number[]) {
  if (ids.length !== config.questionCount || new Set(ids).size !== ids.length) return false;
  let critical = 0;
  const regularByCategory = new Map<number, number>();
  for (const id of ids) {
    const question = bank.getById(id);
    if (!question) return false;
    if (
      question.isCritical &&
      (config.mode === 'random' || config.criticalPolicy.kind === 'fail_on_wrong')
    )
      critical++;
    else
      regularByCategory.set(
        question.categoryId,
        (regularByCategory.get(question.categoryId) ?? 0) + 1,
      );
  }
  return (
    critical === config.criticalCount &&
    (config.mode === 'random' ||
      config.categoryQuotas.every(
        ({ categoryId, count }) => (regularByCategory.get(categoryId) ?? 0) === count,
      ))
  );
}

export function examDeck(bank: Bank, config: ExamConfig, random = Math.random): number[] {
  const questions = bank.getAll();
  const critical = questions.filter((question) => question.isCritical);
  const regular = questions.filter((question) => !question.isCritical);
  const pools =
    config.mode === 'random'
      ? [{ pool: regular, count: config.questionCount - config.criticalCount }]
      : config.categoryQuotas.map(({ categoryId, count }) => ({
          pool: (config.criticalPolicy.kind === 'none' ? questions : regular).filter(
            (question) => question.categoryId === categoryId,
          ),
          count,
        }));
  pools.push({ pool: critical, count: config.criticalCount });

  const selected = pools.flatMap(({ pool, count }) =>
    count > 0 ? selectPracticeIds(pool, 'random', count, random) : [],
  );
  const deck = selected.flatMap((id) => {
    const question = bank.getById(id);
    return question ? [question] : [];
  });
  const ids = selectPracticeIds(deck, 'random', undefined, random);
  return validExamDeck(bank, config, ids) ? ids : [];
}

export function remainingExamMs(session: ExamSession, now: number) {
  return session.expiresAt === null
    ? null
    : Math.max(0, session.expiresAt - Math.max(now, session.updatedAt ?? session.startedAt));
}

export function isExamLocked(session: ExamSession, now: number) {
  return session.submitRequestedAt !== undefined || remainingExamMs(session, now) === 0;
}

export function startExam(
  data: LearningState,
  bank: Bank,
  input: ExamConfig,
  id: string,
  now: number,
  options: { replaceId?: string; replayId?: string; random?: () => number } = {},
): LearningState {
  const previous = data.activeExam;
  if (
    previous?.id !== options.replaceId ||
    (previous && isExamLocked(previous, now)) ||
    previous?.id === id ||
    wasExamRecorded(data, id)
  )
    return data;

  const source = options.replayId ? examResult(data, options.replayId) : undefined;
  if (
    options.replayId &&
    (!source || source.config.mode !== input.mode || source.config.bankVersion !== data.bankVersion)
  )
    return data;
  const snapshot = source?.config ?? input;
  const parsed =
    snapshot.mode === 'official'
      ? officialExamConfigSchema.safeParse(snapshot)
      : randomExamConfigSchema.safeParse(snapshot);
  if (!parsed.success || parsed.data.bankVersion !== data.bankVersion) return data;
  const config = parsed.data;
  if (config.mode === 'official') {
    const date = new Intl.DateTimeFormat('sv-SE', {
      dateStyle: 'short',
      timeZone: config.timeZone,
    }).format(now);
    if (
      date < config.effectiveFrom ||
      (config.effectiveUntilExclusive && date >= config.effectiveUntilExclusive)
    )
      return data;
  }
  const questionIds =
    source?.items.map((item) => item.questionId) ?? examDeck(bank, config, options.random);
  if (!validExamDeck(bank, config, questionIds)) return data;
  const criticalQuestionIds =
    config.mode === 'official' && config.criticalPolicy.kind === 'fail_on_wrong'
      ? questionIds.filter((questionId) => bank.getById(questionId)?.isCritical)
      : [];
  return {
    ...data,
    activeExam: {
      id,
      config,
      replayOfExamId: source?.examId ?? null,
      questionIds,
      criticalQuestionIds,
      answersByQuestionId: {},
      reviewQuestionIds: [],
      currentIndex: 0,
      startedAt: now,
      updatedAt: now,
      expiresAt: config.durationSeconds === null ? null : now + config.durationSeconds * 1000,
    },
  };
}

export type ExamAction =
  | { kind: 'move'; index: number }
  | { kind: 'answer'; questionId: number; optionId: number | null }
  | { kind: 'mark'; questionId: number };

export function changeExam(
  data: LearningState,
  bank: Bank,
  id: string,
  action: ExamAction,
  now: number,
): LearningState {
  const session = data.activeExam;
  if (!session || session.id !== id || isExamLocked(session, now)) return data;
  const updatedAt = Math.max(now, session.updatedAt ?? session.startedAt);
  const save = (patch: Partial<ExamSession>) => ({
    ...data,
    activeExam: { ...session, ...patch, updatedAt },
  });
  if (action.kind === 'move') {
    return Number.isInteger(action.index) &&
      action.index >= 0 &&
      action.index < session.questionIds.length &&
      action.index !== session.currentIndex
      ? save({ currentIndex: action.index })
      : data;
  }
  const { questionId } = action;
  if (session.questionIds[session.currentIndex] !== questionId) return data;
  if (action.kind === 'mark') {
    const ids = session.reviewQuestionIds;
    return save({
      reviewQuestionIds: ids.includes(questionId)
        ? ids.filter((id) => id !== questionId)
        : [...ids, questionId],
    });
  }
  const previous = session.answersByQuestionId[questionId];
  const { optionId } = action;
  if ((previous?.optionId ?? null) === optionId) return data;
  const answersByQuestionId = { ...session.answersByQuestionId };
  if (optionId === null) delete answersByQuestionId[questionId];
  else {
    if (!bank.getById(questionId)?.options.some((option) => option.id === optionId)) return data;
    answersByQuestionId[questionId] = { questionId, optionId, answeredAt: updatedAt };
  }
  return save({ answersByQuestionId });
}

export function freezeExam(
  data: LearningState,
  id: string,
  now: number,
  trigger: 'manual' | 'timeout',
): LearningState {
  const session = data.activeExam;
  if (
    !session ||
    session.id !== id ||
    wasExamRecorded(data, id) ||
    session.submitRequestedAt !== undefined
  )
    return data;
  if (trigger === 'timeout' && remainingExamMs(session, now) !== 0) return data;
  const requested = Math.max(now, session.updatedAt ?? session.startedAt);
  const submitRequestedAt =
    session.expiresAt === null ? requested : Math.min(requested, session.expiresAt);
  return { ...data, activeExam: { ...session, submitRequestedAt } };
}

export function examVerdict(
  config: ExamConfig,
  correct: number,
  items: ExamResult['items'],
): ExamResult['verdict'] {
  if (config.mode === 'random') return 'practice';
  const policy = config.criticalPolicy;
  if (
    correct < config.minCorrect ||
    (policy.kind === 'fail_on_wrong' &&
      items.some((item) => item.isCriticalForExam && item.outcome === 'wrong'))
  )
    return 'failed';
  if (
    policy.kind === 'fail_on_wrong' &&
    items.some((item) => item.isCriticalForExam && item.outcome === 'unanswered')
  ) {
    if (policy.unanswered === 'fail') return 'failed';
    if (policy.unanswered === 'needs_verification') return 'needs_verification';
  }
  return 'passed';
}

export function finalizeExam(
  data: LearningState,
  bank: Bank,
  id: string,
  recordedAt?: number,
): LearningState {
  const session = data.activeExam;
  if (
    !session ||
    session.id !== id ||
    wasExamRecorded(data, id) ||
    session.submitRequestedAt === undefined
  )
    return data;
  const submittedAt = session.submitRequestedAt;
  const items: ExamResult['items'] = [];
  const progress = { ...data.progress.byQuestionId };
  let correctCount = 0;
  let wrongCount = 0;
  for (const questionId of session.questionIds) {
    const question = bank.getById(questionId);
    if (!question) return data;
    const optionId = session.answersByQuestionId[questionId]?.optionId ?? null;
    const outcome = optionId === null ? 'unanswered' : gradeAnswer(question, [optionId]);
    if (!outcome) return data;
    items.push({
      questionId,
      selectedOptionId: optionId,
      correctAnswerIds: [...question.correctAnswerIds],
      outcome,
      isBankCritical: question.isCritical,
      isCriticalForExam: session.criticalQuestionIds.includes(questionId),
    });
    if (optionId !== null && outcome !== 'unanswered') {
      correctCount += Number(outcome === 'correct');
      wrongCount += Number(outcome === 'wrong');
      progress[questionId] = recordPracticeAnswer(progress[questionId], {
        questionId,
        optionId,
        outcome,
        answeredAt: submittedAt,
      });
    }
  }
  const result: ExamResult = {
    examId: id,
    config: session.config,
    replayOfExamId: session.replayOfExamId,
    startedAt: session.startedAt,
    submittedAt,
    elapsedMs: submittedAt - session.startedAt,
    submissionReason: session.expiresAt === submittedAt ? 'timeout' : 'manual',
    items,
    correctCount,
    wrongCount,
    unansweredCount: items.length - correctCount - wrongCount,
    verdict: examVerdict(session.config, correctCount, items),
  };
  return recordActivity(
    {
      ...data,
      activeExam: null,
      progress: { ...data.progress, byQuestionId: progress },
      examHistory: {
        ...data.examHistory,
        resultsById: { ...data.examHistory.resultsById, [id]: result },
      },
    },
    'exam',
    correctCount,
    wrongCount,
    recordedAt ?? submittedAt,
  );
}

export const examAccuracy = (result: ExamResult) =>
  result.items.length ? result.correctCount / result.items.length : 0;

export function examStatistics(result: ExamResult) {
  const total = result.items.length;
  const answered = result.correctCount + result.wrongCount;
  const critical = result.items.filter((item) =>
    result.config.mode === 'official' ? item.isCriticalForExam : item.isBankCritical,
  );
  return {
    total,
    answered,
    accuracy: examAccuracy(result),
    completion: total ? answered / total : 0,
    criticalCorrect: critical.filter((item) => item.outcome === 'correct').length,
    criticalWrong: critical.filter((item) => item.outcome === 'wrong').length,
    criticalUnanswered: critical.filter((item) => item.outcome === 'unanswered').length,
  };
}
