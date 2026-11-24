import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { warnOnce } from '../geometry';
import { boxCorners, C, memberSlots, project, staggerDelay, type Footprint, type Pt } from './geometry';
import { ENTER, EXIT, useLive, useScene, usePieceValues, type SceneValues } from './registry';
import s from './iso.module.css';

const r1 = (n: number) => Math.round(n * 10) / 10;
const poly = (ps: Pt[]) => `M${ps.map((p) => `${r1(p.sx)} ${r1(p.sy)}`).join(' L')} Z`;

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
 * group, with members dropping in (staggered from the previous count) and lifting away.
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
  // Count in the previous scene (0 if this group is new in this one), for Replay.
  const scene = useScene();
  const step = scene?.step ?? 0;
  const epoch = scene?.epoch ?? 0;
  const counts = useRef({ step, now: slots.length, before: 0 });
  if (counts.current.step !== step) counts.current = { step, now: slots.length, before: counts.current.now };
  counts.current.now = slots.length;
  // Replay: members past the previous scene's count get this epoch as their generation, which
  // remounts them in place (no exit) so they drop in again, staggered from that count.
  const gens = useRef({ epoch, byIndex: new Map<number, number>() });
  if (gens.current.epoch !== epoch) {
    gens.current.epoch = epoch;
    for (let i = counts.current.before; i < slots.length; i++) gens.current.byIndex.set(i, epoch);
  }
  for (const i of gens.current.byIndex.keys()) if (i >= slots.length) gens.current.byIndex.delete(i);
  const genOf = (i: number) => gens.current.byIndex.get(i) ?? 0;
  return (
    <motion.g data-id={id} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}>
      <motion.g style={{ x, y }}>
        <AnimatePresence>
          {paintSorted(slots).map(({ slot, i }) => {
            const at = project(slot.x, slot.y, slot.z);
            return (
              <g key={`${id}:${i}`} transform={`translate(${r1(at.sx)} ${r1(at.sy)})`}>
                <motion.g
                  key={genOf(i)}
                  data-member={`${id}:${i}`}
                  initial={{ y: -4 * C, opacity: 0 }}
                  animate={{
                    y: 0,
                    opacity: 1,
                    transition: {
                      ...ENTER,
                      delay: ENTER.delay! + staggerDelay(i, genOf(i) === epoch && epoch ? counts.current.before : first),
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

const UNIT = boxCorners({ x: 0, y: 0, z: 0, w: 1, d: 1, h: 1 });
const UNIT_PATHS = { top: poly(UNIT.top), left: poly(UNIT.left), right: poly(UNIT.right) };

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
