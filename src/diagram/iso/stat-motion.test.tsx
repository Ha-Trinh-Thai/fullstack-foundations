import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Block, Scene, Stat } from '.';
import { ENTER, EXIT, TAG_ENTER } from './registry';
import { formatLike, parseLeadingNumber } from './Stat';

const dd = (c: HTMLElement) => c.querySelector('[data-stat="s"] dd')!;
const shown = (c: HTMLElement) => dd(c).querySelector('[aria-hidden="true"]')?.textContent ?? dd(c).textContent ?? '';
const view = (value: string | number) => (
  <Scene label="x">
    <Stat id="s" label="L" value={value} />
  </Scene>
);

afterEach(() => {
  cleanup();
  MotionGlobalConfig.skipAnimations = true;
  vi.useRealTimers();
});

describe('Stat count-up helpers', () => {
  it('parses a leading number with prefix and suffix', () => {
    expect(parseLeadingNumber('103 ms')).toMatchObject({ n: 103, suffix: ' ms', decimals: 0, commas: false });
    expect(parseLeadingNumber('2,400')).toMatchObject({ n: 2400, commas: true });
    expect(parseLeadingNumber('0.4375')).toMatchObject({ n: 0.4375, decimals: 4 });
    expect(parseLeadingNumber('30%')).toMatchObject({ n: 30, suffix: '%' });
    expect(parseLeadingNumber('fast')).toBeNull();
  });
  it('formats like the new value', () => {
    const p = parseLeadingNumber('2,400')!;
    expect(formatLike(p, 1800)).toBe('1,800');
    const d = parseLeadingNumber('0.4375')!;
    expect(formatLike(d, 0.2)).toBe('0.2000');
    expect(formatLike(parseLeadingNumber('120 ms')!, 110.4)).toBe('110 ms');
  });
});

describe('Stat count-up', () => {
  it('under skipAnimations the final value appears immediately', () => {
    const { container, rerender } = render(view('103 ms'));
    rerender(view('120 ms'));
    expect(dd(container).textContent).toBe('120 ms');
  });

  it('shows intermediate values, then the exact final string', async () => {
    MotionGlobalConfig.skipAnimations = false;
    const { container, rerender } = render(view('1,200'));
    expect(dd(container).textContent).toBe('1,200');
    rerender(view('2,400'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 120));
    });
    const mid = shown(container);
    expect(mid).toMatch(/^\d,\d{3}$/);
    const n = Number(mid.replace(',', ''));
    expect(n).toBeGreaterThan(1200);
    expect(n).toBeLessThan(2400);
    // accessible text is the final value while tweening
    expect(dd(container).textContent).toContain('2,400');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 600));
    });
    expect(dd(container).textContent).toBe('2,400');
  });

  it('non-numeric or unit-changing values swap without a tween', async () => {
    MotionGlobalConfig.skipAnimations = false;
    const { container, rerender } = render(view('fast'));
    rerender(view('slow'));
    expect(dd(container).textContent).toBe('slow');
    rerender(view('120 ms'));
    expect(dd(container).textContent).toBe('120 ms');
    rerender(view('2 s'));
    expect(dd(container).textContent).toBe('2 s');
  });

  it('keeps data-changed on a changed stat', () => {
    const { container, rerender } = render(view('1'));
    rerender(view('2'));
    expect(container.querySelector('[data-stat="s"]')!.getAttribute('data-changed')).toBe('true');
  });
});

describe('motion timings', () => {
  it('exports the reference-feel constants', () => {
    expect(EXIT).toMatchObject({ duration: 0.25, ease: 'easeIn' });
    expect(ENTER.delay).toBe(0.3);
    expect(TAG_ENTER.delay).toBeCloseTo(ENTER.delay! + 0.15);
    expect(TAG_ENTER.bounce).toBeGreaterThan(ENTER.bounce!);
  });
});

describe('Stat count-up fixes', () => {
  const wait = (ms: number) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

  it('an unchanged re-render after a change does not count up again', async () => {
    MotionGlobalConfig.skipAnimations = false;
    const { container, rerender } = render(view('1,200'));
    rerender(view('2,400'));
    await wait(600);
    expect(dd(container).textContent).toBe('2,400');
    rerender(view('2,400'));
    expect(dd(container).querySelector('[aria-hidden="true"]')).toBeNull();
    expect(dd(container).textContent).toBe('2,400');
  });

  it('a rapid second change starts from the number on screen', async () => {
    MotionGlobalConfig.skipAnimations = false;
    const { container, rerender } = render(view('0'));
    rerender(view('1000'));
    await wait(150);
    const mid = Number(shown(container));
    expect(mid).toBeGreaterThan(0);
    rerender(view('0'));
    const first = Number(shown(container));
    expect(first).toBeGreaterThan(0); // not snapped back to 1000
    expect(first).toBeLessThan(1000);
    expect(Math.abs(first - mid)).toBeLessThan(250);
    await wait(600);
    expect(dd(container).textContent).toBe('0');
  });

  it('a Replay of a step where the stat did not change does not count up', async () => {
    MotionGlobalConfig.skipAnimations = false;
    const withBlock = (
      <Scene label="x">
        <Stat id="s" label="L" value="2,400" />
        <Block id="b" x={0} y={0} />
      </Scene>
    );
    const { container, rerender, getByRole } = render(view('1,200'));
    rerender(view('2,400'));
    await wait(600);
    rerender(withBlock); // a new step; the stat keeps its value
    await wait(600);
    expect(container.querySelector('[data-stat="s"]')!.getAttribute('data-changed')).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Replay' }));
    await wait(50);
    expect(dd(container).querySelector('[aria-hidden="true"]')).toBeNull();
    expect(dd(container).textContent).toBe('2,400');
  });

  it('tweens negative and decimal values', async () => {
    MotionGlobalConfig.skipAnimations = false;
    const { container, rerender } = render(view('-1.0'));
    rerender(view('-3.0'));
    await wait(120);
    const n = Number(shown(container));
    expect(n).toBeLessThan(-1);
    expect(n).toBeGreaterThan(-3);
    expect(shown(container)).toMatch(/^-\d\.\d$/);
    await wait(600);
    expect(dd(container).textContent).toBe('-3.0');
  });
});
