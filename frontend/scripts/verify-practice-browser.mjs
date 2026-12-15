/* global document, location, history, localStorage, window */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { origin, send, createPage, errors, inspect, closeBrowser } from './chrome-cdp.mjs';

const data = JSON.parse(
  await readFile(new URL('../../data/questions.json', import.meta.url), 'utf8'),
);
const question = (id) => data.find((entry) => entry.id === id);
const firstCritical = data.find((entry) => entry.isCritical).id;

const start = async (page, fromActive = false) => {
  await page.click(fromActive ? 'Bắt đầu phiên mới' : 'Bắt đầu ôn tập');
  if (fromActive) await page.click('Kết thúc và bắt đầu phiên mới', 'dialog');
  await page.heading('Phiên ôn tập');
  return page.route();
};
async function choose(page, optionId) {
  await page.trustedClick('input[type=radio][value="' + optionId + '"]');
  await page.wait(
    (optionId) => document.querySelectorAll('.options input[type=radio]')[optionId - 1].checked,
    optionId,
  );
}
const correct = (id) => question(id).correctAnswerIds[0];
const wrong = (id) => question(id).options.find((option) => option.id !== correct(id)).id;

async function exercise(page) {
  await page.width(1440);
  await page.open('/', 'Ôn lý thuyết lái xe hạng B');
  assert.equal(await page.snapshot(), undefined);
  await page.click('Ôn theo chương');
  await page.heading('Ôn tập');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.chapter').length), 6);
  assert.equal(await page.route(), '/practice?view=chapters');
  await page.open('/', 'Ôn lý thuyết lái xe hạng B');
  await page.click('Ôn toàn bộ');
  await page.heading('Ôn tập');
  assert(await page.evaluate(() => document.body.textContent.includes('600 câu khả dụng')));
  await page.setSelect('Số câu', '10');
  const firstRoute = await start(page);
  assert.equal((await page.snapshot()).progress.practiceSession.questionIds.length, 10);
  assert.equal(
    await page.evaluate(() => document.querySelector('.practice-tools button.primary').disabled),
    true,
  );

  await page.key(String(correct(1)), 'Digit' + correct(1), 48 + correct(1));
  await page.wait(
    (id) => document.querySelectorAll('input[type=radio]')[id - 1].checked,
    correct(1),
  );
  assert.deepEqual((await page.snapshot()).progress.byQuestionId, {});
  await page.key('Enter', 'Enter', 13);
  await page.wait(() => document.querySelector('.option.good'));
  await page.key('Enter', 'Enter', 13);
  await page.key('ArrowRight', 'ArrowRight', 39);
  await page.wait(
    () => document.querySelector('.question-card .badge.info').textContent === 'Câu 2',
  );
  await choose(page, wrong(2));
  await page.open(firstRoute, 'Phiên ôn tập');
  await page.wait(
    (optionId) => document.querySelectorAll('input[type=radio]')[optionId - 1].checked,
    wrong(2),
  );
  let state = await page.snapshot();
  assert.equal(state.progress.practiceSession.currentIndex, 1);
  assert.equal(state.progress.byQuestionId[1].correctCount, 1);
  assert.equal(state.progress.byQuestionId[2], undefined);
  await page.click('Xác nhận đáp án');
  await page.wait(() => document.querySelector('.option.bad'));
  await page.click('Câu trước');
  await page.wait(
    () => document.querySelector('.question-card .badge.info').textContent === 'Câu 1',
  );
  assert.equal(
    await page.evaluate(() => document.querySelector('input[type=radio]').disabled),
    true,
  );

  await page.open('/wrong-questions', 'Câu trả lời sai');
  assert(
    await page.evaluate(() =>
      document.querySelector('.question-card').textContent.includes('1 lần sai'),
    ),
  );
  await page.click('Ôn câu này');
  await page.heading('Ôn tập');
  await page.click('Bắt đầu phiên mới');
  await page.click('Hủy', 'dialog');
  assert.equal(
    (await page.snapshot()).progress.practiceSession.id,
    new URL(firstRoute, origin).searchParams.get('session'),
  );
  await start(page, true);
  await choose(page, correct(2));
  await page.click('Xác nhận đáp án');
  await page.heading('Tổng kết phiên ôn');
  await page.open('/wrong-questions?studied=resolved', 'Câu trả lời sai');
  assert(
    await page.evaluate(() =>
      document.querySelector('.question-card').textContent.includes('Đã khắc phục'),
    ),
  );
  assert.equal((await page.snapshot()).progress.byQuestionId[2].wrongCount, 1);

  await page.open('/critical-questions', 'Câu điểm liệt');
  assert(
    await page.evaluate(() =>
      document.querySelector('main p[role=status]').textContent.includes('60 câu hỏi'),
    ),
  );
  await page.click('Ôn cả 60 câu');
  await page.heading('Ôn tập');
  await start(page);
  assert.deepEqual(
    (await page.snapshot()).progress.practiceSession.questionIds,
    data.filter((entry) => entry.isCritical).map((entry) => entry.id),
  );
  await page.click('Kết thúc phiên');
  await page.click('Kết thúc phiên', 'dialog');
  await page.heading('Tổng kết phiên ôn');
  assert(
    await page.evaluate(() =>
      document.querySelector('.practice-summary').textContent.includes('chưa có lượt trả lời'),
    ),
  );
  await page.open('/practice?questionId=' + firstCritical, 'Ôn tập');
  await start(page);
  for (const [index, optionId] of [
    correct(firstCritical),
    correct(firstCritical),
    wrong(firstCritical),
  ].entries()) {
    await choose(page, optionId);
    await page.click('Xác nhận đáp án');
    await page.heading('Tổng kết phiên ôn');
    assert.equal(
      (await page.snapshot()).progress.byQuestionId[firstCritical].correctStreak,
      index === 2 ? 0 : index + 1,
    );
    if (index === 1) {
      const route = await page.route();
      await page.open('/critical-questions', 'Câu điểm liệt');
      assert(
        await page.evaluate(() => document.querySelector('main h2').textContent.includes('1/60')),
      );
      await page.open(route, 'Tổng kết phiên ôn');
    }
    if (index < 2) {
      const id = (await page.snapshot()).progress.practiceSession.id;
      await page.click('Làm lại phiên');
      await page.heading('Phiên ôn tập');
      assert.notEqual((await page.snapshot()).progress.practiceSession.id, id);
    }
  }

  await page.open('/questions?questionId=362', 'Ngân hàng câu hỏi');
  await page.trustedClick('button[aria-label="Đánh dấu câu 362"]');
  await page.wait(() => document.querySelector('[aria-label="Bỏ đánh dấu câu 362"]'));
  await page.open('/bookmarks', 'Đánh dấu');
  await page.click('Ôn câu đã đánh dấu');
  await page.heading('Ôn tập');
  const bookmarkRoute = await start(page);
  await page.trustedClick('button[aria-label="Bỏ đánh dấu câu 362"]');
  await page.wait(() => document.querySelector('[aria-label="Đánh dấu câu 362"]'));
  await page.open(bookmarkRoute, 'Phiên ôn tập');
  state = await page.snapshot();
  assert.deepEqual(state.progress.practiceSession.questionIds, [362]);
  assert.equal(state.bookmarksByQuestionId[362], undefined);

  await page.width(320);
  for (const id of [301, 362, 486]) {
    await page.open('/questions?questionId=' + id, 'Ngân hàng câu hỏi');
    await page.trustedClick('.figures button');
    await page.wait(() => document.querySelector('dialog img')?.naturalWidth > 0);
    await page.click('Phóng to', 'dialog');
    await page.wait(() => document.querySelector('.viewer.zoom'));
    await page.key('Escape', 'Escape', 27);
    await page.wait(
      () =>
        !document.querySelector('dialog') &&
        document.activeElement === document.querySelector('.figures button'),
    );
  }

  await page.open('/', 'Ôn lý thuyết lái xe hạng B');
  assert.equal(Object.keys((await page.snapshot()).progress.byQuestionId).length, 3);
  assert(
    await page.evaluate(
      () => document.querySelector('.tiles .metric:nth-child(2) b').textContent === '3',
    ),
  );
  await page.open('/practice/5', 'Ôn tập');
  await page.setSelect('Số câu', '10');
  const matrixRoute = await start(page, true);
  await choose(page, wrong(301));
  await page.click('Xác nhận đáp án');
  await page.wait(() => document.querySelector('.option.bad'));

  const peer = await createPage();
  try {
    await peer.open(matrixRoute, 'Phiên ôn tập');
    await page.click('Câu tiếp theo');
    await peer.wait(
      () => document.querySelector('.question-card .badge.info').textContent === 'Câu 302',
    );
    await choose(page, correct(302));
    await peer.wait(
      (id) => document.querySelectorAll('input[type=radio]')[id - 1].checked,
      correct(302),
    );
    await Promise.all([page.click('Xác nhận đáp án'), peer.click('Xác nhận đáp án')]);
    await page.wait(() => document.querySelector('.option.good'));
    assert.equal((await page.snapshot()).progress.byQuestionId[302].correctCount, 1);
    assert.equal(await page.evaluate(() => Boolean(navigator.locks)), true);
  } finally {
    await send('Target.closeTarget', { targetId: peer.targetId });
  }
  await page.click('Kết thúc phiên');
  assert(
    await page.evaluate(() =>
      document.querySelector('dialog').textContent.includes('8 câu chưa xác nhận'),
    ),
  );
  await page.click('Kết thúc phiên', 'dialog');
  await page.heading('Tổng kết phiên ôn');
  const summaryRoute = await page.route();
  await page.click('Ôn lại câu sai');
  await page.heading('Phiên ôn tập');
  assert.deepEqual((await page.snapshot()).progress.practiceSession.questionIds, [301]);
  const reviewRoute = await page.route();
  await page.open('/questions/?category=5&questionId=601&focus=search', 'Ngân hàng câu hỏi');
  assert(
    await page.evaluate(() =>
      document.querySelector('main p[role=status]').textContent.includes('185 câu hỏi'),
    ),
  );
  await page.click('Trang sau');
  await page.wait(() => location.search.includes('page=2'));
  await page.setSelect('Chương', '6');
  await page.wait(() => location.search === '?category=6');
  await page.open('/questions?q=correct?tail', 'Ngân hàng câu hỏi');
  assert.equal(
    await page.evaluate(() => document.querySelector('input[type=search]').value),
    'correct?tail',
  );
  await page.open('/questions?questionId=362', 'Ngân hàng câu hỏi');
  await page.click('Ôn câu này');
  await page.heading('Ôn tập');
  await page.evaluate(() => history.back());
  await page.heading('Ngân hàng câu hỏi');
  await page.evaluate(() => history.forward());
  await page.heading('Ôn tập');
  await page.open('/practice/9', 'Chương không hợp lệ');
  await page.open('/practice?session=missing', 'Không tìm thấy phiên ôn');
  console.log(
    'Luồng ôn tập, reload, sai/điểm liệt, bookmark, ảnh, tổng kết, hai tab và routing đạt.',
  );
  return { summaryRoute, reviewRoute };
}

async function matrix(page, { summaryRoute, reviewRoute }) {
  const screens = [
    ['/', 'Ôn lý thuyết lái xe hạng B'],
    ['/questions', 'Ngân hàng câu hỏi'],
    ['/practice', 'Ôn tập'],
    ['/practice/5', 'Ôn tập'],
    ['/critical-questions', 'Câu điểm liệt'],
    ['/wrong-questions', 'Câu trả lời sai'],
    ['/bookmarks', 'Đánh dấu'],
    [reviewRoute, 'Phiên ôn tập'],
    [summaryRoute, 'Tổng kết phiên ôn'],
    ['/questions?questionId=362', 'Ngân hàng câu hỏi'],
  ];
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.width(width);
    for (const theme of ['light', 'dark', 'system']) {
      const resolved = theme === 'light' ? 'light' : 'dark';
      await page.media(theme === 'dark' ? 'light' : 'dark');
      await page.open('/settings', 'Cài đặt');
      await page.setSelect('Giao diện', theme);
      await page.wait(
        (mode) => JSON.parse(localStorage.getItem('thib.learning')).data.settings.theme === mode,
        theme,
      );
      for (const [route, heading] of screens) {
        await page.open(route, heading);
        assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), resolved);
        await inspect(page, width, theme + ' ' + heading);
        if (
          route === reviewRoute &&
          ((width === 320 && theme === 'dark') || (width === 1440 && theme === 'light'))
        ) {
          await page.wait(() => document.querySelector('.figures img')?.naturalWidth > 0);
          await page.screenshot('practice-' + width + '-' + theme);
        }
        if (route === summaryRoute && width === 390 && theme === 'light')
          await page.screenshot('summary-390-light');
        if (width < 954 && route === reviewRoute) {
          await page.trustedClick('.practice-mobile-nav');
          await page.wait(() => document.querySelector('dialog[open]'));
          await inspect(page, width, 'navigator modal');
          await page.key('Escape', 'Escape', 27);
          await page.wait(() => !document.querySelector('dialog'));
        }
      }
      await page.wait(
        () =>
          [...document.querySelectorAll('.figures img')].length === 2 &&
          [...document.querySelectorAll('.figures img')].every((image) => image.naturalWidth > 0),
      );
      await page.trustedClick('.figures button');
      await page.wait(() => document.querySelector('dialog img')?.naturalWidth > 0);
      await inspect(page, width, 'image viewer');
      if (width === 375 && theme === 'dark') await page.screenshot('image-375-dark');
      await page.key('Escape', 'Escape', 27);
      await page.wait(() => !document.querySelector('dialog'));
      if (theme === 'system') {
        await page.media('light');
        await page.wait(() => document.documentElement.dataset.theme === 'light');
        await inspect(page, width, 'system light');
        await page.media('dark');
        await page.wait(() => document.documentElement.dataset.theme === 'dark');
      }
    }
    console.log(width + ' px đạt trong ba chế độ giao diện.');
  }
}

async function errorsAndImages(page, { reviewRoute }) {
  await page.width(320);
  for (const count of [2, 3, 4]) {
    const item = data.find((q) => q.images.length && q.options.length === count);
    await page.open('/questions?questionId=' + item.id, 'Ngân hàng câu hỏi');
    assert.equal(
      await page.evaluate(() => document.querySelectorAll('.question-card .option').length),
      count,
    );
    await inspect(page, 320, count + ' phương án');
  }
  const long = data.reduce((longest, item) =>
    item.question.length + Math.max(...item.options.map((option) => option.text.length)) >
    longest.question.length + Math.max(...longest.options.map((option) => option.text.length))
      ? item
      : longest,
  );
  await page.open('/questions?questionId=' + long.id, 'Ngân hàng câu hỏi');
  await inspect(page, 320, 'câu và phương án dài');
  const asset = question(362).images[0];
  await page.call('Network.setBlockedURLs', { urls: [origin + '/' + asset] });
  await page.open('/questions?questionId=362', 'Ngân hàng câu hỏi');
  await page.wait(() => document.querySelector('.figures figure .feedback.bad'));
  await page.call('Network.setBlockedURLs', { urls: [] });
  await page.open(reviewRoute, 'Phiên ôn tập');
  await choose(page, correct(301));
  const before = await page.snapshot();
  await page.evaluate(() => {
    window.originalThibSetItem = window.Storage.prototype.setItem;
    window.Storage.prototype.setItem = () => {
      throw new window.DOMException('quota', 'QuotaExceededError');
    };
  });
  await page.click('Xác nhận đáp án');
  await page.wait(() =>
    document.querySelector('.notice [role=alert]')?.textContent.includes('đã đầy'),
  );
  assert.deepEqual(await page.snapshot(), before);
  await page.evaluate(() => {
    window.Storage.prototype.setItem = window.originalThibSetItem;
  });
  await page.click('Xác nhận đáp án');
  await page.heading('Tổng kết phiên ôn');
  assert.equal((await page.snapshot()).progress.byQuestionId[301].correctCount, 1);
  const raw = await page.evaluate(() => localStorage.getItem('thib.learning'));
  await page.evaluate((raw) => {
    const saved = JSON.parse(raw);
    saved.data.progress.practiceSession.currentIndex = 999;
    localStorage.setItem('thib.learning', JSON.stringify(saved));
  }, raw);
  await page.open(reviewRoute, 'Không tìm thấy phiên ôn');
  await page.wait(() =>
    document.querySelector('.notice [role=alert]')?.textContent.includes('bị lỗi'),
  );
  assert.equal((await page.snapshot()).progress.practiceSession.currentIndex, 999);
  await page.evaluate((raw) => localStorage.setItem('thib.learning', raw), raw);
  console.log('Đạt kiểm tra ảnh lỗi, lỗi quota, retry và session lỗi.');
}

try {
  const version = await send('Browser.getVersion');
  console.log(version.product + ' · ' + origin);
  const page = await createPage();
  const sessions = await exercise(page);
  if (!process.env.THIB_BROWSER_SMOKE) await matrix(page, sessions);
  await errorsAndImages(page, sessions);
  assert.deepEqual(errors, []);
  console.log('Không có lỗi JavaScript hoặc HTTP ngoài dự kiến.');
} finally {
  await closeBrowser();
}
