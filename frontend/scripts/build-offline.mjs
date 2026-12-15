import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(frontend, process.argv[2] ?? 'dist');
const read = (path) => readFile(resolve(output, path));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const imagePaths = JSON.parse(await read('data/questions.json')).flatMap(({ images }) => images);
if (
  imagePaths.length !== 319 ||
  new Set(imagePaths).size !== 319 ||
  imagePaths.some((path) => !/^assets\/questions\/q\d{3}-[1-9]\d*\.(?:jpg|png)$/.test(path))
)
  throw new Error('Danh sách 319 ảnh của build không hợp lệ.');
const files = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter((file) => file.isFile())
  .map((file) =>
    (file.parentPath.slice(output.length) + '/' + file.name).replaceAll('\\', '/').slice(1),
  );
const shellPaths = files.filter(
  (file) =>
    file.startsWith('assets/') &&
    !file.startsWith('assets/questions/') &&
    /\.(?:js|css|woff2?|svg|png|jpg|webp)$/.test(file),
);
shellPaths.push(
  'index.html',
  'favicon.svg',
  'theme-init.js',
  'manifest.webmanifest',
  'icons/thib-192.png',
  'icons/thib-512.png',
  'icons/thib-maskable.png',
  'icons/thib-apple.png',
);
const dataPaths = [
  'data/questions.json',
  'data/categories.json',
  'data/critical_questions.json',
  'data/bank-metadata.json',
  ...imagePaths,
];
const mime = {
  html: 'text/html',
  js: 'javascript',
  css: 'text/css',
  woff: 'font/woff',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  json: 'application/json',
  webmanifest: 'json',
  webp: 'image/webp',
};
function describe(paths) {
  return Promise.all(
    [...paths].sort().map(async (path) => {
      const bytes = await read(path);
      return { path, bytes: bytes.length, sha256: hash(bytes), mime: mime[path.split('.').pop()] };
    }),
  );
}
const [shell, data] = await Promise.all([describe(shellPaths), describe(dataPaths)]);
const { bankVersion } = JSON.parse(await read('data/bank-metadata.json'));
const { version: appVersion } = JSON.parse(await readFile(resolve(frontend, 'package.json')));
const template = await readFile(resolve(frontend, 'pwa/service-worker.js'), 'utf8');
const manifest = {
  schema: 1,
  appVersion,
  bankVersion,
  bankCacheVersion: hash(JSON.stringify(data)).slice(0, 20),
  build: hash(
    JSON.stringify({
      appVersion,
      shell,
      data,
      template,
      label: process.env.THIB_BUILD_LABEL ?? '',
    }),
  ).slice(0, 20),
  shell,
  data,
};
await writeFile(
  resolve(output, 'service-worker.js'),
  template.replace('/* @thib-manifest */ null', () => JSON.stringify(manifest)),
);
await writeFile(resolve(output, 'offline-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(
  'PWA ' +
    manifest.build +
    ' · ' +
    shell.length +
    ' tệp ứng dụng · ' +
    data.length +
    ' tệp ngân hàng và ảnh',
);
