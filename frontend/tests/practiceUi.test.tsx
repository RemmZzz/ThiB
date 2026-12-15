// @vitest-environment jsdom
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { storageKey } from '@/services/learningStorage';
import { useLearningStore } from '@/stores/learningStore';
import { bank } from './practiceFixture';

let host: HTMLDivElement;
let root: Root;
const source = new Map(
  ['questions', 'categories', 'critical_questions', 'bank-metadata'].map((name) => [
    '/data/' + name + '.json',
    readFileSync(new URL('../public/data/' + name + '.json', import.meta.url), 'utf8'),
  ]),
);

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal(
    'fetch',
    async (url: string) =>
      new Response(source.get(url) ?? null, { status: source.has(url) ? 200 : 404 }),
  );
  history.replaceState(null, '', '/practice?questionId=362');
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function mount() {
  await act(async () =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );
}
async function waitFor(read: () => boolean) {
  for (let i = 0; i < 40 && !read(); i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
  expect(read()).toBe(true);
}
function button(label: string) {
  const item = [...host.querySelectorAll('button')].find(
    (element) => element.textContent?.trim() === label,
  );
  assert(item, label);
  return item;
}

it('StrictMode giữ lựa chọn nháp khi mở lại và chỉ chấm một lần khi bấm liên tiếp', async () => {
  await mount();
  await waitFor(() => host.textContent?.includes('1 câu khả dụng') ?? false);
  await act(async () => button('Bắt đầu ôn tập').click());
  await waitFor(() => host.querySelector('h1')?.textContent === 'Phiên ôn tập');
  expect(button('Xác nhận đáp án').disabled).toBe(true);
  const correct = bank.questions.getById(362)?.correctAnswerIds[0];
  const option = host.querySelector<HTMLInputElement>('input[type=radio][value="' + correct + '"]');
  assert(option);
  await act(async () => option.click());
  expect(useLearningStore.getState().data.progress.byQuestionId).toEqual({});
  const saved = localStorage.getItem(storageKey);
  act(() => root.unmount());
  root = createRoot(host);
  await mount();
  await waitFor(() => host.querySelector('h1')?.textContent === 'Phiên ôn tập');
  expect(host.querySelector<HTMLInputElement>('input[type=radio]:checked')?.value).toBe(
    String(correct),
  );
  expect(localStorage.getItem(storageKey)).toBe(saved);

  const confirm = button('Xác nhận đáp án');
  await act(async () => {
    confirm.click();
    confirm.click();
  });
  expect(host.querySelector('h1')?.textContent).toBe('Tổng kết phiên ôn');
  expect(useLearningStore.getState().data.progress.byQuestionId[362]).toMatchObject({
    correctCount: 1,
    wrongCount: 0,
  });
  expect(Object.keys(useLearningStore.getState().data.examHistory.resultsById)).toHaveLength(0);
});

it('trong ngân hàng, xem đáp án và đánh dấu không tạo tiến độ', async () => {
  history.replaceState(null, '', '/questions?questionId=362');
  await mount();
  await waitFor(() => Boolean(host.querySelector('.question-card')));
  await act(async () => button('Xem đáp án').click());
  const mark = host.querySelector<HTMLButtonElement>('[aria-label="Đánh dấu câu 362"]');
  assert(mark);
  await act(async () => mark.click());
  expect(host.querySelector('.option.good')).not.toBeNull();
  expect(useLearningStore.getState().data.progress.byQuestionId).toEqual({});
  expect(useLearningStore.getState().data.bookmarksByQuestionId[362]?.questionId).toBe(362);
});
