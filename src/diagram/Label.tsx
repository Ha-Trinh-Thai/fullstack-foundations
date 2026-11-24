import type { ReactNode } from 'react';
import { translate } from './geometry';
import s from './diagram.module.css';

export function Label({ id, x, y, children }: { id?: string; x: number; y: number; children?: ReactNode }) {
  return (
    <g data-id={id} className={s.pos} style={{ transform: translate(x, y) }}>
      <text className={s.freeLabel} dominantBaseline="hanging">
        {children}
      </text>
    </g>
  );
}
