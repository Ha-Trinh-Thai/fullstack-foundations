import { project, type Footprint } from './geometry';
import { groupLayout, MemberGroup } from './Cubes';
import { usePieceValues } from './registry';
import s from './iso.module.css';

export interface CrowdProps {
  id: string;
  x: number;
  y: number;
  count: number;
  cols?: number;
}

/** A small person standing at the middle of a floor unit. */
function Person() {
  return (
    <g transform={`translate(0 ${project(0.5, 0.5).sy})`} className={s.person}>
      <path d="M-5 0 L-5 -10 Q0 -15 5 -10 L5 0 Z" />
      <circle cx={0} cy={-19} r={4.5} />
    </g>
  );
}

/** A crowd of people laid out like Cubes' grid, one per floor unit. */
export function Crowd({ id, count, cols = 4 }: CrowdProps) {
  const v = usePieceValues('Crowd', id);
  if (!v) return null;
  const { slots } = groupLayout('Crowd', id, count, cols);
  return <MemberGroup id={id} v={v} slots={slots} member={() => <Person />} />;
}
Crowd.iso = (p: CrowdProps): Footprint => {
  const { side, layers } = groupLayout('Crowd', p.id, p.count, p.cols ?? 4);
  return { x: p.x, y: p.y, z: 0, w: side, d: side, h: layers };
};
