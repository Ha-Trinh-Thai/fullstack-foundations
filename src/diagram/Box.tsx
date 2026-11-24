import type { Sized } from './geometry';
import { px, translate } from './geometry';
import s from './diagram.module.css';

export type BoxVariant = 'server' | 'client' | 'db' | 'cache' | 'queue' | 'plain';
export type BoxStatus = 'normal' | 'hot' | 'down';

export interface BoxProps {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  label?: string;
  variant?: BoxVariant;
  status?: BoxStatus;
}

function Glyph({ variant }: { variant: BoxVariant }) {
  // Small icon in the top-left corner, drawn in a 16×16 box.
  switch (variant) {
    case 'server':
      return <path d="M2 3h12M2 8h12M2 13h12" />;
    case 'client':
      return <path d="M2 2h12v9H2z M6 14h4" />;
    case 'cache':
      return <path d="M9 1 3 9h5l-1 6 6-8H8z" />;
    case 'queue':
      return <path d="M1 4h4v8H1z M6 4h4v8H6z M11 4h4v8h-4z" />;
    default:
      return null;
  }
}

export function Box({ id, x, y, w = 3, h = 2, label, variant = 'plain', status = 'normal' }: BoxProps) {
  const W = px(w);
  const H = px(h);
  return (
    <g data-id={id} data-status={status} className={s.pos} style={{ transform: translate(x, y) }}>
      {variant === 'db' ? (
        <path
          className={s.shape}
          d={`M0 8 A${W / 2} 8 0 0 0 ${W} 8 V${H - 8} A${W / 2} 8 0 0 1 0 ${H - 8} Z M0 8 A${W / 2} 8 0 0 1 ${W} 8`}
        />
      ) : (
        <rect className={s.shape} width={W} height={H} rx={8} />
      )}
      <g className={s.glyph} transform="translate(8 8)">
        <Glyph variant={variant} />
      </g>
      {label && (
        <text className={s.label} x={W / 2} y={H / 2} textAnchor="middle" dominantBaseline="central">
          {label}
        </text>
      )}
    </g>
  );
}
(Box as Sized).sizeOf = (p) => ({ w: (p.w as number) ?? 3, h: (p.h as number) ?? 2, shape: 'rect' });
