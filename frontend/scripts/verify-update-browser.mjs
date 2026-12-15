/* global document, caches */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import config from '../vercel.json' with { type: 'json' };

const exec = promisify(execFile);
const frontend = fileURLToPath(new URL('../', import.meta.url));
const tempRoot = resolve(tmpdir());
const candidate = await mkdtemp(resolve(tempRoot, 'thib-build-'));
const current = resolve(frontend, 'dist');
const match = (source, path) =>
  new RegExp(
    '^' + source.replace(/:[a-z]+(?=\()/gi, '').replace(/\/:[a-z]+/gi, '/[^/]+') + '/?$',
  ).test(path);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
};
let served = current;

const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://preview.test').pathname);
    const source = served;
    let resource = path === '/' ? '/index.html' : path;
    if (config.rewrites.some((entry) => match(entry.source, path))) resource = '/index.html';
    const target = resolve(source, '.' + resource);
    if (!target.startsWith(source + sep)) throw new Error('Outside build');
    const bytes = await readFile(target);
    for (const rule of config.headers) {
      if (match(rule.source, path))
        for (const { key, value } of rule.headers) response.setHeader(key, value);
    }
    const type = mime[resource.slice(resource.lastIndexOf('.'))] ?? 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': type });
    response.end(bytes);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' });
    response.end('Không tìm thấy tài nguyên.');
  }
});

let browser;
try {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  process.env.THIB_PREVIEW = 'http://127.0.0.1:' + server.address().port;
  browser = await import('./chrome-cdp.mjs');
  const { createPage, errors, origin, send } = browser;
  const page = await createPage();
  await page.width(1440);
  const baseline = JSON.parse(await readFile(resolve(current, 'offline-manifest.json')));
  const ready = () =>
    page.wait(() =>
      document.querySelector('main').textContent.includes('Sẵn sàng học ngoại tuyến'),
    );
  try {
    const initial = await fetch(origin + '/settings');
    assert.equal(initial.status, 200);
    assert((await initial.text()).includes('id="root"'));
    await page.open('/settings', 'Cài đặt');
  } catch (error) {
    console.error(await page.evaluate(() => document.body?.innerText), errors);
    throw error;
  }
  await page.wait(() =>
    [...document.querySelectorAll('main button')].some(
      (button) => button.textContent === 'Tải gói ngoại tuyến' && !button.disabled,
    ),
  );
  await page.click('Tải gói ngoại tuyến');
  await ready();
  await page.open('/exam/random?default=1', 'Thi ngẫu nhiên');
  await page.wait(() => navigator.serviceWorker.controller);
  await page.click('Bắt đầu làm bài');
  await page.heading('Đề luyện tập');
  const active = (await page.snapshot()).activeExam;
  const questionId = active.questionIds[0];
  await page.trustedClick('input[type=radio]');
  await page.wait(() => document.querySelector('input[type=radio]:checked'));
  const beforeUpdate = (await page.snapshot()).activeExam;
  assert(beforeUpdate.answersByQuestionId[questionId]);

  const env = {
    ...process.env,
    VITE_THIB_RELEASE: '0.1.0-update-test',
    THIB_BUILD_LABEL: 'phase8-update-test',
  };
  await exec(
    process.execPath,
    [resolve(frontend, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', candidate],
    { cwd: frontend, env },
  );
  await exec(process.execPath, [resolve(frontend, 'scripts/build-offline.mjs'), candidate], {
    cwd: frontend,
    env,
  });
  const after = JSON.parse(await readFile(resolve(candidate, 'offline-manifest.json')));
  assert.notEqual(after.build, baseline.build);
  assert.equal(after.bankVersion, baseline.bankVersion);
  assert.equal(after.bankCacheVersion, baseline.bankCacheVersion);
  assert.notDeepEqual(after.shell, baseline.shell);
  served = candidate;

  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration.update();
  });
  await page.open('/settings', 'Cài đặt');
  await page.wait(() =>
    document.querySelector('.pwa-update')?.textContent.includes('sau khi kết thúc phiên'),
  );
  assert.deepEqual((await page.snapshot()).activeExam, beforeUpdate);
  assert.equal(
    await page.evaluate(() =>
      [...document.querySelectorAll('.pwa-update button')].some(
        (button) => button.textContent === 'Cập nhật ThiB',
      ),
    ),
    false,
  );
  await page.open('/exam/session/' + active.id, 'Đề luyện tập');
  await page.click('Nộp bài', '.exam-shell .topbar');
  await page.wait(() => document.querySelector('dialog[open]'));
  await page.click('Xác nhận nộp bài', 'dialog');
  await page.heading('Kết quả bài thi');
  const submitted = await page.snapshot();

  const peer = await createPage();
  await peer.open('/', 'Ôn lý thuyết lái xe hạng B');
  await page.open('/settings', 'Cài đặt');
  await page.wait(() =>
    document.querySelector('.pwa-update')?.textContent.includes('Đã có phiên bản ThiB mới'),
  );
  await page.click('Cập nhật ThiB');
  await page.wait(() =>
    document.querySelector('.pwa-update')?.textContent.includes('Chưa thể cập nhật'),
  );
  assert.deepEqual(await page.snapshot(), submitted);
  await send('Target.closeTarget', { targetId: peer.targetId });
  await page.click('Cập nhật ThiB');
  await page.wait(() => document.querySelector('main')?.textContent.includes('0.1.0-update-test'));
  assert.deepEqual(await page.snapshot(), submitted);
  const versions = await page.evaluate(() => caches.keys());
  assert(!versions.some((name) => name.endsWith(baseline.build)));
  assert(versions.some((name) => name.endsWith(after.build)));
  assert(versions.some((name) => name.endsWith(after.bankCacheVersion)));
  await ready();
  await page.call('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await page.open('/exam/result/' + active.id, 'Kết quả bài thi');
  assert.deepEqual(await page.snapshot(), submitted);

  for (const missing of ['/assets/missing.js', '/data/missing.json', '/icons/missing.png'])
    assert.equal((await fetch(origin + missing)).status, 404);
  const documentResponse = await fetch(origin + '/exam/result/' + active.id);
  assert(documentResponse.headers.get('content-type').includes('text/html'));
  assert(
    documentResponse.headers.get('content-security-policy').includes("frame-ancestors 'none'"),
  );
  assert.match(
    (await fetch(origin + '/service-worker.js')).headers.get('cache-control'),
    /no-cache/,
  );
  assert.deepEqual(errors, []);
  const result = {
    from: baseline.build,
    to: after.build,
    bank: baseline.bankVersion,
    blockedDuringExam: true,
    blockedWithTwoTabs: true,
    persisted: true,
    oldShellRemoved: true,
    bankCacheReused: true,
    deploymentRulesEmulated: true,
  };
  await mkdir(new URL('../../reports/phase8/offline/', import.meta.url), { recursive: true });
  await writeFile(
    new URL('../../reports/phase8/offline/update.json', import.meta.url),
    JSON.stringify(result, null, 2) + '\n',
  );
  console.log(JSON.stringify(result));
} finally {
  if (browser) await browser.closeBrowser();
  server.close();
  if (candidate.startsWith(tempRoot + sep + 'thib-build-'))
    await rm(candidate, { recursive: true, force: true });
}
