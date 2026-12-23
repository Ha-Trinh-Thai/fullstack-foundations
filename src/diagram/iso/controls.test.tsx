import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Block, Cubes, Link, Note, Scene, Stat, Tiles } from '.';
import { ReaderContext, type SceneControls } from '../../lesson/StepContext';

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
  // A scene left running under fake timers leaves jsdom's frame timer fake, and no
  // requestAnimationFrame fires again: unmount first and let that timer drain.
  cleanup();
  if (vi.isFakeTimers()) vi.advanceTimersByTime(100);
  setReduced(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Stat', () => {
  it('an icon prop renders an svg inside the stat card', () => {
    const { container } = render(
      <Scene label="s">
        <Stat id="t" label="DNS lookup" value="20 ms" icon="clock" />
        <Stat id="u" label="Plain" value="1" />
      </Scene>,
    );
    expect(stat(container, 't').querySelector('svg')).not.toBeNull();
    expect(stat(container, 'u').querySelector('svg')).toBeNull();
    expect(stat(container, 't').querySelector('dt')!.textContent).toBe('DNS lookup');
  });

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
    expect(container.querySelector('svg aside')).toBeNull();
  });

  it('notes and legend sit in a footer after the svg, not over it', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link from="a" to="b" packets />
        <Note title="Servers" corner="top-left">hi</Note>
      </Scene>,
    );
    const card = container.querySelector('[data-scene]')!;
    const svg = card.querySelector('svg')!;
    const footer = card.querySelector<HTMLElement>('[data-footer]')!;
    const note = card.querySelector<HTMLElement>('aside')!;
    const legend = card.querySelector<HTMLElement>('[data-legend]')!;
    expect(svg.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(footer).toContainElement(note);
    expect(footer).toContainElement(legend);
    expect(legend.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(note.hasAttribute('data-corner')).toBe(false);
    expect(card.querySelector('[data-corner]')).toBeNull();
  });
});

describe('controls', () => {
  it('Replay and Pause buttons carry icons and keep their names', () => {
    const { getByRole } = render(<Scene label="s"><Block id="a" x={0} y={0} /></Scene>);
    expect(getByRole('button', { name: 'Replay' }).querySelector('svg')).not.toBeNull();
    expect(getByRole('button', { name: 'Pause' }).querySelector('svg')).not.toBeNull();
  });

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

  it('the controls sit in the footer strip, never over the drawing', () => {
    const { container, getByRole } = render(<Scene label="s"><Block id="a" x={0} y={0} /></Scene>);
    const footer = container.querySelector<HTMLElement>('[data-footer]')!;
    expect(footer).toContainElement(getByRole('button', { name: 'Replay' }));
    expect(footer).toContainElement(getByRole('button', { name: 'Pause' }));
    expect(container.querySelector('[data-scene-stage] button')).toBeNull();
  });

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

  // Replay shows the previous scene for one frame (everything snapped, nothing animating), then the
  // current scene again, so every change since then plays out as it did the first time.
  const replay = (getByRole: (role: string, o: { name: string }) => HTMLElement) =>
    fireEvent.click(getByRole('button', { name: 'Replay' }));
  const nextFrame = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));
  const pointer = (c: HTMLElement, name: string) => c.querySelector(`[data-pointer="${name}"]`);

  it('Replay shows the previous scene, then drops in the pieces new since then', async () => {
    const scene = (withB: boolean) => (
      <Scene label="s">
        <Block id="a" x={withB ? 2 : 0} y={0} />
        {withB && <Block id="b" x={6} y={0} />}
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene(false));
    rerender(scene(true));
    const b = byId(container, 'b');
    replay(getByRole);
    expect(byId(container, 'b')).toBeNull();
    const a = byId(container, 'a');
    expect(a).not.toBeNull();
    await nextFrame();
    expect(byId(container, 'a')).toBe(a); // a moves on from the previous scene, it is not dropped again
    expect(container.querySelectorAll('[data-id="b"]')).toHaveLength(1);
    expect(byId(container, 'b')).not.toBe(b);
    expect(b!.isConnected).toBe(false);
  });

  it('Replay with no previous scene builds the scene up from empty', async () => {
    const { container, getByRole } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
      </Scene>,
    );
    const a = byId(container, 'a');
    replay(getByRole);
    expect(byId(container, 'a')).toBeNull();
    await nextFrame();
    expect(byId(container, 'a')).not.toBeNull();
    expect(byId(container, 'a')).not.toBe(a);
  });

  it('Replay moves a Tiles pointer back to its previous index, then glides it on', async () => {
    const scene = (lo: number) => (
      <Scene label="s">
        <Tiles id="t" x={0} y={0} values={[1, 2, 3, 4]} highlight={[lo]} pointers={{ lo }} />
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene(0));
    rerender(scene(2));
    expect(pointer(container, 'lo')!.getAttribute('data-index')).toBe('2');
    replay(getByRole);
    const pin = pointer(container, 'lo')!;
    expect(pin.getAttribute('data-index')).toBe('0');
    expect(container.querySelector('[data-tile="0"]')!.hasAttribute('data-on')).toBe(true);
    await nextFrame();
    expect(pointer(container, 'lo')).toBe(pin); // the same pin, so it glides rather than reappears
    expect(pin.getAttribute('data-index')).toBe('2');
    expect(container.querySelector('[data-tile="0"]')!.hasAttribute('data-on')).toBe(false);
    expect(container.querySelector('[data-tile="2"]')!.hasAttribute('data-on')).toBe(true);
  });

  it('Replay turns a Block back to its previous status, then changes it again', async () => {
    const scene = (status: 'normal' | 'hot') => (
      <Scene label="s">
        <Block id="srv" x={0} y={0} variant="server" status={status} />
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene('normal'));
    rerender(scene('hot'));
    replay(getByRole);
    const srv = byId(container, 'srv')!;
    expect(srv.getAttribute('data-status')).toBe('normal');
    await nextFrame();
    expect(byId(container, 'srv')).toBe(srv); // same node, so its colour transitions
    expect(srv.getAttribute('data-status')).toBe('hot');
  });

  it('Replay shows a piece that left since the previous scene, then it leaves again', async () => {
    const scene = (withB: boolean) => (
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        {withB && <Block id="b" x={6} y={0} />}
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene(true));
    rerender(scene(false));
    const gone = () => {
      if (byId(container, 'b')) throw new Error('b is still on screen');
    };
    await waitFor(gone);
    replay(getByRole);
    expect(byId(container, 'b')).not.toBeNull();
    await nextFrame();
    await waitFor(gone);
    expect(byId(container, 'a')).not.toBeNull();
  });

  it('Replay shows the previous stat values, then re-flashes the changed ones', async () => {
    const scene = (v: string) => (
      <Scene label="s">
        <Stat id="n" label="n" value={v} />
        <Stat id="k" label="k" value="1" />
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene('1'));
    rerender(scene('2'));
    const n = stat(container, 'n');
    replay(getByRole);
    expect(stat(container, 'n').querySelector('dd')!.textContent).toBe('1');
    expect(stat(container, 'n').hasAttribute('data-changed')).toBe(false);
    const k = stat(container, 'k');
    await nextFrame();
    expect(stat(container, 'n')).not.toBe(n);
    expect(stat(container, 'n').querySelector('dd')!.textContent).toBe('2');
    expect(stat(container, 'n').getAttribute('data-changed')).toBe('true');
    expect(stat(container, 'k')).toBe(k);
  });

  it('Replay drops again only the members new since the previous scene', async () => {
    const scene = (n: number) => (
      <Scene label="s">
        <Cubes id="c" x={0} y={0} count={n} />
      </Scene>
    );
    const { container, rerender, getByRole } = render(scene(2));
    rerender(scene(4));
    rerender(scene(4)); // same scene again: the previous scene is still the 2-cube one
    replay(getByRole);
    expect(container.querySelectorAll('[data-member]')).toHaveLength(2);
    const old = member(container, 'c:1');
    await nextFrame();
    expect(member(container, 'c:1')).toBe(old);
    expect(container.querySelectorAll('[data-member]')).toHaveLength(4);
  });

  // Scenes A -> B (b arrives) -> C (only a Tiles array/object prop changes). C is a new scene, so
  // its previous scene is B: Replay shows b at once and does not drop it again.
  const tilesSteps = async (change: { highlight?: number[]; pointers?: Record<string, number> }) => {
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
    replay(r.getByRole);
    const b = byId(r.container, 'b');
    await nextFrame();
    return { before: b, after: byId(r.container, 'b') };
  };

  it('a scene that only changes Tiles highlight becomes the new scene', async () => {
    const { before, after } = await tilesSteps({ highlight: [2] });
    expect(before).not.toBeNull();
    expect(after).toBe(before);
  });

  it('a scene that only moves a Tiles pointer becomes the new scene', async () => {
    const { before, after } = await tilesSteps({ pointers: { lo: 2 } });
    expect(before).not.toBeNull();
    expect(after).toBe(before);
  });

  it('a mounted Scene registers its controls with the reader and clears them on unmount', async () => {
    let registered: SceneControls | null = null;
    const set = vi.fn((c: SceneControls | null) => void (registered = c));
    const { getByRole, container, unmount } = render(
      <ReaderContext.Provider value={{ current: 1, setDiagram: () => {}, setSceneControls: set }}>
        <Scene label="s">
          <Block id="a" x={0} y={0} />
        </Scene>
      </ReaderContext.Provider>,
    );
    expect(registered).not.toBeNull();
    act(() => registered!.togglePause());
    expect(getByRole('button', { name: 'Play' })).not.toBeNull();
    const a = byId(container, 'a');
    act(() => registered!.replay());
    expect(byId(container, 'a')).toBeNull(); // replay snapped to the (empty) previous scene
    await nextFrame();
    expect(byId(container, 'a')).not.toBe(a);
    unmount();
    expect(set).toHaveBeenLastCalledWith(null);
  });

  it('under reduced motion a Scene registers no controls', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    act(() => setReduced(true));
    const set = vi.fn();
    render(
      <ReaderContext.Provider value={{ current: 1, setDiagram: () => {}, setSceneControls: set }}>
        <Scene label="s" />
      </ReaderContext.Provider>,
    );
    expect(set).not.toHaveBeenCalledWith(expect.objectContaining({ replay: expect.any(Function) }));
  });

  it('Replay and Pause are disabled under reduced motion (nothing moves, no dots)', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {}); // Motion notes reduced motion is on
    act(() => setReduced(true));
    const { getByRole } = render(linked);
    expect((getByRole('button', { name: 'Replay' }) as HTMLButtonElement).disabled).toBe(true);
    expect((getByRole('button', { name: 'Pause' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
