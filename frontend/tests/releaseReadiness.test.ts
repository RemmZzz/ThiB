import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const routeSamples = [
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

const readJson = (relative: string) =>
  JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));

const matchVercelSource = (source: string, path: string) =>
  new RegExp(
    '^' + source.replace(/:[a-z]+(?=\()/gi, '').replace(/\/:[a-z]+/gi, '/[^/]+') + '/?$',
  ).test(path);

describe('sẵn sàng phát hành đa nền tảng và cấu hình Vercel', () => {
  it('lockfile khóa đủ native optional dependencies cho Linux x64/arm64 glibc và Windows x64', () => {
    const lock = readJson('../package-lock.json') as {
      lockfileVersion: number;
      packages: Record<
        string,
        { version?: string; resolved?: string; integrity?: string; optional?: boolean }
      >;
    };
    expect(lock.lockfileVersion).toBe(3);

    const requiredNative = [
      'node_modules/@rolldown/binding-linux-x64-gnu',
      'node_modules/@rolldown/binding-linux-arm64-gnu',
      'node_modules/@rolldown/binding-win32-x64-msvc',
      'node_modules/lightningcss-linux-x64-gnu',
      'node_modules/lightningcss-linux-arm64-gnu',
      'node_modules/vite/node_modules/lightningcss-win32-x64-msvc',
    ];
    for (const key of requiredNative) {
      const entry = lock.packages[key];
      expect(entry, `Thiếu ${key} trong package-lock.json`).toBeDefined();
      expect(entry.resolved).toMatch(/^https:\/\/registry\.npmjs\.org\//);
      expect(entry.integrity).toMatch(/^sha(256|384|512)-[A-Za-z0-9+/]+=*$/);
    }

    for (const [key, entry] of Object.entries(lock.packages)) {
      expect(key).not.toMatch(/\\|^[A-Za-z]:/);
      if (entry.resolved) {
        const parsed = new URL(entry.resolved);
        expect(parsed.origin).toBe('https://registry.npmjs.org');
        expect(parsed.username).toBe('');
        expect(parsed.password).toBe('');
      }
    }
  });

  it('vercel.json rewrite đúng 14 route SPA và không nuốt tài nguyên tĩnh thiếu', () => {
    const config = readJson('../vercel.json') as {
      framework: string;
      buildCommand: string;
      outputDirectory: string;
      rewrites: Array<{ source: string; destination: string }>;
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };

    expect(config.framework).toBe('vite');
    expect(config.buildCommand).toBe('npm run build');
    expect(config.outputDirectory).toBe('dist');

    for (const route of routeSamples) {
      if (route === '/') continue;
      const matched = config.rewrites.some((rule) => matchVercelSource(rule.source, route));
      expect(matched, `Route ${route} chưa có rewrite trong vercel.json`).toBe(true);
    }

    const staticPaths = [
      '/assets/missing.js',
      '/assets/missing.css',
      '/data/missing.json',
      '/assets/questions/missing.jpg',
      '/service-worker.js',
      '/manifest.webmanifest',
      '/offline-manifest.json',
      '/icons/missing.png',
      '/favicon.svg',
    ];
    for (const assetPath of staticPaths) {
      const matched = config.rewrites.some((rule) => matchVercelSource(rule.source, assetPath));
      expect(matched, `Tài nguyên tĩnh ${assetPath} không được rewrite về index.html`).toBe(false);
    }
  });

  it('vercel.json cấu hình cache-control và security headers đúng chuẩn', () => {
    const config = readJson('../vercel.json') as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const headersFor = (path: string) => {
      const result: Record<string, string> = {};
      for (const rule of config.headers) {
        if (matchVercelSource(rule.source, path)) {
          for (const { key, value } of rule.headers) result[key.toLowerCase()] = value;
        }
      }
      return result;
    };

    const htmlHeaders = headersFor('/index.html');
    expect(htmlHeaders['cache-control']).toContain('no-cache');
    expect(htmlHeaders['x-content-type-options']).toBe('nosniff');
    expect(htmlHeaders['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(htmlHeaders['permissions-policy']).toContain('camera=()');
    expect(htmlHeaders['content-security-policy']).toContain("default-src 'self'");
    expect(htmlHeaders['content-security-policy']).toContain("script-src 'self'");
    expect(htmlHeaders['content-security-policy']).toContain("worker-src 'self'");
    expect(htmlHeaders['content-security-policy']).toContain("manifest-src 'self'");
    expect(htmlHeaders['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(htmlHeaders['content-security-policy']).toContain("object-src 'none'");

    expect(headersFor('/service-worker.js')['cache-control']).toContain('no-cache');
    expect(headersFor('/manifest.webmanifest')['cache-control']).toContain('no-cache');
    expect(headersFor('/data/questions.json')['cache-control']).toContain('no-cache');
    expect(headersFor('/data/questions.json')['cache-control']).not.toContain('immutable');
    expect(headersFor('/assets/questions/q362-1.png')['cache-control']).not.toContain('immutable');
    expect(headersFor('/assets/index-DZv-KQdE.js')['cache-control']).toContain('immutable');
    expect(headersFor('/assets/index-BQr0mGTb.css')['cache-control']).toContain('immutable');
  });
});
