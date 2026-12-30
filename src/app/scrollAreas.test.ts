import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const src = join(__dirname, '..');

/** Bodies of the rules for exactly `selector`, inside or outside a media query. */
const rules = (file: string, selector: string) =>
  [...readFileSync(join(src, file), 'utf8').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, sel]) => sel.replace(/\/\*[\s\S]*?\*\//g, '').trim() === selector)
    .map(([, , body]) => body);

// jsdom has no layout, so this reads the CSS: a scroll area that is not positioned lets absolutely
// positioned children (hidden labels) escape it and makes the whole page scroll past 100vh.
describe('scroll areas contain their absolutely positioned children', () => {
  it.each([
    ['app/Layout.module.css', '.sidebar'],
    ['app/Layout.module.css', '.main'],
    ['lesson/LessonPage.module.css', '.lesson'],
    ['lesson/LessonPage.module.css', '.side'],
  ])('%s %s', (file, selector) => {
    const scrolling = rules(file, selector).filter((body) => /overflow-y:\s*auto/.test(body));
    expect(scrolling).toHaveLength(1);
    expect(scrolling[0]).toMatch(/position:\s*relative/);
  });
});
