import { createContext, useContext, useId, useMemo } from 'react';
import type { ReactNode } from 'react';
import { collectRects, keyById, px, VIEW_H, VIEW_W, type Rect } from './geometry';
import s from './diagram.module.css';

interface DiagramCtx {
  rects: Map<string, Rect>;
  markerId: string;
}

const Ctx = createContext<DiagramCtx>({ rects: new Map(), markerId: '' });
export const useDiagram = () => useContext(Ctx);

export function Diagram({
  children,
  label,
  w,
  h,
}: {
  children?: ReactNode;
  label?: string;
  /** Canvas size in grid units (default 24 × 13.5). Smaller canvases render larger on screen. */
  w?: number;
  h?: number;
}) {
  const markerId = `dg-arrow-${useId().replace(/:/g, '')}`;
  const rects = useMemo(() => collectRects(children), [children]);
  return (
    <svg
      className={s.diagram}
      viewBox={`0 0 ${w ? px(w) : VIEW_W} ${h ? px(h) : VIEW_H}`}
      role="img"
      aria-label={label ?? 'Diagram'}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" className={s.arrowHead} />
        </marker>
      </defs>
      <Ctx.Provider value={{ rects, markerId }}>{keyById(children)}</Ctx.Provider>
    </svg>
  );
}
