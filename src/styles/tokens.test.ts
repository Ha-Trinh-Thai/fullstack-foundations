import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(__dirname, 'tokens.css'), 'utf8');

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector + ' {');
  if (start < 0) throw new Error('missing ' + selector);
  const open = css.indexOf('{', start);
  let depth = 0;
  let end = open;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) {
      end = i;
      break;
    }
  }
  const body = css.slice(open + 1, end);
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const light = block(':root');
const dark = block(":root[data-theme='dark']");

// [token, light, dark]
const palette: [string, string, string][] = [
  ['--paper', '#f4ebe0', '#211e1a'],
  ['--paper-2', '#f7efe4', '#25211c'],
  ['--sheet', '#f9f2e8', '#28241f'],
  ['--card', '#f8f0e6', '#26231e'],
  ['--card-2', '#f6eee3', '#24201c'],
  ['--line', '#ddd3c5', '#342f28'],
  ['--line-soft', '#e6ddd0', '#29251f'],
  ['--line-strong', '#c6bbac', '#4f473d'],
  ['--edge', '#46413b', '#c6bfb7'],
  ['--ink', '#1d1b18', '#efe6d6'],
  ['--ink-2', '#34302b', '#ddd3c2'],
  ['--muted', '#6f6961', '#a3998b'],
  ['--muted-2', '#8b847a', '#8d7f6c'],
  ['--green', '#cfe3b2', '#3f4c2b'],
  ['--green-2', '#b2d491', '#2e3b22'],
  ['--green-3', '#7fc278', '#7fc278'],
  ['--green-tile', '#e8efd9', '#505c38'],
  ['--violet', '#e7ddf5', '#493563'],
  ['--violet-tile', '#ebe3f1', '#4f3e5c'],
  ['--orange', '#fcdcbd', '#5a4531'],
  ['--mint', '#dff0de', '#3c5c3a'],
  ['--rust', '#d0683a', '#d0683a'],
  ['--rust-2', '#d97a4f', '#d97a4f'],
  ['--drop', '#1d1b18', '#050403'],
];

describe('palette tokens', () => {
  it.each(palette)('%s has the spec values', (name, l, d) => {
    expect(light[name]).toBe(l);
    expect(dark[name]).toBe(d);
  });
  it('--radius is 12px and --pop-shadow exists in both', () => {
    expect(light['--radius']).toBe('12px');
    expect(dark['--radius']).toBe('12px');
    expect(light['--pop-shadow']).toBe('1.5px 2.5px 0 var(--drop)');
    expect(dark['--pop-shadow']).toBe('1.5px 2.5px 0 var(--drop)');
  });
  it('re-points existing names to the palette', () => {
    expect(light['--bg']).toBe('var(--paper)');
    expect(light['--surface']).toBe('var(--card)');
    expect(light['--text']).toBe('var(--ink)');
    expect(light['--border']).toBe('var(--line)');
  });
  it('uses JetBrains Mono for sans and mono', () => {
    expect(light['--font-sans']).toContain('JetBrains Mono');
    expect(light['--font-mono']).toContain('JetBrains Mono');
  });
  it('link dot colours: request orange, response green, data violet, each with a dark value', () => {
    expect(light['--dot-response']).toBe('var(--green-3)');
    expect(light['--dot-event']).toBe('var(--muted)');
    expect(light['--dot-handshake']).toBe('var(--card)');
    for (const name of ['--dot-request', '--dot-data']) {
      expect(light[name], name + ' light').toMatch(/^#[0-9a-f]{6}$/);
      expect(dark[name], name + ' dark').toMatch(/^#[0-9a-f]{6}$/);
      expect(dark[name]).not.toBe(light[name]);
    }
  });
  it('every palette token exists in both blocks', () => {
    for (const [name] of palette) {
      expect(light[name], name + ' light').toBeTruthy();
      expect(dark[name], name + ' dark').toBeTruthy();
    }
  });
});

function contrast(a: string, b: string) {
  const lum = (h: string) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const [r, g, bl] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('testing track colour', () => {
  it('exists in both themes', () => {
    expect(light['--track-testing']).toBe('#b8457a');
    expect(dark['--track-testing']).toBe('#e48ab3');
  });
});

describe('typescript track colour', () => {
  it('exists in both themes', () => {
    expect(light['--track-typescript']).toBe('#b8860b');
    expect(dark['--track-typescript']).toBe('#e0b450');
  });
});

describe('python track colour', () => {
  it('exists in both themes', () => {
    expect(light['--track-python']).toBe('#5f7a14');
    expect(dark['--track-python']).toBe('#b5cc5c');
  });
});

describe('rust track colour', () => {
  it('exists in both themes', () => {
    expect(light['--track-rust']).toBe('#d0683a');
    expect(dark['--track-rust']).toBe('#e08a5f');
    expect(light['--track-text-rust']).toBe('#a44c24');
    expect(dark['--track-text-rust']).toBe('#e08a5f');
  });
});

describe('go track colour', () => {
  it('is Go cyan', () => {
    expect(light['--track-go']).toBe('#00add8');
    expect(light['--track-text-go']).toBe('#00758f');
    expect(dark['--track-go']).toBe('#5fd3ec');
    expect(dark['--track-text-go']).toBe('#5fd3ec');
  });
});

describe('devops track colour', () => {
  it('is crimson', () => {
    expect(light['--track-devops']).toBe('#c43c4a');
    expect(light['--track-text-devops']).toBe('#a32f3c');
    expect(dark['--track-devops']).toBe('#f08a92');
    expect(dark['--track-text-devops']).toBe('#f08a92');
  });
});

describe('ai track colour', () => {
  it('is slate, so the orange belongs to Rust', () => {
    expect(light['--track-ai']).toBe('#5b7083');
    expect(light['--track-text-ai']).toBe('#435666');
    expect(dark['--track-ai']).toBe('#a9bfd1');
    expect(dark['--track-text-ai']).toBe('#a9bfd1');
  });
});

describe('frameworks track colour', () => {
  it('is indigo, so the cyan belongs to Go', () => {
    expect(light['--track-frameworks']).toBe('#4a55b8');
    expect(light['--track-text-frameworks']).toBe('#3c469e');
    expect(dark['--track-frameworks']).toBe('#a3abef');
    expect(dark['--track-text-frameworks']).toBe('#a3abef');
  });
});

describe('frontend track colour', () => {
  it('is plum, so the orange belongs to Rust', () => {
    expect(light['--track-frontend']).toBe('#8e3f9a');
    expect(light['--track-text-frontend']).toBe('#7a3285');
    expect(dark['--track-frontend']).toBe('#d68fe0');
    expect(dark['--track-text-frontend']).toBe('#d68fe0');
  });
});

describe('track title colours', () => {
  const tracks = ['generic-cs', 'frontend', 'backend', 'system-design', 'frameworks', 'testing', 'typescript', 'python', 'rust', 'go', 'ai', 'devops'];
  it('reach 4.5:1 on the card in both themes', () => {
    for (const t of tracks) {
      for (const [theme, vars] of [['light', light], ['dark', dark]] as const) {
        const ink = vars[`--track-text-${t}`];
        expect(ink, `${t} ${theme}`).toMatch(/^#[0-9a-f]{6}$/);
        expect(contrast(ink, vars['--card']), `${t} ${theme}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('brand logo colours', () => {
  const brands = ['rust', 'go', 'claude', 'python', 'react', 'nextjs', 'vue', 'nuxt', 'angular', 'express', 'nestjs', 'docker', 'kubernetes', 'langchain', 'langgraph', 'fastapi'];
  /** Official colours that stay as published, below 3:1 on the light paper. */
  const officialLowContrast = new Set(['go light']);
  /** Black marks that sit on a light tile in dark mode instead of on the paper. */
  const tiled = new Set(['rust', 'express', 'nextjs']);
  it('reach 3:1 on the paper, sheet, card and card-2 (or on their tile) in both themes', () => {
    for (const b of brands) {
      for (const [theme, vars] of [['light', light], ['dark', dark]] as const) {
        const ink = vars[`--brand-${b}`];
        expect(ink, `${b} ${theme}`).toMatch(/^#[0-9a-f]{6}$/);
        if (officialLowContrast.has(`${b} ${theme}`)) continue;
        if (theme === 'dark' && tiled.has(b)) {
          const tile = vars[`--brand-tile-${b}`];
          expect(tile, `${b} tile`).toMatch(/^#[0-9a-f]{6}$/);
          expect(contrast(ink, tile), `${b} on its tile`).toBeGreaterThanOrEqual(3);
          for (const bg of ['--paper', '--sheet', '--card', '--card-2']) {
            expect(contrast(tile, vars[bg]), `${b} tile on ${bg}`).toBeGreaterThanOrEqual(3);
          }
          continue;
        }
        for (const bg of ['--paper', '--sheet', '--card', '--card-2']) {
          expect(contrast(ink, vars[bg]), `${b} ${theme} on ${bg}`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
  it('Claude uses its official #D97757 in dark, and a darker shade on the light paper', () => {
    expect(light['--brand-claude']).toBe('#d06a48');
    expect(dark['--brand-claude']).toBe('#d97757');
  });
  it('Go uses its official blue #00ADD8 in both themes', () => {
    expect(light['--brand-go']).toBe('#00add8');
    expect(dark['--brand-go']).toBe('#00add8');
  });
  it('Nuxt is a darker green in light and its official #00DC82 in dark', () => {
    expect(light['--brand-nuxt']).toBe('#00915a');
    expect(dark['--brand-nuxt']).toBe('#00dc82');
  });
  it('Kubernetes is #326ce5 in light and #5b8def in dark', () => {
    expect(light['--brand-kubernetes']).toBe('#326ce5');
    expect(dark['--brand-kubernetes']).toBe('#5b8def');
  });
  it('Docker is #1d63ed in light and #2496ed in dark', () => {
    expect(light['--brand-docker']).toBe('#1d63ed');
    expect(dark['--brand-docker']).toBe('#2496ed');
  });
  it('Rust, Express and Next.js are official black in both themes, on a light tile in dark', () => {
    for (const b of ['rust', 'express', 'nextjs']) {
      expect(light[`--brand-${b}`], b).toBe('#000000');
      expect(dark[`--brand-${b}`], b).toBe('#000000');
      expect(light[`--brand-tile-${b}`], `${b} has no tile in light`).toBeUndefined();
    }
  });
});
