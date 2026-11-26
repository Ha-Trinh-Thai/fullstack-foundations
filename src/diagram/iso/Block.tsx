import { motion } from 'motion/react';
import { boxCorners, C, project, type Footprint, type Pt } from './geometry';
import { ENTER, EXIT, useLive, useScene, usePieceValues, type SceneValues } from './registry';
import s from './iso.module.css';

export type BlockVariant = 'plain' | 'hatched' | 'server' | 'db' | 'cache' | 'queue'
  | 'client'
  | 'phone'
  | 'browser'
  | 'cdn'
  | 'gateway'
  | 'worker'
  | 'bucket'
  | 'lock'
  | 'dns';
/** `active` and `done` mark the current and the visited/settled node in algorithm scenes. */
export type BlockStatus = 'normal' | 'hot' | 'down' | 'active' | 'done';

export interface BlockProps {
  id: string;
  x: number;
  y: number;
  z?: number;
  w?: number;
  d?: number;
  h?: number;
  label?: string;
  variant?: BlockVariant;
  status?: BlockStatus;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const pt = (p: Pt) => `${r1(p.sx)} ${r1(p.sy)}`;
const poly = (ps: Pt[]) => `M${ps.map(pt).join(' L')} Z`;

/** Icons as polylines in a 16 x 16 box (y down), painted onto the front (y + d) face. */
const ICONS: Partial<Record<BlockVariant, [number, number][][]>> = {
  server: [
    [[2, 3], [14, 3], [14, 7], [2, 7], [2, 3]],
    [[2, 9], [14, 9], [14, 13], [2, 13], [2, 9]],
    [[4, 5], [5, 5]],
    [[4, 11], [5, 11]],
  ],
  cache: [[[9, 1], [3, 9], [8, 9], [7, 15], [13, 7], [8, 7], [9, 1]]],
  queue: [
    [[1, 5], [4, 5], [4, 11], [1, 11], [1, 5]],
    [[6, 5], [9, 5], [9, 11], [6, 11], [6, 5]],
    [[11, 5], [14, 5], [14, 11], [11, 11], [11, 5]],
  ],
  // client is a laptop
  client: [
    [[3, 3], [13, 3], [13, 10], [3, 10], [3, 3]],
    [[1, 12], [15, 12], [14, 14], [2, 14], [1, 12]],
  ],
  phone: [
    [[5, 1], [11, 1], [11, 15], [5, 15], [5, 1]],
    [[7, 13], [9, 13]],
  ],
  browser: [
    [[1, 3], [15, 3], [15, 13], [1, 13], [1, 3]],
    [[1, 6], [15, 6]],
    [[3, 4.5], [4, 4.5]],
  ],
  // a globe
  cdn: [
    [[8, 2], [12.2, 3.8], [14, 8], [12.2, 12.2], [8, 14], [3.8, 12.2], [2, 8], [3.8, 3.8], [8, 2]],
    [[2, 8], [14, 8]],
    [[8, 2], [8, 14]],
  ],
  // two gate posts with an arrow passing between them
  gateway: [
    [[3, 2], [3, 14]],
    [[13, 2], [13, 14]],
    [[5, 8], [11, 8]],
    [[9, 6], [11, 8], [9, 10]],
  ],
  // a cog: a ring with four teeth
  worker: [
    [[8, 4], [10.8, 5.2], [12, 8], [10.8, 10.8], [8, 12], [5.2, 10.8], [4, 8], [5.2, 5.2], [8, 4]],
    [[8, 1], [8, 4]],
    [[8, 12], [8, 15]],
    [[1, 8], [4, 8]],
    [[12, 8], [15, 8]],
  ],
  bucket: [
    [[2, 4], [14, 4], [12, 14], [4, 14], [2, 4]],
    [[3, 7], [13, 7]],
  ],
  lock: [
    [[3, 7], [13, 7], [13, 14], [3, 14], [3, 7]],
    [[5, 7], [5, 4], [6.5, 2], [9.5, 2], [11, 4], [11, 7]],
    [[8, 10], [8, 12]],
  ],
  // a name tree: a root over two children
  dns: [
    [[6, 1], [10, 1], [10, 4], [6, 4], [6, 1]],
    [[8, 4], [8, 7]],
    [[3, 7], [13, 7]],
    [[3, 7], [3, 10]],
    [[13, 7], [13, 10]],
    [[1, 10], [5, 10], [5, 14], [1, 14], [1, 10]],
    [[11, 10], [15, 10], [15, 14], [11, 14], [11, 10]],
  ],
};

function iconPath(lines: [number, number][][], f: Footprint) {
  const size = Math.min(0.8, f.h * 0.7, f.w * 0.5);
  const ox = f.x + (f.w - size) / 2;
  const oz = f.z + (f.h + size) / 2;
  return lines
    .map((l) => `M${l.map(([u, v]) => pt(project(ox + (u / 16) * size, f.y + f.d, oz - (v / 16) * size))).join(' L')}`)
    .join(' ');
}

function cylinder(f: Footprint) {
  const r = Math.min(f.w, f.d) / 2;
  const rx = r * Math.SQRT2 * project(1, 0).sx;
  const ry = r * Math.SQRT2 * project(1, 0).sy;
  const base = project(f.x + f.w / 2, f.y + f.d / 2, f.z);
  const top = project(f.x + f.w / 2, f.y + f.d / 2, f.z + f.h);
  const [L, R] = [r1(base.sx - rx), r1(base.sx + rx)];
  const [a, b] = [r1(rx), r1(ry)];
  return {
    body: `M${L} ${r1(top.sy)} L${L} ${r1(base.sy)} A${a} ${b} 0 0 0 ${R} ${r1(base.sy)} L${R} ${r1(top.sy)} Z`,
    lid: `M${L} ${r1(top.sy)} A${a} ${b} 0 1 0 ${R} ${r1(top.sy)} A${a} ${b} 0 1 0 ${L} ${r1(top.sy)} Z`,
  };
}

function Faces({ v, hatched }: { v: SceneValues; hatched: boolean }) {
  const scene = useScene();
  const top = useLive(v, (f) => poly(boxCorners(f).top));
  const left = useLive(v, (f) => poly(boxCorners(f).left));
  const right = useLive(v, (f) => poly(boxCorners(f).right));
  return (
    <>
      <motion.path data-face="left" className={`${s.face} ${s.left}`} d={left} />
      <motion.path
        data-face="right"
        className={`${s.face} ${s.right}`}
        d={right}
        style={hatched && scene ? { fill: `url(#${scene.hatchId})` } : undefined}
      />
      <motion.path data-face="top" className={`${s.face} ${s.top}`} d={top} />
    </>
  );
}

function Cylinder({ v }: { v: SceneValues }) {
  const body = useLive(v, (f) => cylinder(f).body);
  const lid = useLive(v, (f) => cylinder(f).lid);
  return (
    <g data-cylinder>
      <motion.path className={`${s.face} ${s.left}`} d={body} />
      <motion.path className={`${s.face} ${s.top}`} d={lid} />
    </g>
  );
}

function Icon({ v, lines }: { v: SceneValues; lines: [number, number][][] }) {
  const d = useLive(v, (f) => iconPath(lines, f));
  return <motion.path className={s.icon} d={d} />;
}

function TopLabel({ v, text }: { v: SceneValues; text: string }) {
  const at = (f: Footprint) => project(f.x + f.w / 2, f.y + f.d / 2, f.z + f.h);
  const x = useLive(v, (f) => r1(at(f).sx));
  const y = useLive(v, (f) => r1(at(f).sy));
  return (
    <motion.g style={{ x, y }}>
      <text className={s.label} textAnchor="middle" dominantBaseline="central">
        {text}
      </text>
    </motion.g>
  );
}

/** A box (or a cylinder for `db`) standing on the floor grid. */
export function Block({ id, label, variant = 'plain', status = 'normal' }: BlockProps) {
  const v = usePieceValues('Block', id);
  if (!v) return null;
  const icon = ICONS[variant];
  return (
    <g data-id={id} data-variant={variant} data-status={status} className={s.block}>
      <motion.g
        initial={{ y: -4 * C, opacity: 0 }}
        animate={{ y: 0, opacity: 1, transition: ENTER }}
        exit={{ y: -C, opacity: 0, transition: EXIT }}
      >
        {variant === 'db' ? <Cylinder v={v} /> : <Faces v={v} hatched={variant === 'hatched'} />}
        {icon && <Icon v={v} lines={icon} />}
        {label && <TopLabel v={v} text={label} />}
      </motion.g>
    </g>
  );
}
Block.iso = (p: BlockProps): Footprint => ({ x: p.x, y: p.y, z: p.z ?? 0, w: p.w ?? 2, d: p.d ?? 2, h: p.h ?? 1 });
