import { Children, isValidElement } from 'react';
import type { ReactNode } from 'react';

/** One grid unit in SVG pixels. The canvas is 24 × 13.5 units (960 × 540). */
export const U = 40;
export const VIEW_W = 960;
export const VIEW_H = 540;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  shape: 'rect' | 'circle';
}

/** Primitives that occupy space declare how big they are, so arrows can find their edges. */
export type Sized = { sizeOf?: (props: Record<string, unknown>) => Omit<Rect, 'x' | 'y'> };

export const px = (units: number) => units * U;
export const translate = (x: number, y: number) => `translate(${px(x)}px, ${px(y)}px)`;

/** Walks children (recursively through Groups) collecting id → rect in grid units. */
export function collectRects(children: ReactNode, into = new Map<string, Rect>()) {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const props = child.props as Record<string, unknown>;
    const sizeOf = (child.type as Sized).sizeOf;
    if (sizeOf && typeof props.id === 'string' && typeof props.x === 'number' && typeof props.y === 'number')
      into.set(props.id, { x: props.x, y: props.y, ...sizeOf(props) });
    if (props.children) collectRects(props.children as ReactNode, into);
  });
  return into;
}

/** Gives each element child a key equal to its id, so the same id keeps its DOM node between steps. */
export function keyById(children: ReactNode): ReactNode[] {
  return Children.toArray(children).map((child, i) => {
    if (!isValidElement(child)) return child;
    const p = child.props as { id?: unknown; from?: unknown; to?: unknown };
    const key =
      typeof p.id === 'string'
        ? `id:${p.id}`
        : typeof p.from === 'string' && typeof p.to === 'string'
          ? `id:${p.from}->${p.to}`
          : `i:${i}`;
    return { ...child, key };
  });
}

const centre = (r: Rect) => ({ x: px(r.x + r.w / 2), y: px(r.y + r.h / 2) });

/** Point where the segment from r's centre towards (tx, ty) leaves r's outline, in px. */
function exitPoint(r: Rect, tx: number, ty: number) {
  const c = centre(r);
  const dx = tx - c.x;
  const dy = ty - c.y;
  if (dx === 0 && dy === 0) return c;
  if (r.shape === 'circle') {
    const rad = px(Math.min(r.w, r.h)) / 2;
    const len = Math.hypot(dx, dy);
    return { x: c.x + (dx / len) * rad, y: c.y + (dy / len) * rad };
  }
  const hw = px(r.w) / 2;
  const hh = px(r.h) / 2;
  const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  return { x: c.x + dx * t, y: c.y + dy * t };
}

export function connect(a: Rect, b: Rect, gap = 0) {
  const ca = centre(a);
  const cb = centre(b);
  const p1 = exitPoint(a, cb.x, cb.y);
  const p2 = exitPoint(b, ca.x, ca.y);
  if (gap) {
    const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
    p2.x -= ((p2.x - p1.x) / len) * gap;
    p2.y -= ((p2.y - p1.y) / len) * gap;
  }
  const r = (n: number) => Math.round(n * 10) / 10;
  return { x1: r(p1.x), y1: r(p1.y), x2: r(p2.x), y2: r(p2.y) };
}

const warned = new Set<string>();
export function warnOnce(msg: string) {
  if (warned.has(msg)) return;
  warned.add(msg);
  console.warn(msg);
}
