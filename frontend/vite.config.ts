import { fileURLToPath } from 'node:url';
import { existsSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { compile } from 'tailwindcss';
import { defineConfig } from 'vitest/config';
import deployment from './vercel.json' with { type: 'json' };

export default defineConfig({
  preview: {
    headers: Object.fromEntries(
      deployment.headers[0].headers.map(({ key, value }) => [key, value]),
    ),
  },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    {
      name: 'thib-tailwind',
      enforce: 'pre',
      async transform(code, id) {
        if (!id.endsWith('/utilities.tw.css')) return;
        const compiler = await compile(code);
        return compiler.build([]);
      },
    },
    {
      name: 'thib-preview-static-errors',
      configurePreviewServer(server) {
        const root = resolve(server.config.root, server.config.build.outDir);
        const base = server.config.base;
        server.middlewares.use((request, response, next) => {
          const pathname = new URL(request.url ?? '/', 'http://preview.test').pathname;
          if (!pathname.startsWith(base)) return next();
          let relative: string;
          try {
            relative = decodeURIComponent(pathname.slice(base.length));
          } catch {
            response.statusCode = 400;
            response.end();
            return;
          }
          if (!/^(assets|data|icons)(\/|$)/.test(relative) && !/\.[^/]+$/.test(relative))
            return next();
          const file = resolve(root, relative);
          if (file.startsWith(root + sep) && existsSync(file) && statSync(file).isFile())
            return next();
          response.statusCode = 404;
          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.end('Không tìm thấy tài nguyên.');
        });
      },
    },
  ],
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
});
