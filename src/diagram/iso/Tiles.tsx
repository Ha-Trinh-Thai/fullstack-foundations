import { AnimatePresence, motion } from 'motion/react';
import { boxCorners, C, project, type Footprint, type Pt } from './geometry';
import { EXIT, MOVE, useLive, usePieceValues, useScene, type SceneValues } from './registry';
import s from './iso.module.css';

export interface TilesProps {
  id: string;
  x: number;
  y: number;
  values: (string | number)[];
  /** Indexes drawn raised. */
  highlight?: number[];
  /** Named pins above an index; the same name glides when its index changes. */
  pointers?: Record<string, number>;
}

const THICK = 0.25;
const RAISE = 0.25;
const PIN = 0.9;
const r1 = (n: number) => Math.round(n * 10) / 10;
const poly = (ps: Pt[]) => `M${ps.map((p) => `${r1(p.sx)} ${r1(p.sy)}`).join(' L')} Z`;

function Tile({ i, value, on }: { i: number; value: string | number; on: boolean }) {
  const c = boxCorners({ x: i, y: 0, z: 0, w: 1, d: 1, h: THICK });
  const label = project(i + 0.5, 0.5, THICK);
  return (
    <motion.g
      data-tile={i}
      {...(on ? { 'data-on': '' } : {})}
      className={s.tile}
      initial={{ y: -4 * C, opacity: 0 }}
      animate={{ y: on ? -RAISE * C : 0, opacity: 1, transition: MOVE }}
      exit={{ y: -C, opacity: 0, transition: EXIT }}
    >
      <path data-face="left" className={`${s.face} ${s.left}`} d={poly(c.left)} />
      <path data-face="right" className={`${s.face} ${s.right}`} d={poly(c.right)} />
      <path data-face="top" className={`${s.face} ${s.top}`} d={poly(c.top)} />
      <text className={s.label} x={r1(label.sx)} y={r1(label.sy)} textAnchor="middle" dominantBaseline="central">
        {value}
      </text>
    </motion.g>
  );
}

function Pin({ name, index }: { name: string; index: number }) {
  const at = project(index + 0.5, 0.5, THICK + PIN);
  return (
    <motion.g
      data-pointer={name}
      data-index={index}
      className={s.pin}
      initial={{ x: r1(at.sx), y: r1(at.sy) - 2 * C, opacity: 0 }}
      animate={{ x: r1(at.sx), y: r1(at.sy), opacity: 1, transition: MOVE }}
      exit={{ y: r1(at.sy) - C, opacity: 0, transition: EXIT }}
    >
      <path d="M-5 -6 L5 -6 L0 2 Z" />
      <text x={0} y={-10} textAnchor="middle">
        {name}
      </text>
    </motion.g>
  );
}

function Row({ v, values, highlight, pointers }: Required<Pick<TilesProps, 'values' | 'highlight' | 'pointers'>> & { v: SceneValues }) {
  const x = useLive(v, (f) => r1(project(f.x, f.y, f.z).sx));
  const y = useLive(v, (f) => r1(project(f.x, f.y, f.z).sy));
  const initial = !useScene()?.snapping;
  return (
    <motion.g style={{ x, y }}>
      <AnimatePresence initial={initial}>
        {values.map((value, i) => (
          <Tile key={`tile:${i}`} i={i} value={value} on={highlight.includes(i)} />
        ))}
      </AnimatePresence>
      <AnimatePresence initial={initial}>
        {Object.entries(pointers).map(([name, index]) => (
          <Pin key={name} name={name} index={index} />
        ))}
      </AnimatePresence>
    </motion.g>
  );
}

/** A row of value tiles (an array, a sorted list) with optional raised tiles and named pins. */
export function Tiles({ id, values, highlight = [], pointers = {} }: TilesProps) {
  const v = usePieceValues('Tiles', id);
  if (!v) return null;
  return (
    <motion.g data-id={id} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}>
      <Row v={v} values={values} highlight={highlight} pointers={pointers} />
    </motion.g>
  );
}
Tiles.iso = (p: TilesProps): Footprint => ({ x: p.x, y: p.y, z: 0, w: p.values.length, d: 1, h: THICK + RAISE });
