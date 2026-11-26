import { useId, useRef } from 'react';
import { motion, useAnimationFrame, useIsPresent, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { warnOnce } from '../geometry';
import { project, type Footprint } from './geometry';
import { EXIT, useScene, useSceneValues, type SceneValues } from './registry';
import s from './iso.module.css';

export type LinkStatus = 'normal' | 'failed';
export type LinkKind = 'request' | 'response' | 'handshake' | 'event' | 'data';

export interface LinkProps {
  from: string;
  to: string;
  id?: string;
  label?: string;
  /** Flowing request dots: true = 1.5 dots/s, a number = that many dots/s. */
  packets?: boolean | number;
  status?: LinkStatus;
  /** What the dots carry; sets their colour and the scene legend entry. */
  kind?: LinkKind;
  /** false draws the line without an arrowhead (undirected edges); packets still flow from → to. */
  arrow?: boolean;
}

type Seg = { x1: number; y1: number; x2: number; y2: number };

const r1 = (n: number) => Math.round(n * 10) / 10;
/** Seconds a dot needs for the whole link, roughly; the exact value keeps the rate exact. */
const CROSSING = 2;
const DEFAULT_RATE = 1.5;

const read = (v: SceneValues): Footprint => ({
  x: v.x.get(),
  y: v.y.get(),
  z: v.z.get(),
  w: v.w.get(),
  d: v.d.get(),
  h: v.h.get(),
});

/**
 * Screen segment from the floor centre of `a` to where the floor line towards it meets
 * `b`'s footprint edge (both at the footprints' base height).
 */
function linkSegment(a: Footprint, b: Footprint): Seg {
  const ax = a.x + a.w / 2;
  const ay = a.y + a.d / 2;
  const bx = b.x + b.w / 2;
  const by = b.y + b.d / 2;
  const dx = ax - bx;
  const dy = ay - by;
  const t = dx === 0 && dy === 0 ? 0 : Math.min(dx ? b.w / 2 / Math.abs(dx) : Infinity, dy ? b.d / 2 / Math.abs(dy) : Infinity);
  const p1 = project(ax, ay, a.z);
  const p2 = project(bx + dx * t, by + dy * t, b.z);
  return { x1: r1(p1.sx), y1: r1(p1.sy), x2: r1(p2.sx), y2: r1(p2.sy) };
}

/**
 * Both ends' live values. While the link itself is exiting, an end that has already been
 * released from the registry keeps its last values, so the link fades instead of vanishing.
 */
function useEnds(from: string, to: string) {
  const a = useSceneValues(from);
  const b = useSceneValues(to);
  const present = useIsPresent();
  const last = useRef<[SceneValues, SceneValues]>();
  if (a && b) last.current = [a, b];
  return { ends: a && b ? ([a, b] as const) : present ? undefined : last.current, a, present };
}

/** A floor-level arrow between two pieces that stays attached while they move. */
export function Link({ from, to, id, label, packets, status = 'normal', kind = 'request', arrow = true }: LinkProps) {
  const { ends, a, present } = useEnds(from, to);
  if (!ends) {
    if (present) warnOnce(`<Link from="${from}" to="${to}">: unknown id "${a ? to : from}"`);
    return null;
  }
  const rate = packets === true ? DEFAULT_RATE : typeof packets === 'number' && packets > 0 ? packets : 0;
  return <LinkShape id={id ?? `${from}->${to}`} a={ends[0]} b={ends[1]} label={label} rate={rate} status={status} kind={kind} arrow={arrow} />;
}
Link.layer = 'links' as const;

interface ShapeProps {
  id: string;
  a: SceneValues;
  b: SceneValues;
  label?: string;
  rate: number;
  status: LinkStatus;
  kind: LinkKind;
  arrow: boolean;
}

function LinkShape({ id, a, b, label, rate, status, kind, arrow }: ShapeProps) {
  const scene = useScene();
  const markerId = `iso-link-${useId().replace(/:/g, '')}`;
  const seg = useTransform(() => linkSegment(read(a), read(b)));
  const d = useTransform(seg, (p) => `M${p.x1} ${p.y1} L${p.x2} ${p.y2}`);
  const showDots = rate > 0 && !scene?.reduced;
  return (
    <motion.g
      data-id={id}
      data-status={status}
      data-kind={kind}
      className={s.link}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: EXIT }}
    >
      {arrow && (
        <defs>
          <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path className={s.linkHead} d="M0 0 L10 5 L0 10 Z" />
          </marker>
        </defs>
      )}
      <motion.path
        data-line
        className={s.linkLine}
        d={d}
        markerEnd={arrow ? `url(#${markerId})` : undefined}
        initial={scene?.reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut', delay: 0.15 }}
      />
      {showDots && <Packets seg={seg} rate={rate} fade={status === 'failed'} />}
      {label && <LinkLabel seg={seg} text={label} />}
    </motion.g>
  );
}

function LinkLabel({ seg, text }: { seg: MotionValue<Seg>; text: string }) {
  const x = useTransform(seg, (p) => r1((p.x1 + p.x2) / 2));
  const y = useTransform(seg, (p) => r1((p.y1 + p.y2) / 2));
  return (
    <motion.g style={{ x, y }}>
      <text className={s.linkLabel} textAnchor="middle" dy={-6}>
        {text}
      </text>
    </motion.g>
  );
}

/** Dots spaced 1/rate seconds apart; the clock only runs while the scene plays. */
function Packets({ seg, rate, fade }: { seg: MotionValue<Seg>; rate: number; fade: boolean }) {
  const playing = useScene()?.playing ?? true;
  const clock = useMotionValue(0);
  useAnimationFrame((_, delta) => {
    if (playing) clock.set(clock.get() + delta / 1000);
  });
  const count = Math.max(1, Math.round(rate * CROSSING));
  const crossing = count / rate;
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Packet key={i} seg={seg} clock={clock} offset={i / count} crossing={crossing} fade={fade} />
      ))}
    </>
  );
}

interface PacketProps {
  seg: MotionValue<Seg>;
  clock: MotionValue<number>;
  offset: number;
  crossing: number;
  fade: boolean;
}

function Packet({ seg, clock, offset, crossing, fade }: PacketProps) {
  const t = useTransform(clock, (c) => (c / crossing + offset) % 1);
  const x = useTransform(() => r1(seg.get().x1 + (seg.get().x2 - seg.get().x1) * t.get()));
  const y = useTransform(() => r1(seg.get().y1 + (seg.get().y2 - seg.get().y1) * t.get()));
  // A failed request dies on the way: it fades over the last 40% of its trip.
  const opacity = useTransform(t, (p) => (fade ? Math.min(1, Math.max(0, (1 - p) / 0.4)) : 1));
  return <motion.circle data-packet className={s.packet} r={3} style={{ x, y, opacity }} />;
}
