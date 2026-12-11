import { act, render, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Block, Link, Scene, Tag } from '.';
import { DiagramDefaultsContext, linkRouteFor } from './DiagramDefaults';
import { elbowBetween, elbowRoute, project, type Footprint, type Pt } from './geometry';

const r1 = (n: number) => Math.round(n * 10) / 10;
const byId = (c: HTMLElement, id: string) => c.querySelector(`[data-id="${id}"]`);
const linkPath = (c: HTMLElement, id: string) =>
  byId(c, id)?.querySelector('path[data-line]')?.getAttribute('d');
const warnings = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.map((c) => String(c[0]));

// Motion reads `prefers-reduced-motion` once per module and then listens for changes, so the stub
// is installed before any Scene mounts and the reduced-motion test flips it with a change event.
const media = { reduce: false, listeners: new Set<() => void>() };
function setReduced(on: boolean) {
  media.reduce = on;
  media.listeners.forEach((l) => l());
}
beforeAll(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query.includes('reduced-motion') && media.reduce;
    },
    media: query,
    addEventListener: (_: string, l: () => void) => media.listeners.add(l),
    removeEventListener: (_: string, l: () => void) => media.listeners.delete(l),
  }));
});
afterAll(() => vi.unstubAllGlobals());
afterEach(() => {
  setReduced(false);
  vi.restoreAllMocks();
});

describe('Link', () => {
  it('Link connects two blocks', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link from="a" to="b" />
      </Scene>,
    );
    const g = byId(container, 'a->b')!;
    expect(g.closest('[data-layer]')!.getAttribute('data-layer')).toBe('links');
    // Starts at the floor centre of a (footprint 0..2 x 0..2).
    const start = project(1, 1);
    const d = linkPath(container, 'a->b')!;
    expect(d.startsWith(`M${r1(start.sx)} ${r1(start.sy)}`)).toBe(true);
    // Ends on b's nearest edge (x = 6, mid-depth y = 1), not its centre.
    const end = project(6, 1);
    expect(d.endsWith(`L${r1(end.sx)} ${r1(end.sy)}`)).toBe(true);
    expect(g.querySelector('path[data-line]')!.getAttribute('marker-end')).toMatch(/^url\(#/);
  });

  it('Link uses its id when given one, and shows its label', () => {
    const { container, getByText } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link id="req" from="a" to="b" label="HTTP" />
      </Scene>,
    );
    expect(byId(container, 'req')).toContainElement(getByText('HTTP'));
  });

  it('a numeric label (an edge weight from MDX) sizes its pill', () => {
    const { container, getByText } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link id="w" from="a" to="b" label={12} />
        <Link id="z" from="b" to="a" label={0} />
      </Scene>,
    );
    expect(byId(container, 'w')).toContainElement(getByText('12'));
    expect(byId(container, 'z')).toContainElement(getByText('0'));
    const widths = [...container.querySelectorAll('[data-pill] rect')].map((r) =>
      Number(r.getAttribute('width')),
    );
    expect(widths).toHaveLength(2);
    widths.forEach((w) => expect(w).toBeGreaterThan(0));
  });

  it('Link follows a moved block', async () => {
    const scene = (bx: number) => (
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={bx} y={0} />
        <Link from="a" to="b" />
      </Scene>
    );
    const { container, rerender } = render(scene(6));
    const before = linkPath(container, 'a->b');
    rerender(scene(6));
    rerender(scene(3));
    const target = project(3, 1);
    await waitFor(() =>
      expect(linkPath(container, 'a->b')!.endsWith(`L${r1(target.sx)} ${r1(target.sy)}`)).toBe(
        true,
      ),
    );
    expect(linkPath(container, 'a->b')).not.toBe(before);
  });

  it('Link to an unknown id warns once and renders nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const scene = (
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Link from="a" to="nope1" />
      </Scene>
    );
    const { container, rerender } = render(scene);
    rerender(scene);
    expect(byId(container, 'a->nope1')).toBeNull();
    expect(container.querySelector('[data-layer="links"]')!.children).toHaveLength(0);
    expect(warnings(warn).filter((m) => m.includes('unknown id'))).toEqual([
      '<Link from="a" to="nope1">: unknown id "nope1"',
    ]);
  });

  it('Link whose end is leaving does not throw (RF 1)', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container, rerender } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link from="a" to="b" packets />
      </Scene>,
    );
    const after = (
      <Scene label="s">
        <Block id="a" x={0} y={0} />
      </Scene>
    );
    rerender(after);
    // Still fading out with a path, also across further rerenders of the scene.
    expect(linkPath(container, 'a->b')).toMatch(/^M/);
    rerender(after);
    expect(linkPath(container, 'a->b')).toMatch(/^M/);
    // Compare booleans: a failing retry would otherwise pretty-print React internals of the node.
    await waitFor(() => expect(!!byId(container, 'b')).toBe(false));
    await waitFor(() => expect(!!byId(container, 'a->b')).toBe(false));
    rerender(after);
    expect(errors).not.toHaveBeenCalled();
    expect(warnings(warn).filter((m) => m.includes('unknown id'))).toEqual([]);
  });

  it('Link removed after its end was released still fades out (RF 1)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const step = (withB: boolean, withLink: boolean) => (
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        {withB && <Block id="b" x={6} y={0} />}
        {withLink && <Link from="a" to="b" />}
      </Scene>
    );
    const { container, rerender } = render(step(true, true));
    rerender(step(false, true)); // b leaves first; the link stays this step
    await waitFor(() => expect(!!byId(container, 'b')).toBe(false));
    rerender(step(false, false)); // b's values are released by now
    expect(linkPath(container, 'a->b')).toMatch(/^M/);
    await waitFor(() => expect(!!byId(container, 'a->b')).toBe(false));
    expect(warnings(warn).filter((m) => m.includes('unknown id'))).toEqual([]);
  });

  it('packets render dots, none under reduced motion', async () => {
    const scene = (packets: boolean | number) => (
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link from="a" to="b" packets={packets} />
      </Scene>
    );
    const dots = (c: HTMLElement) => c.querySelectorAll('[data-packet]');
    const { container, rerender, unmount } = render(scene(true));
    expect(dots(container)).toHaveLength(3); // 1.5 dots/s, each crossing in 2 s
    const first = dots(container)[0] as SVGElement;
    const at = first.style.transform;
    await waitFor(() => expect(first.style.transform).not.toBe(at)); // dots flow
    rerender(scene(4));
    expect(dots(container)).toHaveLength(8);
    rerender(scene(false));
    expect(dots(container)).toHaveLength(0);
    unmount();

    vi.spyOn(console, 'warn').mockImplementation(() => {}); // Motion notes reduced motion is on
    act(() => setReduced(true));
    const reduced = render(scene(true));
    expect(dots(reduced.container)).toHaveLength(0);
    expect(linkPath(reduced.container, 'a->b')).toMatch(/^M/);
  });

  it('failed link marks itself and its dots', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link from="a" to="b" packets status="failed" />
      </Scene>,
    );
    expect(byId(container, 'a->b')!.getAttribute('data-status')).toBe('failed');
  });
});

const near = (p: Pt, q: Pt, tol = 0.6) => Math.hypot(p.sx - q.sx, p.sy - q.sy) <= tol;
/** Smallest screen distance from `p` to the route, sampled finely. */
const offRoute = (route: { at(t: number): Pt }, p: Pt) => {
  let best = Infinity;
  for (let i = 0; i <= 2000; i++) {
    const q = route.at(i / 2000);
    best = Math.min(best, Math.hypot(p.sx - q.sx, p.sy - q.sy));
  }
  return best;
};
const box = (x: number, y: number, w = 2, d = 2): Footprint => ({ x, y, z: 0, w, d, h: 1 });

describe('elbowRoute', () => {
  it('runs along x, turns one rounded corner, then along y', () => {
    const r = 0.6;
    const route = elbowRoute({ x: 0, y: 0 }, { x: 4, y: 3 }, r);
    // Two straight legs joined by one quadratic curve.
    expect(route.d).toMatch(/^M[^LQ]+ L[^LQ]+ Q[^LQ]+ L[^LQ]+$/);
    expect(route.d.match(/Q/g)).toHaveLength(1);
    // The corner cuts 2r of the sharp path and adds back a curve a little longer than r * sqrt 2.
    expect(route.length).toBeLessThan(7);
    expect(route.length).toBeGreaterThan(7 - 2 * r + r * Math.SQRT2);
    const p = (x: number, y: number) => project(x, y);
    expect(near(route.at(0), p(0, 0))).toBe(true);
    expect(near(route.at(1), p(4, 3))).toBe(true);
    // The first leg is along floor x (y stays 0) up to the corner's start.
    expect(near(route.at((4 - r) / 2 / route.length), p((4 - r) / 2, 0))).toBe(true);
    expect(
      route.d.startsWith(
        `M0 0 L${r1(p(4 - r, 0).sx)} ${r1(p(4 - r, 0).sy)} Q${r1(p(4, 0).sx)} ${r1(p(4, 0).sy)}`,
      ),
    ).toBe(true);
  });

  it('can go along y first', () => {
    const route = elbowRoute({ x: 0, y: 0 }, { x: 4, y: 3 }, 0.5, 'y');
    const c = project(0, 3);
    expect(route.d).toContain(`Q${r1(c.sx)} ${r1(c.sy)}`);
  });

  it('is one straight segment when the ends share an axis', () => {
    for (const b of [
      { x: 4, y: 0 },
      { x: 0, y: -3 },
    ]) {
      const route = elbowRoute({ x: 0, y: 0 }, b, 0.6);
      expect(route.d).toMatch(/^M[^LQ]+ L[^LQ]+$/);
      expect(route.length).toBeCloseTo(Math.hypot(b.x, b.y));
    }
  });

  it('clamps the corner to the shorter leg without a zero-length segment', () => {
    const route = elbowRoute({ x: 0, y: 0 }, { x: 4, y: 0.3 }, 0.6);
    expect(route.d).toMatch(/^M[^LQ]+ L[^LQ]+ Q[^LQ]+$/); // no trailing L of length 0
    expect(near(route.at(1), project(4, 0.3))).toBe(true);
  });

  it('places points on the route at t = 0, 0.5, 1, spaced by length', () => {
    const route = elbowRoute({ x: 0, y: 0, z: 0 }, { x: 6, y: 2, z: 0 }, 0.6);
    for (const t of [0, 0.25, 0.5, 0.75, 1])
      expect(offRoute(route, route.at(t))).toBeLessThan(0.01);
    // Halfway by length on a 6 + 2 path lies on the first leg (x just under 4).
    const mid = route.at(0.5);
    expect(near(mid, project(route.length / 2, 0))).toBe(true);
    expect(Math.abs(mid.sy - mid.sx * Math.tan(Math.PI / 6))).toBeLessThan(0.01); // still on y = 0
  });
});

describe('elbowBetween', () => {
  it('leaves the first footprint along the axis of the larger offset and enters the other at its edge', () => {
    const route = elbowBetween(box(0, 0), box(8, 4), 0.6);
    expect(near(route.at(0), project(2, 1))).toBe(true); // a's x + w edge, mid-depth
    expect(near(route.at(1), project(9, 4))).toBe(true); // b's y edge, mid-width
    const tall = elbowBetween(box(0, 0), box(3, 8), 0.6);
    expect(near(tall.at(0), project(1, 2))).toBe(true); // a's y + d edge
    expect(near(tall.at(1), project(3, 9))).toBe(true); // b's x edge
  });

  it('is straight between pieces aligned on one floor axis', () => {
    const route = elbowBetween(box(0, 0), box(6, 0), 0.6);
    expect(route.d).not.toContain('Q');
    expect(near(route.at(0), project(2, 1))).toBe(true);
    expect(near(route.at(1), project(6, 1))).toBe(true);
    const offset = elbowBetween(box(0, 0), box(0.5, 6), 0.6); // x ranges overlap on 0.5..2
    expect(offset.d).not.toContain('Q');
    expect(near(offset.at(0), project(1.25, 2))).toBe(true);
  });
});

describe('Link routes', () => {
  const pair = (link: ReactNode, bx = 8, by = 4) => (
    <Scene label="s">
      <Block id="a" x={0} y={0} />
      <Block id="b" x={bx} y={by} />
      {link}
    </Scene>
  );

  it('defaults to straight outside a lesson', () => {
    const { container } = render(pair(<Link from="a" to="b" />));
    expect(linkPath(container, 'a->b')).not.toContain('Q');
  });

  it('follows DiagramDefaults elbow, and a per-link route overrides it', () => {
    const { container } = render(
      <DiagramDefaultsContext.Provider value={{ linkRoute: 'elbow' }}>
        {pair(
          <>
            <Link from="a" to="b" />
            <Link id="s" from="b" to="a" route="straight" />
          </>,
        )}
      </DiagramDefaultsContext.Provider>,
    );
    expect(linkPath(container, 'a->b')).toContain('Q');
    expect(linkPath(container, 's')).not.toContain('Q');
    const own = render(pair(<Link id="e" from="a" to="b" route="elbow" />));
    expect(linkPath(own.container, 'e')).toContain('Q');
  });

  it('dashed sets a stroke dash array', () => {
    const { container } = render(
      pair(
        <>
          <Link id="c" from="a" to="b" dashed />
          <Link id="p" from="b" to="a" />
        </>,
      ),
    );
    const line = (id: string) => byId(container, id)!.querySelector('path[data-line]')!;
    expect(line('c').getAttribute('stroke-dasharray')).toMatch(/^\d+ \d+$/);
    expect(byId(container, 'c')!.hasAttribute('data-dashed')).toBe(true);
    expect(byId(container, 'p')!.hasAttribute('data-dashed')).toBe(false);
  });

  it('puts the label pill at the route midpoint and the packets on the route', () => {
    const { container, getByText } = render(
      pair(<Link from="a" to="b" route="elbow" label="GET" packets />),
    );
    const route = elbowBetween(box(0, 0), box(8, 4), 0.6);
    const xy = (el: Element) => {
      const t = (el as SVGElement).style.transform;
      return {
        sx: Number(/translateX\((-?[\d.]+)px\)/.exec(t)?.[1] ?? 0),
        sy: Number(/translateY\((-?[\d.]+)px\)/.exec(t)?.[1] ?? 0),
      };
    };
    const pill = getByText('GET').closest('[data-pill]')!;
    expect(pill.querySelector('rect')).not.toBeNull();
    expect(near(xy(pill), route.at(0.5), 0.2)).toBe(true);
    const dots = container.querySelectorAll('[data-packet]');
    expect(dots.length).toBeGreaterThan(0);
    for (const dot of dots) expect(offRoute(route, xy(dot))).toBeLessThan(0.2);
  });

  it('an elbow link follows a moved block', async () => {
    const scene = (bx: number) => (
      <DiagramDefaultsContext.Provider value={{ linkRoute: 'elbow' }}>
        {pair(<Link from="a" to="b" />, bx)}
      </DiagramDefaultsContext.Provider>
    );
    const { container, rerender } = render(scene(8));
    const before = linkPath(container, 'a->b');
    rerender(scene(12));
    const target = elbowBetween(box(0, 0), box(12, 4), 0.6).d;
    await waitFor(() => expect(linkPath(container, 'a->b')).toBe(target));
    expect(before).not.toBe(target);
  });
});

describe('DiagramDefaults', () => {
  it('System Design lessons default to elbow, everything else to straight', () => {
    expect(linkRouteFor('system-design')).toBe('elbow');
    for (const t of ['generic-cs', 'frontend', 'backend', ''])
      expect(linkRouteFor(t)).toBe('straight');
  });
});

describe('Tag', () => {
  it('Tag sits above its block and warns on unknown id', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container, getByText } = render(
      <Scene label="s">
        <Block id="s2" x={4} y={0} />
        <Tag for="s2" tone="hot">
          80%
        </Tag>
        <Tag for="ghost">x</Tag>
      </Scene>,
    );
    const tag = container.querySelector('[data-tag="s2"]')!;
    expect(tag).toContainElement(getByText('80%'));
    expect(tag.getAttribute('data-tone')).toBe('hot');
    expect(tag.closest('[data-layer]')!.getAttribute('data-layer')).toBe('overlay');
    // Positioned at the top face centre's x and above its y.
    const top = project(5, 1, 1);
    const transform = (tag as SVGElement).style.transform;
    const tx = Number(/translateX\((-?[\d.]+)px\)/.exec(transform)?.[1] ?? 0);
    const ty = Number(/translateY\((-?[\d.]+)px\)/.exec(transform)?.[1] ?? 0);
    expect(tx).toBeCloseTo(top.sx, 0);
    expect(top.sx).not.toBe(0);
    expect(ty).toBeLessThan(top.sy);
    expect(container.querySelector('[data-tag="ghost"]')).toBeNull();
    expect(warnings(warn).filter((w) => w.includes('unknown id'))).toEqual([
      '<Tag for="ghost">: unknown id "ghost"',
    ]);
  });

  it('Tag keeps its DOM node when a piece is inserted before it', () => {
    const scene = (extra: boolean) => (
      <Scene label="s">
        <Block id="k" x={0} y={0} />
        {extra && <Block id="k2" x={4} y={0} />}
        <Tag for="k">hi</Tag>
      </Scene>
    );
    const { container, rerender } = render(scene(false));
    const before = container.querySelector('[data-tag="k"]');
    rerender(scene(true));
    // Remounting would leave the old pill exiting next to a new one.
    expect(container.querySelectorAll('[data-tag="k"]')).toHaveLength(1);
    expect(container.querySelector('[data-tag="k"]') === before).toBe(true);
  });

  it('Tag follows a moved block', async () => {
    const scene = (x: number) => (
      <Scene label="s">
        <Block id="m" x={x} y={0} />
        <Tag for="m">hi</Tag>
      </Scene>
    );
    const { container, rerender } = render(scene(0));
    const tag = container.querySelector('[data-tag="m"]') as SVGElement;
    const before = tag.style.transform;
    rerender(scene(5));
    await waitFor(() => expect(tag.style.transform).not.toBe(before));
  });
});
