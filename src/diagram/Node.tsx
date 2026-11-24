import type { Sized } from './geometry';
import { px, translate } from './geometry';
import s from './diagram.module.css';

export const NODE_SIZE = 1.5;

export interface NodeProps {
  id: string;
  x: number;
  y: number;
  label: string;
  status?: 'normal' | 'active' | 'done';
}

export function Node({ id, x, y, label, status = 'normal' }: NodeProps) {
  const r = px(NODE_SIZE) / 2;
  return (
    <g data-id={id} data-status={status} className={s.pos} style={{ transform: translate(x, y) }}>
      <circle className={s.shape} cx={r} cy={r} r={r - 1} />
      <text className={s.label} x={r} y={r} textAnchor="middle" dominantBaseline="central">
        {label}
      </text>
    </g>
  );
}
(Node as Sized).sizeOf = () => ({ w: NODE_SIZE, h: NODE_SIZE, shape: 'circle' });
