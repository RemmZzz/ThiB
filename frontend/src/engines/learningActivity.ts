import type { LearningState } from '@/schemas/learning';

export function localDateKey(timestamp: number) {
  const date = new Date(timestamp);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('-');
}

export function offsetDay(timestamp: number, offset: number) {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + offset);
  return localDateKey(date.getTime());
}

export function recordActivity(
  state: LearningState,
  mode: 'practice' | 'exam',
  correct: number,
  wrong: number,
  now: number,
): LearningState {
  const activity = state.activity ?? { startedAt: now, days: {} };
  const key = localDateKey(now);
  const previous = activity.days[key];
  const attempts = correct + wrong;
  const day = {
    practiceAttempts: (previous?.practiceAttempts ?? 0) + (mode === 'practice' ? attempts : 0),
    examAttempts: (previous?.examAttempts ?? 0) + (mode === 'exam' ? attempts : 0),
    correctAttempts: (previous?.correctAttempts ?? 0) + correct,
    incorrectAttempts: (previous?.incorrectAttempts ?? 0) + wrong,
    completedExams: (previous?.completedExams ?? 0) + Number(mode === 'exam'),
  };
  return { ...state, activity: { ...activity, days: { ...activity.days, [key]: day } } };
}

export function activitySummary(activity: LearningState['activity'], now = Date.now()) {
  const days = activity?.days ?? {};
  const dates = Object.keys(days).sort().reverse();
  let offset = Object.hasOwn(days, localDateKey(now)) ? 0 : -1;
  let streak = 0;
  while (Object.hasOwn(days, offsetDay(now, offset))) {
    streak++;
    offset--;
  }
  return { dates, streak, latest: dates[0] };
}
