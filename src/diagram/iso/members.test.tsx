import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Crowd, Cubes, Scene, Tiles } from '.';

const members = (c: HTMLElement) => c.querySelectorAll('[data-member]');

afterEach(() => vi.restoreAllMocks());

describe('Cubes', () => {
  it('Cubes renders count members', () => {
    const { container } = render(
      <Scene label="s">
        <Cubes id="c" x={0} y={0} count={5} />
      </Scene>,
    );
    expect(members(container)).toHaveLength(5);
  });

  it('Cubes count down then up keeps unique keys', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const scene = (n: number) => (
      <Scene label="s">
        <Cubes id="c" x={0} y={0} count={n} />
      </Scene>
    );
    const { container, rerender } = render(scene(6));
    rerender(scene(3));
    rerender(scene(8));
    expect(members(container)).toHaveLength(8);
    const keys = [...members(container)].map((m) => m.getAttribute('data-member'));
    expect(new Set(keys).size).toBe(8);
    expect(err).not.toHaveBeenCalled();
  });

  it('Cubes clamps above 100 and warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const scene = (n: number) => (
      <Scene label="s">
        <Cubes id="big" x={0} y={0} count={n} />
      </Scene>
    );
    const { container, rerender } = render(scene(150));
    rerender(scene(150));
    rerender(scene(150));
    expect(members(container)).toHaveLength(100);
    const msgs = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('clamped'));
    expect(msgs).toEqual(['<Cubes id="big">: count 150 clamped to 100']);
  });
});

describe('Crowd', () => {
  it('Crowd renders count people', () => {
    const { container } = render(
      <Scene label="s">
        <Crowd id="p" x={0} y={0} count={7} />
      </Scene>,
    );
    expect(members(container)).toHaveLength(7);
    expect(members(container)[0].querySelector('circle')).not.toBeNull();
  });
});

describe('Tiles', () => {
  it('Tiles highlights and pointers', () => {
    const scene = (mid: number) => (
      <Scene label="s">
        <Tiles id="t" x={0} y={0} values={[1, 3, 5, 7, 9]} highlight={[2]} pointers={{ mid }} />
      </Scene>
    );
    const { container, rerender } = render(scene(2));
    expect(container.querySelectorAll('[data-tile]')).toHaveLength(5);
    expect(container.querySelector('[data-tile="2"]')?.hasAttribute('data-on')).toBe(true);
    expect(container.querySelector('[data-tile="1"]')?.hasAttribute('data-on')).toBe(false);
    const pin = container.querySelector('[data-pointer="mid"]');
    expect(pin).not.toBeNull();
    rerender(scene(4));
    expect(container.querySelector('[data-pointer="mid"]')).toBe(pin);
  });
});
