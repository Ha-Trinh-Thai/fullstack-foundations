import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { warnOnce } from '../geometry';
import { C, memberSlots, project, roundedTop, softSides, staggerDelay, type Footprint } from './geometry';
import { ENTER, EXIT, useLive, useScene, usePieceValues, type SceneValues } from './registry';
import s from './iso.module.css';

const r1 = (n: number) => Math.round(n * 10) / 10;

type Slot = { x: number; y: number; z: number };

/** Slots for a group, plus its footprint size (one cols x cols layer, then stacked layers). */
export function groupLayout(kind: string, id: string, count: number, cols: number) {
  const { slots, clamped } = memberSlots(count, cols);
  if (clamped) warnOnce(`<${kind} id="${id}">: count ${count} clamped to 100`);
  const side = Math.min(Math.max(1, Math.floor(cols)), slots.length);
  const layers = slots.length ? slots[slots.length - 1].z + 1 : 0;
  return { slots, side, layers };
}

/** Back to front, so nearer members paint over farther ones. */
const paintSorted = (slots: Slot[]) =>
  slots.map((slot, i) => ({ slot, i })).sort((a, b) => a.slot.z - b.slot.z || a.slot.x + a.slot.y - (b.slot.x + b.slot.y));

/**
 * The shared body of Cubes and Crowd: one registered node whose live origin moves the whole
 * group, with members dropping in (staggered from the previous count) and lifting away. Replay
 * remounts the group at the previous scene's count, so the same stagger replays.
 */
export function MemberGroup({
  id,
  v,
  slots,
  member,
}: {
  id: string;
  v: SceneValues;
  slots: Slot[];
  member: (slot: Slot) => ReactNode;
}) {
  const origin = (f: Footprint) => project(f.x, f.y, f.z);
  const x = useLive(v, (f) => r1(origin(f).sx));
  const y = useLive(v, (f) => r1(origin(f).sy));
  // Members already on screen keep their place; only the ones past the previous count drop in.
  const previous = useRef(0);
  const first = previous.current;
  useEffect(() => {
    previous.current = slots.length;
  });
  const snapping = !!useScene()?.snapping;
  return (
    <motion.g data-id={id} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}>
      <motion.g style={{ x, y }}>
        <AnimatePresence initial={!snapping}>
          {paintSorted(slots).map(({ slot, i }) => {
            const at = project(slot.x, slot.y, slot.z);
            return (
              <g key={`${id}:${i}`} transform={`translate(${r1(at.sx)} ${r1(at.sy)})`}>
                <motion.g
                  data-member={`${id}:${i}`}
                  initial={{ y: -4 * C, opacity: 0 }}
                  animate={{
                    y: 0,
                    opacity: 1,
                    transition: {
                      ...ENTER,
                      delay: ENTER.delay! + staggerDelay(i, first),
                    },
                  }}
                  exit={{ y: -C, opacity: 0, transition: EXIT }}
                >
                  {member(slot)}
                </motion.g>
              </g>
            );
          })}
        </AnimatePresence>
      </motion.g>
    </motion.g>
  );
}

/** Corner radius of a unit cube's top face, in floor units. */
const UNIT_RADIUS = 0.12;
const UNIT: Footprint = { x: 0, y: 0, z: 0, w: 1, d: 1, h: 1 };
const UNIT_PATHS = { ...softSides(UNIT, UNIT_RADIUS), top: roundedTop(UNIT, UNIT_RADIUS) };

function UnitCube({ hatched }: { hatched: boolean }) {
  const scene = useScene();
  return (
    <>
      <path data-face="left" className={`${s.face} ${s.left}`} d={UNIT_PATHS.left} />
      <path
        data-face="right"
        className={`${s.face} ${s.right}`}
        d={UNIT_PATHS.right}
        style={hatched && scene ? { fill: `url(#${scene.hatchId})` } : undefined}
      />
      <path data-face="top" className={`${s.face} ${s.top}`} d={UNIT_PATHS.top} />
    </>
  );
}

export interface CubesProps {
  id: string;
  x: number;
  y: number;
  z?: number;
  count: number;
  cols?: number;
  tone?: 'plain' | 'hatched';
}

/** A pile of unit cubes: fills a cols x cols layer, then stacks upward. */
export function Cubes({ id, count, cols = 4, tone = 'plain' }: CubesProps) {
  const v = usePieceValues('Cubes', id);
  if (!v) return null;
  const { slots } = groupLayout('Cubes', id, count, cols);
  return <MemberGroup id={id} v={v} slots={slots} member={() => <UnitCube hatched={tone === 'hatched'} />} />;
}
Cubes.iso = (p: CubesProps): Footprint => {
  const { side, layers } = groupLayout('Cubes', p.id, p.count, p.cols ?? 4);
  return { x: p.x, y: p.y, z: p.z ?? 0, w: side, d: side, h: layers };
};
