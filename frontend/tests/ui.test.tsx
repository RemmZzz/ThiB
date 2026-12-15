// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { navigate } from '@/app/navigation';
import { Button, IconButton, Pagination, SearchInput } from '@/components/ui/Primitives';
import { ExamTimer, QuestionNavigator } from '@/components/questions/QuestionComponents';

let root: Root;
let host: HTMLDivElement;
const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };

beforeEach(() => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal('scrollTo', () => {});
  localStorage.clear();
  history.replaceState(null, '', '/');
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  delete testGlobal.IS_REACT_ACT_ENVIRONMENT;
});
async function render(children: ReactNode) {
  await act(async () => root.render(children));
}

it('render nút có tên, nhãn nhập và trạng thái phân trang', async () => {
  const clicked = vi.fn(),
    page = vi.fn();
  await render(
    <>
      <Button loading onClick={clicked}>
        Lưu
      </Button>
      <IconButton label="Phóng to">+</IconButton>
      <SearchInput />
      <Pagination page={1} totalPages={3} onChange={page} />
    </>,
  );
  host.querySelector('button')!.click();
  expect(clicked).not.toHaveBeenCalled();
  expect(host.querySelector('button')?.hasAttribute('disabled')).toBe(true);
  expect(host.querySelector('[aria-label="Phóng to"]')).not.toBeNull();
  expect(host.querySelector('input')?.labels?.[0].textContent).toBe('Tìm câu hỏi');
  (host.querySelector('nav button:last-child') as HTMLButtonElement).click();
  expect(page).toHaveBeenCalledWith(2);
});

it('navigator và đồng hồ cung cấp nhãn trạng thái', async () => {
  const clicked = vi.fn();
  await render(
    <>
      <QuestionNavigator
        items={[{ id: 1, answered: false, marked: true, current: true }]}
        onSelect={clicked}
      />
      <ExamTimer seconds={59} />
    </>,
  );
  expect(host.querySelector('button')?.getAttribute('aria-label')).toBe(
    'Câu 1, chưa trả lời, xem lại',
  );
  expect(host.querySelector('button')?.getAttribute('aria-current')).toBe('step');
  expect(host.querySelector('.timer')?.textContent).toContain('00:59');
  expect(host.querySelector('[role=status]')?.textContent).toContain('một phút');
});

function mockData() {
  const names = ['questions', 'categories', 'critical_questions', 'bank-metadata'];
  const files = new Map(
    names.map((n) => [
      `/data/${n}.json`,
      readFileSync(resolve('public/data', n + '.json'), 'utf8'),
    ]),
  );
  vi.stubGlobal(
    'fetch',
    async (path: string) =>
      new Response(files.get(path) ?? null, { status: files.has(path) ? 200 : 404 }),
  );
}
async function heading(expected: string) {
  for (let i = 0; i < 30 && host.querySelector('h1')?.textContent !== expected; i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
  }
  expect(host.querySelector('h1')?.textContent).toBe(expected);
}

it('đọc dữ liệu thật, điều hướng, hiển thị ảnh đôi và render exam shell', async () => {
  mockData();
  await render(<App />);
  await heading('Ôn lý thuyết lái xe hạng B');
  expect(host.textContent).toContain('600 câu hỏi năm 2025');
  expect(host.querySelectorAll('.chapter')).toHaveLength(6);
  expect(host.querySelector('.sidebar')).not.toBeNull();
  expect(host.querySelector('.bottom-nav')).not.toBeNull();
  await act(async () => navigate('/questions?questionId=362'));
  await heading('Ngân hàng câu hỏi');
  expect([...host.querySelectorAll('figcaption')].map((x) => x.textContent)).toEqual([
    'Biển 1',
    'Biển 2',
  ]);
  await act(async () => navigate('/exam/session/empty'));
  await heading('Làm bài');
  expect(host.querySelector('.exam-shell')).not.toBeNull();
  expect(host.querySelector('.bottom-nav')).toBeNull();
  await act(async () => navigate('/practice/99'));
  await heading('Chương không hợp lệ');
});

it('hiển thị lỗi dữ liệu thay vì màn hình trắng', async () => {
  vi.stubGlobal('fetch', async () => new Response(null, { status: 503 }));
  await render(<App />);
  expect(host.querySelector('[role=alert]')?.textContent).toContain(
    'Không tải được ngân hàng câu hỏi',
  );
});

it('giữ bộ lọc hợp lệ, đầy đủ từ khóa và trạng thái điều hướng từ URL', async () => {
  mockData();
  history.replaceState(null, '', '/questions/?category=5&questionId=601&focus=search');
  await render(<App />);
  await heading('Ngân hàng câu hỏi');

  const search = host.querySelector<HTMLInputElement>('input[type="search"]');
  expect(document.activeElement).toBe(search);
  expect(host.querySelector('.sidebar [aria-current="page"]')?.getAttribute('href')).toBe(
    '/questions',
  );
  expect(host.querySelector('main [role="status"]')?.textContent).toContain('185 câu hỏi');

  await act(async () => navigate('/questions?q=correct?tail'));
  expect(search?.value).toBe('correct?tail');
});
