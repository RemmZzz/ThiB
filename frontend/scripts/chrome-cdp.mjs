/* global document, location, localStorage, getComputedStyle, window */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { lstat, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';

const origin = new URL(process.env.THIB_PREVIEW ?? 'http://127.0.0.1:4173').origin;
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const chrome = process.env.THIB_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const reopen = process.env.THIB_REOPEN_PROFILE;
let profile;
if (reopen) {
  assert.match(reopen, /^thib-reopen-[a-zA-Z0-9]+$/);
  const temporary = await realpath(tmpdir());
  profile = join(temporary, reopen);
  assert((await lstat(profile)).isDirectory());
  assert.equal(dirname(await realpath(profile)), temporary);
} else {
  profile = await mkdtemp(join(tmpdir(), 'thib-chrome-'));
}
const screenshotDir = process.env.THIB_SCREENSHOTS;
const browser = spawn(
  chrome,
  [
    '--headless=new',
    '--disable-gpu',
    '--disable-software-rasterizer',
    '--use-gl=disabled',
    '--in-process-gpu',
    '--no-first-run',
    '--disable-background-networking',
    '--remote-debugging-pipe',
    '--user-data-dir=' + profile,
    ...(process.env.THIB_CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
);
const browserExit = once(browser, 'exit');
browser.stdio[3].on('error', () => {});
const pending = new Map();
const errors = [];
let id = 0;
let buffer = '';
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data', (data) => {
  buffer += data;
  let end;
  while ((end = buffer.indexOf('\0')) >= 0) {
    const message = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    if (message.method === 'Runtime.exceptionThrown')
      errors.push(message.params.exceptionDetails.text);
    if (message.method === 'Network.responseReceived' && message.params.response.status >= 400)
      errors.push(message.params.response.status + ' ' + message.params.response.url);
    pending.get(message.id)?.(message);
  }
});

function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const request = ++id;
    const timer = setTimeout(() => {
      pending.delete(request);
      reject(new Error('Không có phản hồi CDP cho ' + method));
    }, 10000);
    pending.set(request, ({ error, result }) => {
      clearTimeout(timer);
      pending.delete(request);
      if (error) reject(new Error(method + ' ' + JSON.stringify(error)));
      else resolve(result);
    });
    browser.stdio[3].write(JSON.stringify({ id: request, method, params, sessionId }) + '\0');
  });
}

async function createPage() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Network.enable');
  const expressionFor = (fn, args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
  async function readExpression(expression) {
    const { result, exceptionDetails } = await call('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (exceptionDetails)
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }
  const evaluate = (fn, ...args) => readExpression(expressionFor(fn, args));
  async function wait(fn, ...args) {
    for (let i = 0; i < 80; i++) {
      if (await readExpression('Boolean(' + expressionFor(fn, args) + ')')) return;
      await delay(50);
    }
    assert.fail('Hết thời gian chờ: ' + fn.toString() + ' ' + JSON.stringify(args));
  }
  const heading = (text) =>
    wait((text) => document.querySelector('main h1, main .empty h2')?.textContent === text, text);
  const open = async (route, title) => {
    const url = origin + route;
    const result = await call('Page.navigate', { url });
    assert.equal(result.errorText, undefined);
    await wait(
      (url) => location.href === url && !!document.querySelector('main h1, main .empty h2'),
      url,
    );
    if (title) await heading(title);
  };
  const click = async (text, within = 'main') => {
    const found = await evaluate(
      (text, within) => {
        const element = [...document.querySelectorAll(within + ' :is(button,a,summary)')].find(
          (item) =>
            item.textContent.trim() === text && item.getClientRects().length && !item.disabled,
        );
        element?.click();
        return !!element;
      },
      text,
      within,
    );
    assert(found, 'Không tìm thấy nút hoặc liên kết: ' + text);
  };
  const trustedClick = async (selector) => {
    const point = await evaluate((selector) => {
      const element = document.querySelector(selector);
      element.scrollIntoView({ block: 'center', inline: 'nearest' });
      const rect = element.getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      return { x, y, reachable: element.contains(document.elementFromPoint(x, y)) };
    }, selector);
    assert(point.reachable, selector + ' bị che hoặc ra khỏi viewport');
    const { x, y } = point;
    await call('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x,
      y,
      button: 'left',
      clickCount: 1,
    });
    await call('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x,
      y,
      button: 'left',
      clickCount: 1,
    });
  };
  const setSelect = async (label, value) => {
    const found = await evaluate(
      (label, value) => {
        const select = [...document.querySelectorAll('label.field select')].find(
          (item) => item.labels[0].firstChild.textContent === label,
        );
        if (!select) return false;
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      },
      label,
      value,
    );
    assert(found, label);
  };
  const snapshot = () => evaluate(() => JSON.parse(localStorage.getItem('thib.learning'))?.data);
  const route = () => evaluate(() => location.pathname + location.search);
  const width = (width, height = 900, deviceScaleFactor = 1) =>
    call('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      mobile: false,
      deviceScaleFactor,
    });
  const media = (value) =>
    call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] });
  const screenshot = async (name) => {
    if (!screenshotDir) return;
    await mkdir(screenshotDir, { recursive: true });
    const { data } = await call('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 85,
      fromSurface: true,
    });
    await writeFile(join(screenshotDir, name + '.jpg'), Buffer.from(data, 'base64'));
  };
  const key = async (key, code, windowsVirtualKeyCode) => {
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode });
  };
  return {
    targetId,
    call,
    evaluate,
    wait,
    heading,
    open,
    click,
    trustedClick,
    setSelect,
    snapshot,
    route,
    width,
    media,
    screenshot,
    key,
  };
}

async function inspect(page, width, screen) {
  const problems = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    const issues = [];
    if (document.documentElement.scrollWidth > viewport + 1) issues.push('tràn ngang trang');
    for (const element of document.querySelectorAll(
      'main, .practice-grid, .exam-grid, .question-card, .option, .figures, .fields, .sidebar, .topbar, .bottom-nav, dialog[open]',
    )) {
      if (!element.getClientRects().length) continue;
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const name = element.className || element.tagName;
      if (left < -1 || right > viewport + 1) issues.push(name + ' vượt viewport');
      if (element.clientWidth && element.scrollWidth > element.clientWidth + 2)
        issues.push(name + ' cắt ngang nội dung');
      if (element.tagName === 'DIALOG' && (top < -1 || bottom > height + 1))
        issues.push('hộp thoại vượt chiều cao');
    }
    const left = document.querySelector('.top-left')?.getBoundingClientRect();
    const right = document.querySelector('.top-right')?.getBoundingClientRect();
    if (left && right && left.right > right.left) issues.push('header chồng lấn');
    const bottomNav = document.querySelector('.bottom-nav');
    if (bottomNav && getComputedStyle(bottomNav).display !== 'none') {
      window.scrollTo(0, document.documentElement.scrollHeight);
      const last = document.querySelector('main').lastElementChild?.getBoundingClientRect();
      if (last && last.bottom > bottomNav.getBoundingClientRect().top + 2)
        issues.push('thanh dưới che nội dung cuối');
      window.scrollTo(0, 0);
    }
    for (const image of document.querySelectorAll('.figures > figure img')) {
      if (!image.naturalWidth) continue;
      const { width, height } = image.getBoundingClientRect();
      if (width && Math.abs(width / height - image.naturalWidth / image.naturalHeight) > 0.08)
        issues.push('ảnh sai tỷ lệ');
    }
    return issues;
  });
  assert.deepEqual(problems, [], width + ' px · ' + screen + ' · ' + problems.join(', '));
}

export async function closeBrowser() {
  try {
    await send('Browser.close');
  } catch {
    browser.kill();
  }
  await browserExit.catch(() => {});
  if (!reopen) await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}

export { origin, send, createPage, errors, inspect };
