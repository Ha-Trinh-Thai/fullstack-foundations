import { connect, warnOnce } from './geometry';
import { useDiagram } from './Diagram';
import s from './diagram.module.css';

export interface ArrowProps {
  id?: string;
  from: string;
  to: string;
  label?: string;
  animated?: boolean;
}

export function Arrow({ id, from, to, label, animated }: ArrowProps) {
  const { rects, markerId } = useDiagram();
  const a = rects.get(from);
  const b = rects.get(to);
  if (!a || !b) {
    warnOnce(`<Arrow from="${from}" to="${to}">: unknown id "${!a ? from : to}"`);
    return null;
  }
  const { x1, y1, x2, y2 } = connect(a, b);
  const d = `M${x1} ${y1} L${x2} ${y2}`;
  return (
    <g data-id={id ?? `${from}->${to}`} className={s.fade}>
      <path className={s.arrow} d={d} markerEnd={`url(#${markerId})`} />
      {animated && (
        <circle r={5} className={s.packet}>
          <animateMotion dur="1.6s" repeatCount="indefinite" path={d} />
        </circle>
      )}
      {label && (
        <text className={s.edgeLabel} x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 8} textAnchor="middle">
          {label}
        </text>
      )}
    </g>
  );
}
