import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Block, Crowd, Scene } from '.';
import { DRAWINGS, DEVICE_VARIANTS, type DrawingName } from './drawings';
import { bounds, type Footprint } from './geometry';

/** Every coordinate pair of an absolute M/L/Q/C/Z path. */
function pathPoints(d: string): { sx: number; sy: number }[] {
  expect(d).toMatch(/^[MLQCZ\d\s.,-]*$/); // absolute commands only, so every number is a coordinate
  const n = d.replace(/[MLQCZ]/g, ' ').trim().split(/[\s,]+/).filter(Boolean).map(Number);
  const out: { sx: number; sy: number }[] = [];
  for (let i = 0; i + 1 < n.length; i += 2) out.push({ sx: n[i], sy: n[i + 1] });
  return out;
}

/** Screen extremes of every path and circle inside `root`. */
function drawnPoints(root: Element) {
  const pts: { sx: number; sy: number }[] = [];
  for (const p of root.querySelectorAll('path')) pts.push(...pathPoints(p.getAttribute('d') ?? ''));
  for (const c of root.querySelectorAll('circle')) {
    const [cx, cy, r] = ['cx', 'cy', 'r'].map((a) => Number(c.getAttribute(a)));
    pts.push({ sx: cx - r, sy: cy - r }, { sx: cx + r, sy: cy + r });
  }
  return pts;
}

function expectInside(root: Element, f: Footprint) {
  const b = bounds([f]);
  const pts = drawnPoints(root);
  expect(pts.length).toBeGreaterThan(0);
  for (const p of pts) {
    expect(Number.isFinite(p.sx) && Number.isFinite(p.sy)).toBe(true);
    expect(p.sx).toBeGreaterThanOrEqual(b.minX - 0.5);
    expect(p.sx).toBeLessThanOrEqual(b.maxX + 0.5);
    expect(p.sy).toBeGreaterThanOrEqual(b.minY - 0.5);
    expect(p.sy).toBeLessThanOrEqual(b.maxY + 0.5);
  }
}

const NAMES: DrawingName[] = [
  'client', 'phone', 'browser', 'person', 'server', 'db', 'cache', 'queue',
  'cdn', 'worker', 'bucket', 'lock', 'dns', 'gateway',
];

describe('DRAWINGS', () => {
  it('has every drawing', () => {
    expect(Object.keys(DRAWINGS).sort()).toEqual([...NAMES].sort());
  });

  const sizes: Footprint[] = [
    { x: 0, y: 0, z: 0, w: 1, d: 1, h: 1 },
    { x: 3, y: 1, z: 0.3, w: 2, d: 2, h: 0.7 },
    { x: 0, y: 0, z: 0, w: 3, d: 1.5, h: 1 },
  ];
  const cases = NAMES.flatMap((n) => sizes.map((f) => [n, `${f.w}x${f.d}x${f.h}`, f] as const));
  it.each(cases)('%s stays inside a %s footprint', (name, _size, f) => {
    const { container } = render(<svg>{DRAWINGS[name](f)}</svg>);
    const g = container.querySelector(`[data-drawing="${name}"]`)!;
    expect(g).not.toBeNull();
    expectInside(g, f);
  });
});

const byId = (c: HTMLElement, id: string) => c.querySelector<SVGGElement>(`[data-id="${id}"]`)!;

describe('device Blocks', () => {
  it.each(DEVICE_VARIANTS)('%s sits on a platform slab, has no Lucide icon', (variant) => {
    const { container } = render(
      <Scene label="s">
        <Block id="c" x={0} y={0} variant={variant} label="you" />
      </Scene>,
    );
    const g = byId(container, 'c');
    const slab = g.querySelector('[data-platform]');
    const drawing = g.querySelector(`[data-drawing="${variant}"]`);
    expect(slab).not.toBeNull();
    expect(drawing).not.toBeNull();
    // The slab paints first (under the device).
    expect(slab!.compareDocumentPosition(drawing!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(g.querySelector('[data-icon]')).toBeNull();
    expect(g.textContent).toContain('you');
  });

  it.each(DEVICE_VARIANTS)('%s on a 1x1 footprint stays inside the block', (variant) => {
    const { container } = render(
      <Scene label="s">
        <Block id="c" x={2} y={1} w={1} d={1} variant={variant} />
      </Scene>,
    );
    const f = Block.iso({ id: 'c', x: 2, y: 1, w: 1, d: 1, variant });
    expectInside(byId(container, 'c').querySelector(`[data-drawing="${variant}"]`)!, f);
    expectInside(byId(container, 'c').querySelector('[data-platform]')!, f);
  });

  it('keeps the device footprint (links and tags still attach the same)', () => {
    expect(Block.iso({ id: 'c', x: 0, y: 0, variant: 'client' })).toEqual({ x: 0, y: 0, z: 0, w: 2, d: 2, h: 1 });
    expect(Block.iso({ id: 'p', x: 0, y: 0, variant: 'person' }).h).toBe(1);
  });

  it('other variants keep their Lucide top-face icon and no drawing', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="s" x={0} y={0} variant="server" />
      </Scene>,
    );
    expect(byId(container, 's').querySelector('[data-icon="server"]')).not.toBeNull();
    expect(byId(container, 's').querySelector('[data-drawing]')).toBeNull();
    expect(byId(container, 's').querySelector('[data-platform]')).toBeNull();
  });
});

describe('Crowd people', () => {
  it('each member is a person drawing; the count is unchanged', () => {
    const { container } = render(
      <Scene label="s">
        <Crowd id="p" x={0} y={0} count={7} />
      </Scene>,
    );
    const members = container.querySelectorAll('[data-member]');
    expect(members).toHaveLength(7);
    for (const m of members) expect(m.querySelectorAll('[data-drawing="person"]')).toHaveLength(1);
  });
});
