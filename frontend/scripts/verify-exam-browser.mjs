/* global document, location, localStorage, window */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { closeBrowser, createPage, errors, inspect, origin, send } from './chrome-cdp.mjs';

const bank = JSON.parse(
  await readFile(new URL('../../data/questions.json', import.meta.url), 'utf8'),
);
const question = (id) => bank.find((item) => item.id === id);
const correct = (id) => question(id).correctAnswerIds[0];
const wrong = (id) => question(id).options.find((option) => option.id !== correct(id)).id;
const sessionHref = (id) => '/exam/session/' + id;
const resultHref = (id) => '/exam/result/' + id;
const resultPage = 'Kết quả bài thi';
const examTitle = 'Đề luyện tập';

async function begin(page, label = 'Bắt đầu làm bài', heading = examTitle) {
  await page.click(label);
  await page.wait(
    () =>
      location.pathname.startsWith('/exam/session/') && document.querySelector('.exam-shell h1'),
  );
  await page.heading(heading);
  const exam = (await page.snapshot()).activeExam;
  assert(exam);
  return exam;
}
async function choose(page, id) {
  await page.wait(() =>
    [...document.querySelectorAll('.question-card .figures img')].every((image) => image.complete),
  );
  await page.trustedClick('input[type=radio][value="' + id + '"]');
  await page.wait(
    (option) => document.querySelector('input[type=radio]:checked')?.value === String(option),
    id,
  );
}
async function jump(page, index) {
  await page.evaluate(
    (index) => document.querySelectorAll('.exam-aside .navigator button')[index].click(),
    index,
  );
  await page.wait((index) => {
    const button = document.querySelectorAll('.exam-aside .navigator button')[index];
    return (
      button?.getAttribute('aria-current') === 'step' &&
      JSON.parse(localStorage.getItem('thib.learning')).data.activeExam.currentIndex === index
    );
  }, index);
}
async function requestSubmit(page) {
  await page.click('Nộp bài', '.exam-shell .topbar');
  await page.wait(() => document.querySelector('dialog[open]'));
}
async function finish(page, id) {
  await page.heading(resultPage);
  await page.wait((id) => location.pathname === '/exam/result/' + id, id);
  const state = await page.snapshot();
  assert.equal(state.activeExam, null);
  const result = state.examHistory.resultsById[id];
  assert(result);
  return result;
}
const completed = (data) => Object.keys(data.examHistory.resultsById).length;

async function manualAndReplay(page) {
  await page.width(1440);
  await page.open('/', 'Ôn lý thuyết lái xe hạng B');
  await page.click('Thi ngẫu nhiên 50 câu');
  await page.heading('Thi ngẫu nhiên');
  assert.deepEqual(
    await page.evaluate(() => [
      ...[...document.querySelectorAll('main select')].map((node) => node.value),
      document.querySelector('main input[type=number]').value,
    ]),
    ['50', '35', '1'],
  );
  const exam = await begin(page);
  assert.equal(exam.questionIds.length, 50);
  assert.equal(new Set(exam.questionIds).size, 50);
  assert.equal(exam.questionIds.filter((id) => question(id).isCritical).length, 1);
  assert.equal(exam.expiresAt - exam.startedAt, 35 * 60000);
  assert(
    !(await page.evaluate(() => Boolean(document.querySelector('.option.good, .option.bad')))),
  );
  const first = exam.questionIds[0];
  await choose(page, wrong(first));
  await choose(page, correct(first));
  await page.click('Bỏ lựa chọn');
  await page.wait(() => !document.querySelector('input[type=radio]:checked'));
  await choose(page, correct(first));
  await page.evaluate(() => document.querySelector('legend').focus());
  await page.key('Enter', 'Enter', 13);
  assert(!(await page.evaluate(() => Boolean(document.querySelector('dialog')))));
  await page.key('ArrowRight', 'ArrowRight', 39);
  await page.wait(
    () =>
      document
        .querySelectorAll('.exam-aside .navigator button')[1]
        ?.getAttribute('aria-current') === 'step',
  );
  await page.click('Câu trước');
  await page.wait(
    (id) => document.querySelector('input[type=radio]:checked')?.value === String(id),
    correct(first),
  );
  const imageIndex = exam.questionIds.findIndex(
    (id, index) => index > 0 && question(id).images.length,
  );
  assert(imageIndex > 0);
  const imageId = exam.questionIds[imageIndex];
  await jump(page, imageIndex);
  await choose(page, wrong(imageId));
  await page.click('Đánh dấu xem lại');
  await page.wait(
    () =>
      JSON.parse(localStorage.getItem('thib.learning')).data.activeExam.reviewQuestionIds.length ===
      1,
  );
  const before = await page.snapshot();
  await page.open(sessionHref(exam.id), examTitle);
  assert.deepEqual((await page.snapshot()).activeExam, before.activeExam);
  assert.deepEqual(before.progress.byQuestionId, {});
  assert.deepEqual(before.bookmarksByQuestionId, {});
  await page.open(resultHref(exam.id), resultPage);
  assert(
    await page.evaluate(
      () => document.querySelector('main .empty h2').textContent === 'Bài thi chưa nộp',
    ),
  );
  await page.click('Tiếp tục bài thi');
  await page.heading(examTitle);
  await requestSubmit(page);
  assert(
    await page.evaluate(() => document.querySelector('dialog').textContent.includes('48 bỏ trống')),
  );
  await page.click('Tiếp tục làm bài', 'dialog');
  await page.wait(() => !document.querySelector('dialog'));
  const peer = await createPage();
  try {
    await peer.open(sessionHref(exam.id), examTitle);
    await Promise.all([requestSubmit(page), requestSubmit(peer)]);
    await page.evaluate(() => {
      void navigator.locks.request(
        'thib.learning.write',
        () =>
          new Promise((resolve) => {
            window.releaseExamLock = resolve;
          }),
      );
    });
    await page.wait(() => typeof window.releaseExamLock === 'function');
    await Promise.all([
      page.click('Xác nhận nộp bài', 'dialog'),
      peer.click('Xác nhận nộp bài', 'dialog'),
    ]);
    await page.evaluate(() => window.releaseExamLock());
    const result = await finish(page, exam.id);
    await finish(peer, exam.id);
    assert.deepEqual(
      [result.correctCount, result.wrongCount, result.unansweredCount, result.submissionReason],
      [1, 1, 48, 'manual'],
    );
    assert.equal(completed(await page.snapshot()), 1);
    assert.equal((await page.snapshot()).progress.byQuestionId[first].correctCount, 1);
  } finally {
    await send('Target.closeTarget', { targetId: peer.targetId });
  }
  const attempts = (await page.snapshot()).progress.byQuestionId;
  for (const [filter, count] of [
    ['correct', 1],
    ['wrong', 1],
    ['unanswered', 48],
    ['critical', 1],
  ]) {
    await page.setSelect('Lọc câu trong bài', filter);
    await page.wait(
      (count) =>
        document.querySelector('#answer-review [role=status]').textContent === count + ' câu',
      count,
    );
  }
  await page.setSelect('Lọc câu trong bài', 'wrong');
  await page.wait(() => document.querySelector('#answer-review .figures img')?.naturalWidth > 0);
  await page.trustedClick('#answer-review .figures button');
  await page.wait(() => document.querySelector('dialog img')?.naturalWidth > 0);
  await page.click('Phóng to', 'dialog');
  await page.key('Escape', 'Escape', 27);
  await page.wait(
    () =>
      !document.querySelector('dialog') &&
      document.activeElement === document.querySelector('#answer-review .figures button'),
  );
  await page.trustedClick('button[aria-label="Đánh dấu câu ' + imageId + '"]');
  await page.wait(
    (qid) =>
      Boolean(JSON.parse(localStorage.getItem('thib.learning')).data.bookmarksByQuestionId[qid]),
    imageId,
  );
  await page.open(resultHref(exam.id), resultPage);
  assert.deepEqual((await page.snapshot()).progress.byQuestionId, attempts);
  await page.open('/wrong-questions?questionId=' + imageId, 'Câu trả lời sai');
  assert(
    await page.evaluate(() =>
      document.querySelector('.question-card').textContent.includes('1 lần sai'),
    ),
  );
  await page.open(resultHref(exam.id), resultPage);
  await page.click('Ôn lại câu sai');
  await page.heading('Phiên ôn tập');
  assert.deepEqual((await page.snapshot()).progress.practiceSession.questionIds, [imageId]);
  await choose(page, correct(imageId));
  await page.click('Xác nhận đáp án');
  await page.heading('Tổng kết phiên ôn');
  assert.equal((await page.snapshot()).progress.byQuestionId[imageId].wrongCount, 1);
  await page.open(resultHref(exam.id), resultPage);
  const replay = await begin(page, 'Làm lại đề');
  assert.notEqual(replay.id, exam.id);
  assert.deepEqual(replay.questionIds, exam.questionIds);
  assert.deepEqual(replay.answersByQuestionId, {});
  assert(replay.expiresAt > exam.expiresAt);
  console.log('Đề 50 câu, khôi phục, nộp hai tab, lọc đáp án, ôn sai và làm lại đạt.');
  return { exam, imageIndex, imageId, replay };
}

async function testDeadline(page, replay) {
  await requestSubmit(page);
  await page.evaluate((deadline) => {
    Date.now = () => deadline + 50;
    [...document.querySelectorAll('dialog button')]
      .find((button) => button.textContent === 'Xác nhận nộp bài')
      ?.click();
    document.dispatchEvent(new Event('visibilitychange'));
  }, replay.expiresAt);
  const result = await finish(page, replay.id);
  assert.equal(result.submissionReason, 'timeout');
  assert.equal(result.submittedAt, replay.expiresAt);
  assert.equal(result.unansweredCount, 50);
  assert.equal(completed(await page.snapshot()), 2);
  await page.open('/exam/random', 'Thi ngẫu nhiên');
  const next = await begin(page);
  await page.click('Thoát', '.exam-shell .topbar');
  assert(
    await page.evaluate(() =>
      document.querySelector('dialog').textContent.includes('Thời gian tiếp tục'),
    ),
  );
  await page.click('Về trang chủ', 'dialog');
  await page.heading('Ôn lý thuyết lái xe hạng B');
  assert.equal((await page.snapshot()).activeExam.id, next.id);
  await page.evaluate((deadline) => {
    Date.now = () => deadline + 80;
    document.dispatchEvent(new Event('visibilitychange'));
  }, next.expiresAt);
  await page.wait(
    (id) =>
      Boolean(JSON.parse(localStorage.getItem('thib.learning')).data.examHistory.resultsById[id]),
    next.id,
  );
  assert.equal(await page.route(), '/');

  await page.open('/exam/random', 'Thi ngẫu nhiên');
  const reopened = await begin(page);
  const clock = await page.call('Page.addScriptToEvaluateOnNewDocument', {
    source: 'Date.now = () => ' + (reopened.expiresAt + 100),
  });
  await page.open(resultHref(reopened.id), resultPage);
  await page.wait(
    (id) =>
      Boolean(JSON.parse(localStorage.getItem('thib.learning')).data.examHistory.resultsById[id]),
    reopened.id,
  );
  await page.call('Page.removeScriptToEvaluateOnNewDocument', { identifier: clock.identifier });
  assert.equal(
    (await page.snapshot()).examHistory.resultsById[reopened.id].submissionReason,
    'timeout',
  );
  console.log('Timeout đúng deadline trong dialog, ngoài route làm bài và sau reload.');
}

async function testQuota(page) {
  await page.open('/exam/random', 'Thi ngẫu nhiên');
  await page.setSelect('Thời gian', 'none');
  await page.setSelect('Số câu', '10');
  const exam = await begin(page);
  assert.equal(exam.expiresAt, null);
  assert(
    await page.evaluate(() => document.querySelector('.timer').textContent === 'Không giới hạn'),
  );
  const id = exam.questionIds[0];
  await choose(page, correct(id));
  const before = await page.snapshot();
  await page.evaluate(() => {
    window.thibOriginalSetItem = window.Storage.prototype.setItem;
    window.Storage.prototype.setItem = function (key, value) {
      if (key === 'thib.learning' && JSON.parse(value).data.activeExam === null)
        throw new window.DOMException('quota', 'QuotaExceededError');
      window.thibOriginalSetItem.call(this, key, value);
    };
  });
  await requestSubmit(page);
  await page.click('Xác nhận nộp bài', 'dialog');
  await page.wait(() =>
    document.querySelector('.notice [role=alert]')?.textContent.includes('đã đầy'),
  );
  const held = await page.snapshot();
  assert(held.activeExam.submitRequestedAt);
  assert.deepEqual(held.activeExam.answersByQuestionId, before.activeExam.answersByQuestionId);
  assert.deepEqual(held.progress, before.progress);
  assert.deepEqual(held.examHistory, before.examHistory);
  assert(
    await page.evaluate(() =>
      [...document.querySelectorAll('.options input')].every((input) => input.disabled),
    ),
  );
  await page.evaluate(() => {
    window.Storage.prototype.setItem = window.thibOriginalSetItem;
  });
  await page.click('Thử lưu lại');
  assert.equal((await finish(page, exam.id)).correctCount, 1);
  assert.equal(
    (await page.snapshot()).progress.byQuestionId[id].correctCount,
    (before.progress.byQuestionId[id]?.correctCount ?? 0) + 1,
  );
  console.log('Không giới hạn, lỗi quota, khóa đáp án và retry đạt.');
}

async function testOfficial(page) {
  await page.open('/exam/official', 'Thi thử hạng B');
  await page.wait(() =>
    [...document.querySelectorAll('main .badge')].some(
      (item) => item.textContent === 'Chờ xác minh',
    ),
  );
  const exam = await begin(page, 'Bắt đầu thi thử hạng B', 'Thi thử hạng B');
  assert.equal(exam.questionIds.length, 30);
  assert.equal(exam.expiresAt - exam.startedAt, 1200000);
  assert.equal(exam.criticalQuestionIds.length, 1);
  const quota = [1, 2, 3, 4, 5, 6].map(
    (categoryId) =>
      exam.questionIds.filter(
        (id) => !question(id).isCritical && question(id).categoryId === categoryId,
      ).length,
  );
  assert.deepEqual(quota, [8, 1, 1, 1, 9, 9]);
  assert(
    await page.evaluate(
      () => !document.querySelector('.question-card').textContent.includes('Điểm liệt'),
    ),
  );
  let answered = 0;
  for (const [index, id] of exam.questionIds.entries()) {
    if (question(id).isCritical || answered === 27) continue;
    await jump(page, index);
    await choose(page, correct(id));
    answered++;
  }
  await requestSubmit(page);
  await page.click('Xác nhận nộp bài', 'dialog');
  const result = await finish(page, exam.id);
  assert.equal(result.correctCount, 27);
  assert.equal(result.verdict, 'needs_verification');
  const spring = await page.call('Page.addScriptToEvaluateOnNewDocument', {
    source: 'Date.now = () => ' + Date.parse('2027-03-01T00:00:00+07:00'),
  });
  await page.open('/exam/official', 'Thi thử hạng B');
  assert(
    await page.evaluate(
      () =>
        ![...document.querySelectorAll('main button')].some(
          (button) => button.textContent === 'Bắt đầu thi thử hạng B',
        ),
    ),
  );
  await page.call('Page.removeScriptToEvaluateOnNewDocument', { identifier: spring.identifier });
  console.log('Đề hạng B chuyển tiếp, 27 điểm bỏ trống điểm liệt và khóa cấu hình 2027 đạt.');
}

async function testExamImages(page) {
  await page.open('/exam/random', 'Thi ngẫu nhiên');
  await page.setSelect('Số câu', 'custom');
  await page.evaluate(() => {
    const setValue = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    ).set;
    for (const [label, value] of [
      ['Số câu tùy chỉnh', '600'],
      ['Chính xác số câu điểm liệt', '60'],
    ]) {
      const field = [...document.querySelectorAll('main label')].find(
        (item) => item.firstChild.textContent === label,
      );
      const input = field.querySelector('input');
      setValue.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await page.wait(() =>
    document.querySelector('main [role=status]')?.textContent.includes('từ 60 đến 60'),
  );
  const large = await begin(page);
  assert.equal(new Set(large.questionIds).size, 600);
  for (const id of [36, 301, 362, 486]) {
    await jump(page, large.questionIds.indexOf(id));
    await page.wait((count) => {
      const images = [...document.querySelectorAll('.figures img')];
      return images.length === count && images.every((image) => image.naturalWidth > 0);
    }, question(id).images.length);
    await inspect(page, 1440, 'ảnh câu ' + id);
  }
  const path = question(486).images[0];
  await page.call('Network.setCacheDisabled', { cacheDisabled: true });
  await page.call('Network.setBlockedURLs', { urls: [origin + '/' + path] });
  await page.open(sessionHref(large.id), examTitle);
  await page.wait(() => document.querySelector('.figures .feedback.bad'));
  assert.deepEqual((await page.snapshot()).activeExam.answersByQuestionId, {});
  await page.call('Network.setBlockedURLs', { urls: [] });
  await page.call('Network.setCacheDisabled', { cacheDisabled: false });
  await requestSubmit(page);
  await page.click('Xác nhận nộp bài', 'dialog');
  assert.equal((await finish(page, large.id)).unansweredCount, 600);
  console.log('Đề 600 câu, ảnh tín hiệu, biển báo, sa hình, ảnh đôi và fallback đạt.');
}

async function regressionRoutes(page) {
  for (const [route, title] of [
    ['/', 'Ôn lý thuyết lái xe hạng B'],
    ['/questions', 'Ngân hàng câu hỏi'],
    ['/practice', 'Ôn tập'],
    ['/practice/6', 'Ôn tập'],
    ['/exam/random', 'Thi ngẫu nhiên'],
    ['/exam/official', 'Thi thử hạng B'],
    ['/exam/session/missing', 'Làm bài'],
    ['/exam/result/missing', resultPage],
    ['/critical-questions', 'Câu điểm liệt'],
    ['/wrong-questions', 'Câu trả lời sai'],
    ['/bookmarks', 'Đánh dấu'],
    ['/history', 'Lịch sử thi'],
    ['/statistics', 'Thống kê'],
    ['/settings', 'Cài đặt'],
  ])
    await page.open(route, title);
  const favicon = await fetch(origin + '/favicon.svg');
  assert.equal(favicon.status, 200);
  assert.match(favicon.headers.get('content-type'), /^image\/svg\+xml/);
  await page.open('/exam/session/%20');
  assert(
    await page.evaluate(() =>
      document.querySelector('main').textContent.includes('Mã bài thi không hợp lệ'),
    ),
  );
  await page.open('/exam/random', 'Thi ngẫu nhiên');
  await page.click('Xem cấu hình hạng B');
  await page.heading('Thi thử hạng B');
  await page.evaluate(() => window.history.back());
  await page.heading('Thi ngẫu nhiên');
  await page.evaluate(() => window.history.forward());
  await page.heading('Thi thử hạng B');
  console.log('14 route, tham số, Back/Forward và favicon đạt.');
}

async function matrix(page, original) {
  await page.open(resultHref(original.exam.id), resultPage);
  const live = await begin(page, 'Làm lại đề');
  await jump(page, original.imageIndex);
  const pages = [
    ['/', 'Ôn lý thuyết lái xe hạng B'],
    ['/exam/random', 'Thi ngẫu nhiên'],
    ['/exam/official', 'Thi thử hạng B'],
    [sessionHref(live.id), examTitle],
    [resultHref(original.exam.id), resultPage],
    ['/history', 'Lịch sử thi'],
  ];
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.width(width);
    for (const theme of ['light', 'dark', 'system']) {
      await page.media(theme === 'dark' ? 'light' : 'dark');
      await page.open('/settings', 'Cài đặt');
      await page.setSelect('Giao diện', theme);
      await page.wait(
        (theme) => JSON.parse(localStorage.getItem('thib.learning')).data.settings.theme === theme,
        theme,
      );
      for (const [route, title] of pages) {
        await page.open(route, title);
        assert.equal(
          await page.evaluate(() => document.documentElement.dataset.theme),
          theme === 'light' ? 'light' : 'dark',
        );
        await inspect(page, width, theme + ' ' + title);
        if (route === '/exam/random' && width === 390 && theme === 'light')
          await page.screenshot('setup-390-light');
        if (route === sessionHref(live.id)) {
          await page.wait(() => document.querySelector('.figures img')?.naturalWidth > 0);
          if ((width === 320 && theme === 'dark') || (width === 1440 && theme === 'light'))
            await page.screenshot('session-' + width + '-' + theme);
          if (width <= 953) {
            await page.trustedClick('.mobile-exam');
            await page.wait(() => document.querySelector('dialog[open]'));
            await inspect(page, width, 'navigator');
            await page.key('Escape', 'Escape', 27);
          }
          await page.trustedClick('.exam-shell .topbar .primary');
          await page.wait(() => document.querySelector('dialog[open]'));
          await inspect(page, width, 'nộp bài');
          if (width === 375 && theme === 'dark') await page.screenshot('submit-375-dark');
          await page.key('Escape', 'Escape', 27);
        }
        if (route === resultHref(original.exam.id)) {
          if (width === 390 && theme === 'light') await page.screenshot('result-390-light');
          await page.setSelect('Lọc câu trong bài', 'wrong');
          await page.wait(
            () => document.querySelector('#answer-review .figures img')?.naturalWidth > 0,
          );
          await inspect(page, width, 'xem lại đáp án');
        }
      }
      if (theme === 'system') {
        await page.media('light');
        await page.wait(() => document.documentElement.dataset.theme === 'light');
        await page.media('dark');
        await page.wait(() => document.documentElement.dataset.theme === 'dark');
      }
    }
    console.log(width + ' px đạt trong ba chế độ.');
  }
}

try {
  console.log((await send('Browser.getVersion')).product + ' · ' + origin);
  const page = await createPage();
  const original = await manualAndReplay(page);
  await testDeadline(page, original.replay);
  await testQuota(page);
  await testOfficial(page);
  await testExamImages(page);
  await regressionRoutes(page);
  if (!process.env.THIB_BROWSER_SMOKE) await matrix(page, original);
  assert.deepEqual(errors, []);
  console.log('Không có lỗi JavaScript hoặc HTTP ngoài dự kiến.');
} finally {
  await closeBrowser();
}
