import type { ReactNode } from 'react';
import type { Sized } from './geometry';
import { keyById, px, translate } from './geometry';
import s from './diagram.module.css';

export interface GroupProps {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  /** Children use the diagram's absolute grid coordinates. */
  children?: ReactNode;
}

export function Group({ id, x, y, w, h, title, children }: GroupProps) {
  return (
    <>
      <g data-id={id} className={s.pos} style={{ transform: translate(x, y) }}>
        <rect className={s.group} width={px(w)} height={px(h)} rx={12} />
        <text className={s.groupTitle} x={12} y={20}>
          {title}
        </text>
      </g>
      {keyById(children)}
    </>
  );
}
(Group as Sized).sizeOf = (p) => ({ w: p.w as number, h: p.h as number, shape: 'rect' });
