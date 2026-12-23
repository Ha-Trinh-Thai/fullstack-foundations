import { AnimatePresence, motion } from 'motion/react';
import { warnOnce } from '../geometry';
import { C, project, roundedTop, softSides, type Footprint } from './geometry';
import { EXIT, MOVE, useLive, usePieceValues, useScene, type SceneValues } from './registry';
import s from './iso.module.css';

export interface TilesProps {
  id: string;
  x: number;
  y: number;
  values: (string | number)[];
  /**
   * One unique key per value: a tile follows its key, so the same key at a new index slides to
   * the new slot. Without keys (or with bad ones) tiles are keyed by index.
   */
  keys?: (string | number)[];
  /** Indexes drawn raised. */
  highlight?: number[];
  /** Named pins above an index; the same name glides when its index changes. */
  pointers?: Record<string, number>;
  /** Width of every tile in floor units (default 1); widen it for labels longer than ~6 characters. */
  w?: number;
}

const THICK = 0.25;
const RAISE = 0.25;
const PIN = 0.9;
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Corner radius of a tile's top face, in floor units. */
const TILE_RADIUS = 0.12;

// Every tile is drawn at slot 0 and offset to its slot, so a key that changes slot slides there.
function shape(w: number) {
  const slot: Footprint = { x: 0, y: 0, z: 0, w, d: 1, h: THICK };
  return { corners: { ...softSides(slot, TILE_RADIUS), top: roundedTop(slot, TILE_RADIUS) }, labelAt: project(w / 2, 0.5, THICK) };
}
const SHAPES = new Map<number, ReturnType<typeof shape>>();
const shapeFor = (w: number) => SHAPES.get(w) ?? SHAPES.set(w, shape(w)).get(w)!;

interface TileProps {
  k: string | number;
  i: number;
  value: string | number;
  on: boolean;
  w: number;
}

function Tile({ k, i, value, on, w }: TileProps) {
  const scene = useScene();
  const { corners, labelAt } = shapeFor(w);
  const slot = project(i * w, 0, 0);
  const [x, y] = [r1(slot.sx), r1(slot.sy)];
  // Replay's snapping frame mounts tiles in place (AnimatePresence initial={false}); then they
  // move like other pieces. Reduced motion jumps.
  const move = scene?.reduced ? { duration: 0 } : MOVE;
  return (
    <motion.g
      data-key={k}
      data-tile={i}
      {...(on ? { 'data-on': '' } : {})}
      className={s.tile}
      initial={{ x, y: y - 4 * C, opacity: 0 }}
      animate={{ x, y: on ? y - RAISE * C : y, opacity: 1, transition: move }}
      exit={{ x, y: y - C, opacity: 0, transition: EXIT }}
    >
      <path data-face="left" className={`${s.face} ${s.left}`} d={corners.left} />
      <path data-face="right" className={`${s.face} ${s.right}`} d={corners.right} />
      <path data-face="top" className={`${s.face} ${s.top}`} d={corners.top} />
      <text className={s.label} x={r1(labelAt.sx)} y={r1(labelAt.sy)} textAnchor="middle" dominantBaseline="central">
        {value}
      </text>
    </motion.g>
  );
}

/** Vertical gap between pins that point at the same slot, in pixels. */
const PIN_STACK = 16;

function Pin({ name, index, stack, w }: { name: string; index: number; stack: number; w: number }) {
  const base = project((index + 0.5) * w, 0.5, THICK + PIN);
  const at = { sx: base.sx, sy: base.sy - stack * PIN_STACK };
  return (
    <motion.g
      data-pointer={name}
      data-index={index}
      data-stack={stack}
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

/** Pins on the same slot get increasing stack levels in the order they are listed. */
function stackPins(pointers: Record<string, number>): [string, number, number][] {
  const seen = new Map<number, number>();
  return Object.entries(pointers).map(([name, index]) => {
    const stack = seen.get(index) ?? 0;
    seen.set(index, stack + 1);
    return [name, index, stack];
  });
}

type RowProps = Required<Pick<TilesProps, 'values' | 'highlight' | 'pointers' | 'w'>> & { v: SceneValues; keys: (string | number)[] };

function Row({ v, values, keys, highlight, pointers, w }: RowProps) {
  const x = useLive(v, (f) => r1(project(f.x, f.y, f.z).sx));
  const y = useLive(v, (f) => r1(project(f.x, f.y, f.z).sy));
  const initial = !useScene()?.snapping;
  return (
    <motion.g style={{ x, y }}>
      <AnimatePresence initial={initial}>
        {values.map((value, i) => (
          <Tile key={`tile:${keys[i]}`} k={keys[i]} i={i} value={value} on={highlight.includes(i)} w={w} />
        ))}
      </AnimatePresence>
      <AnimatePresence initial={initial}>
        {stackPins(pointers).map(([name, index, stack]) => (
          <Pin key={name} name={name} index={index} stack={stack} w={w} />
        ))}
      </AnimatePresence>
    </motion.g>
  );
}

/** `keys` when they are one unique key per value; otherwise a warning and index keys. */
function tileKeys(id: string, values: TilesProps['values'], keys: TilesProps['keys']) {
  const index = values.map((_, i) => i);
  if (!keys) return index;
  if (keys.length === values.length && new Set(keys.map(String)).size === keys.length) return keys;
  warnOnce(`Tiles "${id}": keys must be unique and match values (got ${keys.length} keys for ${values.length} values)`);
  return index;
}

/** A row of value tiles (an array, a sorted list) with optional raised tiles and named pins. */
export function Tiles({ id, values, keys, highlight, pointers, w }: TilesProps) {
  const v = usePieceValues('Tiles', id);
  if (!v) return null;
  return (
    <motion.g data-id={id} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}>
      <Row v={v} values={values} keys={tileKeys(id, values, keys)} highlight={highlight ?? []} pointers={pointers ?? {}} w={w ?? 1} />
    </motion.g>
  );
}

/**
 * Extra pixels that keep a tag over the first tile clear of the pins near it. Slots run down and to
 * the right, so only pins on the first few can be in the way.
 */
function clearPins(pointers: Record<string, number>, w: number): number {
  let lift = 0;
  for (const [, index, stack] of stackPins(pointers))
    if (index * w <= 2.5) lift = Math.max(lift, 32 + stack * PIN_STACK - (index * w * C) / 2);
  return r1(lift);
}

// The tag sits over the first tile, the topmost one: in the middle it would hide the tile before it.
// It grows to the left, because a row behind this one starts up and to the right.
Tiles.iso = (p: TilesProps): Footprint => ({
  x: p.x,
  y: p.y,
  z: 0,
  w: p.values.length * (p.w ?? 1),
  d: 1,
  h: THICK + RAISE,
  tag: { dx: (p.w ?? 1) / 2, lift: clearPins(p.pointers ?? {}, p.w ?? 1), right: project(p.w ?? 1, 0).sx },
});
