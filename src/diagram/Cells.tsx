import type { Sized } from './geometry';
import { px, translate, U } from './geometry';
import s from './diagram.module.css';

export interface CellsProps {
  id: string;
  x: number;
  y: number;
  values: (string | number)[];
  highlight?: number[];
  pointers?: Record<string, number>;
}

export function Cells({ id, x, y, values, highlight = [], pointers = {} }: CellsProps) {
  return (
    <g data-id={id} className={s.pos} style={{ transform: translate(x, y) }}>
      {values.map((v, i) => {
        const on = highlight.includes(i);
        return (
          <g key={i} data-cell={i} data-highlight={String(on)} transform={`translate(${px(i)} 0)`}>
            <rect className={on ? `${s.cell} ${s.cellOn}` : s.cell} width={U} height={U} />
            <text className={s.label} x={U / 2} y={U / 2} textAnchor="middle" dominantBaseline="central">
              {v}
            </text>
            <text className={s.index} x={U / 2} y={U + 14} textAnchor="middle">
              {i}
            </text>
          </g>
        );
      })}
      {Object.entries(pointers).map(([name, at]) => (
        <g key={name} data-id={`${id}:ptr:${name}`} className={s.pos} style={{ transform: translate(at, 0) }}>
          <text className={s.pointer} x={U / 2} y={-18} textAnchor="middle">
            {name}
          </text>
          <path className={s.pointerMark} d={`M${U / 2 - 5} -12 L${U / 2 + 5} -12 L${U / 2} -4 Z`} />
        </g>
      ))}
    </g>
  );
}
(Cells as Sized).sizeOf = (p) => ({ w: ((p.values as unknown[]) ?? []).length, h: 1, shape: 'rect' });
