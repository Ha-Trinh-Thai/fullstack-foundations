import type { Footprint } from './geometry';
import { groupLayout, MemberGroup } from './Cubes';
import { DRAWINGS } from './drawings';
import { usePieceValues } from './registry';

export interface CrowdProps {
  id: string;
  x: number;
  y: number;
  count: number;
  cols?: number;
}

/** One member: our person drawing filling a unit cell (the same drawing as `Block variant="person"`). */
const PERSON = DRAWINGS.person({ x: 0, y: 0, z: 0, w: 1, d: 1, h: 1 });

/** A crowd of people laid out like Cubes' grid, one per floor unit. */
export function Crowd({ id, count, cols = 4 }: CrowdProps) {
  const v = usePieceValues('Crowd', id);
  if (!v) return null;
  const { slots } = groupLayout('Crowd', id, count, cols);
  return <MemberGroup id={id} v={v} slots={slots} member={() => PERSON} />;
}
Crowd.iso = (p: CrowdProps): Footprint => {
  const { side, layers } = groupLayout('Crowd', p.id, p.count, p.cols ?? 4);
  return { x: p.x, y: p.y, z: 0, w: side, d: side, h: layers };
};
