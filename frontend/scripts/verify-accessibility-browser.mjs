/* global document, getComputedStyle, window */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { closeBrowser, createPage, errors, send } from './chrome-cdp.mjs';

try {
  const { product } = await send('Browser.getVersion');
  const page = await createPage();
  await page.width(390);
  await page.open('/settings', 'Cài đặt');
  await page.key('Tab', 'Tab', 9);
  const skip = await page.evaluate(() => document.activeElement?.textContent);
  assert.match(skip, /nội dung/i);
  await page.key('Enter', 'Enter', 13);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'main');

  const results = [];
  for (const theme of ['light', 'dark']) {
    await page.setSelect('Giao diện', theme);
    await page.wait((theme) => document.documentElement.dataset.theme === theme, theme);
    const contrast = await page.evaluate(() => {
      const luminance = (value) => {
        const [r, g, b] = value
          .match(/[\d.]+/g)
          .slice(0, 3)
          .map((term) => Number(term) / 255)
          .map((channel) =>
            channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
          );
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const card = document.querySelector('main .card');
      const fg = luminance(getComputedStyle(card.querySelector('h2')).color);
      const bg = luminance(getComputedStyle(card).backgroundColor);
      const primary = document.querySelector('main .button.primary');
      const primaryFg = luminance(getComputedStyle(primary).color);
      const primaryBg = luminance(getComputedStyle(primary).backgroundColor);
      const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return { heading: ratio(fg, bg), primary: ratio(primaryFg, primaryBg) };
    });
    assert(contrast.heading >= 4.5 && contrast.primary >= 4.5);
    const { nodes } = await page.call('Accessibility.getFullAXTree');
    const roles = nodes.filter((node) => !node.ignored);
    assert(roles.some((node) => node.role?.value === 'main'));
    assert(
      roles.some((node) => node.role?.value === 'combobox' && node.name?.value === 'Giao diện'),
    );
    assert(
      roles.some(
        (node) => node.role?.value === 'checkbox' && node.name?.value.includes('phím tắt'),
      ),
    );
    results.push({ theme, ...contrast });
  }

  await page.evaluate(() =>
    [...document.querySelectorAll('main button')]
      .find((button) => button.textContent === 'Xóa toàn bộ dữ liệu học tập')
      .focus(),
  );
  await page.click('Xóa toàn bộ dữ liệu học tập');
  await page.wait(() => document.querySelector('dialog[open]'));
  const ax = await page.call('Accessibility.getFullAXTree');
  assert(
    ax.nodes.some(
      (node) =>
        !node.ignored &&
        node.role?.value === 'dialog' &&
        node.name?.value.includes('Xóa toàn bộ dữ liệu học tập'),
    ),
  );
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Hủy');
  await page.key('Tab', 'Tab', 9);
  assert(
    await page.evaluate(() => document.querySelector('dialog').contains(document.activeElement)),
  );
  await page.key('Escape', 'Escape', 27);
  await page.wait(() => !document.querySelector('dialog[open]'));
  await page.wait(() => document.activeElement?.textContent === 'Xóa toàn bộ dữ liệu học tập');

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
  const standaloneEmulation = await page
    .call('Emulation.setEmulatedMedia', {
      features: [{ name: 'display-mode', value: 'standalone' }],
    })
    .then(() => page.evaluate(() => window.matchMedia('(display-mode: standalone)').matches))
    .catch(() => false);

  await page.open('/exam/random?default=1', 'Thi ngẫu nhiên');
  await page.click('Bắt đầu làm bài');
  await page.heading('Đề luyện tập');
  const exam = await page.call('Accessibility.getFullAXTree');
  assert(
    exam.nodes.some((node) => !node.ignored && node.role?.value === 'radio' && node.name?.value),
  );
  assert(
    exam.nodes.some(
      (node) => node.role?.value === 'timer' && node.name?.value === 'Thời gian còn lại',
    ),
  );
  assert.equal(
    await page.evaluate(() => document.querySelector('[role=timer]')?.getAttribute('aria-live')),
    'off',
  );
  await page.key('1', 'Digit1', 49);
  await page.wait(() => document.querySelector('main input[type=radio]:checked'));
  const targets = await page.evaluate(() => {
    const radio = document.querySelector('main .option').getBoundingClientRect();
    const submit = document
      .querySelector('.exam-shell .topbar .button.primary')
      .getBoundingClientRect();
    return { radio: [radio.width, radio.height], submit: [submit.width, submit.height] };
  });
  assert(Object.values(targets).every(([width, height]) => width >= 44 && height >= 44));
  assert.deepEqual(errors, []);

  const evidence = {
    product,
    results,
    targets,
    skip,
    keyboard: true,
    dialogFocus: true,
    timerLive: 'off',
    standaloneEmulation,
  };
  const output = new URL('../../reports/phase8/accessibility/', import.meta.url);
  await mkdir(output, { recursive: true });
  await writeFile(new URL('chromium-ax.json', output), JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} finally {
  await closeBrowser();
}
