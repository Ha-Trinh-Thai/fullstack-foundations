import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Block, Scene, Tag, Tiles } from '.';
import { LABEL_FONT, labelAnchor, ROLE_FILL, type BlockVariant } from './Block';
import { C } from './geometry';
import { boxCorners, project, roundedTop, type Footprint } from './geometry';

const byId = (c: HTMLElement, id: string) => c.querySelector<SVGGElement>(`[data-id="${id}"]`);

/** On-curve points of an M/L/Q/Z path (Q control points skipped). */
function onCurve(d: string): { sx: number; sy: number }[] {
  const out: { sx: number; sy: number }[] = [];
  for (const m of d.matchAll(/([MLQ])([^MLQZ]*)/g)) {
    const n = m[2].trim().split(/[\s,]+/).map(Number);
    const [sx, sy] = m[1] === 'Q' ? [n[2], n[3]] : [n[0], n[1]];
    out.push({ sx, sy });
  }
  return out;
}

/** Floor x, y (at height z) of a screen point. */
function unproject(p: { sx: number; sy: number }, z: number) {
  const o = project(0, 0, z);
  const ex = project(1, 0, z);
  const a = (p.sx - o.sx) / (ex.sx - o.sx); // x - y
  const b = (p.sy - o.sy) / (ex.sy - o.sy); // x + y
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

describe('roundedTop', () => {
  const f: Footprint = { x: 1, y: 2, z: 0, w: 2, d: 3, h: 1 };
  const d = roundedTop(f, 0.3);

  it('is a closed path with curve commands', () => {
    expect(d.startsWith('M')).toBe(true);
    expect(d.trim().endsWith('Z')).toBe(true);
    expect(d.match(/[QCA]/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps every point inside the footprint and cuts all four sharp corners', () => {
    const pts = onCurve(d).map((p) => unproject(p, f.z + f.h));
    for (const p of pts) {
      expect(p.x).toBeGreaterThanOrEqual(f.x - 0.05);
      expect(p.x).toBeLessThanOrEqual(f.x + f.w + 0.05);
      expect(p.y).toBeGreaterThanOrEqual(f.y - 0.05);
      expect(p.y).toBeLessThanOrEqual(f.y + f.d + 0.05);
    }
    for (const c of boxCorners(f).top) {
      const hit = onCurve(d).some((p) => Math.hypot(p.sx - c.sx, p.sy - c.sy) < 1);
      expect(hit).toBe(false);
    }
  });

  it('clamps the radius to half the shorter side', () => {
    const tiny = roundedTop({ x: 0, y: 0, z: 0, w: 0.4, d: 2, h: 1 }, 5);
    for (const p of onCurve(tiny).map((q) => unproject(q, 1))) {
      expect(p.x).toBeGreaterThanOrEqual(-0.05);
      expect(p.x).toBeLessThanOrEqual(0.45);
    }
  });
});

describe('soft cube Block', () => {
  it('a 2x2 server draws a Lucide server icon on the top face with an isometric matrix', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="s" x={0} y={0} variant="server" label="Web Server" />
      </Scene>,
    );
    const icon = byId(container, 's')!.querySelector('[data-icon="server"]')!;
    expect(icon).not.toBeNull();
    expect(icon.getAttribute('transform')).toMatch(/^matrix\(/);
    expect(icon.querySelector('svg')).not.toBeNull();
    expect(byId(container, 's')!.textContent).toContain('Web Server');
  });

  it('a 1x1 block shows its label and no icon', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="n" x={0} y={0} w={1} d={1} variant="server" label="42" />
      </Scene>,
    );
    const g = byId(container, 'n')!;
    expect(g.querySelector('[data-icon]')).toBeNull();
    expect(g.textContent).toContain('42');
  });

  it('the top face is a rounded path', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    expect(byId(container, 'a')!.querySelector('[data-face="top"]')!.getAttribute('d')).toMatch(/Q/);
  });

  it('platform is a low slab with its own variant', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="p" x={0} y={0} w={6} d={3} variant="platform" />
      </Scene>,
    );
    const g = byId(container, 'p')!;
    expect(g.getAttribute('data-variant')).toBe('platform');
    expect(g.querySelector('[data-icon]')).toBeNull();
    expect(Block.iso({ id: 'p', x: 0, y: 0, variant: 'platform' }).h).toBe(0.3);
    expect(Block.iso({ id: 'p', x: 0, y: 0, variant: 'platform', h: 0.5 }).h).toBe(0.5);
    expect(Block.iso({ id: 'b', x: 0, y: 0 }).h).toBe(1);
  });

  it('with an icon, the label sits just under the top face, clear of the bottom edge', () => {
    const f: Footprint = { x: 0, y: 0, z: 0, w: 2, d: 2, h: 1 };
    const corner = project(2, 2, 1);
    const at = labelAnchor(f, true, false);
    expect(at.sx).toBeCloseTo(corner.sx);
    const half = LABEL_FONT / 2 + 2;
    expect(at.sy - half).toBeGreaterThanOrEqual(corner.sy); // below the top face
    expect(at.sy + half).toBeLessThanOrEqual(corner.sy + f.h * C - 6); // well above the bottom edge
  });

  it('without an icon, the label is centred on the top face', () => {
    const f: Footprint = { x: 1, y: 1, z: 0, w: 1, d: 1, h: 1 };
    const c = project(1.5, 1.5, 1);
    expect(labelAnchor(f, false, false)).toEqual(c);
  });

  it('labelAt="front" puts the label on the front of any block, even without an icon', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} variant="hatched" label="O(1)" labelAt="front" />
        <Block id="b" x={4} y={0} variant="hatched" label="O(n)" />
      </Scene>,
    );
    expect(byId(container, 'a')!.querySelector('[data-label-at]')!.getAttribute('data-label-at')).toBe('front');
    expect(byId(container, 'b')!.querySelector('[data-label-at]')!.getAttribute('data-label-at')).toBe('top');
  });

  it('a label sits on a plate in the block fill, wide enough for its text', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="s" x={0} y={0} variant="server" label="web server" />
      </Scene>,
    );
    const plate = byId(container, 's')!.querySelector('[data-label-plate]')!;
    expect(plate).not.toBeNull();
    expect(Number(plate.getAttribute('width'))).toBeGreaterThanOrEqual('web server'.length * LABEL_FONT * 0.6);
  });

  const variants = Object.keys(ROLE_FILL) as BlockVariant[];
  it.each(variants)('%s renders with its role fill', (variant) => {
    const { container } = render(
      <Scene label="s">
        <Block id="v" x={0} y={0} variant={variant} label="x" />
      </Scene>,
    );
    const g = byId(container, 'v')!;
    expect(g.getAttribute('data-variant')).toBe(variant);
    expect(g.style.getPropertyValue('--block-fill')).toBe(ROLE_FILL[variant]);
    expect(g.textContent).toContain('x');
  });
});

// ---- contrast: labels (ink) on every role / status fill, both themes ----

const css = readFileSync(join(__dirname, '../../styles/tokens.css'), 'utf8');
function tokens(selector: string): Record<string, string> {
  const open = css.indexOf('{', css.indexOf(selector + ' {'));
  const body = css.slice(open + 1, css.indexOf('}', open));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}
const light = tokens(':root');
const dark = { ...light, ...tokens(":root[data-theme='dark']") };

function resolve(t: Record<string, string>, v: string): string {
  const m = v.match(/^var\((--[\w-]+)\)$/);
  return m ? resolve(t, t[m[1]]) : v;
}
function lum(hex: string): number {
  const n = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((u) => (u <= 0.03928 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('role fills keep labels readable (AA)', () => {
  const fills = [...Object.values(ROLE_FILL), 'var(--role-tile)', 'var(--status-hot)', 'var(--status-active)', 'var(--status-done)', 'var(--status-down)'];
  it.each(fills)('%s', (fill) => {
    for (const t of [light, dark]) {
      const bg = resolve(t, fill);
      expect(bg).toMatch(/^#[0-9a-f]{6}$/);
      expect(ratio(resolve(t, 'var(--ink)'), bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

// ---- contrast: text set in accent/kind colours outside the diagram, both themes ----

const rule = (file: string, selector: string, prop: string): string => {
  const src = readFileSync(join(__dirname, '../..', file), 'utf8');
  const m = src.match(new RegExp('(?:^|\\n)' + selector.replace(/\./g, '\\.') + '\\s*\\{([^}]*)\\}'));
  const v = m?.[1].match(new RegExp('(?:^|[;\\s])' + prop + '\\s*:\\s*([^;]+)'));
  return v ? v[1].trim() : '';
};
const mix = (a: string, pct: number, b: string) => {
  const ch = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const o = ch(a).map((x, i) => Math.round((x * pct + ch(b)[i] * (100 - pct)) / 100));
  return '#' + o.map((x) => x.toString(16).padStart(2, '0')).join('');
};

describe('accent-coloured text stays AA in both themes', () => {
  const KINDS = ['cost', 'watch-out', 'rule', 'insight', 'remember', 'in-real-life'];
  it.each(KINDS)('callout title (%s) on the callout tint', (kind) => {
    for (const t of [light, dark]) {
      const c = resolve(t, `var(--callout-${kind})`);
      const bg = mix(c, 10, resolve(t, 'var(--card)'));
      const fg = rule('mdx/Callout.module.css', '.title', 'color');
      const text = fg === 'var(--c)' ? c : resolve(t, fg);
      expect(ratio(text, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it.each([['.num'], ['.badgeDone']])('track page %s text on sheet and card', (sel) => {
    for (const t of [light, dark]) {
      const fg = rule('app/pages.module.css', sel, 'color');
      // --accent is a per-track colour: text may not use it
      expect(fg).not.toContain('--accent');
      for (const bg of ['--sheet', '--card']) {
        expect(ratio(resolve(t, fg), resolve(t, `var(${bg})`))).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('Tag icon and meter', () => {
  const tagIn = (props: Record<string, unknown>, text = 'x') => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Tag for="a" {...props}>
          {text}
        </Tag>
      </Scene>,
    );
    return container.querySelector<SVGGElement>('[data-tag="a"]')!;
  };
  const pillW = (t: Element) => Number(t.querySelector('rect')!.getAttribute('width'));

  it('draws an icon and widens the pill', () => {
    const plain = tagIn({});
    const withIcon = tagIn({ icon: 'globe' });
    expect(plain.querySelector('[data-tag-icon]')).toBeNull();
    expect(withIcon.querySelector('[data-tag-icon] svg')).not.toBeNull();
    expect(pillW(withIcon)).toBeGreaterThan(pillW(plain));
  });

  it('draws a meter with a percent label and widens the pill', () => {
    const plain = tagIn({});
    const t = tagIn({ meter: 0.3 });
    const m = t.querySelector('[data-tag-meter]')!;
    expect(m.querySelector('title')!.textContent).toBe('30%');
    const fill = m.querySelector('[data-tag-meter-fill]')!;
    const track = m.querySelector('[data-tag-meter-track]')!;
    expect(Number(fill.getAttribute('width')) / Number(track.getAttribute('width'))).toBeCloseTo(0.3);
    expect(pillW(t)).toBeGreaterThan(pillW(plain));
  });

  it('clamps the meter to 0..1', () => {
    expect(tagIn({ meter: 2 }).querySelector('[data-tag-meter] title')!.textContent).toBe('100%');
    expect(tagIn({ meter: -1 }).querySelector('[data-tag-meter] title')!.textContent).toBe('0%');
  });

  it('exposes the percent as text, not a nested role="img" inside the scene image', () => {
    const t = tagIn({ meter: 0.3 }, 'cpu');
    expect(t.querySelector('[role]')).toBeNull();
    expect(t.querySelector('title')!.textContent).toBe('30%');
  });

  it('meter track outline is >= 3:1 against every pill fill, both themes', () => {
    const fg = rule('diagram/iso/iso.module.css', '.tagMeterTrack', 'stroke');
    expect(fg).toMatch(/^var\(--/);
    for (const t of [light, dark]) {
      const card = resolve(t, 'var(--card)');
      const pills = [card, ...[['--orange', 30], ['--rust', 28], ['--green-3', 30]].map(([k, p]) => mix(resolve(t, `var(${k})`), p as number, card))];
      for (const bg of pills) expect(ratio(resolve(t, fg), bg)).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps plain tags structurally plain', () => {
    const t = tagIn({});
    expect(t.querySelector('svg')).toBeNull();
    expect(t.querySelectorAll('rect')).toHaveLength(1);
  });
});

describe('text stays readable', () => {
  const viewBox = (c: HTMLElement) => c.querySelector('[data-scene-stage] svg')!.getAttribute('viewBox')!.split(' ').map(Number);
  const at = (el: Element) => {
    const t = (el as SVGElement).style.transform;
    const n = (axis: string) => Number(new RegExp(`translate${axis}\\((-?[\\d.]+)px\\)`).exec(t)?.[1] ?? 0);
    return { x: n('X'), y: n('Y') };
  };

  it('the frame fits labels and tags that are wider than their block', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} w={1} d={1} label="a.very.long.host.name.example" />
        <Block id="b" x={12} y={-12} w={1} d={1} />
        <Tag for="b">encode everything on output</Tag>
      </Scene>,
    );
    const [x, , w] = viewBox(container);
    const plate = container.querySelector('[data-label-plate]')!;
    expect(at(plate.parentElement!).x - Number(plate.getAttribute('width')) / 2).toBeGreaterThanOrEqual(x);
    const pill = container.querySelector('[data-tag="b"] rect')!;
    expect(at(container.querySelector('[data-tag="b"]')!).x + Number(pill.getAttribute('width')) / 2).toBeLessThanOrEqual(x + w);
  });

  it('a tag on a row of tiles floats over the first tile, clear of its pins and of the row behind', () => {
    const { container } = render(
      <Scene label="s">
        <Tiles id="row" x={0} y={0} values={[1, 2, 3, 4]} pointers={{ front: 0, back: 1 }} />
        <Tag for="row">a long name for it</Tag>
      </Scene>,
    );
    const tag = container.querySelector('[data-tag="row"]')!;
    const w = Number(tag.querySelector('rect')!.getAttribute('width'));
    const slot = project(0.5, 0.5, 0);
    expect(at(tag).x + w / 2).toBeLessThanOrEqual(slot.sx + project(1, 0).sx + 0.1);
    expect(at(tag).y + 9).toBeLessThan(slot.sy - 52); // the top of the pin over slot 0
  });
});
