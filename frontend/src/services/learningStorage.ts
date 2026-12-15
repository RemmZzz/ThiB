import { randomDefaults } from '@/config/exams';
import { envelopeSchema } from '@/schemas/learning';
import type { LearningEnvelope, LearningState } from '@/schemas/learning';
import type { QuestionRepository } from '@/repositories/QuestionRepository';
import { currentPractice, gradeAnswer, restoreLegacyPractice } from '@/engines/practiceEngine';
import { validExamDeck } from '@/engines/examEngine';

export const storageKey = 'thib.learning';
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
type Fault = 'unavailable' | 'corrupt' | 'future' | 'bank' | 'write' | 'quota' | 'conflict';
export type StorageRead = { ok: true; envelope: LearningEnvelope } | { ok: false; reason: Fault };

export function emptyLearning(bankVersion: string): LearningEnvelope {
  return {
    schemaVersion: 1,
    revision: 0,
    updatedAt: 0,
    data: {
      bankVersion,
      settings: {
        theme: 'system',
        randomExam: { ...randomDefaults },
        practiceAnswerReveal: 'immediate',
      },
      progress: { byQuestionId: {}, practiceSession: null },
      bookmarksByQuestionId: {},
      activeExam: null,
      examHistory: { resultsById: {} },
    },
  };
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function migrate(value: unknown) {
  if (
    !object(value) ||
    value.schemaVersion !== 0 ||
    !object(value.data) ||
    !object(value.data.settings)
  )
    return value;
  // Legacy shape with no theme choice. Explicit values stay subject to v1 validation.
  return {
    ...value,
    schemaVersion: 1,
    data: { ...value.data, settings: { theme: 'system', ...value.data.settings } },
  };
}

export class LearningStorage {
  constructor(
    private readonly storage: StoragePort,
    private readonly bankVersion: string,
    private readonly questions?: QuestionRepository,
  ) {}

  read(): StorageRead {
    try {
      return this.parse(this.storage.getItem(storageKey));
    } catch {
      return { ok: false, reason: 'unavailable' };
    }
  }

  unreadableSnapshot() {
    try {
      const raw = this.storage.getItem(storageKey);
      return raw !== null && !this.parse(raw).ok ? raw : undefined;
    } catch {
      return undefined;
    }
  }

  private parse(raw: string | null): StorageRead {
    if (raw === null) return { ok: true, envelope: emptyLearning(this.bankVersion) };
    try {
      return this.decode(JSON.parse(raw));
    } catch {
      return { ok: false, reason: 'corrupt' };
    }
  }

  decode(value: unknown): StorageRead {
    try {
      if (object(value) && typeof value.schemaVersion === 'number' && value.schemaVersion > 1) {
        return { ok: false, reason: 'future' };
      }
      const parsed = envelopeSchema.safeParse(migrate(value));
      if (!parsed.success) return { ok: false, reason: 'corrupt' };
      if (parsed.data.data.bankVersion !== this.bankVersion) return { ok: false, reason: 'bank' };
      const envelope = parsed.data;
      const session = envelope.data.progress.practiceSession;
      if (session && !('modelVersion' in session) && this.questions) {
        const restored = restoreLegacyPractice(session, this.questions, envelope.updatedAt);
        if (!restored) return { ok: false, reason: 'corrupt' };
        envelope.data.progress.practiceSession = restored;
      }
      return this.validReferences(envelope.data)
        ? { ok: true, envelope }
        : { ok: false, reason: 'corrupt' };
    } catch {
      return { ok: false, reason: 'corrupt' };
    }
  }

  private validReferences(data: LearningState) {
    const questions = this.questions;
    if (!questions) return true;
    const validOption = (id: number, optionId: number) =>
      questions.getById(id)?.options.some((option) => option.id === optionId);
    const exam = data.activeExam;
    if (
      exam &&
      (!validExamDeck(questions, exam.config, exam.questionIds) ||
        Object.values(exam.answersByQuestionId).some(
          ({ questionId, optionId }) => !validOption(questionId, optionId),
        ) ||
        exam.criticalQuestionIds.length !==
          (exam.config.mode === 'official' ? exam.config.criticalCount : 0) ||
        exam.criticalQuestionIds.some((id) => !questions.getById(id)?.isCritical))
    )
      return false;
    if (
      Object.values(data.progress.byQuestionId).some((entry) => {
        const question = questions.getById(entry.questionId);
        return (
          !question ||
          (entry.lastOptionId !== undefined &&
            gradeAnswer(question, [entry.lastOptionId]) !== entry.lastOutcome)
        );
      })
    )
      return false;
    if (
      Object.values(data.bookmarksByQuestionId).some(
        (entry) => !questions.getById(entry.questionId),
      )
    )
      return false;
    const counted = new Map<number, { correct: number; wrong: number }>();
    return [
      currentPractice(data.progress.practiceSession),
      data.progress.lastPracticeSession,
    ].every((session) => {
      if (!session) return true;
      const scope = session.scope;
      return session.questionIds.every((id) => {
        const question = questions.getById(id);
        if (
          !question ||
          (scope.kind === 'category' && question.categoryId !== scope.categoryId) ||
          (scope.kind === 'question' && question.id !== scope.questionId) ||
          (scope.kind === 'critical' && !question.isCritical) ||
          (scope.kind === 'regular-review' && question.isCritical)
        )
          return false;
        const option = session.selectedByQuestionId[id];
        if (option !== undefined && !validOption(id, option)) return false;
        const answer = session.gradedAnswersByQuestionId[id];
        if (!answer) return true;
        if (gradeAnswer(question, [answer.optionId]) !== answer.outcome) return false;
        if (answer.legacy) return true;
        const entry = data.progress.byQuestionId[id];
        const count = counted.get(id) ?? { correct: 0, wrong: 0 };
        count[answer.outcome]++;
        counted.set(id, count);
        return (
          entry &&
          entry.lastAnsweredAt >= answer.answeredAt &&
          entry.correctCount >= count.correct &&
          entry.wrongCount >= count.wrong
        );
      });
    });
  }

  update(
    change: (state: LearningState) => LearningState,
    options?: {
      expectedRevision?: number;
      expectedGeneration?: { value: string | undefined };
      expectedUnreadable?: string;
      skipUnchanged?: boolean;
    },
  ): StorageRead {
    let raw: string | null;
    try {
      raw = this.storage.getItem(storageKey);
    } catch {
      return { ok: false, reason: 'unavailable' };
    }
    const old = this.parse(raw);
    const recovering = options?.expectedUnreadable !== undefined;
    if (recovering && (raw !== options.expectedUnreadable || old.ok))
      return { ok: false, reason: 'conflict' };
    if (!old.ok && !recovering) return old;
    if (
      old.ok &&
      ((options?.expectedRevision !== undefined &&
        options.expectedRevision !== old.envelope.revision) ||
        (options?.expectedGeneration &&
          options.expectedGeneration.value !== old.envelope.data.generation))
    )
      return { ok: false, reason: 'conflict' };
    const base = old.ok ? old.envelope : emptyLearning(this.bankVersion);
    const data = change(base.data);
    if (old.ok && options?.skipUnchanged && data === base.data) return old;
    const envelope: LearningEnvelope = {
      schemaVersion: 1,
      revision: (old.ok ? base.revision : (options?.expectedRevision ?? 0)) + 1,
      updatedAt: Date.now(),
      data,
    };
    if (!envelopeSchema.safeParse(envelope).success || !this.validReferences(data))
      return { ok: false, reason: 'write' };
    try {
      if (this.storage.getItem(storageKey) !== raw) return { ok: false, reason: 'conflict' };
      this.storage.setItem(storageKey, JSON.stringify(envelope));
      return { ok: true, envelope };
    } catch (error) {
      return {
        ok: false,
        reason:
          error instanceof DOMException && error.name === 'QuotaExceededError' ? 'quota' : 'write',
      };
    }
  }
}

export const storageMessages: Record<Fault, string> = {
  unavailable: 'Trình duyệt đang chặn lưu trữ cục bộ.',
  corrupt: 'Bản lưu học tập bị lỗi. ThiB giữ nguyên bản lưu hiện có.',
  future: 'Bản lưu dùng phiên bản mới hơn frontend này.',
  bank: 'Bản lưu thuộc phiên bản ngân hàng khác. Cần xác minh ánh xạ trước khi chuyển tiến độ.',
  write: 'Chưa lưu được thay đổi. Hãy thử lại.',
  quota:
    'Bộ nhớ cục bộ đã đầy. Bản lưu trước vẫn còn. Bạn có thể sao lưu và xóa bớt lịch sử trong Cài đặt rồi thử lại.',
  conflict: 'Bản lưu vừa thay đổi ở tab khác. ThiB đã đọc lại dữ liệu. Hãy thử lại ở một tab.',
};
