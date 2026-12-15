/* global document, Image */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { closeBrowser, createPage } from './chrome-cdp.mjs';

const publicDir = new URL('../public/', import.meta.url);
const output = new URL('icons/', publicDir);
await mkdir(output, { recursive: true });
const svg = await readFile(new URL('favicon.svg', publicDir));
const src = 'data:image/svg+xml;base64,' + svg.toString('base64');
try {
  const page = await createPage();
  for (const [name, size, fullBleed] of [
    ['thib-192.png', 192, false],
    ['thib-512.png', 512, false],
    ['thib-maskable.png', 512, true],
    ['thib-apple.png', 180, true],
  ]) {
    const encoded = await page.evaluate(
      async (src, size, fullBleed) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const context = canvas.getContext('2d');
        if (fullBleed) {
          context.fillStyle = '#2153cc';
          context.fillRect(0, 0, size, size);
        }
        context.drawImage(image, 0, 0, size, size);
        return canvas.toDataURL('image/png').split(',')[1];
      },
      src,
      size,
      fullBleed,
    );
    await writeFile(new URL(name, output), Buffer.from(encoded, 'base64'));
  }
} finally {
  await closeBrowser();
}
