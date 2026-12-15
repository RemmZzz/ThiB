import type { QuestionRepository } from '@/repositories/QuestionRepository';
import type {
  LearningState,
  LegacyPracticeSession,
  PracticeOrder,
  PracticeScope,
  PracticeSession,
} from '@/schemas/learning';
import type { Question } from '@/types/bank';
import { isMastered, needsReview, recordPracticeAnswer } from './progressSummary';
import { recordActivity } from './learningActivity';

type Bank = Pick<QuestionRepository, 'getAll' | 'getById'>;
type Progress = LearningState['progress'];

export function currentPractice(session: Progress['practiceSession']) {
  return session && 'modelVersion' in session ? session : null;
}

export function eligibleQuestions(bank: Bank, state: LearningState, scope: PracticeScope) {
  return bank.getAll().filter((question) => {
    const progress = state.progress.byQuestionId[question.id];
    const matches = (status: 'unstudied' | 'unmastered' | 'wrong' | 'review-needed') => {
      switch (status) {
        case 'unstudied':
          return !progress;
        case 'unmastered':
          return !isMastered(progress);
        case 'wrong':
          return (progress?.wrongCount ?? 0) > 0;
        case 'review-needed':
          return needsReview(progress);
      }
    };
    switch (scope.kind) {
      case 'category':
        return question.categoryId === scope.categoryId;
      case 'question':
        return question.id === scope.questionId;
      case 'review':
        return false;
      case 'unstudied':
      case 'unmastered':
      case 'wrong':
      case 'review-needed':
        if (!matches(scope.kind)) return false;
        break;
      case 'critical':
        if (!question.isCritical) return false;
        break;
      case 'bookmarks':
        if (!state.bookmarksByQuestionId[question.id]) return false;
        break;
      case 'regular-review':
        if (question.isCritical || !needsReview(progress)) return false;
        break;
    }
    return !scope.learning || matches(scope.learning);
  });
}

export function selectPracticeIds(
  questions: readonly Question[],
  order: PracticeOrder,
  limit?: number,
  random = Math.random,
) {
  const ids = [...new Set(questions.map((question) => question.id))].sort((a, b) => a - b);
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > ids.length))
    return [];
  if (order === 'random') {
    for (let i = ids.length - 1; i > 0; i--) {
      const index = Math.floor(random() * (i + 1));
      [ids[i], ids[index]] = [ids[index], ids[i]];
    }
  }
  return ids.slice(0, limit);
}

export function gradeAnswer(
  question: Question,
  optionIds: readonly number[],
): 'correct' | 'wrong' | null {
  if (
    !optionIds.length ||
    new Set(optionIds).size !== optionIds.length ||
    optionIds.some((id) => !question.options.some((option) => option.id === id))
  )
    return null;
  return optionIds.length === question.correctAnswerIds.length &&
    question.correctAnswerIds.every((id) => optionIds.includes(id))
    ? 'correct'
    : 'wrong';
}

export function summarizePractice(session: PracticeSession) {
  const wrongIds: number[] = [];
  const unansweredIds: number[] = [];
  let correct = 0;
  for (const id of session.questionIds) {
    const answer = session.gradedAnswersByQuestionId[id];
    if (!answer) unansweredIds.push(id);
    else if (answer.outcome === 'wrong') wrongIds.push(id);
    else correct++;
  }
  const answered = correct + wrongIds.length;
  return {
    correct,
    answered,
    wrongIds,
    unansweredIds,
    accuracy: answered ? correct / answered : 0,
  };
}

export type PracticeStart =
  | { scope: PracticeScope; order: PracticeOrder; limit?: number }
  | { examId: string; retry: 'wrong' | 'unanswered' }
  | { fromId: string; retry: 'all' | 'wrong' | 'unanswered' };

export function startPractice(
  state: LearningState,
  bank: Bank,
  request: PracticeStart,
  id: string,
  now: number,
  expectedActive: string | null,
  random = Math.random,
): LearningState {
  const previous = currentPractice(state.progress.practiceSession);
  const active = previous?.completedAt === null ? previous : null;
  if ((active?.id ?? null) !== expectedActive) return state;
  let questionIds: number[];
  let scope: PracticeScope;
  let orderMode: PracticeOrder;
  if ('scope' in request) {
    ({ scope, order: orderMode } = request);
    questionIds = selectPracticeIds(
      eligibleQuestions(bank, state, scope),
      orderMode,
      request.limit,
      random,
    );
  } else if ('examId' in request) {
    const history = state.examHistory.resultsById;
    if (!Object.hasOwn(history, request.examId)) return state;
    const result = history[request.examId];
    if (result.config.bankVersion !== state.bankVersion) return state;
    questionIds = result.items
      .filter((item) => item.outcome === request.retry)
      .map((item) => item.questionId);
    if (!questionIds.every((questionId) => bank.getById(questionId))) return state;
    scope = { kind: 'review' };
    orderMode = 'sequential';
  } else {
    const from = [previous, state.progress.lastPracticeSession].find(
      (session) => session?.id === request.fromId,
    );
    if (!from || from.completedAt === null) return state;
    const summary = summarizePractice(from);
    scope = request.retry === 'all' ? from.scope : { kind: 'review' };
    orderMode = from.orderMode;
    questionIds =
      request.retry === 'all'
        ? from.questionIds
        : request.retry === 'wrong'
          ? summary.wrongIds
          : summary.unansweredIds;
  }
  if (!questionIds.length || id === previous?.id || id === state.progress.lastPracticeSession?.id)
    return state;
  const practiceSession: PracticeSession = {
    modelVersion: 2,
    id,
    scope,
    questionIds,
    orderMode,
    autoAdvance: state.settings.practice?.autoAdvance ?? false,
    currentIndex: 0,
    selectedByQuestionId: {},
    gradedAnswersByQuestionId: {},
    revealedQuestionIds: [],
    startedAt: now,
    updatedAt: now,
    completedAt: null,
    completionReason: null,
  };
  const lastPracticeSession = active
    ? finish(active, Math.max(now, active.updatedAt), 'replaced')
    : (previous ?? state.progress.lastPracticeSession);
  return { ...state, progress: { ...state.progress, practiceSession, lastPracticeSession } };
}

type PracticeAction =
  | { kind: 'move'; index: number }
  | { kind: 'select' | 'confirm'; questionId: number; optionId: number }
  | { kind: 'reveal'; questionId: number }
  | { kind: 'end' };
export type { PracticeAction };

function finish(
  session: PracticeSession,
  at: number,
  reason: NonNullable<PracticeSession['completionReason']>,
): PracticeSession {
  return { ...session, completedAt: at, updatedAt: at, completionReason: reason };
}

export function changePractice(
  state: LearningState,
  bank: Bank,
  sessionId: string,
  action: PracticeAction,
  now: number,
): LearningState {
  const session = currentPractice(state.progress.practiceSession);
  if (!session || session.id !== sessionId || session.completedAt !== null) return state;
  const updatedAt = Math.max(now, session.updatedAt);
  const progress = state.progress;
  const save = (patch: Partial<PracticeSession>, byQuestionId = progress.byQuestionId) => ({
    ...state,
    progress: { ...progress, byQuestionId, practiceSession: { ...session, updatedAt, ...patch } },
  });
  if (action.kind === 'move') {
    const { index } = action;
    return Number.isInteger(index) &&
      index >= 0 &&
      index < session.questionIds.length &&
      index !== session.currentIndex
      ? save({ currentIndex: index })
      : state;
  }
  if (action.kind === 'end') return save(finish(session, updatedAt, 'ended-early'));

  const { questionId } = action;
  if (session.questionIds[session.currentIndex] !== questionId) return state;
  const confirmed = session.gradedAnswersByQuestionId[questionId];
  if (action.kind === 'reveal') {
    return confirmed && !session.revealedQuestionIds.includes(questionId)
      ? save({ revealedQuestionIds: [...session.revealedQuestionIds, questionId] })
      : state;
  }
  const question = bank.getById(questionId);
  if (confirmed || !question) return state;
  const { optionId } = action;
  const outcome = gradeAnswer(question, [optionId]);
  if (!outcome) return state;
  const selectedByQuestionId = { ...session.selectedByQuestionId };
  if (action.kind === 'select') {
    if (selectedByQuestionId[questionId] === optionId) return state;
    selectedByQuestionId[questionId] = optionId;
    return save({ selectedByQuestionId });
  }
  if (selectedByQuestionId[questionId] !== optionId) return state;

  delete selectedByQuestionId[questionId];
  const answer = { questionId, optionId, answeredAt: updatedAt, outcome };
  const gradedAnswersByQuestionId = { ...session.gradedAnswersByQuestionId, [questionId]: answer };
  const complete = Object.keys(gradedAnswersByQuestionId).length === session.questionIds.length;
  const revealedQuestionIds =
    (session.answerReveal ?? state.settings.practiceAnswerReveal) === 'immediate'
      ? [...session.revealedQuestionIds, questionId]
      : session.revealedQuestionIds;
  const nextUnanswered = session.questionIds.findIndex(
    (id, index) => index > session.currentIndex && !Object.hasOwn(gradedAnswersByQuestionId, id),
  );
  const saved = save(
    {
      currentIndex:
        session.autoAdvance && !complete
          ? nextUnanswered >= 0
            ? nextUnanswered
            : session.questionIds.findIndex((id) => !Object.hasOwn(gradedAnswersByQuestionId, id))
          : session.currentIndex,
      selectedByQuestionId,
      gradedAnswersByQuestionId,
      revealedQuestionIds,
      completedAt: complete ? updatedAt : null,
      completionReason: complete ? 'all-answered' : null,
    },
    {
      ...progress.byQuestionId,
      [questionId]: recordPracticeAnswer(progress.byQuestionId[questionId], answer),
    },
  );
  return recordActivity(
    saved,
    'practice',
    Number(outcome === 'correct'),
    Number(outcome === 'wrong'),
    now,
  );
}

export function restoreLegacyPractice(
  session: LegacyPracticeSession,
  bank: Bank,
  savedAt: number,
): PracticeSession | null {
  const gradedAnswersByQuestionId: PracticeSession['gradedAnswersByQuestionId'] = {};
  for (const answer of Object.values(session.gradedAnswersByQuestionId)) {
    const question = bank.getById(answer.questionId);
    const outcome = question && gradeAnswer(question, [answer.optionId]);
    if (!outcome) return null;
    gradedAnswersByQuestionId[answer.questionId] = { ...answer, outcome, legacy: true };
  }
  const times = Object.values(gradedAnswersByQuestionId).map((answer) => answer.answeredAt);
  const updatedAt = Math.max(savedAt, ...times);
  const startedAt = times.length ? Math.min(...times) : updatedAt;
  const complete = times.length === session.questionIds.length;
  return {
    ...session,
    modelVersion: 2,
    startedAt,
    updatedAt,
    orderMode: 'sequential',
    selectedByQuestionId: {},
    gradedAnswersByQuestionId,
    revealedQuestionIds: [...new Set(session.revealedQuestionIds)],
    completedAt: complete ? updatedAt : null,
    completionReason: complete ? 'all-answered' : null,
  };
}
