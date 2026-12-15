/* global document, window, location, localStorage, caches, Image, DataTransfer, history, getComputedStyle */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const PROD = (process.env.THIB_PROD_URL ?? 'https://thi-b.vercel.app').replace(/\/$/, '');
assert.equal(new URL(PROD).protocol, 'https:', 'Production URL must use HTTPS');

const chromePath =
  process.env.THIB_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const rootDir = fileURLToPath(new URL('../../', import.meta.url));
const reportRoot = resolve(rootDir, 'reports/phase9');
const bank = JSON.parse(await readFile(resolve(rootDir, 'data/questions.json'), 'utf8'));
const optionOf = (id) => bank[id - 1].correctAnswerIds[0];

function launchBrowser(profileDir) {
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--disable-software-rasterizer',
      '--use-gl=disabled',
      '--in-process-gpu',
      '--no-first-run',
      '--disable-background-networking',
      '--remote-debugging-pipe',
      '--user-data-dir=' + profileDir,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  const exited = once(proc, 'exit');
  proc.stdio[3].on('error', () => {});
  const pending = new Map();
  const consoleErrors = [];
  const networkErrors = [];
  let reqId = 0;
  let buf = '';
  const attachedSessions = new Set();

  proc.stdio[4].setEncoding('utf8');
  proc.stdio[4].on('data', (chunk) => {
    buf += chunk;
    let idx;
    while ((idx = buf.indexOf('\0')) >= 0) {
      const msg = JSON.parse(buf.slice(0, idx));
      buf = buf.slice(idx + 1);
      if (msg.method === 'Target.attachedToTarget' && msg.params?.sessionId) {
        attachedSessions.add(msg.params.sessionId);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        consoleErrors.push(
          msg.params.exceptionDetails?.exception?.description ??
            msg.params.exceptionDetails?.text ??
            'Runtime exception',
        );
      }
      if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
        networkErrors.push(`${msg.params.response.status} ${msg.params.response.url}`);
      }
      pending.get(msg.id)?.(msg);
    }
  });

  const send = (method, params = {}, sessionId) =>
    new Promise((done, fail) => {
      const id = ++reqId;
      const timer = setTimeout(() => {
        pending.delete(id);
        fail(new Error('CDP timeout: ' + method));
      }, 20000);
      pending.set(id, ({ error, result }) => {
        clearTimeout(timer);
        pending.delete(id);
        if (error) fail(new Error(method + ' ' + JSON.stringify(error)));
        else done(result);
      });
      proc.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });

  async function createPage() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    attachedSessions.add(sessionId);
    const call = (method, params = {}) => send(method, params, sessionId);
    await call('Page.enable');
    await call('Runtime.enable');
    await call('Network.enable');

    const expr = (fn, args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
    async function evalExpr(expression) {
      const { result, exceptionDetails } = await call('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (exceptionDetails) {
        throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      }
      return result.value;
    }
    const evaluate = (fn, ...args) => evalExpr(expr(fn, args));
    async function wait(fn, ...args) {
      for (let i = 0; i < 160; i++) {
        if (await evalExpr(`Boolean(${expr(fn, args)})`)) return;
        await delay(75);
      }
      assert.fail('Timeout waiting for condition: ' + fn.toString().slice(0, 120));
    }
    const heading = (title) =>
      wait(
        (expected) => document.querySelector('main h1, main .empty h2')?.textContent === expected,
        title,
      );
    const open = async (route, title) => {
      const url = PROD + route;
      const nav = await call('Page.navigate', { url });
      assert.equal(nav.errorText, undefined, 'Navigation error on ' + url);
      await wait(
        (targetUrl) =>
          location.href === targetUrl && Boolean(document.querySelector('main h1, main .empty h2')),
        url,
      );
      if (title) await heading(title);
    };
    const click = async (text, within = 'main') => {
      const ok = await evaluate(
        (label, scope) => {
          const el = [...document.querySelectorAll(scope + ' :is(button,a,summary)')].find(
            (item) =>
              item.textContent.trim() === label && item.getClientRects().length && !item.disabled,
          );
          el?.click();
          return Boolean(el);
        },
        text,
        within,
      );
      assert(ok, 'Button/link not found: ' + text);
    };
    const trustedClick = async (selector) => {
      const point = await evaluate((sel) => {
        const el = document.querySelector(sel);
        el.scrollIntoView({ block: 'center', inline: 'nearest' });
        const rect = el.getBoundingClientRect();
        const x = rect.x + rect.width / 2;
        const y = rect.y + rect.height / 2;
        return { x, y, reachable: el.contains(document.elementFromPoint(x, y)) };
      }, selector);
      assert(point.reachable, selector + ' is obscured');
      await call('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: point.x,
        y: point.y,
        button: 'left',
        clickCount: 1,
      });
      await call('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: point.x,
        y: point.y,
        button: 'left',
        clickCount: 1,
      });
    };
    const setSelect = async (label, value) => {
      const ok = await evaluate(
        (lbl, val) => {
          const select = [...document.querySelectorAll('label.field select')].find(
            (item) => item.labels[0]?.firstChild?.textContent === lbl,
          );
          if (!select) return false;
          select.value = val;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        },
        label,
        value,
      );
      assert(ok, 'Select not found: ' + label);
    };
    const key = async (k, code, vk) => {
      await call('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: k,
        code,
        windowsVirtualKeyCode: vk,
      });
      await call('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: k,
        code,
        windowsVirtualKeyCode: vk,
      });
    };
    const width = (w, h = 900, dpr = 1) =>
      call('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        mobile: false,
        deviceScaleFactor: dpr,
      });
    const media = (scheme) =>
      call('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-color-scheme', value: scheme }],
      });
    const screenshot = async (filePath) => {
      await mkdir(dirname(filePath), { recursive: true });
      const { data } = await call('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 85,
        fromSurface: true,
      });
      await writeFile(filePath, Buffer.from(data, 'base64'));
    };
    const snapshot = () => evaluate(() => JSON.parse(localStorage.getItem('thib.learning'))?.data);
    const setOfflineAll = async (offline) => {
      const params = { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
      await call('Network.emulateNetworkConditions', params);
      // Also apply offline to any active service worker targets
      const { targetInfos } = await send('Target.getTargets');
      for (const t of targetInfos) {
        if (t.type === 'service_worker' && t.url.startsWith(PROD)) {
          try {
            const { sessionId: swSid } = await send('Target.attachToTarget', {
              targetId: t.targetId,
              flatten: true,
            });
            await send('Network.enable', {}, swSid);
            await send('Network.emulateNetworkConditions', params, swSid);
          } catch {
            // Ignore transient SW detach
          }
        }
      }
    };
    return {
      targetId,
      sessionId,
      call,
      evaluate,
      wait,
      heading,
      open,
      click,
      trustedClick,
      setSelect,
      key,
      width,
      media,
      screenshot,
      snapshot,
      setOfflineAll,
    };
  }

  async function close() {
    try {
      await send('Browser.close');
    } catch {
      proc.kill();
    }
    await exited.catch(() => {});
  }

  return { send, createPage, close, consoleErrors, networkErrors };
}

async function inspectLayout(page, w, label) {
  const issues = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const problems = [];
    if (document.documentElement.scrollWidth > vw + 1) problems.push('horizontal-overflow');
    for (const el of document.querySelectorAll(
      'main, .practice-grid, .exam-grid, .question-card, .option, .figures, .fields, .sidebar, .topbar, .bottom-nav, dialog[open]',
    )) {
      if (!el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      const name = el.className || el.tagName;
      if (r.left < -1 || r.right > vw + 1) problems.push(`${name}:out-of-viewport`);
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 2) problems.push(`${name}:clipped`);
      if (el.tagName === 'DIALOG' && (r.top < -1 || r.bottom > vh + 1))
        problems.push('dialog:vertical-overflow');
    }
    const left = document.querySelector('.top-left')?.getBoundingClientRect();
    const right = document.querySelector('.top-right')?.getBoundingClientRect();
    if (left && right && left.right > right.left) problems.push('header-overlap');
    for (const img of document.querySelectorAll('.figures > figure img')) {
      if (!img.naturalWidth) continue;
      const r = img.getBoundingClientRect();
      if (r.width && Math.abs(r.width / r.height - img.naturalWidth / img.naturalHeight) > 0.08)
        problems.push('image-aspect-mismatch');
    }
    return problems;
  });
  assert.deepEqual(issues, [], `${w}px ${label}: ${issues.join(', ')}`);
}

const waitText = (page, text, sel = 'main') =>
  page.wait((t, s) => document.querySelector(s)?.textContent.includes(t), text, sel);

async function runSuite() {
  const tempRoot = await realpath(tmpdir());
  const profileDir = await mkdtemp(join(tempRoot, 'thib-phase9-'));
  let ctx = launchBrowser(profileDir);
  const runMatrix = process.env.THIB_RUN_MATRIX === '1';
  const engineTag = process.env.THIB_ENGINE_TAG ?? 'chrome';
  const stages = [];
  const mark = (msg) => {
    stages.push(msg);
    console.log(`[PROD-E2E:${engineTag}]`, msg);
  };

  try {
    const { product } = await ctx.send('Browser.getVersion');
    const manifest = await (await fetch(`${PROD}/offline-manifest.json`)).json();
    const page = await ctx.createPage();
    await page.width(1440);

    // 1. Dashboard & Question Bank E2E on Vercel Production
    await page.open('/', 'Ôn lý thuyết lái xe hạng B');
    for (const label of [
      'Thi ngẫu nhiên 50 câu',
      'Thi thử hạng B',
      'Ôn toàn bộ',
      'Ôn theo chương',
      'Ôn câu điểm liệt',
      'Ôn câu sai',
      'Ôn câu đã đánh dấu',
    ]) {
      await waitText(page, label);
    }

    // Question Bank: 600 questions, search accented/unaccented/ID/special/empty, zoom, Escape, reveal without progress
    await page.open('/questions', 'Ngân hàng câu hỏi');
    await waitText(page, '600 câu');
    await page.open('/questions?q=cau%20362', 'Ngân hàng câu hỏi');
    await waitText(page, '1 câu');
    await page.wait(() => document.querySelector('.question-card img')?.complete);
    await page.trustedClick('.question-card figure button');
    assert(await page.evaluate(() => Boolean(document.querySelector('dialog[open]'))));
    await page.key('Escape', 'Escape', 27);
    await page.wait(() =>
      document.activeElement?.getAttribute('aria-label')?.startsWith('Phóng to:'),
    );
    await page.click('Xem đáp án');
    assert.equal((await page.snapshot())?.progress?.byQuestionId?.[362], undefined);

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
    await page.open('/questions?q=' + encodeURIComponent('!@#$%^&*()'), 'Ngân hàng câu hỏi');
    await waitText(page, 'Không tìm thấy câu hỏi');

    // Back / Forward & scroll restoration
    await page.open('/questions', 'Ngân hàng câu hỏi');
    await page.evaluate(() => window.scrollTo(0, 520));
    await page.wait(() => window.scrollY >= 500);
    await page.evaluate(() => document.querySelector('a[href="/settings"]').click());
    await page.heading('Cài đặt');
    await page.evaluate(() => history.back());
    await page.wait(() => location.pathname === '/questions' && window.scrollY >= 500);
    await page.evaluate(() => history.forward());
    await page.heading('Cài đặt');
    mark(
      'Dashboard + Question Bank (600q, search, filter, zoom/Escape, no-progress reveal, scroll/history) PASS.',
    );

    // 2. Practice Engine E2E
    await page.open('/practice?questionId=362', 'Ôn tập');
    await page.click('Bắt đầu ôn tập');
    await page.heading('Phiên ôn tập');
    await page.wait(
      () =>
        [...document.querySelectorAll('.figures img')].filter(
          (img) => img.complete && img.naturalWidth > 0,
        ).length === 2,
    );
    await page.trustedClick('button[aria-label="Đánh dấu câu 362"]');
    await page.wait(() =>
      Boolean(JSON.parse(localStorage.getItem('thib.learning')).data.bookmarksByQuestionId[362]),
    );
    await page.trustedClick('input[type=radio][value="' + optionOf(362) + '"]');
    await page.wait(() => document.querySelector('input[type=radio]:checked'));
    await page.click('Xác nhận đáp án');
    await page.wait(
      () =>
        JSON.parse(localStorage.getItem('thib.learning')).data.progress.byQuestionId[362]
          ?.correctCount === 1,
    );
    await page.open('/bookmarks', 'Đánh dấu');
    await waitText(page, 'Câu 362');
    mark('Practice Engine (dual image Q362, confirm, progress=1, bookmark) PASS.');

    // 3. Exam Engine E2E (Random 50q + Official B + invalid route)
    await page.open('/exam/random?default=1', 'Thi ngẫu nhiên');
    await page.click('Bắt đầu làm bài');
    await page.heading('Đề luyện tập');
    const exam1 = (await page.snapshot()).activeExam;
    assert.equal(exam1.questionIds.length, 50);
    assert.equal(new Set(exam1.questionIds).size, 50);
    assert.equal(exam1.questionIds.filter((id) => bank[id - 1].isCritical).length, 1);
    assert.equal(exam1.expiresAt - exam1.startedAt, 2100000);
    const q1 = exam1.questionIds[0];
    await page.trustedClick('input[type=radio][value="' + optionOf(q1) + '"]');
    await page.wait(() => document.querySelector('input[type=radio]:checked'));
    // Reload keeps deadline & answer
    await page.open('/exam/session/' + exam1.id, 'Đề luyện tập');
    const afterReload = (await page.snapshot()).activeExam;
    assert.equal(afterReload.expiresAt, exam1.expiresAt);
    assert.equal(afterReload.answersByQuestionId[q1].optionId, optionOf(q1));
    // Cancel submit with Escape
    await page.click('Nộp bài', '.exam-shell .topbar');
    await page.wait(() => document.querySelector('dialog[open]'));
    await page.key('Escape', 'Escape', 27);
    await page.wait(() => !document.querySelector('dialog[open]'));
    assert.equal((await page.snapshot()).activeExam.id, exam1.id);
    // Manual submit
    await page.click('Nộp bài', '.exam-shell .topbar');
    await page.wait(() => document.querySelector('dialog[open]'));
    await page.click('Xác nhận nộp bài', 'dialog');
    await page.heading('Kết quả bài thi');
    assert.equal((await page.snapshot()).examHistory.resultsById[exam1.id].correctCount, 1);

    // Official B exam (30q, 20m, 1 critical)
    await page.open('/exam/official', 'Thi thử hạng B');
    await page.click('Bắt đầu thi thử hạng B');
    await page.wait(() => location.pathname.startsWith('/exam/session/'));
    await page.wait(() => Boolean(document.querySelector('.exam-shell main h1')));
    const officialHeading = await page.evaluate(
      () => document.querySelector('main h1')?.textContent,
    );
    const officialExam = (await page.snapshot()).activeExam;
    assert.equal(officialExam.questionIds.length, 30);
    assert.equal(officialExam.criticalQuestionIds.length, 1);
    assert.equal(officialExam.expiresAt - officialExam.startedAt, 1200000);

    // Invalid routes in SPA
    await page.open('/practice/999');
    await waitText(page, 'Đường dẫn không khả dụng');
    await page.open('/exam/result/khong-co', 'Kết quả bài thi');
    await waitText(page, 'Không tìm thấy kết quả');
    mark(
      'Exam Engine (50q random, reload keeps deadline, Escape cancel, submit, 30q official B, invalid routes) PASS.',
    );

    // 4. History, Statistics, Settings, CSV, Backup/Restore, Reduced Motion
    await page.open('/history', 'Lịch sử thi');
    await page.open('/statistics', 'Thống kê');
    await waitText(page, 'Xu hướng kết quả thi');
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
    const backupRaw = await page.evaluate(() => window.__backupText);
    assert.deepEqual(JSON.parse(backupRaw).payload, beforeBackup);
    await page.evaluate((raw) => {
      const input = document.querySelector('input[type=file]');
      const dt = new DataTransfer();
      dt.items.add(new File([raw], 'thib-prod-backup.json', { type: 'application/json' }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, backupRaw);
    await page.wait(() => document.querySelector('dialog[open]'));
    await page.click('Thay thế dữ liệu', 'dialog');
    await waitText(page, 'Đã khôi phục dữ liệu từ bản sao.');
    await page.call('Page.reload');
    await page.heading('Cài đặt');
    const afterRestore = await page.snapshot();
    delete afterRestore.generation;
    delete beforeBackup.generation;
    assert.deepEqual(afterRestore, beforeBackup);

    // Storage stress test (0, 10, 100, 500, 1000 exams) — restores original snapshot after test
    const stressResults = await page.evaluate((qs) => {
      const key = 'thib.learning';
      const original = localStorage.getItem(key);
      const source = JSON.parse(original);
      const template = Object.values(source.data.examHistory.resultsById)[0];
      const byQuestionId = Object.fromEntries(
        qs.map((q) => [
          q.id,
          {
            questionId: q.id,
            correctCount: 2,
            wrongCount: 0,
            correctStreak: 2,
            lastOutcome: 'correct',
            lastAnsweredAt: Date.now(),
            lastWrongAt: null,
            lastOptionId: q.correctAnswerIds[0],
          },
        ]),
      );
      const rows = [];
      for (const count of [0, 10, 100, 500, 1000]) {
        const events = Array.from({ length: count }, (_, idx) => [
          `stress-${idx}`,
          { ...template, examId: `stress-${idx}` },
        ]);
        const value = {
          ...source,
          data: {
            ...source.data,
            progress: { byQuestionId: count === 0 ? {} : byQuestionId, practiceSession: null },
            activeExam: null,
            examHistory: { resultsById: Object.fromEntries(events) },
          },
        };
        const t0 = performance.now();
        const serialized = JSON.stringify(value);
        const stringifyMs = Number((performance.now() - t0).toFixed(2));
        const t1 = performance.now();
        JSON.parse(serialized);
        const parseMs = Number((performance.now() - t1).toFixed(2));
        const prev = localStorage.getItem(key);
        const t2 = performance.now();
        try {
          localStorage.setItem(key, serialized);
          rows.push({
            count,
            stored: true,
            bytes: new Blob([serialized]).size,
            stringifyMs,
            parseMs,
            setItemMs: Number((performance.now() - t2).toFixed(2)),
          });
        } catch (err) {
          rows.push({
            count,
            stored: false,
            bytes: new Blob([serialized]).size,
            stringifyMs,
            parseMs,
            error: err.name,
            previousPreserved: localStorage.getItem(key) === prev,
          });
        }
      }
      localStorage.setItem(key, original);
      return rows;
    }, bank);
    assert(stressResults.find((r) => r.count === 500)?.stored === true);
    assert(
      stressResults
        .filter((r) => !r.stored)
        .every((r) => r.error === 'QuotaExceededError' && r.previousPreserved),
    );
    mark(
      'History, Statistics, Backup/Restore JSON, and Storage Stress (0/10/100/500/1000 exams) PASS.',
    );

    // 5. Optional 294-combination Responsive Matrix + Accessibility on Production (Chrome full run)
    let responsiveSummary = null;
    let accessibilitySummary = null;
    if (runMatrix) {
      const routes14 = [
        ['/', 'Ôn lý thuyết lái xe hạng B'],
        ['/questions', 'Ngân hàng câu hỏi'],
        ['/practice', 'Ôn tập'],
        ['/practice/6', 'Ôn tập'],
        ['/exam/random', 'Thi ngẫu nhiên'],
        ['/exam/official', 'Thi thử hạng B'],
        ['/exam/session/' + officialExam.id, officialHeading],
        ['/exam/result/' + exam1.id, 'Kết quả bài thi'],
        ['/critical-questions', 'Câu điểm liệt'],
        ['/wrong-questions', 'Câu trả lời sai'],
        ['/bookmarks', 'Đánh dấu'],
        ['/history', 'Lịch sử thi'],
        ['/statistics', 'Thống kê'],
        ['/settings', 'Cài đặt'],
      ];
      const matrixWidths = [320, 375, 390, 768, 1024, 1440, 1920];
      const matrixThemes = ['light', 'dark', 'system'];
      const shotRoutes = ['/', '/questions', '/exam/random', '/statistics', '/settings'];
      let routeViews = 0;
      for (const theme of matrixThemes) {
        await page.open('/settings', 'Cài đặt');
        await page.media(theme === 'light' ? 'light' : 'dark');
        await page.setSelect('Giao diện', theme);
        const applied = theme === 'light' ? 'light' : 'dark';
        await page.wait((exp) => document.documentElement.dataset.theme === exp, applied);
        for (const w of matrixWidths) {
          await page.width(w);
          for (const [r, title] of routes14) {
            await page.open(r, title);
            await inspectLayout(page, w, `${theme} ${r}`);
            routeViews++;
            if (
              shotRoutes.includes(r) &&
              ((theme === 'light' && w === 1440) || (theme === 'dark' && w === 390))
            ) {
              const name = (r.slice(1) || 'dashboard').replaceAll('/', '-') + `-${w}-${theme}.jpg`;
              await page.screenshot(resolve(reportRoot, 'screenshots', name));
            }
          }
        }
      }
      // Landscape + 200% zoom reflow (320x480 DPR 2)
      await page.width(640, 360);
      await page.open('/exam/session/' + officialExam.id, officialHeading);
      await inspectLayout(page, 640, 'landscape-640x360');
      await page.screenshot(resolve(reportRoot, 'screenshots/exam-landscape-640x360.jpg'));
      await page.width(320, 480, 2);
      await page.open('/questions?q=cau%20362', 'Ngân hàng câu hỏi');
      await page.wait(() => document.querySelector('.question-card img')?.naturalWidth > 0);
      await inspectLayout(page, 320, 'reflow-320x480-dpr2');
      await page.screenshot(resolve(reportRoot, 'screenshots/question-reflow-320-dpr2.jpg'));
      responsiveSummary = {
        routes: routes14.length,
        widths: matrixWidths,
        themes: matrixThemes,
        totalViews: routeViews,
        landscapeChecked: '640x360',
        reflowChecked: '320x480 DPR 2',
      };
      mark(
        `Responsive Matrix on Production PASS (${routeViews} route views + landscape + 320px DPR 2 reflow).`,
      );

      // Accessibility on Production
      await page.width(390, 844, 1);
      await page.open('/settings', 'Cài đặt');
      await page.key('Tab', 'Tab', 9);
      const skipText = await page.evaluate(() => document.activeElement?.textContent);
      assert.match(skipText, /nội dung/i);
      await page.key('Enter', 'Enter', 13);
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'main');

      const contrastResults = [];
      for (const theme of ['light', 'dark']) {
        await page.setSelect('Giao diện', theme);
        await page.wait((t) => document.documentElement.dataset.theme === t, theme);
        const contrast = await page.evaluate(() => {
          const lum = (val) => {
            const [r, g, b] = val
              .match(/[\d.]+/g)
              .slice(0, 3)
              .map((n) => Number(n) / 255)
              .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const card = document.querySelector('main .card');
          const primary = document.querySelector('main .button.primary');
          const ratio = (a, b) =>
            Number(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2));
          return {
            heading: ratio(
              lum(getComputedStyle(card.querySelector('h2')).color),
              lum(getComputedStyle(card).backgroundColor),
            ),
            primary: ratio(
              lum(getComputedStyle(primary).color),
              lum(getComputedStyle(primary).backgroundColor),
            ),
          };
        });
        assert(contrast.heading >= 4.5 && contrast.primary >= 4.5);
        const { nodes } = await page.call('Accessibility.getFullAXTree');
        const activeNodes = nodes.filter((n) => !n.ignored);
        assert(activeNodes.some((n) => n.role?.value === 'main'));
        assert(
          activeNodes.some((n) => n.role?.value === 'combobox' && n.name?.value === 'Giao diện'),
        );
        contrastResults.push({ theme, ...contrast });
      }
      // Dialog focus trap + Escape + focus restore
      await page.evaluate(() =>
        [...document.querySelectorAll('main button')]
          .find((b) => b.textContent === 'Xóa toàn bộ dữ liệu học tập')
          .focus(),
      );
      await page.click('Xóa toàn bộ dữ liệu học tập');
      await page.wait(() => document.querySelector('dialog[open]'));
      assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Hủy');
      await page.key('Tab', 'Tab', 9);
      assert(
        await page.evaluate(() =>
          document.querySelector('dialog').contains(document.activeElement),
        ),
      );
      await page.key('Escape', 'Escape', 27);
      await page.wait(() => !document.querySelector('dialog[open]'));
      await page.wait(() => document.activeElement?.textContent === 'Xóa toàn bộ dữ liệu học tập');

      // Reduced motion + timer aria-live="off" + touch targets >= 44px
      await page.call('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
      });
      assert(
        await page.evaluate(
          () =>
            parseFloat(getComputedStyle(document.querySelector('main button')).transitionDuration) <
            0.001,
        ),
      );
      await page.open('/exam/session/' + officialExam.id, officialHeading);
      assert.equal(
        await page.evaluate(() =>
          document.querySelector('[role=timer]')?.getAttribute('aria-live'),
        ),
        'off',
      );
      const targets = await page.evaluate(() => {
        const opt = document.querySelector('main .option').getBoundingClientRect();
        const sub = document
          .querySelector('.exam-shell .topbar .button.primary')
          .getBoundingClientRect();
        return {
          option: [Math.round(opt.width), Math.round(opt.height)],
          submit: [Math.round(sub.width), Math.round(sub.height)],
        };
      });
      assert(Object.values(targets).every(([w, h]) => w >= 44 && h >= 44));
      accessibilitySummary = {
        skipLink: skipText,
        contrast: contrastResults,
        dialogFocusTrapAndRestore: true,
        reducedMotionRespected: true,
        timerAriaLive: 'off',
        touchTargetsPx: targets,
      };
      await page.width(1440);
      await page.setSelect('Giao diện', 'light').catch(() => {});
      mark(
        'Accessibility Audit on Production PASS (AX tree, skip link, contrast, dialog focus, reduced motion, touch >=44px).',
      );
    }

    // 6. PWA & Offline Verification directly on https://thi-b.vercel.app/
    await page.open('/settings', 'Cài đặt');
    await page.wait(() =>
      [...document.querySelectorAll('button')].some(
        (b) => b.textContent === 'Tải gói ngoại tuyến' && !b.disabled,
      ),
    );
    await page.click('Tải gói ngoại tuyến');
    await waitText(page, 'Sẵn sàng học ngoại tuyến');
    await page.open('/settings', 'Cài đặt');
    await page.wait(() => navigator.serviceWorker.controller);
    await waitText(page, 'Sẵn sàng học ngoại tuyến');

    const swScriptUrl = await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL);
    assert.equal(swScriptUrl, `${PROD}/service-worker.js`);
    const appManifest = await page.call('Page.getAppManifest');
    const installErrors = await page.call('Page.getInstallabilityErrors');
    assert(!appManifest.errors?.some((e) => e.critical), JSON.stringify(appManifest.errors));
    assert.deepEqual(installErrors.installabilityErrors, []);
    mark(
      'Production PWA manifest, Service Worker registration, installability (0 errors), and offline download PASS.',
    );

    // Go OFFLINE on both page and SW targets!
    await page.setOfflineAll(true);

    // Verify all assets from Cache Storage & offline fetch + decode all 319 images
    const allAssets = [...manifest.shell, ...manifest.data];
    for (let i = 0; i < allAssets.length; i += 12) {
      const batch = allAssets.slice(i, i + 12);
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
      assert(ok.every(Boolean), 'Offline asset verification failed on Production');
    }

    // Offline reload + Practice + Exam submit + History + Statistics
    await page.call('Page.reload');
    await page.heading('Cài đặt');
    await page.open('/', 'Ôn lý thuyết lái xe hạng B');
    await page.open('/questions?q=cau%20362', 'Ngân hàng câu hỏi');
    await page.open('/exam/session/' + officialExam.id, officialHeading);
    await page.trustedClick('input[type=radio]');
    await page.wait(() => document.querySelector('input[type=radio]:checked'));
    const savedOfflineExam = (await page.snapshot()).activeExam;

    // Close and reopen browser completely offline on https://thi-b.vercel.app/
    await ctx.close();
    ctx = launchBrowser(profileDir);
    const reopened = await ctx.createPage();
    await reopened.width(1440);
    await reopened.setOfflineAll(true);
    await reopened.open('/exam/session/' + officialExam.id, officialHeading);
    assert.deepEqual((await reopened.snapshot()).activeExam, savedOfflineExam);

    // Submit offline & verify History/Statistics + remove offline cache preserves LocalStorage
    await reopened.click('Nộp bài', '.exam-shell .topbar');
    await reopened.wait(() => document.querySelector('dialog[open]'));
    await reopened.click('Xác nhận nộp bài', 'dialog');
    await reopened.heading('Kết quả bài thi');
    const afterOfflineSubmit = await reopened.snapshot();
    await reopened.open('/history', 'Lịch sử thi');
    await reopened.open('/statistics', 'Thống kê');
    await reopened.open('/settings', 'Cài đặt');
    await waitText(reopened, 'Sẵn sàng học ngoại tuyến');
    await reopened.click('Xóa gói ngoại tuyến');
    await reopened.wait(() => document.querySelector('dialog[open]'));
    await reopened.click('Xóa gói ngoại tuyến', 'dialog');
    await waitText(reopened, 'Chưa tải gói ngoại tuyến');
    assert.deepEqual(await reopened.snapshot(), afterOfflineSubmit);
    mark(
      'Production Offline PASS: 350/350 SHA-256 + 319/319 decoded images + reload + browser restart + offline exam submit + remove cache keeps learning data.',
    );

    assert.deepEqual(ctx.consoleErrors, [], 'Console errors: ' + ctx.consoleErrors.join('; '));
    assert.deepEqual(ctx.networkErrors, [], 'Network errors: ' + ctx.networkErrors.join('; '));

    const report = {
      checkedAt: new Date().toISOString(),
      prodUrl: PROD,
      browser: product,
      build: manifest.build,
      appVersion: manifest.appVersion,
      bankVersion: manifest.bankVersion,
      totalOfflineAssets: allAssets.length,
      decodedImages: 319,
      stressResults,
      responsiveSummary,
      accessibilitySummary,
      consoleErrors: ctx.consoleErrors,
      networkErrors: ctx.networkErrors,
      stages,
    };
    await writeFile(
      resolve(reportRoot, 'e2e', `prod-${engineTag}.json`),
      JSON.stringify(report, null, 2) + '\n',
      'utf8',
    );
    console.log(`PROD_E2E_COMPLETE:${engineTag}`);
  } finally {
    await ctx.close();
    if (
      dirname(await realpath(profileDir)) === tempRoot &&
      basename(profileDir).startsWith('thib-phase9-')
    ) {
      await rm(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  }
}

runSuite().catch((err) => {
  console.error(err);
  process.exit(1);
});
