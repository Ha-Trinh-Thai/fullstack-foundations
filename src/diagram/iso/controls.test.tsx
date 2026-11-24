import { act, fireEvent, render } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Block, Cubes, Link, Note, Scene, Stat, Tiles } from '.';

const byId = (c: HTMLElement, id: string) => c.querySelector(`[data-id="${id}"]`);
const stat = (c: HTMLElement, id: string) => c.querySelector(`[data-stat="${id}"]`)!;
const member = (c: HTMLElement, key: string) => c.querySelector(`[data-member="${key}"]`);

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
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Stat', () => {
  it('Stats render above the scene', () => {
    const { container } = render(
      <Scene label="s">
        <Stat id="peak" label="Peak req/s" value="6,000" />
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    const row = container.querySelector('[data-scene] dl[data-stats]')!;
    expect(row).not.toBeNull();
    const card = stat(container, 'peak');
    expect(row).toContainElement(card as HTMLElement);
    expect(card.querySelector('dt')!.textContent).toBe('Peak req/s');
    expect(card.querySelector('dd')!.textContent).toBe('6,000');
    // The row comes before the svg, and the stat is not drawn inside it.
    const svg = container.querySelector('[data-scene] svg')!;
    expect(row.compareDocumentPosition(svg) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(svg.querySelector('[data-stat]')).toBeNull();
  });

  it('a changed stat is flagged on the next scene, an unchanged one is not', () => {
    const scene = (users: string) => (
      <Scene label="s">
        <Stat id="users" label="Users" value={users} />
        <Stat id="servers" label="Servers" value="1" />
      </Scene>
    );
    const { container, rerender } = render(scene('100'));
    rerender(scene('1,000'));
    expect(stat(container, 'users').getAttribute('data-changed')).toBe('true');
    expect(stat(container, 'servers').hasAttribute('data-changed')).toBe(false);
    // An unrelated rerender of the same scene keeps comparing against the scene before it.
    rerender(scene('1,000'));
    expect(stat(container, 'users').getAttribute('data-changed')).toBe('true');
  });

  it('a stat row first appearing mid-lesson flashes', () => {
    const scene = (withStat: boolean) => (
      <Scene label="s">
        {withStat && <Stat id="users" label="Users" value="100" />}
        <Block id="a" x={0} y={0} />
      </Scene>
    );
    const { container, rerender } = render(scene(false));
    rerender(scene(true));
    expect(stat(container, 'users').getAttribute('data-changed')).toBe('true');
  });

  it('first scene flags nothing as changed', () => {
    const { container } = render(
      <Scene label="s">
        <Stat id="users" label="Users" value="100" />
      </Scene>,
    );
    expect(container.querySelectorAll('[data-changed]')).toHaveLength(0);
  });
});

describe('Note', () => {
  it('Note renders title and text', () => {
    const { container, getByText } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Note title="Servers">6,000 ÷ 1,000 = 6, plus headroom → 9</Note>
      </Scene>,
    );
    const note = container.querySelector('[data-scene] aside')!;
    expect(note).toContainElement(getByText('Servers'));
    expect(note).toContainElement(getByText('6,000 ÷ 1,000 = 6, plus headroom → 9'));
    expect(note.getAttribute('data-corner')).toBe('bottom-right');
    expect(container.querySelector('svg aside')).toBeNull();
  });
});

describe('controls', () => {
  const linked = (
    <Scene label="s">
      <Block id="a" x={0} y={0} />
      <Block id="b" x={6} y={0} />
      <Link from="a" to="b" packets />
    </Scene>
  );
  const dotsAt = (c: HTMLElement) => [...c.querySelectorAll<SVGElement>('[data-packet]')].map((d) => d.style.transform);
  const frames = async (n: number) => {
    for (let i = 0; i < n; i++) await act(async () => void vi.advanceTimersByTime(100));
  };

  it('Pause toggles to Play and stops dots', async () => {
    vi.useFakeTimers();
    const { container, getByRole } = render(linked);
    await frames(2);
    const running = dotsAt(container);
    await frames(2);
    expect(dotsAt(container)).not.toEqual(running); // dots flow while playing

    // The label says what the button does; no aria-pressed on top of it.
    const pause = getByRole('button', { name: 'Pause' });
    expect(pause.hasAttribute('aria-pressed')).toBe(false);
    fireEvent.click(pause);
    const play = getByRole('button', { name: 'Play' });
    expect(play.hasAttribute('aria-pressed')).toBe(false);
    await frames(1);
    const paused = dotsAt(container);
    await frames(2);
    expect(dotsAt(container)).toEqual(paused);

    fireEvent.click(play);
    expect(getByRole('button', { name: 'Pause' })).not.toBeNull();
    await frames(2);
    expect(dotsAt(container)).not.toEqual(paused);
  });

  it('Replay re-mounts pieces new since the previous scene', () => {
    const scene = (withB: boolean) => (
      <Scene label="s">
        <Block id="a" x={withB ? 2 : 0} y={0} />
        {withB && <Block id="b" x={6} y={0} />}
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene(false));
    rerender(scene(true));
    const a = byId(container, 'a');
    const b = byId(container, 'b');
    fireEvent.click(getByRole('button', { name: 'Replay' }));
    expect(byId(container, 'a')).toBe(a);
    expect(byId(container, 'b')).not.toBe(b);
    expect(container.querySelectorAll('[data-id="b"]')).toHaveLength(1);
    expect(b!.isConnected).toBe(false);
  });

  it('Replay with no previous scene re-mounts everything', () => {
    const { container, getByRole } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    const a = byId(container, 'a');
    fireEvent.click(getByRole('button', { name: 'Replay' }));
    expect(byId(container, 'a')).not.toBe(a);
  });

  it('Replay re-flashes changed stats', () => {
    const scene = (v: string) => (
      <Scene label="s">
        <Stat id="n" label="n" value={v} />
        <Stat id="k" label="k" value="1" />
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene('1'));
    rerender(scene('2'));
    const n = stat(container, 'n');
    const k = stat(container, 'k');
    fireEvent.click(getByRole('button', { name: 'Replay' }));
    expect(stat(container, 'n')).not.toBe(n);
    expect(stat(container, 'n').getAttribute('data-changed')).toBe('true');
    expect(stat(container, 'k')).toBe(k);
  });

  it('Replay drops again only the members new since the previous scene', () => {
    const scene = (n: number) => (
      <Scene label="s">
        <Cubes id="c" x={0} y={0} count={n} />
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene(2));
    rerender(scene(4));
    rerender(scene(4)); // same scene again: the previous scene is still the 2-cube one
    const old = member(container, 'c:1');
    const fresh = member(container, 'c:3');
    fireEvent.click(getByRole('button', { name: 'Replay' }));
    expect(member(container, 'c:1')).toBe(old);
    expect(member(container, 'c:3')).not.toBe(fresh);
    expect(container.querySelectorAll('[data-member]')).toHaveLength(4);
  });

  // Scenes A -> B (b arrives) -> C (only a Tiles array/object prop changes). C is a new scene, so
  // its previous scene is B and Replay must not drop b again.
  const tilesSteps = (change: { highlight?: number[]; pointers?: Record<string, number> }) => {
    const scene = (withB: boolean, tiles: typeof change) => (
      <Scene label="s">
        <Tiles id="t" x={0} y={4} values={[1, 2, 3]} highlight={[0]} pointers={{ lo: 0 }} {...tiles} />
        <Block id="a" x={0} y={0} />
        {withB && <Block id="b" x={6} y={0} />}
      </Scene>
    );
    const r = render(scene(false, {}));
    r.rerender(scene(true, {}));
    r.rerender(scene(true, change));
    const b = byId(r.container, 'b');
    fireEvent.click(r.getByRole('button', { name: 'Replay' }));
    return { before: b, after: byId(r.container, 'b') };
  };

  it('a scene that only changes Tiles highlight becomes the new scene', () => {
    const { before, after } = tilesSteps({ highlight: [2] });
    expect(after).toBe(before);
  });

  it('a scene that only moves a Tiles pointer becomes the new scene', () => {
    const { before, after } = tilesSteps({ pointers: { lo: 2 } });
    expect(after).toBe(before);
  });

  it('Replay and Pause are disabled under reduced motion (nothing moves, no dots)', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {}); // Motion notes reduced motion is on
    act(() => setReduced(true));
    const { getByRole } = render(linked);
    expect((getByRole('button', { name: 'Replay' }) as HTMLButtonElement).disabled).toBe(true);
    expect((getByRole('button', { name: 'Pause' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
