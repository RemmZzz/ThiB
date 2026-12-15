import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import http from 'node:http';
import tls from 'node:tls';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROD = (process.env.THIB_PROD_URL ?? 'https://thi-b.vercel.app').replace(/\/$/, '');
const rootDir = fileURLToPath(new URL('../../', import.meta.url));
const reportDir = resolve(rootDir, 'reports/phase9');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function getTlsInfo(hostname) {
  return new Promise((done, fail) => {
    const socket = tls.connect(443, hostname, { servername: hostname }, () => {
      const cert = socket.getPeerCertificate();
      const info = {
        authorized: socket.authorized,
        protocol: socket.getProtocol(),
        cipher: socket.getCipher()?.name ?? null,
        subject: cert.subject,
        issuer: cert.issuer,
        validFrom: cert.valid_from,
        validTo: cert.valid_to,
        subjectAltName: cert.subjectaltname,
      };
      socket.end();
      done(info);
    });
    socket.on('error', fail);
  });
}

function getHttpRedirect(hostname) {
  return new Promise((done, fail) => {
    const req = http.get(`http://${hostname}/`, (res) => {
      res.resume();
      done({ status: res.statusCode, location: res.headers.location ?? null });
    });
    req.on('error', fail);
  });
}

async function main() {
  await mkdir(resolve(reportDir, 'ci'), { recursive: true });
  await mkdir(resolve(reportDir, 'security'), { recursive: true });
  await mkdir(resolve(reportDir, 'integrity'), { recursive: true });

  // 1. GitHub Actions run status
  const runsRes = await fetch('https://api.github.com/repos/RemmZzz/ThiB/actions/runs?per_page=5', {
    headers: { 'User-Agent': 'ThiB-Phase9-Verifier' },
  });
  const runsJson = await runsRes.json();
  const latestRun = runsJson.workflow_runs?.[0];
  let ciSummary = null;
  if (latestRun) {
    const jobsRes = await fetch(latestRun.jobs_url, {
      headers: { 'User-Agent': 'ThiB-Phase9-Verifier' },
    });
    const jobsJson = await jobsRes.json();
    ciSummary = {
      id: latestRun.id,
      name: latestRun.name,
      headSha: latestRun.head_sha,
      headBranch: latestRun.head_branch,
      status: latestRun.status,
      conclusion: latestRun.conclusion,
      htmlUrl: latestRun.html_url,
      createdAt: latestRun.created_at,
      updatedAt: latestRun.updated_at,
      jobs: (jobsJson.jobs ?? []).map((job) => ({
        name: job.name,
        status: job.status,
        conclusion: job.conclusion,
        runnerName: job.runner_name,
        startedAt: job.started_at,
        completedAt: job.completed_at,
        steps: (job.steps ?? []).map((step) => ({
          name: step.name,
          status: step.status,
          conclusion: step.conclusion,
        })),
      })),
    };
    await writeFile(
      resolve(reportDir, 'ci/github-actions-run.json'),
      JSON.stringify(ciSummary, null, 2) + '\n',
      'utf8',
    );
  }

  // 2. TLS & HTTP redirect
  const host = new URL(PROD).hostname;
  const tlsInfo = await getTlsInfo(host);
  const httpRedirect = await getHttpRedirect(host);

  // 3. Offline manifest from Production
  const mfRes = await fetch(`${PROD}/offline-manifest.json`);
  assert.equal(mfRes.status, 200, 'offline-manifest.json must return 200');
  const manifest = await mfRes.json();

  // 4. Verify all 14 routes, invalid routes, and 6 missing static assets
  const routes14 = [
    '/',
    '/questions',
    '/practice',
    '/practice/5',
    '/exam/random',
    '/exam/official',
    '/exam/session/test',
    '/exam/result/test',
    '/critical-questions',
    '/wrong-questions',
    '/bookmarks',
    '/history',
    '/statistics',
    '/settings',
  ];
  const routeResults = [];
  for (const route of routes14) {
    const res = await fetch(`${PROD}${route}`, { redirect: 'manual' });
    const html = await res.text();
    routeResults.push({
      route,
      status: res.status,
      contentType: res.headers.get('content-type'),
      cacheControl: res.headers.get('cache-control'),
      contentEncoding: res.headers.get('content-encoding'),
      etag: res.headers.get('etag'),
      hasRootDiv: html.includes('id="root"'),
      hasCsp: Boolean(res.headers.get('content-security-policy')),
      hasHsts: Boolean(res.headers.get('strict-transport-security')),
      nosniff: res.headers.get('x-content-type-options'),
      referrerPolicy: res.headers.get('referrer-policy'),
      permissionsPolicy: res.headers.get('permissions-policy'),
    });
  }

  const invalidRoutes = ['/duong-dan-khong-ton-tai', '/practice/999', '/exam/result/khong-co'];
  const invalidRouteResults = [];
  for (const route of invalidRoutes) {
    const res = await fetch(`${PROD}${route}`, { redirect: 'manual' });
    const body = await res.text();
    invalidRouteResults.push({
      route,
      status: res.status,
      contentType: res.headers.get('content-type'),
      hasRootDiv: body.includes('id="root"'),
    });
  }

  const missingStatic = [
    '/assets/missing.js',
    '/assets/missing.css',
    '/data/missing.json',
    '/assets/questions/missing.jpg',
    '/icons/missing.png',
    '/manifest-missing.webmanifest',
  ];
  const missingStaticResults = [];
  for (const path of missingStatic) {
    const res = await fetch(`${PROD}${path}`, { redirect: 'manual' });
    const ct = res.headers.get('content-type') ?? '';
    missingStaticResults.push({
      path,
      status: res.status,
      contentType: ct,
      isHtmlFallback: ct.includes('text/html') && res.status === 200,
    });
  }

  // 5. Security & Cache headers for key static endpoints
  const mainJs = manifest.shell.find((e) => /^assets\/index-.*\.js$/.test(e.path));
  const mainCss = manifest.shell.find((e) => /^assets\/index-.*\.css$/.test(e.path));
  const keyEndpoints = [
    '/',
    '/index.html',
    '/service-worker.js',
    '/manifest.webmanifest',
    '/offline-manifest.json',
    '/theme-init.js',
    '/favicon.svg',
    '/robots.txt',
    '/data/questions.json',
    '/data/categories.json',
    '/data/critical_questions.json',
    '/data/bank-metadata.json',
    '/assets/questions/q362-1.png',
    `/${mainJs.path}`,
    `/${mainCss.path}`,
  ];
  const headerReport = [];
  for (const ep of keyEndpoints) {
    const res = await fetch(`${PROD}${ep}`);
    await res.arrayBuffer();
    headerReport.push({
      path: ep,
      status: res.status,
      contentType: res.headers.get('content-type'),
      cacheControl: res.headers.get('cache-control'),
      csp: res.headers.get('content-security-policy'),
      hsts: res.headers.get('strict-transport-security'),
      xContentTypeOptions: res.headers.get('x-content-type-options'),
      referrerPolicy: res.headers.get('referrer-policy'),
      permissionsPolicy: res.headers.get('permissions-policy'),
      etag: res.headers.get('etag'),
      xVercelCache: res.headers.get('x-vercel-cache'),
    });
  }

  // 6. Verify ALL shell + ALL 323 data assets (including all 319 images) on Production
  const allAssets = [...manifest.shell, ...manifest.data];
  let verifiedCount = 0;
  let sourceMatchedCount = 0;
  const failures = [];
  for (let i = 0; i < allAssets.length; i += 16) {
    const batch = allAssets.slice(i, i + 16);
    await Promise.all(
      batch.map(async (entry) => {
        const res = await fetch(`${PROD}/${entry.path}`);
        const buf = Buffer.from(await res.arrayBuffer());
        const actualHash = sha256(buf);
        const ct = (res.headers.get('content-type') ?? '').toLowerCase();
        const ok =
          res.status === 200 &&
          buf.length === entry.bytes &&
          actualHash === entry.sha256 &&
          ct.includes(entry.mime);
        if (!ok) {
          failures.push({
            path: entry.path,
            status: res.status,
            expectedBytes: entry.bytes,
            actualBytes: buf.length,
            hashMatch: actualHash === entry.sha256,
            ct,
            expectedMime: entry.mime,
          });
        } else {
          verifiedCount++;
        }
        if (
          entry.path.startsWith('assets/questions/') ||
          ['data/questions.json', 'data/categories.json', 'data/critical_questions.json'].includes(
            entry.path,
          )
        ) {
          const srcHash = sha256(await readFile(resolve(rootDir, entry.path)));
          if (srcHash === actualHash) sourceMatchedCount++;
          else failures.push({ path: entry.path, error: 'PROD_MISMATCH_SOURCE' });
        }
      }),
    );
  }

  const swRes = await fetch(`${PROD}/service-worker.js`);
  const swBuf = Buffer.from(await swRes.arrayBuffer());
  const swValid =
    swRes.status === 200 &&
    (swRes.headers.get('content-type') ?? '').includes('javascript') &&
    swBuf.toString('utf8').includes(manifest.build);

  await writeFile(
    resolve(reportDir, 'security/production-headers.json'),
    JSON.stringify(
      { checkedAt: new Date().toISOString(), prodUrl: PROD, tlsInfo, httpRedirect, headerReport },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  const summary = {
    checkedAt: new Date().toISOString(),
    prodUrl: PROD,
    build: manifest.build,
    appVersion: manifest.appVersion,
    bankVersion: manifest.bankVersion,
    bankCacheVersion: manifest.bankCacheVersion,
    shellCount: manifest.shell.length,
    dataCount: manifest.data.length,
    totalAssets: allAssets.length,
    verifiedProductionAssets: verifiedCount,
    sourceMatchedFiles: sourceMatchedCount,
    expectedSourceFiles: 322,
    serviceWorkerValid: swValid,
    serviceWorkerBytes: swBuf.length,
    routeResults,
    invalidRouteResults,
    missingStaticResults,
    failures,
  };
  await writeFile(
    resolve(reportDir, 'integrity/production-http-and-data.json'),
    JSON.stringify(summary, null, 2) + '\n',
    'utf8',
  );

  console.log(
    'CI:',
    ciSummary?.id,
    ciSummary?.conclusion,
    ciSummary?.jobs.map((j) => `${j.name}=${j.conclusion}`).join(' | '),
  );
  console.log(
    'TLS:',
    tlsInfo.authorized,
    tlsInfo.protocol,
    tlsInfo.cipher,
    tlsInfo.issuer?.O,
    'validTo=',
    tlsInfo.validTo,
  );
  console.log('HTTP_REDIRECT:', httpRedirect.status, httpRedirect.location);
  console.log(
    'PROD_BUILD:',
    manifest.build,
    'appVersion=',
    manifest.appVersion,
    'shell=',
    manifest.shell.length,
    'data=',
    manifest.data.length,
  );
  console.log(
    'ROUTES_14_OK:',
    routeResults.filter((r) => r.status === 200 && r.hasRootDiv && r.hasCsp && r.hasHsts).length +
      '/14',
  );
  console.log('INVALID_ROUTES:', JSON.stringify(invalidRouteResults));
  console.log(
    'MISSING_STATIC_404:',
    missingStaticResults.filter((s) => s.status === 404 && !s.isHtmlFallback).length +
      '/' +
      missingStaticResults.length,
  );
  console.log('HEADERS_SAMPLE:');
  for (const h of headerReport) {
    console.log(
      `  ${h.path} => ${h.status} | ${h.contentType} | CC: ${h.cacheControl} | HSTS: ${Boolean(h.hsts)}`,
    );
  }
  console.log('ALL_ASSETS_VERIFIED:', verifiedCount + '/' + allAssets.length);
  console.log('SOURCE_MATCHED:', sourceMatchedCount + '/322');
  console.log('SW_VALID:', swValid, 'FAILURES:', failures.length);
  if (failures.length) console.log('FAILURES:', JSON.stringify(failures.slice(0, 10)));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
