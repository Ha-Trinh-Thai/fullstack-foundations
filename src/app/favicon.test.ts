import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const root = join(__dirname, '..', '..');

test('index.html links the staircase favicon with a relative path', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  expect(html).toContain('<link rel="icon" type="image/svg+xml" href="./favicon.svg" />');
});

test('the favicon is an SVG in the four track colours with a dark-tab outline', () => {
  const file = join(root, 'public', 'favicon.svg');
  expect(existsSync(file)).toBe(true);
  const svg = readFileSync(file, 'utf8');
  for (const colour of ['#5a9a4f', '#d0683a', '#3f8f6b', '#7a5cb0']) expect(svg).toContain(colour);
  expect(svg).toContain('prefers-color-scheme: dark');
});
