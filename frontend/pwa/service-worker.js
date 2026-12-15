/* global self, caches */
const manifest = /* @thib-manifest */ null;
const scope = new URL(self.registration.scope);
const prefix = 'thib-pwa:' + encodeURIComponent(scope.pathname) + ':';
const shellName = prefix + 'shell:' + manifest.schema + ':' + manifest.build;
const bankName = prefix + 'bank:' + manifest.schema + ':' + manifest.bankCacheVersion;
const resources = new Map(
  [
    [manifest.shell, shellName],
    [manifest.data, bankName],
  ].flatMap(([entries, cache]) =>
    entries.map((entry) => [new URL(entry.path, scope).href, { ...entry, cache }]),
  ),
);
const index = resources.get(new URL('index.html', scope).href);
const count = manifest.shell.length + manifest.data.length;
const bytes = [...resources.values()].reduce((sum, asset) => sum + asset.bytes, 0);
let download;

const assetUrl = (asset) => new URL(asset.path, scope).href;

async function matches(response, asset) {
  if (
    !response?.ok ||
    response.type === 'opaque' ||
    !response.headers.get('content-type')?.toLowerCase().includes(asset.mime)
  )
    return false;
  const body = await response.clone().arrayBuffer();
  if (body.byteLength !== asset.bytes) return false;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', body));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('') === asset.sha256;
}

async function fetchAsset(asset) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(assetUrl(asset), {
      cache: 'reload',
      redirect: 'error',
      credentials: 'same-origin',
      signal: controller.signal,
    });
    if (!(await matches(response, asset))) throw new Error('Tài nguyên không khớp phiên bản.');
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function inspect() {
  let shell = 0;
  let data = 0;
  for (const batch of [
    [manifest.shell, shellName],
    [manifest.data, bankName],
  ]) {
    const [entries, cache] = batch;
    const hits = await Promise.all(
      entries.map(async (entry) => {
        const response = await caches.match(assetUrl(entry), { cacheName: cache });
        return matches(response, entry);
      }),
    );
    if (cache === shellName) shell = hits.filter(Boolean).length;
    else data = hits.filter(Boolean).length;
  }
  return {
    type: 'status',
    build: manifest.build,
    bankVersion: manifest.bankVersion,
    cached: shell + data,
    shell,
    shellTotal: manifest.shell.length,
    data,
    dataTotal: manifest.data.length,
    total: count,
    bytes,
    downloading: Boolean(download),
    ready: shell + data === count,
  };
}

async function fill(entries, cacheName, onResource = () => {}) {
  const cache = await caches.open(cacheName);
  for (let start = 0; start < entries.length; start += 6) {
    const attempts = await Promise.allSettled(
      entries.slice(start, start + 6).map(async (asset) => {
        const url = assetUrl(asset);
        if (!(await matches(await cache.match(url), asset))) {
          await cache.put(url, await fetchAsset(asset));
        }
        onResource();
      }),
    );
    const failed = attempts.find((attempt) => attempt.status === 'rejected');
    if (failed) throw failed.reason;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    fill(manifest.shell, shellName).catch(async (error) => {
      await caches.delete(shellName);
      throw error;
    }),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) =>
              (name.startsWith(prefix + 'shell:') && name !== shellName) ||
              (name.startsWith(prefix + 'bank:') && name !== bankName),
          )
          .map((name) => caches.delete(name)),
      );
    })(),
  );
});

function inScope(url) {
  return url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
}

function isApplicationPath(path) {
  return (
    !path.split('/').some((part) => part.includes('.')) &&
    !/^(assets|data|icons|api)(\/|$)/.test(path)
  );
}

async function serve(asset, navigation = false) {
  try {
    try {
      const cached = await caches.match(assetUrl(asset), { cacheName: asset.cache });
      if (await matches(cached, asset)) return cached;
    } catch {
      // A cache read failure can still recover from the verified network response.
    }
    const response = await fetchAsset(asset);
    if (asset.cache === shellName) {
      try {
        const cache = await caches.open(shellName);
        await cache.put(assetUrl(asset), response.clone());
      } catch {
        // The verified network response remains usable if cache quota is exhausted.
      }
    }
    return response;
  } catch {
    if (navigation) {
      return new Response(
        '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ThiB ngoại tuyến</title><main><h1>ThiB chưa mở được</h1><p>Tệp ứng dụng chưa có trong cache. Kết nối mạng rồi thử mở lại ThiB.</p><a href="">Thử lại</a></main></html>',
        {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        },
      );
    }
    return new Response('Tài nguyên chưa có trong bản ngoại tuyến này.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !inScope(url) || request.headers.has('Range')) return;
  if (request.mode === 'navigate' && isApplicationPath(url.pathname.slice(scope.pathname.length))) {
    event.respondWith(serve(index, true));
    return;
  }
  const asset = resources.get(url.href);
  if (asset) event.respondWith(serve(asset));
});

async function handleMessage(event, port) {
  const send = (message) => port.postMessage(message);
  switch (event.data?.type) {
    case 'STATUS':
      send(await inspect());
      break;
    case 'DOWNLOAD': {
      if (download) {
        await download;
        send(await inspect());
        return;
      }
      let completed = 0;
      const progress = () => send({ type: 'progress', cached: ++completed, total: count });
      download = (async () => {
        await fill(manifest.shell, shellName, progress);
        await fill(manifest.data, bankName, progress);
      })();
      try {
        await download;
      } finally {
        download = undefined;
      }
      send(await inspect());
      break;
    }
    case 'REMOVE':
      if (download) throw new Error('Hãy đợi lượt tải hoàn tất.');
      await caches.delete(bankName);
      send(await inspect());
      break;
    case 'ACTIVATE': {
      const status = await inspect();
      if (status.shell !== status.shellTotal) throw new Error('Bản cập nhật thiếu tệp ứng dụng.');
      const windows = (
        await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      ).filter((client) => inScope(new URL(client.url)));
      if (windows.length !== 1 || windows[0].id !== event.source.id) {
        send({ type: 'deferred' });
        return;
      }
      await self.skipWaiting();
      send({ type: 'activated' });
      break;
    }
  }
}

self.addEventListener('message', (event) => {
  const port = event.ports[0];
  if (!port || !event.source?.url || !inScope(new URL(event.source.url))) return;
  event.waitUntil(
    handleMessage(event, port).catch((error) => {
      const quota = error?.name === 'QuotaExceededError';
      port.postMessage({
        type: 'error',
        message: quota
          ? 'Trình duyệt hết dung lượng cho gói ngoại tuyến. Hãy giải phóng dung lượng rồi thử lại.'
          : 'Không hoàn thành thao tác ngoại tuyến. Kiểm tra kết nối rồi thử lại.',
      });
    }),
  );
});
