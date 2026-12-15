import assert from 'node:assert/strict';
import { describe, expect, it } from 'vitest';
import { getOfficialExamConfiguration, randomDefaults } from '@/config/exams';
import { examDeck } from '@/engines/examEngine';
import { learningAnalytics } from '@/engines/learningAnalytics';
import { csvCell, validateBackup } from '@/services/learningBackup';
import type { QuestionProgress, RandomExamConfig } from '@/schemas/learning';
import { bank } from './practiceFixture';

const repo = bank.questions;

describe('nghiệm thu Giai đoạn 9: Exam 1000 lượt, thống kê độc lập và bảo mật nhập xuất', () => {
  it('sinh 1.000 đề ngẫu nhiên 50 câu liên tiếp không trùng ID và đúng 1 câu điểm liệt', () => {
    const config: RandomExamConfig = {
      ...randomDefaults,
      mode: 'random',
      bankVersion: bank.version,
      rulesVersion: 1,
    };
    const seenIds = new Set<number>();
    for (let run = 0; run < 1000; run++) {
      const deck = examDeck(repo, config);
      expect(deck).toHaveLength(50);
      expect(new Set(deck).size).toBe(50);
      let criticalCount = 0;
      for (const id of deck) {
        expect(id).toBeGreaterThanOrEqual(1);
        expect(id).toBeLessThanOrEqual(600);
        seenIds.add(id);
        if (repo.getById(id)?.isCritical) criticalCount++;
      }
      expect(criticalCount).toBe(1);
    }
    // 1.000 đề × 50 câu phải bao phủ gần như toàn bộ kho 600 câu
    expect(seenIds.size).toBe(600);
  });

  it('sinh 200 đề sát hạch hạng B chuyển tiếp đúng quota 8-1-1-1-9-9 và 1 câu điểm liệt', () => {
    const official = getOfficialExamConfiguration(bank.version, Date.parse('2026-12-15T12:00:00Z'));
    assert(official);
    for (let run = 0; run < 200; run++) {
      const deck = examDeck(repo, official);
      expect(deck).toHaveLength(30);
      expect(new Set(deck).size).toBe(30);
      let criticalCount = 0;
      const chapterCounts = [0, 0, 0, 0, 0, 0];
      for (const id of deck) {
        const q = repo.getById(id);
        assert(q);
        if (q.isCritical) criticalCount++;
        else chapterCounts[q.categoryId - 1]++;
      }
      expect(criticalCount).toBe(1);
      expect(chapterCounts).toEqual([8, 1, 1, 1, 9, 9]);
    }
  });

  it('kiểm tra biên cấu hình sinh đề ngẫu nhiên (tối thiểu, tối đa, 0 điểm liệt, không giới hạn)', () => {
    const base: RandomExamConfig = {
      ...randomDefaults,
      mode: 'random',
      bankVersion: bank.version,
      rulesVersion: 1,
    };
    expect(examDeck(repo, { ...base, questionCount: 1, criticalCount: 0 })).toHaveLength(1);
    expect(examDeck(repo, { ...base, questionCount: 1, criticalCount: 1 })).toHaveLength(1);
    const maxDeck = examDeck(repo, {
      ...base,
      questionCount: 600,
      criticalCount: 60,
      durationSeconds: null,
    });
    expect(maxDeck).toHaveLength(600);
    expect(new Set(maxDeck).size).toBe(600);
    // Không thể lấy 61 câu điểm liệt vì kho chỉ có 60 câu điểm liệt
    expect(examDeck(repo, { ...base, questionCount: 100, criticalCount: 61 })).toEqual([]);
    // Không thể lấy 541 câu thường (0 điểm liệt) vì kho chỉ có 540 câu thường
    expect(examDeck(repo, { ...base, questionCount: 541, criticalCount: 0 })).toEqual([]);
  });

  it('đối chiếu độc lập toàn bộ chỉ số Dashboard & Thống kê với tính toán tay', () => {
    // Chọn 4 câu cố định:
    // - Câu 19 (chương 1, điểm liệt): 2 đúng liên tiếp -> mastered (correct=2, wrong=0, streak=2)
    // - Câu 1 (chương 1, thường): 1 đúng, 1 sai -> review (correct=1, wrong=1, streak=0, last=wrong)
    // - Câu 181 (chương 2, thường): 1 đúng -> studied, chưa mastered (correct=1, wrong=0, streak=1)
    // - Câu 301 (chương 5, thường): 2 sai -> review (correct=0, wrong=2, streak=0, last=wrong)
    const q19 = repo.getById(19)!;
    const q1 = repo.getById(1)!;
    const q181 = repo.getById(181)!;
    const q301 = repo.getById(301)!;
    expect(q19.isCritical).toBe(true);
    expect(q19.categoryId).toBe(1);
    expect(q1.isCritical).toBe(false);
    expect(q1.categoryId).toBe(1);
    expect(q181.categoryId).toBe(2);
    expect(q301.categoryId).toBe(5);

    const now = Date.parse('2026-12-15T12:00:00Z');
    const progress: Record<number, QuestionProgress> = {
      19: {
        questionId: 19,
        correctCount: 2,
        wrongCount: 0,
        correctStreak: 2,
        lastOutcome: 'correct',
        lastAnsweredAt: now,
        lastWrongAt: null,
        lastOptionId: q19.correctAnswerIds[0],
      },
      1: {
        questionId: 1,
        correctCount: 1,
        wrongCount: 1,
        correctStreak: 0,
        lastOutcome: 'wrong',
        lastAnsweredAt: now,
        lastWrongAt: now,
        lastOptionId: q1.options[0].id,
      },
      181: {
        questionId: 181,
        correctCount: 1,
        wrongCount: 0,
        correctStreak: 1,
        lastOutcome: 'correct',
        lastAnsweredAt: now,
        lastWrongAt: null,
        lastOptionId: q181.correctAnswerIds[0],
      },
      301: {
        questionId: 301,
        correctCount: 0,
        wrongCount: 2,
        correctStreak: 0,
        lastOutcome: 'wrong',
        lastAnsweredAt: now,
        lastWrongAt: now,
        lastOptionId: q301.options[0].id,
      },
    };

    const a = learningAnalytics(bank, progress);
    // Tính tay độc lập:
    // Tổng câu đã học theo ID duy nhất = 4; tổng lượt = 2 + 2 + 1 + 2 = 7; tổng đúng = 4; tổng sai = 3
    // Độ chính xác = 4 / 7; Nắm vững (streak >= 2) = 1 (câu 19); Cần ôn (lastOutcome === 'wrong') = 2 (câu 1, 301)
    expect(a.overall.studied).toBe(4);
    expect(a.overall.attempts).toBe(7);
    expect(a.overall.masteredCount).toBe(1);
    expect(a.overall.reviewCount).toBe(2);
    expect(a.overall.accuracy).toBeCloseTo(4 / 7, 10);
    expect(a.overall.coverage).toBeCloseTo(4 / 600, 10);
    expect(a.overall.mastery).toBeCloseTo(1 / 600, 10);

    // Điểm liệt: 1 đã học, 1 nắm vững, 0 sai
    expect(a.critical.total).toBe(60);
    expect(a.critical.studied).toBe(1);
    expect(a.critical.masteredCount).toBe(1);
    expect(a.critical.wrong).toBe(0);

    // Từng chương: Ch1 (2 câu, 4 lượt, 3 đúng), Ch2 (1 câu, 1 lượt, 1 đúng), Ch5 (1 câu, 2 lượt, 0 đúng), Ch3/4/6 = 0
    expect(a.chapters.map((c) => c.studied)).toEqual([2, 1, 0, 0, 1, 0]);
    expect(a.chapters[0].accuracy).toBeCloseTo(3 / 4, 10);
    expect(a.chapters[1].accuracy).toBe(1);
    expect(a.chapters[4].accuracy).toBe(0);
  });

  it('phòng chống CSV formula injection và chặn JSON backup prototype pollution / tampering', () => {
    for (const payload of ['=SUM(A1:A5)', '+cmd|calc', '-2+3', '@IMPORTXML()', '  =HYPERLINK()']) {
      const escaped = csvCell(payload);
      expect(escaped.startsWith('"\'')).toBe(true);
    }
    expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"');

    // JSON hỏng, prototype pollution, thiếu trường và sai phiên bản ngân hàng đều bị từ chối
    for (const bad of [
      '{not-json',
      '{"__proto__":{"polluted":true}}',
      '{"format":"thib-backup","backupVersion":99,"payload":{}}',
      '{"format":"thib-backup","backupVersion":1,"exportedAt":1,"appVersion":"1.0.0","bankVersion":"wrong","payload":{}}',
    ]) {
      expect(() => validateBackup(bad, bank.version, repo)).toThrow();
    }
  });
});
