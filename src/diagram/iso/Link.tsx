import { useContext, useId, useRef } from 'react';
import {
  motion,
  useAnimationFrame,
  useIsPresent,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { warnOnce } from '../geometry';
import {
  ELBOW_RADIUS,
  elbowBetween,
  straightBetween,
  type Footprint,
  type Route,
} from './geometry';
import { DiagramDefaultsContext, type LinkRoute } from './DiagramDefaults';
import { EXIT, useScene, useSceneValues, type SceneValues } from './registry';
import s from './iso.module.css';

export type LinkStatus = 'normal' | 'failed';
export type LinkKind = 'request' | 'response' | 'handshake' | 'event' | 'data';

export interface LinkProps {
  from: string;
  to: string;
  id?: string;
  /** Text on the line; a number (an edge weight) is shown as written. */
  label?: string | number;
  /** Flowing request dots: true = 1.5 dots/s, a number = that many dots/s. */
  packets?: boolean | number;
  status?: LinkStatus;
  /** What the dots carry; sets their colour and the scene legend entry. */
  kind?: LinkKind;
  /** false draws the line without an arrowhead (undirected edges); packets still flow from → to. */
  arrow?: boolean;
  /** 'elbow' runs along the floor axes with one rounded turn; default from the lesson's track. */
  route?: LinkRoute;
  /** Dashed line, e.g. a cached or optional path. */
  dashed?: boolean;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
/** Seconds a dot needs for the whole link, roughly; the exact value keeps the rate exact. */
const CROSSING = 2;
const DEFAULT_RATE = 1.5;
/** Dash and gap (px) of a dashed link. */
const DASH = '6 5';
/** Label pill: height, side padding and a mono glyph's advance at 11px (px). */
const PILL_H = 16;
const PILL_PAD = 7;
const GLYPH_W = 6.8;

const read = (v: SceneValues): Footprint => ({
  x: v.x.get(),
  y: v.y.get(),
  z: v.z.get(),
  w: v.w.get(),
  d: v.d.get(),
  h: v.h.get(),
});

const routeBetween = (a: Footprint, b: Footprint, route: LinkRoute): Route =>
  route === 'elbow' ? elbowBetween(a, b, ELBOW_RADIUS) : straightBetween(a, b);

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
export function Link({
  from,
  to,
  id,
  label,
  packets,
  status = 'normal',
  kind = 'request',
  arrow = true,
  route,
  dashed = false,
}: LinkProps) {
  const { ends, a, present } = useEnds(from, to);
  const defaults = useContext(DiagramDefaultsContext);
  if (!ends) {
    if (present) warnOnce(`<Link from="${from}" to="${to}">: unknown id "${a ? to : from}"`);
    return null;
  }
  const rate =
    packets === true ? DEFAULT_RATE : typeof packets === 'number' && packets > 0 ? packets : 0;
  const look = route ?? defaults.linkRoute;
  // Keyed by route: the path's motion value is computed from it, so a new route starts afresh.
  return (
    <LinkShape
      key={look}
      id={id ?? `${from}->${to}`}
      a={ends[0]}
      b={ends[1]}
      label={label}
      rate={rate}
      status={status}
      kind={kind}
      arrow={arrow}
      route={look}
      dashed={dashed}
    />
  );
}
Link.layer = 'links' as const;

interface ShapeProps {
  id: string;
  a: SceneValues;
  b: SceneValues;
  label?: string | number;
  rate: number;
  status: LinkStatus;
  kind: LinkKind;
  arrow: boolean;
  route: LinkRoute;
  dashed: boolean;
}

function LinkShape({ id, a, b, label, rate, status, kind, arrow, route, dashed }: ShapeProps) {
  const scene = useScene();
  const markerId = `iso-link-${useId().replace(/:/g, '')}`;
  // Recomputed whenever either end's values change, so the route follows moving pieces.
  const path = useTransform(() => routeBetween(read(a), read(b), route));
  const d = useTransform(path, (p) => p.d);
  // Motion draws a line in with its own dash array; a dashed line fades in with the group instead.
  const drawIn = !scene?.reduced && !dashed;
  const showDots = rate > 0 && !scene?.reduced;
  return (
    <motion.g
      data-id={id}
      data-status={status}
      data-kind={kind}
      data-route={route}
      data-dashed={dashed || undefined}
      className={s.link}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: EXIT }}
    >
      {arrow && (
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path className={s.linkHead} d="M0 0 L10 5 L0 10 Z" />
          </marker>
        </defs>
      )}
      <motion.path
        data-line
        className={s.linkLine}
        d={d}
        markerEnd={arrow ? `url(#${markerId})` : undefined}
        strokeDasharray={dashed ? DASH : undefined}
        {...(drawIn && {
          initial: { pathLength: 0 },
          animate: { pathLength: 1 },
          transition: { duration: 0.5, ease: 'easeOut', delay: 0.15 },
        })}
      />
      {label != null && label !== '' && <LinkLabel path={path} text={String(label)} />}
      {showDots && <Packets path={path} rate={rate} fade={status === 'failed'} />}
    </motion.g>
  );
}

/** A pill sitting on the route's midpoint (by length); dots pass over it. */
function LinkLabel({ path, text }: { path: MotionValue<Route>; text: string }) {
  const mid = useTransform(path, (p) => p.at(0.5));
  const x = useTransform(mid, (p) => r1(p.sx));
  const y = useTransform(mid, (p) => r1(p.sy));
  // Rough width: jsdom and SSR cannot measure text, and labels are short.
  const w = text.length * GLYPH_W + PILL_PAD * 2;
  return (
    <motion.g data-pill className={s.linkPill} style={{ x, y }}>
      <rect x={-w / 2} y={-PILL_H / 2} width={w} height={PILL_H} rx={PILL_H / 2} />
      <text className={s.linkLabel} textAnchor="middle" dominantBaseline="central">
        {text}
      </text>
    </motion.g>
  );
}

/** Dots spaced 1/rate seconds apart; the clock only runs while the scene plays. */
function Packets({ path, rate, fade }: { path: MotionValue<Route>; rate: number; fade: boolean }) {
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
        <Packet
          key={i}
          path={path}
          clock={clock}
          offset={i / count}
          crossing={crossing}
          fade={fade}
        />
      ))}
    </>
  );
}

interface PacketProps {
  path: MotionValue<Route>;
  clock: MotionValue<number>;
  offset: number;
  crossing: number;
  fade: boolean;
}

/** A dot walking the route by length, so its speed stays even round the elbow. */
function Packet({ path, clock, offset, crossing, fade }: PacketProps) {
  const t = useTransform(clock, (c) => (c / crossing + offset) % 1);
  const at = useTransform(() => path.get().at(t.get()));
  const x = useTransform(at, (p) => r1(p.sx));
  const y = useTransform(at, (p) => r1(p.sy));
  // A failed request dies on the way: it fades over the last 40% of its trip.
  const opacity = useTransform(t, (p) => (fade ? Math.min(1, Math.max(0, (1 - p) / 0.4)) : 1));
  return <motion.circle data-packet className={s.packet} r={3} style={{ x, y, opacity }} />;
}
