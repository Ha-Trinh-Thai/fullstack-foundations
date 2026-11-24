import { connect, warnOnce } from './geometry';
import { useDiagram } from './Diagram';
import s from './diagram.module.css';

export function Edge({ from, to, label }: { from: string; to: string; label?: string }) {
  const { rects } = useDiagram();
  const a = rects.get(from);
  const b = rects.get(to);
  if (!a || !b) {
    warnOnce(`<Edge from="${from}" to="${to}">: unknown id "${!a ? from : to}"`);
    return null;
  }
  const { x1, y1, x2, y2 } = connect(a, b);
  return (
    <g data-id={`${from}->${to}`} className={s.fade}>
      <line className={s.edge} x1={x1} y1={y1} x2={x2} y2={y2} />
      {label && (
        <text className={s.edgeLabel} x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} textAnchor="middle">
          {label}
        </text>
      )}
    </g>
  );
}
