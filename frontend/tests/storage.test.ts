// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { resolveTheme } from '@/hooks/theme';
import { emptyLearning, LearningStorage, storageKey } from '@/services/learningStorage';
import { useLearningStore } from '@/stores/learningStore';

const version = '2025:tests';
const storage = () => new LearningStorage(localStorage, version);
afterEach(() => localStorage.clear());

describe('lưu trữ học tập', () => {
  it('giữ revision khi cài đặt được lưu lại với cùng giá trị', async () => {
    const store = useLearningStore.getState();
    store.hydrate(version);
    await store.setTheme('dark');
    const previous = localStorage.getItem(storageKey);
    await store.setTheme('dark');
    expect(localStorage.getItem(storageKey)).toBe(previous);
  });
  it('khởi tạo tiến độ trống và theme hệ thống', () => {
    expect(storage().read()).toEqual({ ok: true, envelope: emptyLearning(version) });
    expect(localStorage.length).toBe(0);
  });
  it('không ghi đè JSON hỏng hoặc schema tương lai', () => {
    for (const [raw, reason] of [
      ['bad', 'corrupt'],
      ['{"schemaVersion":8}', 'future'],
    ]) {
      localStorage.setItem(storageKey, raw);
      expect(storage().update((data) => data)).toEqual({ ok: false, reason });
      expect(localStorage.getItem(storageKey)).toBe(raw);
    }
  });
  it('nâng cấp schema 0 đã nhận diện, giữ nguyên cho tới khi ghi', () => {
    const old = emptyLearning(version);
    const { randomExam, practiceAnswerReveal } = old.data.settings;
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        ...old,
        schemaVersion: 0,
        data: { ...old.data, settings: { randomExam, practiceAnswerReveal } },
      }),
    );
    expect(storage().read()).toEqual({ ok: true, envelope: old });
    expect(JSON.parse(localStorage.getItem(storageKey)!).schemaVersion).toBe(0);
    expect(storage().update((data) => data).ok).toBe(true);
    expect(JSON.parse(localStorage.getItem(storageKey)!).schemaVersion).toBe(1);
  });
  it('chặn ghi đè bản lưu ngân hàng khác', () => {
    localStorage.setItem(storageKey, JSON.stringify(emptyLearning('another-bank')));
    expect(storage().read()).toEqual({ ok: false, reason: 'bank' });
  });
  it('báo quota và không cập nhật phiên lưu khi ghi thất bại', () => {
    const port = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
    };
    expect(new LearningStorage(port, version).update((data) => data)).toEqual({
      ok: false,
      reason: 'quota',
    });
  });
  it('lưu theme, tải lại và tách namespace prototype', async () => {
    localStorage.setItem('thib.prototype.v1', 'prototype');
    useLearningStore.getState().hydrate(version);
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    await useLearningStore.getState().setTheme('dark');
    useLearningStore.getState().hydrate(version);
    expect(useLearningStore.getState().data.settings.theme).toBe('dark');
    expect(localStorage.getItem('thib.prototype.v1')).toBe('prototype');
  });
  it('lưu dấu trang độc lập tiến độ', async () => {
    useLearningStore.getState().hydrate(version);
    await useLearningStore.getState().toggleBookmark(362);
    expect(useLearningStore.getState().data.bookmarksByQuestionId[362]?.questionId).toBe(362);
    expect(useLearningStore.getState().data.progress.byQuestionId).toEqual({});
    await useLearningStore.getState().toggleBookmark(362);
    expect(useLearningStore.getState().data.bookmarksByQuestionId).toEqual({});
  });
});
