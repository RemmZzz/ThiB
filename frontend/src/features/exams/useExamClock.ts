import { useEffect, useState } from 'react';
import { useLearningStore } from '@/stores/learningStore';
import { examNow } from './examClock';
import type { ExamSession } from '@/schemas/learning';
import { isExamLocked } from '@/engines/examEngine';

export function useExamClock(enabled = true) {
  const [now, setNow] = useState(examNow);
  useEffect(() => {
    if (!enabled) return;
    const update = () => setNow(examNow());
    const timer = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('focus', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('focus', update);
    };
  }, [enabled]);
  return now;
}

export function useExamLocked(session: ExamSession) {
  const expireAt = session.expiresAt;
  const [observedExpiry, setObservedExpiry] = useState<number | null>(null);
  useEffect(() => {
    if (expireAt === null) return;
    let timeout: number | undefined;
    const check = () => {
      window.clearTimeout(timeout);
      const remaining = expireAt - examNow();
      if (remaining <= 0) setObservedExpiry(expireAt);
      else timeout = window.setTimeout(check, remaining);
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [expireAt]);
  return (expireAt !== null && observedExpiry === expireAt) || isExamLocked(session, examNow());
}

export function useExamDeadline() {
  const generation = useLearningStore((s) => s.data.generation);
  const sessionId = useLearningStore((s) => s.data.activeExam?.id);
  const expiry = useLearningStore((s) => s.data.activeExam?.expiresAt);
  const frozenAt = useLearningStore((s) => s.data.activeExam?.submitRequestedAt);
  const attemptId = useLearningStore((s) => s.examSubmission?.id);
  const submit = useLearningStore((s) => s.submitExam);
  useEffect(() => {
    if (!sessionId || attemptId === sessionId) return;
    let timer: number | undefined;
    let submitting = false;
    const check = () => {
      window.clearTimeout(timer);
      if (submitting) return;
      if (frozenAt !== undefined) {
        submitting = true;
        void submit(sessionId, 'manual');
      } else if (expiry !== null && expiry !== undefined) {
        const remaining = expiry - examNow();
        if (remaining <= 0) {
          submitting = true;
          void submit(sessionId, 'timeout');
        } else {
          timer = window.setTimeout(check, Math.min(1000, remaining));
        }
      }
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [sessionId, expiry, frozenAt, attemptId, submit, generation]);
}
