import { motion } from 'motion/react';
import { project, type Footprint } from './geometry';
import { EXIT, useLive, useSceneValues, type SceneValues } from './registry';
import s from './iso.module.css';

export interface ZoneProps {
  id: string;
  x: number;
  y: number;
  w: number;
  d: number;
  title?: string;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

function outline(f: Footprint) {
  const pts = [project(f.x, f.y), project(f.x + f.w, f.y), project(f.x + f.w, f.y + f.d), project(f.x, f.y + f.d)];
  return `M${pts.map((p) => `${r1(p.sx)} ${r1(p.sy)}`).join(' L')} Z`;
}

function Title({ v, text }: { v: SceneValues; text: string }) {
  // Starts a little in from the front-left corner and runs along the front (y + d) edge.
  const x = useLive(v, (f) => r1(project(f.x + 0.4, f.y + f.d).sx));
  const y = useLive(v, (f) => r1(project(f.x + 0.4, f.y + f.d).sy));
  return (
    <motion.g style={{ x, y }}>
      <text className={s.zoneTitle} transform="rotate(30) translate(0 -6)">
        {text}
      </text>
    </motion.g>
  );
}

/** A dashed area on the floor, e.g. a tier of servers. */
export function Zone({ id, title }: ZoneProps) {
  const v = useSceneValues(id);
  return v ? <ZoneShape id={id} v={v} title={title} /> : null;
}
Zone.iso = (p: ZoneProps): Footprint => ({ x: p.x, y: p.y, z: 0, w: p.w, d: p.d, h: 0 });
Zone.layer = 'floor' as const;

function ZoneShape({ id, v, title }: { id: string; v: SceneValues; title?: string }) {
  const d = useLive(v, outline);
  return (
    <motion.g
      data-id={id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: EXIT }}
    >
      <motion.path className={s.zone} d={d} />
      {title && <Title v={v} text={title} />}
    </motion.g>
  );
}
