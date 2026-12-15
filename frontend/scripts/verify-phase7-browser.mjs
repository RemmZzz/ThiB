/* global document, location, localStorage, window, DataTransfer, HTMLInputElement, Storage, getComputedStyle */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { closeBrowser, createPage, errors, inspect, origin, send } from './chrome-cdp.mjs';

const matches = (page, text, selector = 'main') =>
  page.wait(
    (selector, text) => document.querySelector(selector)?.textContent.includes(text),
    selector,
    text,
  );
const raw = (page) => page.evaluate(() => localStorage.getItem('thib.learning'));
const waitDialog = (page) => page.wait(() => document.querySelector('dialog[open]'));
const noDialog = (page) => page.wait(() => !document.querySelector('dialog[open]'));
const resultCount = (page, count) =>
  page.wait(
    (count) =>
      Object.keys(JSON.parse(localStorage.getItem('thib.learning')).data.examHistory.resultsById)
        .length === count,
    count,
  );

async function putFile(page, text) {
  await page.evaluate((text) => {
    const input = document.querySelector('input[type=file]');
    const transfer = new DataTransfer();
    transfer.items.add(new File([text], 'thib-test.json', { type: 'application/json' }));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, text);
}

async function setInput(page, label, value) {
  const found = await page.evaluate(
    (label, value) => {
      const input = [...document.querySelectorAll('label.field input')].find(
        (input) => input.labels[0].firstChild.textContent === label,
      );
      if (!input) return false;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    },
    label,
    value,
  );
  assert(found, label);
}

async function watchDownloads(page) {
  await page.evaluate(() => {
    const create = URL.createObjectURL;
    const blobs = new Map();
    URL.createObjectURL = (blob) => {
      const url = create.call(URL, blob);
      blobs.set(url, blob);
      return url;
    };
    document.addEventListener(
      'click',
      (event) => {
        const link = event.target.closest('a[download]');
        if (!link) return;
        event.preventDefault();
        window.thibTestDownload = blobs
          .get(link.href)
          .text()
          .then((text) => ({ name: link.download, text }));
        blobs.delete(link.href);
      },
      true,
    );
  });
}

async function beginExam(page, path = '/exam/random?default=1') {
  await page.open(path, 'Thi ngẫu nhiên');
  await page.click('Bắt đầu làm bài');
  await page.wait(
    () =>
      location.pathname.includes('/exam/session/') && document.querySelector('input[type=radio]'),
  );
  const active = (await page.snapshot()).activeExam;
  assert(active);
  return active;
}

async function activityAndHistory(page) {
  await page.open('/statistics', 'Thống kê');
  await matches(page, 'Chưa có kết quả trong khoảng này');
  await page.open('/questions', 'Ngân hàng câu hỏi');
  await page.wait(() =>
    [...document.querySelectorAll('main button')].some((button) =>
      button.getAttribute('aria-label')?.includes('Đánh dấu'),
    ),
  );
  await page.evaluate(() =>
    [...document.querySelectorAll('main button')]
      .find((button) => button.getAttribute('aria-label')?.includes('Đánh dấu'))
      .click(),
  );
  await page.open('/practice', 'Ôn tập');
  await page.click('Bắt đầu ôn tập');
  await page.heading('Phiên ôn tập');
  const bank = JSON.parse(
    await readFile(new URL('../../data/questions.json', import.meta.url), 'utf8'),
  );
  const correct = (id) => bank.find((item) => item.id === id).correctAnswerIds[0];
  const practice = (await page.snapshot()).progress.practiceSession;
  await page.trustedClick('input[type=radio][value="' + correct(practice.questionIds[0]) + '"]');
  await page.wait(() => document.querySelector('main input[type=radio]:checked'));
  await page.click('Xác nhận đáp án');
  await page.wait(
    () =>
      Object.keys(JSON.parse(localStorage.getItem('thib.learning')).data.progress.byQuestionId)
        .length === 1,
  );
  const exam = await beginExam(page);
  await page.trustedClick('input[type=radio][value="' + correct(exam.questionIds[0]) + '"]');
  await page.wait(() => document.querySelector('main input[type=radio]:checked'));
  await page.click('Nộp bài', '.exam-shell .topbar');
  await waitDialog(page);
  await page.click('Xác nhận nộp bài', 'dialog');
  await page.heading('Kết quả bài thi');
  await resultCount(page, 1);

  const original = (await page.snapshot()).examHistory.resultsById[exam.id];
  await page.evaluate((source) => {
    const stored = JSON.parse(localStorage.getItem('thib.learning'));
    for (let offset = 1; offset <= 10; offset++) {
      const examId = 'fixture-' + offset;
      const shift = offset * 86400000;
      stored.data.examHistory.resultsById[examId] = {
        ...source,
        examId,
        startedAt: source.startedAt - shift,
        submittedAt: source.submittedAt - shift,
      };
    }
    stored.revision++;
    localStorage.setItem('thib.learning', JSON.stringify(stored));
  }, original);
  await page.open('/history', 'Lịch sử thi');
  await matches(page, '11 bài thi phù hợp');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.history-record').length), 10);
  await page.setSelect('Kết quả', 'passed');
  await matches(page, 'Không có bài phù hợp');
  await page.setSelect('Kết quả', '');
  await page.setSelect('Thời gian hoàn thành', 'today');
  await matches(page, '1 bài thi phù hợp');
  await page.setSelect('Thời gian hoàn thành', '');
  await page.setSelect('Sắp xếp', 'oldest');
  await page.click('Trang sau');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.history-record').length), 1);
  await page.click('Xem lại đáp án');
  await page.heading('Kết quả bài thi');
  await page.wait(() => document.activeElement?.textContent === 'Xem lại đáp án');
  await page.open('/history', 'Lịch sử thi');
  await watchDownloads(page);
  await page.click('Xuất CSV theo bộ lọc');
  const csv = await page.evaluate(() => window.thibTestDownload);
  assert.match(csv.name, /\.csv$/);
  assert.match(csv.text, /Luyện ngẫu nhiên/);

  const before = await page.snapshot();
  await page.click('Xóa kết quả');
  await waitDialog(page);
  await page.click('Xóa kết quả', 'dialog');
  await resultCount(page, 10);
  const after = await page.snapshot();
  assert.deepEqual(after.progress, before.progress);
  assert.deepEqual(after.activity, before.activity);
  assert(after.examHistory.deletedById[exam.id]);
  await page.open('/exam/result/' + exam.id, 'Kết quả bài thi');
  await matches(page, 'Kết quả đã bị xóa');
  await page.open('/statistics', 'Thống kê');
  await matches(page, 'Độ chính xác trung bình theo ngày thi');
  assert(
    await page.evaluate(() =>
      [...document.querySelectorAll('.metric')].some(
        (item) => item.textContent.trim() === '10Tổng số bài thi',
      ),
    ),
  );
  assert(await page.evaluate(() => document.querySelectorAll('.trend-point').length > 1));
  return exam.id;
}

async function changeDefaults(page) {
  await page.open('/settings', 'Cài đặt');
  await page.setSelect('Giao diện', 'dark');
  await page.setSelect('Thứ tự câu', 'random');
  await setInput(page, 'Số câu mỗi phiên', '12');
  await page.click('Lưu mặc định ôn tập');
  await matches(page, 'Đã lưu mặc định ôn tập');
  await setInput(page, 'Số câu hỏi', '13');
  await page.evaluate(() =>
    [...document.querySelectorAll('label.choice')]
      .find((label) => label.textContent.includes('Không giới hạn thời gian'))
      .querySelector('input')
      .click(),
  );
  await page.click('Lưu mặc định đề luyện');
  await matches(page, 'Đã lưu cấu hình mặc định');
  await page.open('/settings', 'Cài đặt');
  const result = await page.snapshot();
  assert.equal(result.settings.theme, 'dark');
  assert.equal(result.settings.practice.limit, 12);
  assert.equal(result.settings.practice.order, 'random');
  assert.equal(result.settings.randomExam.untimed, true);
  assert.equal(result.progress.practiceSession.questionIds.length, 600);
  const active = await beginExam(page, '/exam/random');
  assert.equal(active.questionIds.length, 13);
  assert.equal(active.expiresAt, null);
}

async function exportBackup(page) {
  await watchDownloads(page);
  await page.click('Xuất bản sao JSON');
  const backup = await page.evaluate(() => window.thibTestDownload);
  assert.match(backup.name, /^thib-backup-\d{4}-\d{2}-\d{2}-\d{6}\.json$/);
  return backup;
}

async function reset(page, label, all = false) {
  await page.click(label);
  await waitDialog(page);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Hủy');
  if (all) {
    assert(
      await page.evaluate(
        (label) =>
          [...document.querySelectorAll('dialog button')].find(
            (button) => button.textContent === label,
          ).disabled,
        label,
      ),
    );
    await setInput(page, 'Nhập XÓA DỮ LIỆU để xác nhận', 'XÓA DỮ LIỆU');
  }
  await page.click(label, 'dialog');
  await noDialog(page);
}

async function backupAndReset(page) {
  await page.open('/settings', 'Cài đặt');
  const snapshot = await page.snapshot();
  const backup = await exportBackup(page);
  assert.deepEqual(JSON.parse(backup.text).payload, snapshot);
  await page.evaluate(() => localStorage.setItem('unrelated.key', 'keep'));
  await page.evaluate(() =>
    [...document.querySelectorAll('main button')]
      .find((button) => button.textContent === 'Nhập bản sao JSON')
      .focus(),
  );
  await putFile(page, backup.text);
  await waitDialog(page);
  assert(await page.evaluate(() => document.activeElement.textContent.startsWith('Tạo lúc')));
  await page.key('Tab', 'Tab', 9);
  assert(
    await page.evaluate(() => document.querySelector('dialog').contains(document.activeElement)),
  );
  await page.key('Escape', 'Escape', 27);
  await noDialog(page);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Nhập bản sao JSON');
  assert.deepEqual(await page.snapshot(), snapshot);

  const baseline = await raw(page);
  const badBank = JSON.parse(backup.text);
  badBank.payload.bookmarksByQuestionId[601] = { questionId: 601, createdAt: Date.now() };
  const wrongVersion = JSON.stringify({ ...JSON.parse(backup.text), backupVersion: 99 });
  for (const text of [
    '{',
    wrongVersion,
    JSON.stringify(badBank),
    '{}',
    backup.text.replace('"payload":{', '"payload":{"constructor":{},'),
  ]) {
    await putFile(page, text);
    await page.wait(() => document.querySelector('.feedback.bad[role=alert]'));
    assert.equal(await raw(page), baseline);
  }
  await page.evaluate(() => {
    const input = document.querySelector('input[type=file]');
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(16 * 1024 * 1024 + 1)], 'large.json'));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await matches(page, 'vượt quá 16 MiB');
  assert.equal(await raw(page), baseline);

  await reset(page, 'Đặt lại cài đặt');
  assert.equal((await page.snapshot()).settings.theme, 'system');
  assert.deepEqual((await page.snapshot()).activeExam, snapshot.activeExam);
  await reset(page, 'Xóa đánh dấu');
  assert.deepEqual((await page.snapshot()).bookmarksByQuestionId, {});
  assert.deepEqual((await page.snapshot()).progress, snapshot.progress);
  await reset(page, 'Xóa lịch sử thi');
  await resultCount(page, 0);
  assert.deepEqual((await page.snapshot()).activity, snapshot.activity);
  await reset(page, 'Đặt lại tiến độ học tập');
  assert.deepEqual((await page.snapshot()).progress, { practiceSession: null, byQuestionId: {} });
  assert.equal((await page.snapshot()).activeExam, null);
  await reset(page, 'Xóa toàn bộ dữ liệu học tập', true);
  assert.equal(await page.evaluate(() => localStorage.getItem('unrelated.key')), 'keep');

  const before = await raw(page);
  await putFile(page, backup.text);
  await waitDialog(page);
  await page.evaluate(() => {
    window.thibSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'thib.learning') throw new DOMException('full', 'QuotaExceededError');
      return window.thibSetItem.call(this, key, value);
    };
  });
  await page.click('Thay thế dữ liệu', 'dialog');
  await matches(page, 'Bộ nhớ cục bộ đã đầy', 'dialog');
  assert.equal(await raw(page), before);
  await page.evaluate(() => {
    Storage.prototype.setItem = window.thibSetItem;
  });
  await page.click('Thay thế dữ liệu', 'dialog');
  await noDialog(page);
  await matches(page, 'Đã khôi phục dữ liệu từ bản sao');
  const restored = await page.snapshot();
  assert.notEqual(restored.generation, snapshot.generation);
  delete restored.generation;
  delete snapshot.generation;
  assert.deepEqual(restored, snapshot);
  return backup;
}

async function twoTabs(page, backup, deletedId) {
  const hold = async () => {
    await page.evaluate(() => {
      window.thibRelease = undefined;
      void navigator.locks.request(
        'thib.learning.write',
        () =>
          new Promise((resolve) => {
            window.thibRelease = resolve;
          }),
      );
    });
    await page.wait(() => window.thibRelease);
  };
  const waitLocks = (count) =>
    page.evaluate(async (count) => {
      for (let tries = 0; tries < 40; tries++) {
        if ((await navigator.locks.query()).pending.length === count) return;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw new Error('Không thấy hàng đợi Web Locks mong đợi.');
    }, count);
  const peer = await createPage();
  try {
    await peer.open('/exam/result/fixture-1', 'Kết quả bài thi');
    await page.open('/settings', 'Cài đặt');
    await reset(page, 'Xóa lịch sử thi');
    await matches(peer, 'Kết quả đã bị xóa');
    await peer.open('/exam/result/' + deletedId, 'Kết quả bài thi');
    await matches(peer, 'Kết quả đã bị xóa');
    await putFile(page, backup.text);
    await waitDialog(page);
    await peer.open('/settings', 'Cài đặt');
    await peer.setSelect('Giao diện', 'light');
    await matches(page, 'Toàn bộ dữ liệu học tập', 'dialog');
    await page.click('Thay thế dữ liệu', 'dialog');
    await matches(page, 'Bản lưu vừa thay đổi', 'dialog');
    await page.click('Hủy', 'dialog');
    await putFile(page, backup.text);
    await waitDialog(page);
    await page.click('Thay thế dữ liệu', 'dialog');
    await noDialog(page);
    const data = await page.snapshot();
    await peer.open('/exam/session/' + data.activeExam.id, 'Đề luyện tập');
    await peer.click('Nộp bài', '.exam-shell .topbar');
    await waitDialog(peer);
    await putFile(page, backup.text);
    await waitDialog(page);
    await hold();
    await page.click('Thay thế dữ liệu', 'dialog');
    await waitLocks(1);
    await peer.click('Xác nhận nộp bài', 'dialog');
    await waitLocks(2);
    await page.evaluate(() => window.thibRelease());
    await noDialog(page);
    await waitLocks(0);
    assert.deepEqual((await page.snapshot()).activeExam, data.activeExam);
    assert.deepEqual((await page.snapshot()).activity, data.activity);

    await peer.open('/practice?session=' + data.progress.practiceSession.id, 'Phiên ôn tập');
    await hold();
    await page.click('Đặt lại tiến độ học tập');
    await waitDialog(page);
    await page.click('Đặt lại tiến độ học tập', 'dialog');
    await waitLocks(1);
    await peer.click('Câu tiếp theo');
    await waitLocks(2);
    await page.evaluate(() => window.thibRelease());
    await noDialog(page);
    await matches(peer, 'Không tìm thấy phiên ôn');
    assert.deepEqual((await page.snapshot()).progress, { practiceSession: null, byQuestionId: {} });
    await putFile(page, backup.text);
    await waitDialog(page);
    await page.click('Thay thế dữ liệu', 'dialog');
    await noDialog(page);
  } finally {
    await send('Target.closeTarget', { targetId: peer.targetId });
  }
}

async function expiredRestore(page, backup) {
  const altered = JSON.parse(backup.text);
  const exam = altered.payload.activeExam;
  exam.startedAt = Date.now() - 120000;
  exam.updatedAt = exam.startedAt;
  exam.config.durationSeconds = 60;
  exam.expiresAt = exam.startedAt + 60000;
  await putFile(page, JSON.stringify(altered));
  await waitDialog(page);
  await page.click('Thay thế dữ liệu', 'dialog');
  await noDialog(page);
  await page.wait(
    (id) => JSON.parse(localStorage.getItem('thib.learning')).data.examHistory.resultsById[id],
    exam.id,
  );
  const restored = await page.snapshot();
  assert.equal(restored.activeExam, null);
  assert.equal(restored.examHistory.resultsById[exam.id].submittedAt, exam.expiresAt);
  assert.equal(restored.examHistory.resultsById[exam.id].submissionReason, 'timeout');
  await page.open('/settings', 'Cài đặt');
  assert.deepEqual((await page.snapshot()).activity, restored.activity);
  await putFile(page, backup.text);
  await waitDialog(page);
  await page.click('Thay thế dữ liệu', 'dialog');
  await noDialog(page);
}

async function checkLargerHistory(page) {
  const original = await raw(page);
  const size = await page.evaluate((original) => {
    const stored = JSON.parse(original);
    const history = stored.data.examHistory.resultsById;
    const source = Object.values(history)[0];
    for (let index = 0; index < 160; index++) {
      const examId = 'load-' + index;
      history[examId] = { ...source, examId };
    }
    const serialized = JSON.stringify(stored);
    localStorage.setItem('thib.learning', serialized);
    return new Blob([serialized]).size;
  }, original);
  await page.open('/history', 'Lịch sử thi');
  await matches(page, '170 bài thi phù hợp');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.history-record').length), 10);
  await page.setSelect('Bài thi mỗi trang', '50');
  await page.wait(() => document.querySelectorAll('.history-record').length === 50);
  const session = (await page.snapshot()).progress.practiceSession;
  await page.open('/practice?session=' + session.id, 'Phiên ôn tập');
  await page.click('Câu tiếp theo');
  await page.wait(
    () =>
      JSON.parse(localStorage.getItem('thib.learning')).data.progress.practiceSession
        .currentIndex === 1,
  );
  await page.trustedClick('main input[type=radio]');
  await page.wait(() => document.querySelector('main input[type=radio]:checked'));
  const start = performance.now();
  await page.click('Xác nhận đáp án');
  await page.wait(
    () =>
      Object.keys(
        JSON.parse(localStorage.getItem('thib.learning')).data.progress.practiceSession
          .gradedAnswersByQuestionId,
      ).length === 2,
  );
  const elapsed = Math.round(performance.now() - start);
  await page.evaluate((original) => localStorage.setItem('thib.learning', original), original);
  console.log(
    'Lịch sử 170 bài · ' + size + ' byte JSON UTF-8 · ghi Practice qua CDP ' + elapsed + ' ms.',
  );
}

async function matrix(page, backup) {
  let count = 0;
  for (const theme of ['light', 'dark', 'system']) {
    await page.open('/settings', 'Cài đặt');
    await page.media(theme === 'system' ? 'dark' : theme);
    await page.setSelect('Giao diện', theme);
    await page.wait(
      (theme) => JSON.parse(localStorage.getItem('thib.learning')).data.settings.theme === theme,
      theme,
    );
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      await page.width(width);
      for (const [path, heading, screen] of [
        ['/', 'Ôn lý thuyết lái xe hạng B', 'dashboard'],
        ['/history', 'Lịch sử thi', 'history'],
        ['/statistics', 'Thống kê', 'statistics'],
        ['/settings', 'Cài đặt', 'settings'],
      ]) {
        await page.open(path, heading);
        await inspect(page, width, screen);
        if (screen === 'history') {
          const contrast = await page.evaluate(() => {
            const luminance = (value) => {
              const channels = value
                .match(/[\d.]+/g)
                .slice(0, 3)
                .map((part) => Number(part) / 255)
                .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
              return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
            };
            const metric = document.querySelector('main .metric');
            const background = luminance(getComputedStyle(metric).backgroundColor);
            const foreground = luminance(getComputedStyle(metric.querySelector('.muted')).color);
            return (
              (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05)
            );
          });
          assert(contrast >= 4.5, theme + ' · tương phản nhãn KPI ' + contrast);
        }
        count++;
        if ((width === 320 && theme === 'dark') || (width === 1440 && theme === 'light')) {
          await page.screenshot(screen + '-' + theme + '-' + width);
          const section = {
            history: ['.phase-details summary', 'history-filters'],
            statistics: ['.trend-figure figcaption', 'statistics-trend'],
            settings: ['.settings-danger', 'storage-management'],
          }[screen];
          if (section) {
            await page.evaluate((selector) => {
              const element = document.querySelector(selector);
              if (selector === '.settings-danger')
                element.previousElementSibling.scrollIntoView({ block: 'center' });
              else element.scrollIntoView({ block: 'center' });
            }, section[0]);
            await page.screenshot(section[1] + '-' + theme + '-' + width);
          }
        }
      }
      await putFile(page, backup.text);
      await waitDialog(page);
      await inspect(page, width, 'import');
      if (width === 320 && theme === 'dark') await page.screenshot('import-dark-320');
      await page.click('Hủy', 'dialog');
      await page.click('Xóa toàn bộ dữ liệu học tập');
      await waitDialog(page);
      await inspect(page, width, 'reset');
      if (width === 1440 && theme === 'light') await page.screenshot('reset-light-1440');
      await page.click('Hủy', 'dialog');
      count += 2;
    }
  }
  console.log(count + ' lượt kiểm tra trang và hộp thoại theo kích thước và theme.');
}

async function verifyAssets() {
  const root = new URL('../../', import.meta.url);
  const images = await readdir(new URL('assets/questions/', root));
  assert.equal(images.length, 319);
  const paths = [
    ...['questions', 'categories', 'critical_questions'].map((name) => 'data/' + name + '.json'),
    ...images.map((image) => 'assets/questions/' + image),
  ];
  for (let i = 0; i < paths.length; i += 16) {
    await Promise.all(
      paths.slice(i, i + 16).map(async (path) => {
        const [source, output, response] = await Promise.all([
          readFile(new URL(path, root)),
          readFile(new URL('frontend/dist/' + path, root)),
          fetch(origin + '/' + path),
        ]);
        assert(source.equals(output), path + ' dist');
        assert(response.ok, path);
        const mime = path.endsWith('.json')
          ? 'application/json'
          : path.endsWith('.png')
            ? 'image/png'
            : 'image/jpeg';
        assert(response.headers.get('content-type')?.startsWith(mime), path + ' MIME');
        assert(source.equals(Buffer.from(await response.arrayBuffer())), path + ' preview');
      }),
    );
  }
  console.log('Ba JSON và 319 ảnh khớp từng byte với nguồn trong dist và preview.');
}

try {
  const version = await send('Browser.getVersion');
  console.log(version.product + ' · ' + origin);
  const page = await createPage();
  await page.width(1440);
  const deletedId = await activityAndHistory(page);
  await changeDefaults(page);
  const backup = await backupAndReset(page);
  await twoTabs(page, backup, deletedId);
  await expiredRestore(page, backup);
  console.log('Lịch sử, thống kê, mặc định, round trip, lỗi tệp, quota, reset và hai tab đạt.');
  if (!process.env.THIB_BROWSER_SMOKE) {
    await checkLargerHistory(page);
    await matrix(page, backup);
    await verifyAssets();
  }
  assert.deepEqual(errors, []);
} finally {
  await closeBrowser();
}
