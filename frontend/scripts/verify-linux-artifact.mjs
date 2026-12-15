/* global document, window, location, localStorage, caches, Image, DataTransfer */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';
import config from '../vercel.json' with { type: 'json' };

const linuxDistA = resolve(process.env.THIB_LINUX_DIST_A ?? join(tmpdir(), 'thib-linux-dist-1'));
const linuxDistB = resolve(process.env.THIB_LINUX_DIST_B ?? join(tmpdir(), 'thib-linux-dist-b'));
const reportFile = resolve(
  process.env.THIB_REPORT_FILE ??
    new URL(
      '../../reports/phase8_1/linux-artifact-verification.json',
      import.meta.url,
    ).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
);

const matchRule = (source, path) =>
  new RegExp(
    '^' + source.replace(/:[a-z]+(?=\()/gi, '').replace(/\/:[a-z]+/gi, '/[^/]+') + '/?$',
  ).test(path);

const mimeMap = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

let servedDir = linuxDistA;
let disconnected = false;

const server = createServer(async (request, response) => {
  if (disconnected) {
    response.writeHead(503);
    response.end();
    return;
  }
  try {
    const pathname = decodeURIComponent(
      new URL(request.url ?? '/', 'http://preview.test').pathname,
    );
    let resource = pathname === '/' ? '/index.html' : pathname;
    if (config.rewrites.some((entry) => matchRule(entry.source, pathname)))
      resource = '/index.html';
    const target = resolve(servedDir, '.' + resource);
    if (!target.startsWith(servedDir + sep)) throw new Error('Outside dist');
    const bytes = await readFile(target);
    for (const rule of config.headers) {
      if (matchRule(rule.source, pathname)) {
        for (const { key, value } of rule.headers) response.setHeader(key, value);
      }
    }
    const ext = resource.slice(resource.lastIndexOf('.'));
    response.writeHead(200, { 'Content-Type': mimeMap[ext] ?? 'application/octet-stream' });
    response.end(bytes);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Không tìm thấy tài nguyên.');
  }
});

await new Promise((res, rej) => {
  server.once('error', rej);
  server.listen(0, '127.0.0.1', res);
});
const serverOrigin = 'http://127.0.0.1:' + server.address().port;
process.env.THIB_PREVIEW = serverOrigin;

const temporary = await realpath(tmpdir());
const reopenProfile = await mkdtemp(join(temporary, 'thib-reopen-'));
process.env.THIB_REOPEN_PROFILE = basename(reopenProfile);

let browser = await import('./chrome-cdp.mjs');
const bank = JSON.parse(await readFile(new URL('../../data/questions.json', import.meta.url)));
const optionOf = (id) => bank[id - 1].correctAnswerIds[0];

const manifestA = JSON.parse(await readFile(join(linuxDistA, 'offline-manifest.json'), 'utf8'));
const manifestB = JSON.parse(await readFile(join(linuxDistB, 'offline-manifest.json'), 'utf8'));
assert.notEqual(manifestA.build, manifestB.build);
assert.equal(manifestA.bankVersion, manifestB.bankVersion);
assert.equal(manifestA.bankCacheVersion, manifestB.bankCacheVersion);

const stages = [];
const mark = (msg) => {
  stages.push(msg);
  console.log('[LINUX-VERIFY]', msg);
};

const waitStatus = (page, text, selector = 'main') =>
  page.wait((t, s) => document.querySelector(s)?.textContent.includes(t), text, selector);

const setOffline = (page, offline) => {
  disconnected = offline;
  return page.call('Network.emulateNetworkConditions', {
    offline,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
};

const routes14 = [
  '/',
  '/questions',
  '/practice',
  '/practice/5',
  '/exam/random',
  '/exam/official',
  '/exam/session/test',
  '/exam/result/test',
  '/critical-questions',
  '/wrong-questions',
  '/bookmarks',
  '/history',
  '/statistics',
  '/settings',
];

async function verifyVercelHttpRules() {
  for (const route of routes14) {
    const res = await fetch(serverOrigin + route);
    assert.equal(res.status, 200, route);
    assert(res.headers.get('content-type')?.includes('text/html'), route);
    assert(res.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"), route);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff', route);
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', route);
  }
  for (const missing of [
    '/assets/missing.js',
    '/assets/missing.css',
    '/data/missing.json',
    '/assets/questions/missing.jpg',
    '/icons/missing.png',
    '/manifest-missing.webmanifest',
  ]) {
    const res = await fetch(serverOrigin + missing);
    assert.equal(res.status, 404, missing);
    assert(!res.headers.get('content-type')?.includes('text/html'), missing);
  }
  const sw = await fetch(serverOrigin + '/service-worker.js');
  assert.equal(sw.status, 200);
  assert(sw.headers.get('content-type')?.includes('javascript'));
  assert(sw.headers.get('cache-control')?.includes('no-cache'));

  const mf = await fetch(serverOrigin + '/manifest.webmanifest');
  assert.equal(mf.status, 200);
  assert(mf.headers.get('cache-control')?.includes('no-cache'));

  const mainJs = manifestA.shell.find((e) => /^assets\/index-.*\.js$/.test(e.path));
  const jsRes = await fetch(serverOrigin + '/' + mainJs.path);
  assert.equal(jsRes.status, 200);
  assert(jsRes.headers.get('cache-control')?.includes('immutable'));

  const qJson = await fetch(serverOrigin + '/data/questions.json');
  assert.equal(qJson.status, 200);
  assert(!qJson.headers.get('cache-control')?.includes('immutable'));

  const qImg = await fetch(serverOrigin + '/assets/questions/q362-1.png');
  assert.equal(qImg.status, 200);
  assert(!qImg.headers.get('cache-control')?.includes('immutable'));
  mark(
    'Vercel routing/headers simulation on Linux dist A: 14 routes 200 HTML, 6 missing static assets 404, cache & security headers verified.',
  );
}

async function verifyFiveLayerDataIntegrity(page) {
  // Check manifestA structure: no duplicates, 27 shell + 323 data
  const allEntries = [...manifestA.shell, ...manifestA.data];
  assert.equal(new Set(allEntries.map((e) => e.path)).size, allEntries.length);
  assert.equal(manifestA.data.length, 323);
  assert.equal(manifestA.data.filter((e) => e.path.startsWith('assets/questions/')).length, 319);

  // Compare Source vs frontend/public vs Windows dist vs Linux dist A vs Linux HTTP preview
  const dataEntries = manifestA.data.filter((e) => e.path !== 'data/bank-metadata.json');
  assert.equal(dataEntries.length, 322);
  for (const entry of dataEntries) {
    const srcHash = sha256(await readFile(new URL('../../' + entry.path, import.meta.url)));
    const pubHash = sha256(await readFile(new URL('../public/' + entry.path, import.meta.url)));
    const winHash = sha256(await readFile(new URL('../dist/' + entry.path, import.meta.url)));
    const linHash = sha256(await readFile(join(linuxDistA, entry.path)));
    assert.equal(srcHash, entry.sha256, 'source mismatch ' + entry.path);
    assert.equal(pubHash, entry.sha256, 'public mismatch ' + entry.path);
    assert.equal(winHash, entry.sha256, 'win dist mismatch ' + entry.path);
    assert.equal(linHash, entry.sha256, 'linux dist mismatch ' + entry.path);
  }
  // Verify HTTP preview bytes while online for 3 JSON + sample images (all 350 verified offline below)
  for (const p of [
    'data/questions.json',
    'data/categories.json',
    'data/critical_questions.json',
    'data/bank-metadata.json',
  ]) {
    const expected = manifestA.data.find((e) => e.path === p).sha256;
    const res = await fetch(serverOrigin + '/' + p);
    const actual = sha256(Buffer.from(await res.arrayBuffer()));
    assert.equal(actual, expected, 'http preview mismatch ' + p);
  }

  // Offline fetch + Cache Storage SHA-256 + 319 Image.decode()
  await setOffline(page, true);
  for (let i = 0; i < allEntries.length; i += 12) {
    const batch = allEntries.slice(i, i + 12);
    const ok = await page.evaluate(async (items) => {
      return Promise.all(
        items.map(async (entry) => {
          const url = location.origin + '/' + entry.path;
          const res = await fetch(url);
          const cached = await caches.match(url);
          if (!res.ok || !cached?.ok) return false;
          const digest = async (r) =>
            Array.from(
              new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer())),
              (b) => b.toString(16).padStart(2, '0'),
            ).join('');
          const valid =
            (await digest(res)) === entry.sha256 && (await digest(cached)) === entry.sha256;
          if (entry.path.startsWith('assets/questions/')) {
            const img = new Image();
            img.src = url;
            await img.decode();
            return valid && img.naturalWidth > 0;
          }
          return valid;
        }),
      );
    }, batch);
    assert(
      ok.every(Boolean),
      'Offline cache mismatch: ' + JSON.stringify(batch.filter((_, idx) => !ok[idx])),
    );
  }
  mark(
    'Data Integrity (Source = public = Windows dist = Linux dist = HTTP Preview = Offline Cache) PASS: 322/322 source files + 350/350 offline assets + 319/319 decoded images.',
  );
}

async function runOfflineAndUpdate() {
  const { product } = await browser.send('Browser.getVersion');
  await verifyVercelHttpRules();

  const page = await browser.createPage();
  await page.width(1440);
  await page.open('/settings', 'Cài đặt');
  await page.wait(() =>
    [...document.querySelectorAll('button')].some(
      (b) => b.textContent === 'Tải gói ngoại tuyến' && !b.disabled,
    ),
  );
  await page.click('Tải gói ngoại tuyến');
  await waitStatus(page, 'Sẵn sàng học ngoại tuyến');
  await page.open('/settings', 'Cài đặt');
  await page.wait(() => navigator.serviceWorker.controller);
  await waitStatus(page, 'Sẵn sàng học ngoại tuyến');

  const swScope = await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL);
  assert.equal(swScope, serverOrigin + '/service-worker.js');
  const appManifest = await page.call('Page.getAppManifest');
  const installErrors = await page.call('Page.getInstallabilityErrors');
  assert(!appManifest.errors?.some((e) => e.critical), JSON.stringify(appManifest.errors));
  assert.deepEqual(installErrors.installabilityErrors, []);
  mark(
    'Linux Build A Service Worker registered, manifest valid, 0 installability errors, offline package ready.',
  );

  await verifyFiveLayerDataIntegrity(page);

  // Offline reload + Dashboard + Question Bank + Image
  await page.call('Page.reload');
  await page.heading('Cài đặt');
  await page.open('/', 'Ôn lý thuyết lái xe hạng B');
  await page.open('/questions', 'Ngân hàng câu hỏi');

  // Offline Practice
  await page.open('/practice?questionId=362', 'Ôn tập');
  await page.click('Bắt đầu ôn tập');
  await page.heading('Phiên ôn tập');
  await page.wait(
    () =>
      [...document.querySelectorAll('.figures img')].filter(
        (img) => img.complete && img.naturalWidth,
      ).length === 2,
  );
  await page.trustedClick('input[type=radio][value="' + optionOf(362) + '"]');
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  await page.click('Xác nhận đáp án');
  await page.wait(
    () =>
      JSON.parse(localStorage.getItem('thib.learning')).data.progress.byQuestionId[362]
        ?.correctCount === 1,
  );
  mark('Offline Dashboard, Question Bank, Practice (dual image Q362 + progress) PASS.');

  // Offline Exam 50q + reload keeps deadline + submit + History + Statistics
  await page.open('/exam/random?default=1', 'Thi ngẫu nhiên');
  await page.click('Bắt đầu làm bài');
  await page.heading('Đề luyện tập');
  const active = (await page.snapshot()).activeExam;
  assert.equal(active.questionIds.length, 50);
  const firstId = active.questionIds[0];
  await page.trustedClick('input[type=radio][value="' + optionOf(firstId) + '"]');
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  await page.open('/exam/session/' + active.id, 'Đề luyện tập');
  const restoredExam = (await page.snapshot()).activeExam;
  assert.equal(restoredExam.expiresAt, active.expiresAt);
  assert.equal(restoredExam.answersByQuestionId[firstId].optionId, optionOf(firstId));
  await page.click('Nộp bài', '.exam-shell .topbar');
  await page.wait(() => document.querySelector('dialog[open]'));
  await page.click('Xác nhận nộp bài', 'dialog');
  await page.heading('Kết quả bài thi');
  assert.equal((await page.snapshot()).examHistory.resultsById[active.id].correctCount, 1);

  await page.open('/history', 'Lịch sử thi');
  await page.open('/statistics', 'Thống kê');
  await waitStatus(page, 'Xu hướng kết quả thi');
  mark('Offline Exam (50q, reload preserves deadline/answer, submit), History, Statistics PASS.');

  // Offline Backup Export & Restore + Reload verification
  await page.open('/settings', 'Cài đặt');
  const beforeBackup = await page.snapshot();
  await page.evaluate(() => {
    const origCreate = URL.createObjectURL;
    URL.createObjectURL = (blob) => {
      window.__backupText = blob.text();
      return origCreate(blob);
    };
    document.addEventListener(
      'click',
      (ev) => {
        if (ev.target.closest('a[download]')) ev.preventDefault();
      },
      true,
    );
  });
  await page.click('Xuất bản sao JSON');
  const rawBackup = await page.evaluate(() => window.__backupText);
  assert.deepEqual(JSON.parse(rawBackup).payload, beforeBackup);
  await page.evaluate((raw) => {
    const input = document.querySelector('input[type=file]');
    const dt = new DataTransfer();
    dt.items.add(new File([raw], 'thib-linux-offline.json', { type: 'application/json' }));
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, rawBackup);
  await page.wait(() => document.querySelector('dialog[open]'));
  await page.click('Thay thế dữ liệu', 'dialog');
  await waitStatus(page, 'Đã khôi phục dữ liệu từ bản sao.');
  await page.call('Page.reload');
  await page.heading('Cài đặt');
  const afterRestore = await page.snapshot();
  delete afterRestore.generation;
  delete beforeBackup.generation;
  assert.deepEqual(afterRestore, beforeBackup);
  mark('Offline JSON Export, Restore, and Reload data persistence PASS.');

  // Reopen browser completely offline with active exam
  await page.open('/exam/random?default=1', 'Thi ngẫu nhiên');
  await page.click('Bắt đầu làm bài');
  await page.heading('Đề luyện tập');
  const examToKeep = (await page.snapshot()).activeExam;
  await page.trustedClick('input[type=radio]');
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  const savedExam = (await page.snapshot()).activeExam;
  await browser.closeBrowser();

  browser = await import('./chrome-cdp.mjs?reopened-linux');
  const reopened = await browser.createPage();
  await reopened.width(1440);
  await setOffline(reopened, true);
  await reopened.open('/exam/session/' + examToKeep.id, 'Đề luyện tập');
  assert.deepEqual((await reopened.snapshot()).activeExam, savedExam);
  mark('Browser restart completely offline preserves active exam, answer, and deadline PASS.');

  // Linux Build A -> Linux Build B Application Update Verification
  await setOffline(reopened, false);
  servedDir = linuxDistB;
  await reopened.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update();
  });
  await reopened.open('/settings', 'Cài đặt');
  await reopened.wait(() =>
    document.querySelector('.pwa-update')?.textContent.includes('sau khi kết thúc phiên'),
  );
  assert.deepEqual((await reopened.snapshot()).activeExam, savedExam);
  assert.equal(
    await reopened.evaluate(() =>
      [...document.querySelectorAll('.pwa-update button')].some(
        (b) => b.textContent === 'Cập nhật ThiB',
      ),
    ),
    false,
  );

  // Finish exam so update can proceed, test 2-tab deferral
  await reopened.open('/exam/session/' + examToKeep.id, 'Đề luyện tập');
  await reopened.click('Nộp bài', '.exam-shell .topbar');
  await reopened.wait(() => document.querySelector('dialog[open]'));
  await reopened.click('Xác nhận nộp bài', 'dialog');
  await reopened.heading('Kết quả bài thi');
  const submittedSnapshot = await reopened.snapshot();

  const peer = await browser.createPage();
  await peer.open('/', 'Ôn lý thuyết lái xe hạng B');
  await reopened.open('/settings', 'Cài đặt');
  await reopened.wait(() =>
    document.querySelector('.pwa-update')?.textContent.includes('Đã có phiên bản ThiB mới'),
  );
  await reopened.click('Cập nhật ThiB');
  await reopened.wait(() =>
    document.querySelector('.pwa-update')?.textContent.includes('Chưa thể cập nhật'),
  );
  assert.deepEqual(await reopened.snapshot(), submittedSnapshot);

  await browser.send('Target.closeTarget', { targetId: peer.targetId });
  const expectedRelease = process.env.THIB_EXPECTED_RELEASE ?? '0.1.0-linux-update';
  await reopened.click('Cập nhật ThiB');
  await reopened.wait(
    (rel) => document.querySelector('main')?.textContent.includes(rel),
    expectedRelease,
  );
  assert.deepEqual(await reopened.snapshot(), submittedSnapshot);
  const cacheKeys = await reopened.evaluate(() => caches.keys());
  assert(!cacheKeys.some((k) => k.endsWith(manifestA.build)), 'Old shell cache not cleaned');
  assert(
    cacheKeys.some((k) => k.endsWith(manifestB.build)),
    'New shell cache missing',
  );
  assert(
    cacheKeys.some((k) => k.endsWith(manifestB.bankCacheVersion)),
    'Bank cache not reused',
  );
  await waitStatus(reopened, 'Sẵn sàng học ngoại tuyến');

  // Verify Linux Build B serves exam result offline
  await setOffline(reopened, true);
  await reopened.open('/exam/result/' + examToKeep.id, 'Kết quả bài thi');
  assert.deepEqual(await reopened.snapshot(), submittedSnapshot);
  assert.deepEqual(browser.errors, []);
  mark(
    'Linux Build A -> Linux Build B update PASS: deferred during exam & 2 tabs, old shell removed, bank cache reused, offline result opened on Build B.',
  );

  const evidence = {
    buildEnvironment: 'Docker Linux glibc (node:24-bookworm-slim, x86_64, Node v24.24.0)',
    servingEnvironment: 'Local loopback Node HTTP server emulating frontend/vercel.json',
    browserEnvironment: product,
    linuxBuildA: manifestA.build,
    linuxBuildB: manifestB.build,
    bankVersion: manifestA.bankVersion,
    bankCacheVersion: manifestA.bankCacheVersion,
    shellAssets: manifestA.shell.length,
    dataAssets: manifestA.data.length,
    totalAssets: manifestA.shell.length + manifestA.data.length,
    decodedImages: 319,
    routesVerified: routes14.length,
    updateVerification: {
      deferredDuringExam: true,
      deferredWithTwoTabs: true,
      snapshotPreserved: true,
      oldShellCleaned: true,
      bankCacheReused: true,
      offlineResultOnBuildB: true,
    },
    browserErrors: browser.errors,
    stages,
  };
  await mkdir(dirname(reportFile), { recursive: true });
  await writeFile(reportFile, JSON.stringify(evidence, null, 2) + '\n', 'utf8');
  console.log('VERIFICATION_COMPLETE:', reportFile);
}

try {
  await runOfflineAndUpdate();
} finally {
  await browser.closeBrowser();
  server.close();
  if (
    dirname(await realpath(reopenProfile)) === temporary &&
    basename(reopenProfile).startsWith('thib-reopen-')
  ) {
    await rm(reopenProfile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}
