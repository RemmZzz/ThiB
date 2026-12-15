import type { ExamResult } from '@/schemas/learning';
import { examAccuracy } from './examEngine';
import { localDateKey, offsetDay } from './learningActivity';

export const historySorts = {
  newest: 'Mới nhất',
  oldest: 'Cũ nhất',
  highest: 'Chính xác cao nhất',
  lowest: 'Chính xác thấp nhất',
  fastest: 'Thời gian làm bài ngắn nhất',
};

export interface HistoryFilters {
  mode: string;
  verdict: string;
  period: string;
  from: string;
  to: string;
  sort: string;
}

export const defaultHistoryFilters: HistoryFilters = {
  mode: '',
  verdict: '',
  period: '',
  from: '',
  to: '',
  sort: 'newest',
};

export function filterHistory(
  results: readonly ExamResult[],
  filter: HistoryFilters,
  now = Date.now(),
) {
  const today = localDateKey(now);
  const ranges: Record<string, string> = {
    today,
    week: offsetDay(now, -6),
    month: offsetDay(now, -29),
    current: today.slice(0, 7) + '-01',
  };
  const from = filter.period === 'custom' ? filter.from : ranges[filter.period];
  const to = filter.period === 'custom' ? filter.to : filter.period ? today : '';
  const invalid = Boolean(from && to && from > to);
  const filtered = invalid
    ? []
    : results.filter((result) => {
        if (filter.mode && filter.mode !== result.config.mode) return false;
        if (filter.verdict && filter.verdict !== result.verdict) return false;
        if (!from && !to) return true;
        const date = localDateKey(result.submittedAt);
        return (!from || date >= from) && (!to || date <= to);
      });
  const newest = (a: ExamResult, b: ExamResult) =>
    b.submittedAt - a.submittedAt || a.examId.localeCompare(b.examId);
  filtered.sort((a, b) => {
    switch (filter.sort) {
      case 'highest':
        return examAccuracy(b) - examAccuracy(a) || newest(a, b);
      case 'lowest':
        return examAccuracy(a) - examAccuracy(b) || newest(a, b);
      case 'oldest':
        return a.submittedAt - b.submittedAt || newest(a, b);
      case 'fastest':
        return a.elapsedMs - b.elapsedMs || newest(a, b);
      default:
        return newest(a, b);
    }
  });
  return { filtered, invalid };
}

export function historyPage<T>(results: readonly T[], requested: number, pageSize: number) {
  const count = Math.max(1, Math.ceil(results.length / pageSize));
  const index = Math.max(0, Math.min(requested, count - 1));
  return { count, index, items: results.slice(index * pageSize, (index + 1) * pageSize) };
}

interface OfficialSummary {
  total: number;
  passed: number;
  failed: number;
  unknown: number;
}

export function passRate({ passed, failed }: OfficialSummary) {
  return passed + failed ? passed / (passed + failed) : null;
}

export function summarizeExams(results: readonly ExamResult[]) {
  let correct = 0,
    wrong = 0,
    unanswered = 0,
    elapsed = 0,
    manual = 0,
    sum = 0;
  let high = 0,
    low = 1,
    officialCount = 0;
  let latest: ExamResult | undefined;
  const officialByRule = new Map<string, OfficialSummary>();
  const official: OfficialSummary = { total: 0, passed: 0, failed: 0, unknown: 0 };
  for (const result of results) {
    const accuracy = examAccuracy(result);
    correct += result.correctCount;
    wrong += result.wrongCount;
    unanswered += result.unansweredCount;
    elapsed += result.elapsedMs;
    manual += Number(result.submissionReason === 'manual');
    sum += accuracy;
    high = Math.max(high, accuracy);
    low = Math.min(low, accuracy);
    if (!latest || latest.submittedAt < result.submittedAt) latest = result;
    if (result.config.mode === 'official') {
      officialCount++;
      const rule = result.config.ruleId;
      const group = officialByRule.get(rule) ?? { total: 0, passed: 0, failed: 0, unknown: 0 };
      for (const entry of [official, group]) {
        entry.total++;
        entry.passed += Number(result.verdict === 'passed');
        entry.failed += Number(result.verdict === 'failed');
        entry.unknown += Number(result.verdict === 'needs_verification');
      }
      officialByRule.set(rule, group);
    }
  }
  const count = results.length;
  const total = correct + wrong + unanswered;
  return {
    count,
    random: count - officialCount,
    official,
    officialByRule,
    latest,
    total,
    correct,
    wrong,
    unanswered,
    manual,
    timeout: count - manual,
    mean: count ? sum / count : null,
    pooled: total ? correct / total : null,
    high: count ? high : null,
    low: count ? low : null,
    averageMs: count ? elapsed / count : null,
  };
}

export function examTrend(results: readonly ExamResult[], days: number, now = Date.now()) {
  const from = days ? offsetDay(now, 1 - days) : '';
  const today = localDateKey(now);
  const groups = new Map<
    string,
    { day: string; count: number; sum: number; correct: number; wrong: number; unanswered: number }
  >();
  for (const result of results) {
    const day = localDateKey(result.submittedAt);
    if (day < from || (days && day > today)) continue;
    const group = groups.get(day) ?? { day, count: 0, sum: 0, correct: 0, wrong: 0, unanswered: 0 };
    group.count++;
    group.sum += examAccuracy(result);
    group.correct += result.correctCount;
    group.wrong += result.wrongCount;
    group.unanswered += result.unansweredCount;
    groups.set(day, group);
  }
  return [...groups.values()]
    .sort((a, b) => a.day.localeCompare(b.day))
    .map((group) => ({ ...group, accuracy: group.sum / group.count }));
}

export function formatDuration(ms: number) {
  const seconds = Math.round(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return (hours ? hours + ' giờ ' : '') + minutes + ' phút ' + (seconds % 60) + ' giây';
}
