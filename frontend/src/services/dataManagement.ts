import type { LearningState, ExamResult } from '@/schemas/learning';
import { emptyLearning } from './learningStorage';

export type ResetScope = 'settings' | 'history' | 'bookmarks' | 'progress' | 'all';

export function deleteHistory(
  data: LearningState,
  ids = Object.keys(data.examHistory.resultsById),
) {
  const resultsById = { ...data.examHistory.resultsById };
  const deletedById = { ...data.examHistory.deletedById };
  for (const id of ids) {
    if (!Object.hasOwn(resultsById, id)) continue;
    delete resultsById[id];
    deletedById[id] = true;
  }
  return { ...data, examHistory: { resultsById, deletedById } };
}

export function updateSettings(
  data: LearningState,
  settings: LearningState['settings'],
): LearningState {
  if (JSON.stringify(settings) === JSON.stringify(data.settings)) return data;
  const session = data.progress.practiceSession;
  const practiceSession =
    session && 'modelVersion' in session && session.answerReveal === undefined
      ? { ...session, answerReveal: data.settings.practiceAnswerReveal }
      : session;
  return { ...data, settings, progress: { ...data.progress, practiceSession } };
}

export function resetLearning(
  data: LearningState,
  scope: ResetScope,
  generation: string,
): LearningState {
  const empty = emptyLearning(data.bankVersion).data;
  switch (scope) {
    case 'settings':
      return updateSettings(data, empty.settings);
    case 'history':
      return deleteHistory(data);
    case 'bookmarks':
      return { ...data, bookmarksByQuestionId: {} };
    case 'progress':
      return {
        ...data,
        generation,
        progress: empty.progress,
        activeExam: null,
        activity: undefined,
      };
    case 'all':
      return { ...empty, generation };
  }
}

export function storageUsage(data: LearningState) {
  const size = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;
  return {
    total: size(data),
    history: size(data.examHistory),
    progress: size(data.progress.byQuestionId),
    bookmarks: size(data.bookmarksByQuestionId),
    settings: size(data.settings),
    sessions: size([
      data.activeExam,
      data.progress.practiceSession,
      data.progress.lastPracticeSession,
    ]),
    activity: size(data.activity ?? null),
  };
}

export const examVerdictLabel: Record<ExamResult['verdict'], string> = {
  practice: 'Điểm luyện tập',
  passed: 'Đạt',
  failed: 'Không đạt',
  needs_verification: 'Chưa xác định',
};

export const examSubmissionLabel: Record<ExamResult['submissionReason'], string> = {
  manual: 'Thủ công',
  timeout: 'Hết giờ',
};
