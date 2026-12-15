/* global document, window, location, localStorage, caches, Image, HTMLInputElement, DataTransfer */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

// Chromium's client offline simulation may leave worker networking available.
// Proxy only the isolated test origin so the worker also loses its upstream.
const upstream = new URL(process.env.THIB_PREVIEW ?? 'http://127.0.0.1:4173');
assert.equal(upstream.hostname, '127.0.0.1');
let disconnected = false;
const bridge = createServer(async (request, response) => {
  if (disconnected) {
    response.writeHead(503);
    response.end();
    return;
  }
  try {
    const url = new URL(request.url ?? '/', upstream);
    if (url.origin !== upstream.origin) throw new Error('Outside preview');
    const reply = await fetch(url, { redirect: 'manual', method: request.method });
    for (const [key, value] of reply.headers) {
      if (!['content-length', 'content-encoding', 'transfer-encoding'].includes(key))
        response.setHeader(key, value);
    }
    response.writeHead(reply.status);
    response.end(Buffer.from(await reply.arrayBuffer()));
  } catch {
    response.writeHead(502);
    response.end();
  }
});
await new Promise((resolve, reject) => {
  bridge.once('error', reject);
  bridge.listen(0, '127.0.0.1', resolve);
});
process.env.THIB_PREVIEW = 'http://127.0.0.1:' + bridge.address().port;
const temporary = await realpath(tmpdir());
const profile = await mkdtemp(join(temporary, 'thib-reopen-'));
process.env.THIB_REOPEN_PROFILE = basename(profile);
let browser = await import('./chrome-cdp.mjs');
const { errors, origin } = browser;

const base = process.env.THIB_BASE ?? '';
assert.match(base, /^(?:\/[a-zA-Z0-9-]+)*$/);
const path = (route) => base + route;
const read = async (relative) => {
  const response = await fetch(origin + path('/' + relative));
  assert(response.ok, relative);
  return response;
};
const manifest = await (await read('offline-manifest.json')).json();
const stages = [];
const mark = (name) => {
  stages.push(name);
  console.log(name);
};
const status = (page, text, selector = 'main') =>
  page.wait(
    (text, selector) => document.querySelector(selector)?.textContent.includes(text),
    text,
    selector,
  );
const heading = (page, route, name) => page.open(path(route), name);
const goOffline = (page, offline) => {
  disconnected = offline;
  return page.call('Network.emulateNetworkConditions', {
    offline,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
};
const bank = JSON.parse(await readFile(new URL('../../data/questions.json', import.meta.url)));
const option = (id) => bank[id - 1].correctAnswerIds[0];

async function prepare(page) {
  await heading(page, '/settings', 'Cài đặt');
  await page.wait(() =>
    [...document.querySelectorAll('button')].some(
      (button) => button.textContent === 'Tải gói ngoại tuyến' && !button.disabled,
    ),
  );
  await page.click('Tải gói ngoại tuyến');
  await status(page, 'Sẵn sàng học ngoại tuyến');
  await heading(page, '/settings', 'Cài đặt');
  await page.wait(() => navigator.serviceWorker.controller);
  await status(page, 'Sẵn sàng học ngoại tuyến');
  if (process.env.THIB_SCREENSHOTS) {
    await page.width(390);
    await page.evaluate(() =>
      [...document.querySelectorAll('main h2')]
        .find((heading) => heading.textContent === 'Học ngoại tuyến và cài đặt ứng dụng')
        .scrollIntoView({ block: 'center' }),
    );
    await page.screenshot('pwa-offline-ready-390');
    await page.width(1440);
  }
  const installability = await page.call('Page.getAppManifest');
  const failures = await page.call('Page.getInstallabilityErrors');
  assert(
    !installability.errors?.some((error) => error.critical),
    JSON.stringify(installability.errors),
  );
  assert.deepEqual(failures.installabilityErrors, []);
  mark('Đăng ký, manifest, điều kiện cài đặt Chromium và tải gói đạt.');
}

async function auditAssets(page) {
  const all = [...manifest.shell, ...manifest.data];
  for (let index = 0; index < all.length; index += 12) {
    const batch = all.slice(index, index + 12);
    const verified = await page.evaluate(
      async (items, base) => {
        return Promise.all(
          items.map(async (entry) => {
            const url = location.origin + base + '/' + entry.path;
            const response = await fetch(url);
            const cached = await caches.match(url);
            if (!response.ok || !cached?.ok) return false;
            const digest = async (value) =>
              Array.from(
                new Uint8Array(await crypto.subtle.digest('SHA-256', await value.arrayBuffer())),
                (byte) => byte.toString(16).padStart(2, '0'),
              ).join('');
            const valid =
              (await digest(response)) === entry.sha256 && (await digest(cached)) === entry.sha256;
            if (entry.path.startsWith('assets/questions/')) {
              const image = new Image();
              image.src = url;
              await image.decode();
              return valid && image.naturalWidth > 0;
            }
            return valid;
          }),
        );
      },
      batch,
      base,
    );
    assert(verified.every(Boolean), JSON.stringify(batch.filter((_, i) => !verified[i])));
  }
  const source = await Promise.all(
    manifest.data
      .filter((entry) => entry.path !== 'data/bank-metadata.json')
      .map(async (entry) => {
        const copies = await Promise.all(
          ['../../', '../public/', '../dist/'].map((folder) =>
            readFile(new URL(folder + entry.path, import.meta.url)),
          ),
        );
        return copies.every(
          (bytes) => createHash('sha256').update(bytes).digest('hex') === entry.sha256,
        );
      }),
  );
  assert(source.every(Boolean));
  assert.equal(manifest.data.length, 323);
  assert.equal(
    manifest.data.filter((entry) => entry.path.startsWith('assets/questions/')).length,
    319,
  );
  mark('Ba JSON, 319 ảnh và tất cả chunk khớp SHA-256 khi dùng offline; 319 ảnh giải mã được.');
}

async function practice(page) {
  await heading(page, '/practice?questionId=362', 'Ôn tập');
  await page.click('Bắt đầu ôn tập');
  await page.heading('Phiên ôn tập');
  const active = (await page.snapshot()).progress.practiceSession;
  assert.deepEqual(active.questionIds, [362]);
  await page.wait(
    () =>
      [...document.querySelectorAll('.figures img')].filter(
        (img) => img.complete && img.naturalWidth,
      ).length === 2,
  );
  await page.trustedClick('input[type=radio][value="' + option(362) + '"]');
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  await page.click('Xác nhận đáp án');
  await page.wait(
    () =>
      JSON.parse(localStorage.getItem('thib.learning')).data.progress.byQuestionId[362]
        ?.correctCount === 1,
  );
  mark('Practice offline, ảnh đôi và tiến độ sau xác nhận đạt.');
}

async function beginExam(page, fast = false) {
  await heading(page, '/exam/random?default=1', 'Thi ngẫu nhiên');
  if (fast) {
    await page.setSelect('Số câu', '10');
    await page.setSelect('Thời gian', 'custom');
    await page.evaluate(() => {
      const input = [...document.querySelectorAll('label.field input')].find(
        (item) => item.labels[0].firstChild.textContent === 'Số phút tùy chỉnh',
      );
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '1');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  await page.click('Bắt đầu làm bài');
  await page.heading('Đề luyện tập');
  const session = (await page.snapshot()).activeExam;
  assert.equal(session.questionIds.length, fast ? 10 : 50);
  assert.equal(new Set(session.questionIds).size, session.questionIds.length);
  assert.equal(session.expiresAt - session.startedAt, fast ? 60000 : 2100000);
  return session;
}

async function exams(page) {
  const started = await beginExam(page);
  const id = started.questionIds[0];
  await page.trustedClick('input[type=radio][value="' + option(id) + '"]');
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  await heading(page, '/exam/session/' + started.id, 'Đề luyện tập');
  const restored = (await page.snapshot()).activeExam;
  assert.equal(restored.expiresAt, started.expiresAt);
  assert.equal(restored.answersByQuestionId[id].optionId, option(id));
  await page.click('Nộp bài', '.exam-shell .topbar');
  await page.wait(() => document.querySelector('dialog[open]'));
  await page.click('Xác nhận nộp bài', 'dialog');
  await page.heading('Kết quả bài thi');
  assert.equal((await page.snapshot()).examHistory.resultsById[started.id].correctCount, 1);
  const timed = await beginExam(page, true);
  await heading(page, '/history', 'Lịch sử thi');
  await page.evaluate(() => {
    const wall = Date.now;
    Date.now = () => wall() + 65000;
    window.dispatchEvent(new Event('focus'));
  });
  await page.wait(
    (id) => JSON.parse(localStorage.getItem('thib.learning')).data.examHistory.resultsById[id],
    timed.id,
  );
  const result = (await page.snapshot()).examHistory.resultsById[timed.id];
  assert.equal(result.submissionReason, 'timeout');
  assert.equal(result.submittedAt, timed.expiresAt);
  await heading(page, '/exam/result/' + timed.id, 'Kết quả bài thi');
  assert.equal(Object.keys((await page.snapshot()).examHistory.resultsById).length, 2);
  mark('Exam offline, nộp thủ công, reload giữ deadline và tự nộp ngoài màn hình làm bài đạt.');
}

async function backupAndNavigation(page) {
  await heading(page, '/statistics', 'Thống kê');
  await status(page, 'Xu hướng kết quả thi');
  await heading(page, '/critical-questions', 'Câu điểm liệt');
  await heading(page, '/wrong-questions', 'Câu trả lời sai');
  await heading(page, '/bookmarks', 'Đánh dấu');
  await heading(page, '/practice/2', 'Ôn tập');
  await heading(page, '/exam/official', 'Thi thử hạng B');
  await heading(page, '/duong-dan-khong-co', 'Không tìm thấy trang');
  await heading(page, '/settings', 'Cài đặt');
  const original = await page.snapshot();
  await page.evaluate(() => {
    const create = URL.createObjectURL;
    URL.createObjectURL = (blob) => {
      window.backupText = blob.text();
      return create(blob);
    };
    document.addEventListener(
      'click',
      (event) => {
        if (event.target.closest('a[download]')) event.preventDefault();
      },
      true,
    );
  });
  await page.click('Xuất bản sao JSON');
  const raw = await page.evaluate(() => window.backupText);
  assert.deepEqual(JSON.parse(raw).payload, original);
  await page.evaluate((raw) => {
    const file = document.querySelector('input[type=file]');
    const transfer = new DataTransfer();
    transfer.items.add(new File([raw], 'thib-offline.json', { type: 'application/json' }));
    file.files = transfer.files;
    file.dispatchEvent(new Event('change', { bubbles: true }));
  }, raw);
  await page.wait(() => document.querySelector('dialog[open]'));
  await page.click('Thay thế dữ liệu', 'dialog');
  await status(page, 'Đã khôi phục dữ liệu từ bản sao.');
  const restored = await page.snapshot();
  delete restored.generation;
  delete original.generation;
  assert.deepEqual(restored, original);
  const previous = await page.call('Page.getNavigationHistory');
  const previousEntry = previous.entries[previous.currentIndex - 1];
  await page.call('Page.navigateToHistoryEntry', { entryId: previousEntry.id });
  await page.heading('Không tìm thấy trang');
  const next = await page.call('Page.getNavigationHistory');
  await page.call('Page.navigateToHistoryEntry', {
    entryId: next.entries[next.currentIndex + 1].id,
  });
  await page.heading('Cài đặt');
  mark('Thống kê, lịch sử, cài đặt, sao lưu/khôi phục và Back/Forward offline đạt.');
}

async function removeAsset(page, relative) {
  return page.evaluate(
    async (name, base) => {
      const url = location.origin + base + '/' + name;
      const names = (await caches.keys()).filter((key) => key.startsWith('thib-pwa:'));
      return (
        await Promise.all(names.map(async (key) => (await caches.open(key)).delete(url)))
      ).some(Boolean);
    },
    relative,
    base,
  );
}

async function cacheRecovery(page) {
  await heading(page, '/settings', 'Cài đặt');
  await status(page, 'Sẵn sàng học ngoại tuyến');
  const original = await page.snapshot();
  const missing = manifest.data.find((entry) => entry.path.startsWith('assets/questions/'));
  assert(await removeAsset(page, missing.path));
  await page.click('Kiểm tra cache');
  await status(page, 'Gói ngoại tuyến chưa đầy đủ');
  await page.click('Tải gói ngoại tuyến');
  await status(page, 'Không hoàn thành thao tác ngoại tuyến');
  assert(await removeAsset(page, 'data/questions.json'));
  await page.call('Page.reload');
  await page.heading('Không tải được ngân hàng câu hỏi');
  await status(page, 'Gói ngoại tuyến chưa đầy đủ');
  await goOffline(page, false);
  await page.click('Tải gói ngoại tuyến');
  await status(page, 'Sẵn sàng học ngoại tuyến');
  await page.click('Thử lại', '.empty');
  await page.heading('Cài đặt');
  const chunk = manifest.shell.find((asset) => asset.path.startsWith('assets/StatisticsPage-'));
  assert(chunk && (await removeAsset(page, chunk.path)));
  await goOffline(page, true);
  await page.call('Page.navigate', { url: origin + path('/statistics') });
  await status(page, 'Không thể hiển thị trang');
  await goOffline(page, false);
  await heading(page, '/statistics', 'Thống kê');
  await status(page, 'Xu hướng kết quả thi');
  await heading(page, '/settings', 'Cài đặt');
  await status(page, 'Sẵn sàng học ngoại tuyến');
  await page.click('Xóa gói ngoại tuyến');
  await page.wait(() => document.querySelector('dialog[open]'));
  await page.click('Xóa gói ngoại tuyến', 'dialog');
  await status(page, 'Chưa tải gói ngoại tuyến');
  assert.deepEqual(await page.snapshot(), original);
  await page.click('Tải gói ngoại tuyến');
  await status(page, 'Sẵn sàng học ngoại tuyến');
  mark(
    'Cache thiếu ảnh, JSON và chunk, tải lỗi khi mất mạng, phục hồi, xóa cache giữ dữ liệu đạt.',
  );
}

try {
  await mkdir(new URL('../../reports/phase8/offline/', import.meta.url), { recursive: true });
  const page = await browser.createPage();
  await page.width(1440);
  const { product } = await browser.send('Browser.getVersion');
  await prepare(page);
  await goOffline(page, true);
  await auditAssets(page);
  await heading(page, '/', 'Ôn lý thuyết lái xe hạng B');
  await heading(page, '/questions', 'Ngân hàng câu hỏi');
  await practice(page);
  await exams(page);
  await backupAndNavigation(page);
  await cacheRecovery(page);
  const active = await beginExam(page);
  await page.trustedClick('input[type=radio]');
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  const savedExam = (await page.snapshot()).activeExam;
  await goOffline(page, true);
  await browser.closeBrowser();
  browser = await import('./chrome-cdp.mjs?reopened');
  const reopened = await browser.createPage();
  await goOffline(reopened, true);
  await heading(reopened, '/exam/session/' + active.id, 'Đề luyện tập');
  assert.deepEqual((await reopened.snapshot()).activeExam, savedExam);
  assert.deepEqual(browser.errors, []);
  mark('Đóng hẳn và mở lại trình duyệt khi mất mạng giữ phiên, đáp án và deadline.');
  const unexpected = errors.filter(
    (error) =>
      !/503.*(?:data\/questions\.json|assets\/StatisticsPage-[\w-]+\.js)|^Uncaught \(in promise\)$/.test(
        error,
      ),
  );
  assert.deepEqual(unexpected, []);
  const evidence = {
    product,
    build: manifest.build,
    assets: manifest.shell.length + manifest.data.length,
    stages,
    handled: errors,
  };
  await writeFile(
    new URL(
      '../../reports/phase8/offline/' + (process.env.THIB_BROWSER_NAME ?? 'offline') + '.json',
      import.meta.url,
    ),
    JSON.stringify(evidence, null, 2) + '\n',
  );
} finally {
  await browser.closeBrowser();
  bridge.close();
  if (
    dirname(await realpath(profile)) === temporary &&
    basename(profile).startsWith('thib-reopen-')
  )
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
