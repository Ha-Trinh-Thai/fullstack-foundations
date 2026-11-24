import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { Block, Crowd, Cubes, Scene, Tiles } from '.';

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

describe('unregistered pieces', () => {
  // A custom MDX component hides its pieces from the Scene, which only reads its own children.
  const Wrapper = ({ children }: { children: ReactNode }) => <>{children}</>;

  it.each([
    ['Block', <Block key="b" id="w-block" x={0} y={0} />],
    ['Cubes', <Cubes key="c" id="w-cubes" x={0} y={0} count={2} />],
    ['Crowd', <Crowd key="p" id="w-crowd" x={0} y={0} count={2} />],
    ['Tiles', <Tiles key="t" id="w-tiles" x={0} y={0} values={[1]} />],
  ])('%s wrapped in a custom component warns that it must be a direct child of Scene', (kind, piece) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(
      <Scene label="s">
        <Wrapper>{piece}</Wrapper>
      </Scene>,
    );
    expect(container.querySelector('[data-id]')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(new RegExp(`<${kind} id="w-.*direct child of <Scene>`));
  });

  it('a piece outside any Scene warns too', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <svg>
        <Block id="loose" x={0} y={0} />
      </svg>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/<Block id="loose">.*direct child of <Scene>/));
  });
});
