import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const publicDir = resolve(root, 'frontend/public');
const names = ['questions.json', 'categories.json', 'critical_questions.json'];
const originals = await Promise.all(names.map((name) => readFile(resolve(root, 'data', name))));
const [questions, categories, critical] = originals.map((bytes) =>
  JSON.parse(bytes.toString('utf8')),
);
const extraction = JSON.parse(
  await readFile(resolve(root, 'reports/extraction_report.json'), 'utf8'),
);
const evidence = new Map(extraction.imageEvidence.map((item) => [item.path, item]));
const imagePaths = questions.flatMap((question) =>
  question.images.map((path, index) => {
    const name = /^assets\/questions\/(q\d{3}-\d+\.(?:jpg|png))$/.exec(path)?.[1];
    const item = evidence.get(path);
    const prefix = `q${String(question.id).padStart(3, '0')}-${index + 1}.`;
    if (
      !name?.startsWith(prefix) ||
      item?.id !== question.id ||
      !question.sourcePages.includes(item.page)
    ) {
      throw new Error(`Liên kết ảnh không hợp lệ: ${path}`);
    }
    return path;
  }),
);
if (
  questions.length !== 600 ||
  questions.some((q, i) => q.id !== i + 1) ||
  categories.length !== 6 ||
  critical.count !== 60 ||
  JSON.stringify(questions.filter((q) => q.isCritical).map((q) => q.id)) !==
    JSON.stringify(critical.questionIds) ||
  new Set(imagePaths).size !== 319 ||
  imagePaths.length !== 319 ||
  evidence.size !== 319
) {
  throw new Error('Số lượng hoặc ID trong ngân hàng nguồn không hợp lệ.');
}

const manifest = createHash('sha256');
for (const bytes of originals) manifest.update(bytes);
const labels = {};
const dimensions = {};
for (const path of imagePaths) {
  const item = evidence.get(path);
  const bytes = await readFile(resolve(root, path));
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (item.sha256 !== digest) throw new Error(`Ảnh nguồn khác báo cáo: ${path}`);
  manifest.update(path).update(digest);
  if (item.sourceLabel) labels[path] = item.sourceLabel;
  dimensions[path] = { width: item.pixelWidth, height: item.pixelHeight };
}
const sourceNames = await readdir(resolve(root, 'assets/questions'));
if (
  sourceNames.length !== imagePaths.length ||
  sourceNames.some((name) => !evidence.has('assets/questions/' + name))
) {
  throw new Error('Thư mục ảnh nguồn không khớp với dữ liệu.');
}

await mkdir(resolve(publicDir, 'data'), { recursive: true });
for (const [i, name] of names.entries())
  await writeFile(resolve(publicDir, 'data', name), originals[i]);
await Promise.all(
  imagePaths.map(async (path) => {
    const destination = resolve(publicDir, path);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(resolve(root, path), destination);
  }),
);
const syncedNames = await readdir(resolve(publicDir, 'assets/questions'));
if (syncedNames.length !== imagePaths.length) throw new Error('Thư mục ảnh sinh ra chứa tệp thừa.');

const bankVersion = `2025:${manifest.digest('hex')}`;
await writeFile(
  resolve(publicDir, 'data/bank-metadata.json'),
  JSON.stringify({ bankVersion, labels, dimensions }) + '\n',
);
const synced = await Promise.all(names.map((name) => readFile(resolve(publicDir, 'data', name))));
if (synced.some((bytes, i) => !bytes.equals(originals[i])))
  throw new Error('JSON sau đồng bộ khác nguồn.');
console.log('600 câu · 60 điểm liệt · 319 ảnh · 6 chương');
