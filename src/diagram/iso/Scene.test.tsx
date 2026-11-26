import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Block, Scene, Zone } from '.';
import { project } from './geometry';
import { useScene, useSceneValues } from './registry';

const byId = (c: HTMLElement, id: string) => c.querySelector(`[data-id="${id}"]`);
const ids = (c: HTMLElement) => [...c.querySelectorAll('[data-id]')].map((e) => e.getAttribute('data-id'));

describe('Scene', () => {
  it('Scene renders an svg labelled for screen readers', () => {
    const { container, getByRole } = render(
      <Scene label="Two servers">
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    expect(getByRole('img', { name: 'Two servers' }).tagName.toLowerCase()).toBe('svg');
    expect(container.querySelector('[data-scene] svg[role="img"]')?.getAttribute('viewBox')).toMatch(/^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/);
  });

  it('frames the pieces, not the minimum floor, and the grid reaches past the frame', () => {
    const { container } = render(
      <Scene label="s" w={40} d={40}>
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    const [x, y, width, height] = container.querySelector('[data-scene] svg[role="img"]')!.getAttribute('viewBox')!.split(' ').map(Number);
    // A 40 x 40 floor is about 1,900 units wide; one 2 x 2 block needs a small part of that.
    expect(width).toBeLessThan(500);
    expect(height).toBeLessThan(500);
    for (const p of [project(0, 2, 0), project(2, 0, 0), project(0, 0, 1), project(2, 2, 0)]) {
      expect(p.sx).toBeGreaterThan(x);
      expect(p.sx).toBeLessThan(x + width);
      expect(p.sy).toBeGreaterThan(y);
      expect(p.sy).toBeLessThan(y + height);
    }
    const grid = container.querySelector('[data-floor]')!;
    const gx = Number(grid.getAttribute('x'));
    const gy = Number(grid.getAttribute('y'));
    expect(gx).toBeLessThan(x - width / 2);
    expect(gy).toBeLessThan(y - height / 2);
    expect(gx + Number(grid.getAttribute('width'))).toBeGreaterThan(x + width * 1.5);
    expect(gy + Number(grid.getAttribute('height'))).toBeGreaterThan(y + height * 1.5);
  });

  it('Block renders data-id, variant and status, and its label', () => {
    const { container, getByText } = render(
      <Scene label="s">
        <Block id="lb" x={0} y={0} variant="server" status="hot" label="load balancer" />
      </Scene>,
    );
    const g = byId(container, 'lb')!;
    expect(g.getAttribute('data-variant')).toBe('server');
    expect(g.getAttribute('data-status')).toBe('hot');
    expect(g).toContainElement(getByText('load balancer'));
  });

  it('Block defaults to plain / normal and draws three faces', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    const g = byId(container, 'a')!;
    expect(g.getAttribute('data-variant')).toBe('plain');
    expect(g.getAttribute('data-status')).toBe('normal');
    expect(g.querySelectorAll('[data-face]')).toHaveLength(3);
  });

  it('db Block draws a cylinder instead of faces', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="db" x={0} y={0} variant="db" />
      </Scene>,
    );
    const g = byId(container, 'db')!;
    expect(g.querySelectorAll('[data-face]')).toHaveLength(0);
    expect(g.querySelector('[data-cylinder]')).not.toBeNull();
  });

  it('pieces paint back to front', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="far" x={4} y={0} />
        <Block id="near-origin" x={0} y={0} />
      </Scene>,
    );
    expect(ids(container)).toEqual(['near-origin', 'far']);
  });

  it('a cube stacked on a wider platform paints after it', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="cube" x={1} y={1} z={1} w={1} d={1} />
        <Block id="platform" x={0} y={0} w={4} d={4} />
      </Scene>,
    );
    expect(ids(container)).toEqual(['platform', 'cube']);
  });

  it('same id keeps its DOM node across rerender', () => {
    const { container, rerender } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    const before = byId(container, 'a');
    rerender(
      <Scene label="s">
        <Block id="a" x={6} y={2} />
      </Scene>,
    );
    expect(byId(container, 'a')).toBe(before);
  });

  it('removed id leaves the DOM', async () => {
    const { container, rerender } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={4} y={0} />
      </Scene>,
    );
    rerender(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    // Compare id lists: a failing retry would otherwise pretty-print React internals of the node.
    await waitFor(() => expect(ids(container)).toEqual(['a']));
  });

  it('helper fragments register ids', () => {
    const helper = () => <>{[<Block key="a" id="a" x={0} y={0} />]}</>;
    const { container } = render(
      <Scene label="s">
        <>{helper()}</>
        <Block id="b" x={4} y={0} />
      </Scene>,
    );
    expect(byId(container, 'a')).not.toBeNull();
    expect(ids(container)).toEqual(['a', 'b']);
  });

  it('unmount and remount builds a fresh scene', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const first = render(
      <Scene label="s">
        <Block id="old" x={0} y={0} />
      </Scene>,
    );
    first.unmount();
    const { container } = render(
      <Scene label="s">
        <Block id="new1" x={0} y={0} />
        <Block id="new2" x={4} y={0} />
      </Scene>,
    );
    expect(ids(container)).toEqual(['new1', 'new2']);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('Zone draws on the floor layer before blocks', () => {
    const { container, getByText } = render(
      <Scene label="s">
        <Block id="s1" x={1} y={1} />
        <Zone id="web" x={0} y={0} w={6} d={6} title="web tier" />
      </Scene>,
    );
    expect(ids(container)).toEqual(['web', 's1']);
    expect(byId(container, 'web')!.closest('[data-layer]')!.getAttribute('data-layer')).toBe('floor');
    expect(byId(container, 's1')!.closest('[data-layer]')!.getAttribute('data-layer')).toBe('pieces');
    expect(getByText('web tier')).toBeInTheDocument();
  });

  it('exposes live values that follow a moved piece', async () => {
    let values: ReturnType<typeof useSceneValues>;
    function Grab() {
      values = useSceneValues('a');
      return null;
    }
    (Grab as unknown as { layer: string }).layer = 'overlay';
    const { rerender } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Grab />
      </Scene>,
    );
    expect(values!.x.get()).toBe(0);
    rerender(
      <Scene label="s">
        <Block id="a" x={5} y={0} />
        <Grab />
      </Scene>,
    );
    await waitFor(() => expect(values!.x.get()).toBe(5));
  });

  it('keeps a leaving id in the registry until its exit finishes (RF 1)', async () => {
    let scene: ReturnType<typeof useScene>;
    function Grab() {
      scene = useScene();
      return null;
    }
    (Grab as unknown as { layer: string }).layer = 'overlay';
    const { container, rerender } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={4} y={0} />
        <Grab />
      </Scene>,
    );
    rerender(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Grab />
      </Scene>,
    );
    expect(scene!.targets.has('b')).toBe(false);
    expect(ids(container)).toEqual(['a', 'b']);
    expect(scene!.values.has('b')).toBe(true);
    await waitFor(() => expect(ids(container)).toEqual(['a']));
    expect(scene!.values.has('b')).toBe(false);
    expect(scene!.values.has('a')).toBe(true);
  });
});
