/* global document, location, localStorage, window, getComputedStyle, history */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { closeBrowser, createPage, errors, inspect, send } from './chrome-cdp.mjs';

const questions = JSON.parse(await readFile(new URL('../../data/questions.json', import.meta.url)));
const waitText = (page, text, selector = 'main') =>
  page.wait(
    (text, selector) => document.querySelector(selector)?.textContent.includes(text),
    text,
    selector,
  );
const shots = ['/', '/questions', '/history', '/statistics', '/settings'];
const widths = [320, 375, 390, 414, 768, 1024, 1280, 1440, 1920];
const themes = ['light', 'dark', 'system'];

async function setup(page) {
  await page.open('/', 'Ôn lý thuyết lái xe hạng B');
  for (const label of [
    'Thi ngẫu nhiên 50 câu',
    'Thi thử hạng B',
    'Ôn toàn bộ',
    'Ôn theo chương',
    'Ôn câu điểm liệt',
    'Ôn câu sai',
    'Ôn câu đã đánh dấu',
  ])
    await waitText(page, label);
  assert.equal(
    await page.evaluate(
      () =>
        [...document.querySelectorAll('main h2')]
          .find((heading) => heading.textContent === 'Đề xuất ôn tập')
          ?.parentElement.querySelectorAll('a').length,
    ),
    2,
  );
  await page.open('/questions?q=cau%20362', 'Ngân hàng câu hỏi');
  await waitText(page, '1 câu');
  await page.wait(() => document.querySelector('.question-card img')?.complete);
  await page.trustedClick('.question-card figure button');
  assert(
    await page.evaluate(() =>
      document.querySelector('dialog[open]')?.hasAttribute('aria-labelledby'),
    ),
  );
  await page.key('Escape', 'Escape', 27);
  await page.wait(() =>
    document.activeElement?.getAttribute('aria-label')?.startsWith('Phóng to:'),
  );
  await page.click('Xem đáp án');
  assert.equal((await page.snapshot())?.progress.byQuestionId[362], undefined);
  await page.open('/questions?q=hanh%20vi&category=1', 'Ngân hàng câu hỏi');
  const unaccented = await page.evaluate(
    () => document.querySelector('.question-card')?.textContent,
  );
  await page.open(
    '/questions?q=' + encodeURIComponent('hành vi') + '&category=1',
    'Ngân hàng câu hỏi',
  );
  assert.equal(
    await page.evaluate(() => document.querySelector('.question-card')?.textContent),
    unaccented,
  );
  await page.open('/questions?q=thibkhongcoketqua', 'Ngân hàng câu hỏi');
  await waitText(page, 'Không tìm thấy câu hỏi');
  await page.open('/questions', 'Ngân hàng câu hỏi');
  await waitText(page, '600 câu');
  await page.evaluate(() => window.scrollTo(0, 520));
  await page.wait(() => window.scrollY >= 500);
  await page.evaluate(() => document.querySelector('a[href="/settings"]').click());
  await page.heading('Cài đặt');
  await page.evaluate(() => history.back());
  await page.wait(() => location.pathname === '/questions' && window.scrollY >= 500);
  await page.evaluate(() => history.forward());
  await page.heading('Cài đặt');

  await page.open('/exam/random?default=1', 'Thi ngẫu nhiên');
  let start = performance.now();
  await page.click('Bắt đầu làm bài');
  await page.heading('Đề luyện tập');
  const generationMs = Math.round(performance.now() - start);
  const exam = (await page.snapshot()).activeExam;
  const id = exam.questionIds[0];
  await page.trustedClick(
    'input[type=radio][value="' + questions[id - 1].correctAnswerIds[0] + '"]',
  );
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  await page.click('Nộp bài', '.exam-shell .topbar');
  await page.key('Escape', 'Escape', 27);
  await page.wait(() => !document.querySelector('dialog[open]'));
  assert.equal((await page.snapshot()).activeExam.id, exam.id);
  await page.click('Nộp bài', '.exam-shell .topbar');
  start = performance.now();
  await page.click('Xác nhận nộp bài', 'dialog');
  await page.heading('Kết quả bài thi');
  const submitMs = Math.round(performance.now() - start);
  await page.open('/exam/random?default=1', 'Thi ngẫu nhiên');
  await page.click('Bắt đầu làm bài');
  await page.heading('Đề luyện tập');
  const active = (await page.snapshot()).activeExam;
  await page.open('/settings', 'Cài đặt');
  await page.evaluate(() =>
    [...document.querySelectorAll('label.choice')]
      .find((label) => label.textContent.includes('Giảm hiệu ứng chuyển động'))
      .querySelector('input')
      .click(),
  );
  await page.wait(() => document.documentElement.hasAttribute('data-reduced-motion'));
  assert(
    await page.evaluate(
      () =>
        parseFloat(getComputedStyle(document.querySelector('main button')).transitionDuration) <
        0.001,
    ),
  );
  await page.open('/practice?scope=unstudied', 'Ôn tập');
  await page.click('Bắt đầu ôn tập');
  await page.heading('Phiên ôn tập');
  await page.key('1', 'Digit1', 49);
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  await page.key('Enter', 'Enter', 13);
  await page.wait(
    () =>
      Object.keys(
        JSON.parse(localStorage.getItem('thib.learning')).data.progress.practiceSession
          .gradedAnswersByQuestionId,
      ).length === 1,
  );
  const routes = [
    ['/', 'Ôn lý thuyết lái xe hạng B'],
    ['/questions', 'Ngân hàng câu hỏi'],
    ['/practice', 'Ôn tập'],
    ['/practice/6', 'Ôn tập'],
    ['/exam/random', 'Thi ngẫu nhiên'],
    ['/exam/official', 'Thi thử hạng B'],
    ['/exam/session/' + active.id, 'Đề luyện tập'],
    ['/exam/result/' + exam.id, 'Kết quả bài thi'],
    ['/critical-questions', 'Câu điểm liệt'],
    ['/wrong-questions', 'Câu trả lời sai'],
    ['/bookmarks', 'Đánh dấu'],
    ['/history', 'Lịch sử thi'],
    ['/statistics', 'Thống kê'],
    ['/settings', 'Cài đặt'],
  ];
  return { routes, timings: { generationMs, submitMs } };
}

async function stress(page) {
  return page.evaluate((questions) => {
    const key = 'thib.learning';
    const original = localStorage.getItem(key);
    const source = JSON.parse(original);
    const template = Object.values(source.data.examHistory.resultsById)[0];
    const byQuestionId = Object.fromEntries(
      questions.map((item) => [
        item.id,
        {
          questionId: item.id,
          correctCount: 2,
          wrongCount: 0,
          correctStreak: 2,
          lastOutcome: 'correct',
          lastAnsweredAt: Date.now(),
          lastWrongAt: null,
          lastOptionId: item.correctAnswerIds[0],
        },
      ]),
    );
    const rows = [];
    for (const count of [100, 500, 1000]) {
      const events = Array.from({ length: count }, (_, index) => {
        const examId = 'stress-' + index;
        return [examId, { ...template, examId }];
      });
      const value = {
        ...source,
        data: {
          ...source.data,
          progress: { byQuestionId, practiceSession: null },
          activeExam: null,
          examHistory: { resultsById: Object.fromEntries(events) },
        },
      };
      let before = performance.now();
      const serialized = JSON.stringify(value);
      const stringifyMs = performance.now() - before;
      before = performance.now();
      JSON.parse(serialized);
      const parseMs = performance.now() - before;
      before = performance.now();
      const previous = localStorage.getItem(key);
      try {
        localStorage.setItem(key, serialized);
        rows.push({
          count,
          stored: true,
          utf8Bytes: new Blob([serialized]).size,
          stringifyMs,
          parseMs,
          setItemMs: performance.now() - before,
        });
      } catch (error) {
        rows.push({
          count,
          stored: false,
          utf8Bytes: new Blob([serialized]).size,
          stringifyMs,
          parseMs,
          error: error.name,
          previousPreserved: localStorage.getItem(key) === previous,
        });
      }
    }
    localStorage.setItem(key, original);
    return rows;
  }, questions);
}

try {
  const product = (await send('Browser.getVersion')).product;
  const page = await createPage();
  await page.width(1440);
  const { routes, timings } = await setup(page);
  const smoke = Boolean(process.env.THIB_BROWSER_SMOKE);
  const matrixWidths = smoke ? [320, 768, 1440] : widths;
  const matrixThemes = smoke ? ['light', 'dark'] : themes;
  let routeViews = 0;
  for (const theme of matrixThemes) {
    await page.open('/settings', 'Cài đặt');
    await page.media(theme === 'light' ? 'light' : 'dark');
    await page.setSelect('Giao diện', theme);
    const applied = theme === 'light' ? 'light' : 'dark';
    await page.wait((expected) => document.documentElement.dataset.theme === expected, applied);
    for (const width of matrixWidths) {
      await page.width(width);
      for (const [route, name] of routes) {
        await page.open(route, name);
        await inspect(page, width, route);
        routeViews++;
        if (
          shots.includes(route) &&
          ((theme === 'dark' && width === 320) || (theme === 'light' && width === 1440))
        )
          await page.screenshot((route.slice(1) || 'dashboard') + '-' + width + '-' + theme);
      }
    }
  }
  await page.width(640, 360);
  let safeAreaEmulated = false;
  try {
    await page.call('Emulation.setSafeAreaInsets', {
      insets: { top: 10, bottom: 20, left: 12, right: 12 },
    });
    safeAreaEmulated = true;
  } catch {
    // Some Chromium versions do not expose this experimental command.
  }
  await page.open(routes[6][0], routes[6][1]);
  await inspect(page, 640, 'landscape');
  await page.screenshot('exam-landscape-640x360');
  await page.width(320, 480, 2);
  await page.open('/questions?q=cau%20308', 'Ngân hàng câu hỏi');
  await page.wait(() => document.querySelector('.question-card img')?.naturalWidth);
  await inspect(page, 320, 'reflow 320 CSS px, DPR 2');
  await page.screenshot('question-reflow-320-dpr2');
  const storage = await stress(page);
  assert(storage[0].stored);
  assert(
    storage
      .filter((row) => !row.stored)
      .every((row) => row.error === 'QuotaExceededError' && row.previousPreserved),
  );
  const peer = await createPage();
  await peer.call('Page.addScriptToEvaluateOnNewDocument', {
    source: 'Object.defineProperty(navigator, "locks", { value: undefined });',
  });
  await peer.open('/exam/random', 'Thi ngẫu nhiên');
  await waitText(peer, 'trong một tab');
  await send('Target.closeTarget', { targetId: peer.targetId });
  assert.deepEqual(errors, []);
  const evidence = {
    product,
    routeTypes: routes.length,
    routeViews,
    widths: matrixWidths,
    themes: matrixThemes,
    safeAreaEmulated,
    landscape: '640x360',
    reflow: '320x480 DPR 2',
    timings,
    storage,
    errors,
  };
  await mkdir(new URL('../../reports/phase8/e2e/', import.meta.url), { recursive: true });
  const engine = product.startsWith('Edg') ? 'edge' : (process.env.THIB_BROWSER_NAME ?? 'chrome');
  assert.match(engine, /^[a-z]+$/);
  await writeFile(
    new URL('../../reports/phase8/e2e/' + engine + '.json', import.meta.url),
    JSON.stringify(evidence, null, 2) + '\n',
  );
  console.log(JSON.stringify(evidence));
} finally {
  await closeBrowser();
}
