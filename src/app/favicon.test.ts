import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const root = join(__dirname, '..', '..');

test('index.html links the staircase favicon with a relative path', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  expect(html).toContain('<link rel="icon" type="image/svg+xml" href="./favicon.svg" />');
});

test('the favicon is an orange open book', () => {
  const file = join(root, 'public', 'favicon.svg');
  expect(existsSync(file)).toBe(true);
  const svg = readFileSync(file, 'utf8');
  expect(svg).toContain('#d0683a');
  expect(svg).toContain('M12 5v16');
  for (const track of ['#5a9a4f', '#3f8f6b', '#7a5cb0']) expect(svg).not.toContain(track);
});
