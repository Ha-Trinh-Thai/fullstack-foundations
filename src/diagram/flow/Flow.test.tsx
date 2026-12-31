import { startTransition, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Flow, type FlowHop, type FlowNode, DWELL, HOLD, TRAVEL } from './Flow';
import { ReaderContext, type SceneControls } from '../../lesson/StepContext';

const media = { reduce: false, listeners: new Set<() => void>() };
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
  cleanup();
  if (vi.isFakeTimers()) vi.advanceTimersByTime(100);
  media.reduce = false;
  media.listeners.forEach((l) => l());
  vi.useRealTimers();
});

const nodes: FlowNode[] = [
  { id: 'c', label: 'Client', x: 1, y: 4, kind: 'client' },
  { id: 's', label: 'Service', x: 9, y: 4, kind: 'server' },
  { id: 'd', label: 'Database', x: 17, y: 4, kind: 'db' },
];
const hops: FlowHop[] = [
  { from: 'c', to: 's', label: 'POST', note: 'The request arrives' },
  { at: 's', note: 'The service validates it', tag: { s: 'ok' } },
  { from: 's', to: 'd', label: 'INSERT', kind: 'data', note: 'It saves the row', set: { d: 'good' } },
  { from: 's', to: 'c', label: '201', kind: 'response', note: 'The client gets 201' },
];
const note = (c: HTMLElement) => c.querySelector('[data-flow-note]')!.textContent;
const frames = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe('Flow', () => {
  it('draws every node, an arrow per joined pair and one pip per hop', () => {
    const { container, getAllByRole } = render(<Flow label="f" nodes={nodes} hops={hops} />);
    expect(container.querySelectorAll('[data-node]')).toHaveLength(3);
    // c–s is used both ways but drawn once.
    expect(container.querySelectorAll('[data-line]')).toHaveLength(2);
    expect(getAllByRole('button', { name: /^Hop / })).toHaveLength(4);
    expect(note(container)).toBe('The request arrives');
  });

  it('keeps the message text clear of the boxes above and below a vertical arrow', () => {
    const column: FlowNode[] = [
      { id: 'top', label: 'Top', x: 2, y: 1 },
      { id: 'low', label: 'Low', x: 2, y: 7 },
    ];
    // Top spans y 40-120, Low spans 280-360; the pill is 22px high.
    const pillY = (c: HTMLElement) => {
      const at = c.querySelector('[data-message]')!.getAttribute('transform')!;
      const off = c.querySelector('[data-message] > g')!.getAttribute('transform')!;
      const y = (t: string) => Number(/, (-?[\d.]+)\)/.exec(t)![1]);
      return y(at) + y(off);
    };
    const { container, getByRole } = render(
      <Flow
        nodes={column}
        hops={[
          { from: 'low', to: 'top', label: 'up', note: 'Up' },
          { from: 'top', to: 'low', label: 'down', note: 'Down' },
        ]}
      />,
    );
    expect(pillY(container)).toBeLessThanOrEqual(280 - 11); // leaving Low upwards
    fireEvent.click(getByRole('button', { name: 'Hop 1: Up' }));
    expect(pillY(container)).toBeGreaterThanOrEqual(120 + 11); // arrived under Top
    fireEvent.click(getByRole('button', { name: 'Hop 2: Down' }));
    expect(pillY(container)).toBeLessThanOrEqual(280 - 11); // arrived above Low
  });

  it('keeps a long message in the gap between boxes that stand side by side', () => {
    const { container, getByRole } = render(
      <Flow
        nodes={[
          { id: 'l', label: 'Left', x: 1, y: 4 },
          { id: 'r', label: 'Right', x: 9, y: 4 },
        ]}
        hops={[{ from: 'l', to: 'r', label: 'POST /orders', note: 'Go' }]}
      />,
    );
    fireEvent.click(getByRole('button', { name: 'Hop 1: Go' }));
    const x = (sel: string) => Number(/\((-?[\d.]+)/.exec(container.querySelector(sel)!.getAttribute('transform')!)![1]);
    const half = Number(container.querySelector('[data-message] rect')!.getAttribute('width')) / 2;
    // Right starts at x = 360; its text is padded by at least 8px.
    expect(x('[data-message]') + x('[data-message] > g') + half).toBeLessThanOrEqual(360 + 8);
  });

  it('plays the hops in order and applies tags and tones once a message arrives', () => {
    vi.useFakeTimers();
    const { container } = render(<Flow nodes={nodes} hops={hops} />);
    const msg = () => container.querySelector('[data-message]');
    frames(TRAVEL / 2);
    expect(msg()).not.toBeNull();
    frames(TRAVEL / 2 + DWELL + 50);
    expect(note(container)).toBe('The service validates it');
    expect(container.querySelector('[data-node="s"]')!.textContent).toContain('ok');
    frames(1500 + TRAVEL / 2);
    expect(note(container)).toBe('It saves the row');
    expect(container.querySelector('[data-node="d"]')!.getAttribute('data-tone')).toBe('normal');
    frames(TRAVEL / 2 + 50);
    expect(container.querySelector('[data-node="d"]')!.getAttribute('data-tone')).toBe('good');
  });

  it('loops back to the first hop and clears tones after the hold', () => {
    vi.useFakeTimers();
    const { container } = render(<Flow nodes={nodes} hops={hops} />);
    frames(3 * (TRAVEL + DWELL) + 1500 + HOLD + 200);
    expect(note(container)).toBe('The request arrives');
    expect(container.querySelector('[data-node="d"]')!.getAttribute('data-tone')).toBe('normal');
  });

  it('Step plays one hop and pauses; a pip jumps to its hop', () => {
    vi.useFakeTimers();
    const { container, getByRole } = render(<Flow nodes={nodes} hops={hops} />);
    fireEvent.click(getByRole('button', { name: 'Step' }));
    frames(TRAVEL + 100);
    expect(getByRole('button', { name: 'Play' })).toBeInTheDocument();
    fireEvent.click(getByRole('button', { name: 'Step' }));
    frames(500);
    expect(note(container)).toBe('The service validates it');
    frames(5000);
    expect(note(container)).toBe('The service validates it');
    fireEvent.click(getByRole('button', { name: /^Hop 4/ }));
    expect(note(container)).toBe('The client gets 201');
    expect(getByRole('button', { name: /^Hop 4/ })).toHaveAttribute('aria-current', 'step');
  });

  it('starts a new flow at its first hop when a frame of the old one is still waiting', async () => {
    // Without act: React then renders a frame's update later than the click that swaps the flow.
    const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const wasAct = env.IS_REACT_ACT_ENVIRONMENT;
    env.IS_REACT_ACT_ENVIRONMENT = false;
    const queue = new Map<number, FrameRequestCallback>();
    let id = 0;
    let now = performance.now();
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => (queue.set(++id, f), id));
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((k) => void queue.delete(k));
    const frame = () => {
      const due = [...queue.values()];
      queue.clear();
      now += 100;
      due.forEach((f) => f(now));
    };
    const settle = () => new Promise((r) => setTimeout(r, 5));
    const short: FlowHop[] = [{ at: 's', note: 'A shorter flow' }, { at: 'd', note: 'Its end' }];
    function Page() {
      const [shown, setShown] = useState(hops);
      return (
        <>
          <button onClick={() => setShown(short)}>Swap</button>
          <Flow nodes={nodes} hops={shown} />
        </>
      );
    }
    const box = document.createElement('div');
    document.body.append(box);
    const root = createRoot(box);
    try {
      flushSync(() => root.render(<Page />));
      for (let i = 0; i < 200 && note(box) !== 'The client gets 201'; i++) {
        frame();
        await settle();
      }
      expect(note(box)).toBe('The client gets 201');

      // The browser gives a frame's update less urgency than a click; a transition does the same here.
      startTransition(frame);
      box.querySelector('button')!.click();
      await settle();
      expect(note(box)).toBe('A shorter flow');
      expect(frame).not.toThrow();
      await settle();
      expect(note(box)).toBe('A shorter flow');
      expect(queue.size).toBe(1);
    } finally {
      flushSync(() => root.unmount());
      box.remove();
      raf.mockRestore();
      caf.mockRestore();
      env.IS_REACT_ACT_ENVIRONMENT = wasAct;
    }
  });

  it('starts paused with reduced motion and Step moves one hop at a time', () => {
    media.reduce = true;
    media.listeners.forEach((l) => l());
    const { container, getByRole } = render(<Flow nodes={nodes} hops={hops} />);
    expect(getByRole('button', { name: 'Play' })).toBeDisabled();
    fireEvent.click(getByRole('button', { name: 'Step' }));
    expect(note(container)).toBe('The service validates it');
  });

  it('registers Replay and Pause with the reader', () => {
    vi.useFakeTimers();
    let controls: SceneControls | null = null;
    const { container, getByRole } = render(
      <ReaderContext.Provider value={{ current: 1, setDiagram: () => {}, setSceneControls: (c) => (controls = c) }}>
        <Flow nodes={nodes} hops={hops} />
      </ReaderContext.Provider>,
    );
    frames(TRAVEL + DWELL + 100);
    expect(note(container)).toBe('The service validates it');
    act(() => controls!.replay());
    expect(note(container)).toBe('The request arrives');
    act(() => controls!.togglePause());
    expect(getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });

  it('shows backticks in a note as code and leaves them out of the pip name', () => {
    const { container, getByRole } = render(
      <Flow nodes={nodes} hops={[{ from: 'c', to: 's', note: 'Use `x`' }]} />,
    );
    expect(container.querySelector('[data-flow-note] code')).toHaveTextContent('x');
    expect(getByRole('button', { name: 'Hop 1: Use x' })).toBeInTheDocument();
  });

  it('warns once about an unknown node id', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Flow nodes={nodes} hops={[{ from: 'c', to: 'nope', note: 'x' }]} />);
    expect(warn).toHaveBeenCalledWith('<Flow>: unknown node id "nope"');
    warn.mockRestore();
  });
});
