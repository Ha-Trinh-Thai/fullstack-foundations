import { useCallback, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import s from './LessonPage.module.css';

/** Narrowest the side panel may get, and the widest it may ever get. */
export const SIDE_MIN = 300;
export const SIDE_MAX = 760;
/** Room the stage keeps when the panel grows. */
const STAGE_MIN = 460;
const KEY_STEP = 24;
/** Window width where the two-column reader (and this handle) appears; see LessonPage.module.css. */
const WIDE = 1100;
const STORE_KEY = 'foundations:side-width';

/** Clamp a panel width to what fits a lesson box `boxWidth` wide. */
export function clampSide(width: number, boxWidth: number): number {
  const max = Math.max(SIDE_MIN, Math.min(SIDE_MAX, boxWidth - STAGE_MIN));
  return Math.round(Math.min(max, Math.max(SIDE_MIN, width)));
}

function readStored(): number | null {
  try {
    const n = Number(localStorage.getItem(STORE_KEY));
    return localStorage.getItem(STORE_KEY) !== null && Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

/** The side panel width the reader chose (null = the layout's automatic width), remembered. */
export function useSideWidth(): [number | null, (w: number | null) => void] {
  const [width, setWidth] = useState<number | null>(readStored);
  const set = useCallback((w: number | null) => {
    setWidth(w);
    try {
      if (w === null) localStorage.removeItem(STORE_KEY);
      else localStorage.setItem(STORE_KEY, String(w));
    } catch {
      /* storage unavailable: the width still applies for this visit */
    }
  }, []);
  return [width, set];
}

/**
 * The drag handle between the stage and the side panel (wide screens only). Drag it, or focus it
 * and use the arrow keys (Left widens the panel), Home/End for the limits; double-click resets.
 */
export function SideResizer({
  width,
  onChange,
}: {
  width: number | null;
  onChange: (w: number | null) => void;
}) {
  const drag = useRef<{ x: number; w: number; box: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const measure = (el: HTMLElement) => {
    // The layout CSS also caps the panel at 100vw - 770px; match it in the wide layout so the
    // handle never asks for more than the page will draw.
    const viewportBox = window.innerWidth >= WIDE ? window.innerWidth - 310 : Infinity;
    const box = Math.min(el.parentElement?.getBoundingClientRect().width ?? 0, viewportBox);
    const side = el.parentElement?.querySelector<HTMLElement>('[data-side]');
    const drawn = side?.getBoundingClientRect().width ?? SIDE_MIN;
    return { box, current: width ?? Math.round(drawn) };
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const { box, current } = measure(e.currentTarget);
    let next: number | null = null;
    if (e.key === 'ArrowLeft') next = current + KEY_STEP;
    else if (e.key === 'ArrowRight') next = current - KEY_STEP;
    else if (e.key === 'Home') next = SIDE_MIN;
    else if (e.key === 'End') next = SIDE_MAX;
    if (next === null) return;
    // The reader uses bare arrow keys to change steps; keep them here.
    e.preventDefault();
    e.stopPropagation();
    onChange(clampSide(next, box));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const { box, current } = measure(e.currentTarget);
    drag.current = { x: e.clientX, w: current, box };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    e.preventDefault();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    onChange(clampSide(d.w + (d.x - e.clientX), d.box));
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setDragging(false);
  };

  return (
    <div
      className={s.resizer}
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the side panel"
      aria-valuemin={SIDE_MIN}
      aria-valuemax={SIDE_MAX}
      aria-valuenow={width ?? undefined}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      data-dragging={dragging || undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      // Text selection starts on mousedown, which preventing pointerdown does not stop.
      onMouseDown={(e) => e.preventDefault()}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onDoubleClick={() => onChange(null)}
    />
  );
}
