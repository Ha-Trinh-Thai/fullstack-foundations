import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SideResizer, SIDE_MIN, clampSide, useSideWidth } from './SideResizer';

/** A lesson box 1200px wide holding a side panel 360px wide, like the wide reader layout. */
function Harness({ initial = null as number | null }) {
  const [width, setWidth] = useState<number | null>(initial);
  const set = (w: number | null) => setWidth(w);
  return (
    <div
      data-testid="box"
      ref={(el) => {
        if (el) el.getBoundingClientRect = () => ({ width: 1200, left: 0, right: 1200 }) as DOMRect;
      }}
    >
      <SideResizer width={width} onChange={set} />
      <div
        data-side
        ref={(el) => {
          if (el) el.getBoundingClientRect = () => ({ width: 360, left: 840, right: 1200 }) as DOMRect;
        }}
      />
      <output data-testid="w">{width ?? 'auto'}</output>
    </div>
  );
}

const handle = () => screen.getByRole('separator', { name: 'Resize the side panel' });

// jsdom has no PointerEvent; a MouseEvent with a pointerId carries clientX and button.
if (typeof window.PointerEvent === 'undefined') {
  class FakePointerEvent extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
    }
  }
  vi.stubGlobal('PointerEvent', FakePointerEvent);
}

describe('clampSide', () => {
  test('keeps the panel between the minimum and what leaves the stage room', () => {
    expect(clampSide(100, 1200)).toBe(SIDE_MIN);
    expect(clampSide(500, 1200)).toBe(500);
    // 1200 wide: the stage keeps 520px (460 stage + padding and grip), so the panel tops out at 680.
    expect(clampSide(2000, 1200)).toBe(680);
    // A wide lesson box (big screen, or the course sidebar hidden) lets it pass the old 760 cap...
    expect(clampSide(2000, 1600)).toBe(1080);
    // ...up to the new ceiling of 1400.
    expect(clampSide(3000, 3000)).toBe(1400);
    // A box too small for both still gives the panel its minimum.
    expect(clampSide(500, 400)).toBe(SIDE_MIN);
  });
});

describe('SideResizer', () => {
  test('is a focusable vertical separator with its current value', () => {
    render(<Harness initial={400} />);
    const h = handle();
    expect(h).toHaveAttribute('aria-orientation', 'vertical');
    expect(h).toHaveAttribute('tabindex', '0');
    expect(h).toHaveAttribute('aria-valuenow', '400');
    expect(h).toHaveAttribute('aria-valuemin', String(SIDE_MIN));
  });

  test('ArrowLeft widens the panel, ArrowRight narrows it, from its drawn width when unset', () => {
    render(<Harness />);
    fireEvent.keyDown(handle(), { key: 'ArrowLeft' });
    expect(screen.getByTestId('w')).toHaveTextContent('384');
    fireEvent.keyDown(handle(), { key: 'ArrowRight' });
    fireEvent.keyDown(handle(), { key: 'ArrowRight' });
    expect(screen.getByTestId('w')).toHaveTextContent('336');
  });

  test('Home and End jump to the smallest and largest width', () => {
    render(<Harness initial={400} />);
    fireEvent.keyDown(handle(), { key: 'Home' });
    expect(screen.getByTestId('w')).toHaveTextContent(String(SIDE_MIN));
    fireEvent.keyDown(handle(), { key: 'End' });
    expect(screen.getByTestId('w')).toHaveTextContent('680');
  });

  test('arrow keys on the handle do not reach window listeners (they change steps there)', () => {
    const onWindowKey = vi.fn();
    window.addEventListener('keydown', onWindowKey);
    render(<Harness initial={400} />);
    fireEvent.keyDown(handle(), { key: 'ArrowLeft' });
    window.removeEventListener('keydown', onWindowKey);
    expect(onWindowKey).not.toHaveBeenCalled();
  });

  test('dragging left widens the panel by the distance moved, clamped', () => {
    render(<Harness initial={400} />);
    const h = handle();
    h.setPointerCapture = vi.fn();
    h.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(h, { clientX: 800, pointerId: 1, button: 0 });
    fireEvent.pointerMove(h, { clientX: 700, pointerId: 1 });
    expect(screen.getByTestId('w')).toHaveTextContent('500');
    fireEvent.pointerMove(h, { clientX: 0, pointerId: 1 });
    expect(screen.getByTestId('w')).toHaveTextContent('680');
    fireEvent.pointerUp(h, { clientX: 0, pointerId: 1 });
    // After release, moving does nothing.
    fireEvent.pointerMove(h, { clientX: 900, pointerId: 1 });
    expect(screen.getByTestId('w')).toHaveTextContent('680');
  });

  test('the limit follows the lesson box, not a guess about the left sidebar', () => {
    const before = window.innerWidth;
    window.innerWidth = 1200;
    try {
      render(<Harness initial={400} />);
      fireEvent.keyDown(handle(), { key: 'End' });
      expect(screen.getByTestId('w')).toHaveTextContent('680');
    } finally {
      window.innerWidth = before;
    }
  });

  test('pressing on the handle does not start a text selection', () => {
    render(<Harness initial={400} />);
    const ev = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
    handle().dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
  });

  test('double-click resets to the automatic width', () => {
    render(<Harness initial={500} />);
    fireEvent.doubleClick(handle());
    expect(screen.getByTestId('w')).toHaveTextContent('auto');
  });
});

describe('useSideWidth', () => {
  function Probe() {
    const [w, setW] = useSideWidth();
    return (
      <>
        <output data-testid="v">{w ?? 'auto'}</output>
        <button onClick={() => setW(512)}>set</button>
        <button onClick={() => setW(null)}>reset</button>
      </>
    );
  }

  beforeEach(() => localStorage.clear());

  test('remembers the width across visits and forgets it on reset', () => {
    const { unmount } = render(<Probe />);
    expect(screen.getByTestId('v')).toHaveTextContent('auto');
    act(() => screen.getByText('set').click());
    unmount();
    render(<Probe />);
    expect(screen.getByTestId('v')).toHaveTextContent('512');
    act(() => screen.getByText('reset').click());
    expect(localStorage.getItem('foundations:side-width')).toBeNull();
  });

  test('ignores a stored value that is not a number', () => {
    localStorage.setItem('foundations:side-width', 'wide');
    render(<Probe />);
    expect(screen.getByTestId('v')).toHaveTextContent('auto');
  });
});
