import { create } from 'zustand';
import { emptyLearning, LearningStorage, storageMessages } from '@/services/learningStorage';
import { settingsSchema } from '@/schemas/learning';
import type { ExamConfig, LearningState, Theme } from '@/schemas/learning';
import { deleteHistory, resetLearning, updateSettings } from '@/services/dataManagement';
import type { ResetScope } from '@/services/dataManagement';
import type { QuestionRepository } from '@/repositories/QuestionRepository';
import { changePractice, currentPractice, startPractice } from '@/engines/practiceEngine';
import type { PracticeAction, PracticeStart } from '@/engines/practiceEngine';
import {
  changeExam,
  examResult,
  finalizeExam,
  freezeExam,
  isExamLocked,
  startExam,
} from '@/engines/examEngine';
import type { ExamAction } from '@/engines/examEngine';
import { examNow } from '@/features/exams/examClock';
import { getOfficialExamConfiguration } from '@/config/exams';

interface LearningStore {
  data: LearningState;
  error: string | null;
  readError: string | null;
  revision: number;
  hydrate: (bankVersion: string, questions?: QuestionRepository) => void;
  setTheme: (theme: Theme) => Promise<void>;
  setReveal: (value: LearningState['settings']['practiceAnswerReveal']) => Promise<void>;
  setRandomDefaults: (value: LearningState['settings']['randomExam']) => Promise<void>;
  toggleBookmark: (questionId: number) => Promise<void>;
  beginPractice: (request: PracticeStart, expectedActive: string | null) => Promise<string | null>;
  updatePractice: (id: string, action: PracticeAction) => Promise<void>;
  examSubmission: { id: string; requestedAt: number; trigger: 'manual' | 'timeout' } | null;
  beginExam: (config: ExamConfig, replaceId?: string, replayId?: string) => Promise<string | null>;
  updateExam: (id: string, action: ExamAction) => Promise<void>;
  submitExam: (id: string, trigger: 'manual' | 'timeout') => Promise<void>;
  removeExamResult: (id: string) => Promise<boolean>;
  saveSettings: (patch: Partial<LearningState['settings']>) => Promise<boolean>;
  resetData: (scope: ResetScope) => Promise<boolean>;
  prepareRestore: () => RestoreTarget;
  restoreBackup: (data: LearningState, target: RestoreTarget) => Promise<boolean>;
}

export type RestoreTarget = {
  revision: number;
  generation: string | undefined;
  unreadable?: string;
};

let storage: LearningStorage | undefined;
let repository: QuestionRepository | undefined;

function newId() {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
        part.toString(16).padStart(8, '0'),
      ).join('-');
}

export const useLearningStore = create<LearningStore>((set, get) => {
  const submissionsInFlight = new Set<string>();
  async function commit(
    change: (state: LearningState) => LearningState,
    skipUnchanged = false,
    generation = { value: get().data.generation },
    previewRevision?: number,
    expectedUnreadable?: string,
  ) {
    const current = storage;
    if (!current) {
      set({ error: storageMessages.unavailable });
      return null;
    }
    const locks = navigator.locks;
    const expectedRevision = previewRevision ?? (locks ? undefined : get().revision);
    const save = () => {
      const result = current.update(change, {
        expectedRevision,
        skipUnchanged,
        expectedGeneration: generation,
        expectedUnreadable,
      });
      if (result.ok) {
        const data = result.envelope.data;
        const pending = get().examSubmission;
        set({
          data,
          revision: result.envelope.revision,
          error: null,
          readError: null,
          examSubmission:
            get().data.generation === data.generation && pending?.id === data.activeExam?.id
              ? pending
              : null,
        });
        return result.envelope.data;
      }
      if (result.reason === 'conflict') {
        const fresh = current.read();
        if (fresh.ok) {
          const data = fresh.envelope.data;
          const pending = get().examSubmission;
          set({
            data,
            revision: fresh.envelope.revision,
            examSubmission:
              get().data.generation === data.generation && pending?.id === data.activeExam?.id
                ? pending
                : null,
            readError: null,
          });
        }
      }
      set({ error: storageMessages[result.reason] });
      return null;
    };
    if (!locks) return save();
    try {
      return await locks.request('thib.learning.write', save);
    } catch {
      set({ error: storageMessages.write });
      return null;
    }
  }

  return {
    data: emptyLearning('initial').data,
    error: null,
    readError: null,
    revision: 0,
    examSubmission: null,
    hydrate(nextVersion, questions) {
      repository = questions;
      try {
        storage = new LearningStorage(window.localStorage, nextVersion, questions);
      } catch {
        storage = undefined;
      }
      const result = storage?.read();
      if (result?.ok) {
        const pending = get().examSubmission;
        set({
          data: result.envelope.data,
          error: null,
          readError: null,
          revision: result.envelope.revision,
          examSubmission:
            get().data.generation === result.envelope.data.generation &&
            pending?.id === result.envelope.data.activeExam?.id
              ? pending
              : null,
        });
      } else
        set({
          data:
            get().data.bankVersion === nextVersion ? get().data : emptyLearning(nextVersion).data,
          error: storageMessages[result?.reason ?? 'unavailable'],
          readError: storageMessages[result?.reason ?? 'unavailable'],
        });
    },
    setTheme: async (theme) => {
      await get().saveSettings({ theme });
    },
    setReveal: async (practiceAnswerReveal) => {
      await get().saveSettings({ practiceAnswerReveal });
    },
    setRandomDefaults: async (randomExam) => {
      await get().saveSettings({ randomExam });
    },
    async saveSettings(patch) {
      if (!settingsSchema.safeParse({ ...get().data.settings, ...patch }).success) {
        set({ error: 'Cấu hình cài đặt không hợp lệ.' });
        return false;
      }
      return !!(await commit((data) => updateSettings(data, { ...data.settings, ...patch }), true));
    },
    async resetData(scope) {
      const change = (data: LearningState) => resetLearning(data, scope, newId());
      if (scope === 'all' && get().readError) {
        const target = get().prepareRestore();
        return !!(await commit(
          change,
          false,
          { value: target.generation },
          target.revision,
          target.unreadable,
        ));
      }
      return !!(await commit(change));
    },
    prepareRestore() {
      const { readError, revision, data } = get();
      return {
        revision,
        generation: data.generation,
        unreadable: readError ? storage?.unreadableSnapshot() : undefined,
      };
    },
    async restoreBackup(data, target) {
      return !!(await commit(
        () => ({ ...data, generation: newId() }),
        false,
        { value: target.generation },
        target.revision,
        target.unreadable,
      ));
    },
    toggleBookmark: async (questionId) => {
      await commit((data) => {
        const bookmarks = { ...data.bookmarksByQuestionId };
        if (bookmarks[questionId]) delete bookmarks[questionId];
        else bookmarks[questionId] = { questionId, createdAt: Date.now() };
        return { ...data, bookmarksByQuestionId: bookmarks };
      });
    },
    async beginPractice(request, expectedActive) {
      const bank = repository;
      if (!bank) return null;
      const id = newId();
      const result = await commit(
        (data) => startPractice(data, bank, request, id, Date.now(), expectedActive),
        true,
      );
      if (!result) return null;
      if (currentPractice(result.progress.practiceSession)?.id === id) return id;
      set({ error: 'Phiên đang mở hoặc số câu khả dụng đã thay đổi. Hãy kiểm tra và thử lại.' });
      return null;
    },
    async updatePractice(id, action) {
      const bank = repository;
      if (bank) await commit((data) => changePractice(data, bank, id, action, Date.now()), true);
    },
    async beginExam(config, replaceId, replayId) {
      const bank = repository;
      if (!bank || (replaceId && get().examSubmission?.id === replaceId)) return null;
      const id = newId();
      const saved = await commit((data) => {
        const now = examNow();
        if (config.mode === 'official') {
          const verified = getOfficialExamConfiguration(data.bankVersion, now);
          if (!verified || verified.ruleId !== config.ruleId) return data;
          return startExam(data, bank, replayId ? config : verified, id, now, {
            replaceId,
            replayId,
          });
        }
        return startExam(data, bank, config, id, now, { replaceId, replayId });
      }, true);
      if (!saved) return null;
      if (saved.activeExam?.id === id) return id;
      set({
        error: 'Cấu hình hoặc phiên thi đang mở đã thay đổi. Hãy kiểm tra và thử lại.',
      });
      return null;
    },
    async updateExam(id, action) {
      const bank = repository;
      if (!bank || get().examSubmission?.id === id) return;
      const updated = await commit((data) => changeExam(data, bank, id, action, examNow()), true);
      const session = updated?.activeExam;
      if (
        session?.id === id &&
        isExamLocked(session, examNow()) &&
        session.submitRequestedAt === undefined
      )
        await get().submitExam(id, 'timeout');
    },
    async submitExam(id, trigger) {
      const bank = repository;
      const current = get().data.activeExam;
      const generation = { value: get().data.generation };
      const submissionKey = (generation.value ?? '') + ':' + id;
      if (!bank || !current || current.id !== id || submissionsInFlight.has(submissionKey)) return;
      const now = examNow();
      if (trigger === 'timeout' && !isExamLocked(current, now)) return;
      const previous = get().examSubmission;
      const pending = previous?.id === id ? previous : { id, trigger, requestedAt: now };
      submissionsInFlight.add(submissionKey);
      set({ examSubmission: pending });
      try {
        const frozen = await commit(
          (data) => {
            const request = previous?.id === id ? pending : { ...pending, requestedAt: examNow() };
            if (get().examSubmission === pending) set({ examSubmission: request });
            return freezeExam(data, id, request.requestedAt, request.trigger);
          },
          true,
          generation,
        );
        if (!frozen) return;
        if (frozen.activeExam?.id === id && frozen.activeExam.submitRequestedAt === undefined) {
          set({ examSubmission: null });
          return;
        }
        const submitted = examResult(frozen, id)
          ? frozen
          : await commit((data) => finalizeExam(data, bank, id, examNow()), true, generation);
        if (submitted && get().examSubmission?.id === id) {
          if (examResult(submitted, id) || submitted.activeExam?.id !== id)
            set({ examSubmission: null });
          else set({ error: 'Không thể chấm phiên đã khóa. Bản đáp án vẫn được giữ để thử lại.' });
        }
      } finally {
        submissionsInFlight.delete(submissionKey);
      }
    },
    async removeExamResult(id) {
      return !!(await commit(
        (data) => (examResult(data, id) ? deleteHistory(data, [id]) : data),
        true,
      ));
    },
  };
});

export function useSettingsStore() {
  const settings = useLearningStore((s) => s.data.settings);
  const setTheme = useLearningStore((s) => s.setTheme);
  const setReveal = useLearningStore((s) => s.setReveal);
  const setRandomDefaults = useLearningStore((s) => s.setRandomDefaults);
  return { settings, setTheme, setReveal, setRandomDefaults };
}
export const useProgressStore = () => useLearningStore((s) => s.data.progress.byQuestionId);
export function useBookmarkStore() {
  const bookmarks = useLearningStore((s) => s.data.bookmarksByQuestionId);
  const toggleBookmark = useLearningStore((s) => s.toggleBookmark);
  return { bookmarks, toggleBookmark };
}
export const usePracticeStore = () =>
  useLearningStore((s) => currentPractice(s.data.progress.practiceSession));
export const useLastPracticeStore = () =>
  useLearningStore((s) => s.data.progress.lastPracticeSession);
export const useExamStore = () => useLearningStore((s) => s.data.activeExam);
export const useHistoryStore = () => useLearningStore((s) => s.data.examHistory.resultsById);
