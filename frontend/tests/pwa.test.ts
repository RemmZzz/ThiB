import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { hasActiveLearning } from '@/features/pwa/pwaClient';
import { emptyLearning } from '@/services/learningStorage';
import { startPractice } from '@/engines/practiceEngine';
import { startExam } from '@/engines/examEngine';
import { bank } from './practiceFixture';

const scope = 'https://app.example/study/';
const template = readFileSync(new URL('../pwa/service-worker.js', import.meta.url), 'utf8');
const files = new Map([
  ['index.html', ['<title>ThiB</title>', 'text/html']],
  ['assets/main-version.js', ['export const ready = true;', 'text/javascript']],
  ['data/questions.json', ['{"bank":2025}', 'application/json']],
  ['assets/questions/q036-1.jpg', ['synthetic-response', 'image/jpeg']],
]);
function describeAsset(path: string) {
  const [body, mime] = files.get(path)!;
  return {
    path,
    mime,
    bytes: Buffer.byteLength(body),
    sha256: createHash('sha256').update(body).digest('hex'),
  };
}
const manifest = {
  schema: 1,
  build: 'current',
  bankVersion: '2025:test',
  bankCacheVersion: 'data-current',
  shell: ['index.html', 'assets/main-version.js'].map(describeAsset),
  data: ['data/questions.json', 'assets/questions/q036-1.jpg'].map(describeAsset),
};
const shell = 'thib-pwa:%2Fstudy%2F:shell:1:current';
const data = 'thib-pwa:%2Fstudy%2F:bank:1:data-current';

interface WorkerEvent {
  waitUntil?: (promise: Promise<unknown>) => void;
  respondWith?: (promise: Promise<Response>) => void;
  request?: { url: string; method: string; mode: string; headers: Headers };
  ports?: [{ postMessage: (value: Record<string, unknown>) => void }];
  source?: { url: string; id: string };
  data?: { type: string };
}

function harness() {
  const stores = new Map<string, Map<string, Response>>();
  const callbacks = new Map<string, (event: WorkerEvent) => void>();
  const requests = vi.fn(async (url: string) => {
    const file = files.get(url.slice(scope.length));
    return file
      ? new Response(file[0], { headers: { 'content-type': file[1] } })
      : new Response('missing', { status: 404 });
  });
  const skipWaiting = vi.fn(async () => {});
  const clients = [{ id: 'test', url: scope + 'settings' }];
  let quota = false;
  const caches = {
    async open(name: string) {
      const mapped = stores.get(name) ?? new Map<string, Response>();
      stores.set(name, mapped);
      return {
        match: async (url: string) => mapped.get(url)?.clone(),
        put: async (url: string, response: Response) => {
          if (quota) throw new DOMException('full', 'QuotaExceededError');
          mapped.set(url, response);
        },
      };
    },
    match: async (url: string, options: { cacheName: string }) =>
      stores.get(options.cacheName)?.get(url)?.clone(),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  };
  runInNewContext(template.replace('/* @thib-manifest */ null', JSON.stringify(manifest)), {
    self: {
      addEventListener: (name: string, callback: (ev: WorkerEvent) => void) =>
        callbacks.set(name, callback),
      registration: { scope },
      clients: { matchAll: async () => clients },
      skipWaiting,
    },
    caches,
    crypto: webcrypto,
    fetch: requests,
    Response,
    URL,
    AbortController,
    setTimeout,
    clearTimeout,
  });
  const signal = (event: 'install' | 'activate') =>
    new Promise<unknown>((resolve) => callbacks.get(event)!({ waitUntil: resolve }));
  const fetchAsset = (relative: string, mode = 'cors', method = 'GET') => {
    let response: Promise<Response> | undefined;
    callbacks.get('fetch')!({
      request: { url: new URL(relative, scope).href, method, mode, headers: new Headers() },
      respondWith: (request) => {
        response = request;
      },
    });
    return response;
  };
  const message = async (type: string) => {
    const messages: Record<string, unknown>[] = [];
    await new Promise<unknown>((resolve) =>
      callbacks.get('message')!({
        waitUntil: resolve,
        ports: [{ postMessage: (value) => messages.push(value) }],
        source: clients[0],
        data: { type },
      }),
    );
    return messages;
  };
  return {
    stores,
    requests,
    skipWaiting,
    clients,
    signal,
    fetchAsset,
    message,
    quota: (value: boolean) => {
      quota = value;
    },
  };
}

describe('gói ngoại tuyến', () => {
  it('hủy install khi shell sai MIME và giữ nguyên cache ngoài phiên bản', async () => {
    const sw = harness();
    sw.stores.set('other-shell', new Map());
    sw.requests.mockResolvedValueOnce(
      new Response('<title>ThiB</title>', {
        headers: { 'content-type': 'text/plain' },
      }),
    );
    await expect(sw.signal('install')).rejects.toThrow('không khớp phiên bản');
    expect([...sw.stores.keys()]).toEqual(['other-shell']);
  });
  it('cài shell, hoãn sẵn sàng cho đến khi đủ gói và dùng cache khi lặp tải', async () => {
    const sw = harness();
    await sw.signal('install');
    expect((await sw.message('STATUS')).at(-1)).toMatchObject({ ready: false, cached: 2, data: 0 });
    const messages = await sw.message('DOWNLOAD');
    expect(messages.filter((msg) => msg.type === 'progress').map((msg) => msg.cached)).toEqual([
      1, 2, 3, 4,
    ]);
    expect(messages.at(-1)).toMatchObject({ ready: true, cached: 4 });
    expect((await sw.message('DOWNLOAD')).at(-1)).toMatchObject({ ready: true });
    expect(sw.requests).toHaveBeenCalledTimes(4);
  });

  it('dùng đúng shell và byte đã biết, giữ ngoài phạm vi và tài nguyên lạ cho mạng xử lý', async () => {
    const sw = harness();
    await sw.signal('install');
    expect(await (await sw.fetchAsset('practice/2', 'navigate'))?.text()).toBe(
      '<title>ThiB</title>',
    );
    expect(await (await sw.fetchAsset('assets/main-version.js'))?.text()).toContain('export const');
    expect(sw.fetchAsset('assets/missing.js', 'navigate')).toBeUndefined();
    expect(sw.fetchAsset('data/missing.json', 'navigate')).toBeUndefined();
    expect(sw.fetchAsset('', 'navigate', 'POST')).toBeUndefined();
    expect(sw.fetchAsset('https://another.example/study/index.html')).toBeUndefined();
    expect(sw.fetchAsset('/study-other/index.html')).toBeUndefined();
  });

  it('từ chối byte sai dù MIME đúng, báo lỗi quota và có thể tải lại', async () => {
    const sw = harness();
    await sw.signal('install');
    sw.requests.mockResolvedValueOnce(
      new Response('{"bank":2000}', {
        headers: { 'content-type': 'application/json' },
      }),
    );
    expect((await sw.message('DOWNLOAD')).at(-1)).toMatchObject({ type: 'error' });
    expect((await sw.message('STATUS')).at(-1)).toMatchObject({ ready: false });
    sw.quota(true);
    expect((await sw.message('DOWNLOAD')).at(-1)).toMatchObject({
      type: 'error',
      message: expect.stringContaining('dung lượng'),
    });
    sw.quota(false);
    expect((await sw.message('DOWNLOAD')).at(-1)).toMatchObject({ ready: true });
    sw.stores.get(data)?.delete(scope + 'data/questions.json');
    expect((await sw.message('STATUS')).at(-1)).toMatchObject({ ready: false });
  });

  it('giữ cache bên ngoài, dọn shell cũ, đọc lại sau khi xóa dữ liệu và trì hoãn khi có hai tab', async () => {
    const sw = harness();
    await sw.signal('install');
    await sw.message('DOWNLOAD');
    sw.stores.set('thib-pwa:%2Fstudy%2F:shell:1:old', new Map());
    sw.stores.set('thib-pwa:%2Felsewhere%2F:shell:1:old', new Map());
    sw.stores.set('another-app', new Map());
    await sw.signal('activate');
    expect([...sw.stores.keys()]).toEqual([
      shell,
      data,
      'thib-pwa:%2Felsewhere%2F:shell:1:old',
      'another-app',
    ]);
    sw.clients.push({ id: 'peer', url: scope + 'exam/random' });
    expect((await sw.message('ACTIVATE')).at(-1)).toEqual({ type: 'deferred' });
    expect(sw.skipWaiting).not.toHaveBeenCalled();
    sw.clients.pop();
    expect((await sw.message('ACTIVATE')).at(-1)).toEqual({ type: 'activated' });
    expect(sw.skipWaiting).toHaveBeenCalledOnce();
    expect((await sw.message('REMOVE')).at(-1)).toMatchObject({ ready: false, shell: 2, data: 0 });
  });

  it('không cập nhật khi còn phiên ôn hoặc thi dở', () => {
    const empty = emptyLearning(bank.version).data;
    expect(hasActiveLearning(empty)).toBe(false);
    const practice = startPractice(
      empty,
      bank.questions,
      {
        scope: { kind: 'all' },
        order: 'sequential',
        limit: 2,
      },
      'practice',
      Date.now(),
      null,
    );
    const exam = startExam(
      empty,
      bank.questions,
      {
        mode: 'random',
        bankVersion: bank.version,
        criticalCount: 1,
        questionCount: 50,
        durationSeconds: 2100,
      },
      'exam',
      Date.now(),
    );
    expect(hasActiveLearning(practice)).toBe(true);
    expect(hasActiveLearning(exam)).toBe(true);
  });

  it('manifest có icon đúng kích thước và khai báo riêng maskable', () => {
    const root = new URL('../public/', import.meta.url);
    const definition = JSON.parse(readFileSync(new URL('manifest.webmanifest', root), 'utf8'));
    expect(definition).toMatchObject({
      id: './',
      scope: './',
      start_url: './',
      lang: 'vi',
      display: 'standalone',
    });
    for (const [path, size] of [
      ['thib-192.png', 192],
      ['thib-512.png', 512],
      ['thib-maskable.png', 512],
      ['thib-apple.png', 180],
    ] as const) {
      const bytes = readFileSync(new URL('icons/' + path, root));
      expect(bytes.readUInt32BE(16)).toBe(size);
      expect(bytes.readUInt32BE(20)).toBe(size);
    }
    expect(definition.icons).toContainEqual(expect.objectContaining({ purpose: 'maskable' }));
  });
});
