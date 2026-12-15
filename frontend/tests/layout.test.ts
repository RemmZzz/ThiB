import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = readFileSync(new URL('../src/styles/main.css', import.meta.url), 'utf8');
const widths = [320, 375, 390, 768, 1024, 1440, 1920];

it('includes the responsive shell and safe-area rules for the requested widths', () => {
  const rules = [...css.matchAll(/@media \(max-width: (\d+)px\) \{([\s\S]*?)\n\}/g)];
  const properties = (width: number) =>
    rules
      .filter((rule) => Number(rule[1]) >= width)
      .map((rule) => rule[2])
      .join('\n');
  expect(
    widths.map((width) => ({
      width,
      bottomNavigation: /\.bottom-nav\s*\{\s*position:\s*fixed/.test(properties(width)),
      compactSidebar: /--sidebar: 76px/.test(properties(width)),
      examNavigatorPanelHidden: /\.exam-aside\s*\{\s*display:\s*none/.test(properties(width)),
    })),
  ).toEqual([
    { width: 320, bottomNavigation: true, compactSidebar: true, examNavigatorPanelHidden: true },
    { width: 375, bottomNavigation: true, compactSidebar: true, examNavigatorPanelHidden: true },
    { width: 390, bottomNavigation: true, compactSidebar: true, examNavigatorPanelHidden: true },
    { width: 768, bottomNavigation: false, compactSidebar: true, examNavigatorPanelHidden: true },
    { width: 1024, bottomNavigation: false, compactSidebar: true, examNavigatorPanelHidden: false },
    {
      width: 1440,
      bottomNavigation: false,
      compactSidebar: false,
      examNavigatorPanelHidden: false,
    },
    {
      width: 1920,
      bottomNavigation: false,
      compactSidebar: false,
      examNavigatorPanelHidden: false,
    },
  ]);
  expect(css).toContain('env(safe-area-inset-bottom)');
  expect(/:root\[data-theme=['"]?dark['"]?\]/.test(css)).toBe(true);
  expect(css).toContain('(prefers-reduced-motion: reduce)');
});
