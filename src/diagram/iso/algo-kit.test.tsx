import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Block, Link, Scene, Tiles } from '.';
import { project } from './geometry';

const r1 = (n: number) => Math.round(n * 10) / 10;
const tile = (c: HTMLElement, key: string | number) => c.querySelector(`[data-key="${key}"]`);
const tiles = (c: HTMLElement) => [...c.querySelectorAll('[data-key]')];
const nextFrame = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Tiles keys', () => {
  const row = (id: string, values: (string | number)[], keys?: (string | number)[], highlight?: number[]) => (
    <Scene label="s">
      <Tiles id={id} x={0} y={0} values={values} keys={keys} highlight={highlight} />
    </Scene>
  );

  it('a key that moves keeps its element and takes the new slot', () => {
    const { container, rerender } = render(row('swap', [3, 1, 2], ['a', 'b', 'c']));
    const a = tile(container, 'a')!;
    expect(a.getAttribute('data-tile')).toBe('0');
    rerender(row('swap', [1, 3, 2], ['b', 'a', 'c']));
    expect(tile(container, 'a')).toBe(a);
    expect(a.getAttribute('data-tile')).toBe('1');
    expect(a.textContent).toBe('3');
    expect(tile(container, 'b')!.getAttribute('data-tile')).toBe('0');
  });

  it('a moved tile is offset to its new slot', async () => {
    const { container, rerender } = render(row('offset', [3, 1], ['a', 'b']));
    rerender(row('offset', [1, 3], ['b', 'a']));
    const slot = project(1, 0, 0);
    const a = tile(container, 'a') as SVGGElement;
    await waitFor(() => expect(a.style.transform).toContain(`translateX(${r1(slot.sx)}px)`));
    expect(a.style.transform).toContain(`translateY(${r1(slot.sy)}px)`);
  });

  it('a new key enters and a missing key leaves', async () => {
    const { container, rerender } = render(row('churn', [1, 2, 3], ['a', 'b', 'c']));
    rerender(row('churn', [1, 4], ['a', 'd']));
    await waitFor(() => expect(tiles(container)).toHaveLength(2));
    expect(tiles(container).map((t) => t.getAttribute('data-key'))).toEqual(['a', 'd']);
  });

  it('without keys, tiles are keyed by index', () => {
    const { container, rerender } = render(row('plain', [5, 6, 7]));
    expect(tiles(container).map((t) => t.getAttribute('data-key'))).toEqual(['0', '1', '2']);
    const first = tile(container, 0);
    rerender(row('plain', [7, 6, 5]));
    expect(tile(container, 0)).toBe(first);
    expect(first!.textContent).toBe('7');
    expect(first!.getAttribute('data-tile')).toBe('0');
  });

  it.each([
    ['dup', ['a', 'a', 'b'], 3],
    ['short', ['a', 'b'], 2],
  ])('bad keys (%s) warn once and fall back to index keys', (id, keys, k) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container, rerender } = render(row(id, [1, 2, 3], keys));
    rerender(row(id, [1, 2, 3], keys));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(`Tiles "${id}": keys must be unique and match values (got ${k} keys for 3 values)`);
    expect(tiles(container).map((t) => t.getAttribute('data-key'))).toEqual(['0', '1', '2']);
    expect(err).not.toHaveBeenCalled();
  });

  it('highlight marks the slot, whichever key is in it', () => {
    const { container, rerender } = render(row('hl', [3, 1, 2], ['a', 'b', 'c'], [1]));
    expect(tile(container, 'b')!.hasAttribute('data-on')).toBe(true);
    rerender(row('hl', [1, 3, 2], ['b', 'a', 'c'], [1]));
    expect(tile(container, 'a')!.hasAttribute('data-on')).toBe(true);
    expect(tile(container, 'b')!.hasAttribute('data-on')).toBe(false);
    expect(container.querySelector('[data-tile="1"]')).toBe(tile(container, 'a'));
  });

  it('Replay puts keys back in their previous slots, then moves the same elements on', async () => {
    const { container, rerender, getByRole } = render(row('replay', [3, 1], ['a', 'b']));
    rerender(row('replay', [1, 3], ['b', 'a']));
    fireEvent.click(getByRole('button', { name: 'Replay' }));
    const a = tile(container, 'a')!;
    expect(a.getAttribute('data-tile')).toBe('0');
    expect(tiles(container)).toHaveLength(2);
    await nextFrame();
    expect(tile(container, 'a')).toBe(a);
    expect(a.getAttribute('data-tile')).toBe('1');
    expect(tiles(container)).toHaveLength(2);
  });
});

describe('Link arrow', () => {
  const scene = (arrow?: boolean) => (
    <Scene label="s">
      <Block id="a" x={0} y={0} />
      <Block id="b" x={6} y={0} />
      <Link from="a" to="b" arrow={arrow} />
    </Scene>
  );

  it('arrow={false} draws no arrowhead', () => {
    const { container } = render(scene(false));
    expect(container.querySelector('[data-id="a->b"] marker')).toBeNull();
    expect(container.querySelector('[data-id="a->b"] path[data-line]')!.hasAttribute('marker-end')).toBe(false);
  });

  it('draws an arrowhead by default', () => {
    const { container } = render(scene());
    expect(container.querySelector('[data-id="a->b"] marker')).not.toBeNull();
    expect(container.querySelector('[data-id="a->b"] path[data-line]')!.getAttribute('marker-end')).toMatch(/^url\(#/);
  });
});

describe('Block algorithm states', () => {
  it.each(['active', 'done'] as const)('status %s is exposed', (status) => {
    const { container } = render(
      <Scene label="s">
        <Block id="n" x={0} y={0} w={1} d={1} status={status} />
      </Scene>,
    );
    expect(container.querySelector('[data-id="n"]')!.getAttribute('data-status')).toBe(status);
  });
});

describe('Tiles pointers on one slot', () => {
  it('stacks pins that share an index instead of drawing them on top of each other', () => {
    const { container } = render(
      <Scene label="s">
        <Tiles id="ring" x={0} y={0} values={[1, 2, 3]} pointers={{ head: 1, tail: 1, k: 2 }} />
      </Scene>,
    );
    const rank = (name: string) => container.querySelector(`[data-pointer="${name}"]`)!.getAttribute('data-stack');
    expect(rank('head')).toBe('0');
    expect(rank('tail')).toBe('1');
    expect(rank('k')).toBe('0');
  });
});

describe('Tiles with empty props', () => {
  it('treats null pointers and highlight like none', () => {
    const nothing = null as unknown as undefined;
    const { container } = render(
      <Scene label="s">
        <Tiles id="empty" x={0} y={0} values={[1, 2]} pointers={nothing} highlight={nothing} />
      </Scene>,
    );
    expect(container.querySelectorAll('[data-key]')).toHaveLength(2);
    expect(container.querySelector('[data-pointer]')).toBeNull();
  });
});

describe('Tiles width', () => {
  it('w widens every slot: tiles sit w units apart and the footprint grows', async () => {
    const { container } = render(
      <Scene label="s">
        <Tiles id="wide" x={0} y={0} values={['job email', 'job invoice']} w={2} pointers={{ next: 1 }} />
      </Scene>,
    );
    const second = tile(container, 1) as SVGGElement;
    const slot = project(2, 0, 0);
    expect(second.style.transform).toContain(`translateX(${r1(slot.sx)}px)`);
    expect(Tiles.iso({ id: 'wide', x: 0, y: 0, values: ['a', 'b'], w: 2 }).w).toBe(4);
    const pin = container.querySelector('[data-pointer="next"]') as SVGGElement;
    await waitFor(() => expect(pin.style.transform).toContain(`translateX(${r1(project(3, 0.5, 0.25 + 0.9).sx)}px)`));
  });

  it('w defaults to 1', () => {
    expect(Tiles.iso({ id: 'n', x: 0, y: 0, values: ['a', 'b', 'c'] }).w).toBe(3);
  });
});
