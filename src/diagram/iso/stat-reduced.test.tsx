import { cleanup, render } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { Scene, Stat } from '.';

// Motion reads prefers-reduced-motion once per module, so this lives in its own file with the stub first.
beforeAll(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduced-motion'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  MotionGlobalConfig.skipAnimations = false;
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterAll(() => {
  MotionGlobalConfig.skipAnimations = true;
  vi.unstubAllGlobals();
});
afterEach(cleanup);

const view = (v: string) => (
  <Scene label="x">
    <Stat id="s" label="L" value={v} />
  </Scene>
);

it('reduced motion shows the final value immediately', () => {
  const { container, rerender } = render(view('1,200'));
  rerender(view('2,400'));
  expect(container.querySelector('[data-stat="s"] dd')!.textContent).toBe('2,400');
});
