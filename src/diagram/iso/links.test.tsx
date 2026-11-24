import { act, render, waitFor } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Block, Link, Scene, Tag } from '.';
import { project } from './geometry';

const r1 = (n: number) => Math.round(n * 10) / 10;
const byId = (c: HTMLElement, id: string) => c.querySelector(`[data-id="${id}"]`);
const linkPath = (c: HTMLElement, id: string) => byId(c, id)?.querySelector('path[data-line]')?.getAttribute('d');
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
    await waitFor(() => expect(linkPath(container, 'a->b')!.endsWith(`L${r1(target.sx)} ${r1(target.sy)}`)).toBe(true));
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
    expect(warnings(warn).filter((m) => m.includes('unknown id'))).toEqual(['<Link from="a" to="nope1">: unknown id "nope1"']);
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
    expect(warnings(warn).filter((w) => w.includes('unknown id'))).toEqual(['<Tag for="ghost">: unknown id "ghost"']);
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
