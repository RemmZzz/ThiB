/* global window */
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { closeBrowser, createPage, origin, send } from './chrome-cdp.mjs';

const dist = new URL('../dist/', import.meta.url);
const files = (await readdir(dist, { recursive: true, withFileTypes: true })).filter((file) =>
  file.isFile(),
);
const sizes = { files: files.length, total: 0, js: 0, jsGzip: 0, css: 0, json: 0, images: 0 };
for (const file of files) {
  const bytes = await readFile(file.parentPath + '/' + file.name);
  sizes.total += bytes.length;
  if (file.name.endsWith('.js')) {
    sizes.js += bytes.length;
    sizes.jsGzip += gzipSync(bytes).length;
  }
  if (file.name.endsWith('.css')) sizes.css += bytes.length;
  if (file.name.endsWith('.json')) sizes.json += bytes.length;
  if (/^q\d{3}-.*\.(jpg|png)$/.test(file.name)) sizes.images += bytes.length;
}

const runs = [];
try {
  const { product } = await send('Browser.getVersion');
  const page = await createPage();
  await page.width(1440);
  await page.call('Network.setCacheDisabled', { cacheDisabled: true });
  await page.call('Network.setBypassServiceWorker', { bypass: true });
  await page.call('Page.addScriptToEvaluateOnNewDocument', {
    source:
      '(' +
      (() => {
        const metrics = { lcp: null, cls: 0, tasks: [] };
        window.thibMetrics = metrics;
        for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask']) {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (type === 'largest-contentful-paint') metrics.lcp = entry.startTime;
              if (type === 'layout-shift' && !entry.hadRecentInput) metrics.cls += entry.value;
              if (type === 'longtask') metrics.tasks.push([entry.startTime, entry.duration]);
            }
          }).observe({ type, buffered: true });
        }
      }).toString() +
      ')()',
  });
  for (const path of ['/', '/questions']) {
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.open(path, path === '/' ? 'Ôn lý thuyết lái xe hạng B' : 'Ngân hàng câu hỏi');
      await new Promise((resolve) => setTimeout(resolve, 1200));
      runs.push({
        path,
        ...(await page.evaluate(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          const entries = [nav, ...performance.getEntriesByType('resource')];
          const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
          const { lcp, cls, tasks } = window.thibMetrics;
          return {
            requestCount: entries.length,
            transferred: entries.reduce((total, entry) => total + entry.transferSize, 0),
            fcp,
            lcp,
            cls,
            blockingMsAfterFcp:
              fcp === null
                ? null
                : tasks
                    .filter(([start]) => start >= fcp)
                    .reduce((sum, [, duration]) => sum + Math.max(0, duration - 50), 0),
          };
        })),
      });
    }
  }
  const tag = process.env.THIB_MEASUREMENT ?? 'after';
  if (!/^(before|after)$/.test(tag)) throw new Error('Tên phép đo không hợp lệ.');
  const directory = new URL('../../reports/phase8/performance/', import.meta.url);
  await mkdir(directory, { recursive: true });
  const report = {
    product,
    origin,
    environment: '1440x900, cold HTTP cache, SW bypass, no throttling, local preview',
    sizes,
    runs,
  };
  await writeFile(new URL(tag + '.json', directory), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
} finally {
  await closeBrowser();
}
