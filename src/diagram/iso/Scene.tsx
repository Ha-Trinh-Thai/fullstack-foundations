import { createContext, Fragment, isValidElement, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  MotionConfig,
  motionValue,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { keyById, warnOnce } from '../geometry';
import { bounds, C, changedStats, frame, paintOrder, project, type Footprint } from './geometry';
import { MOVE, SceneContext, type IsoLayer, type IsoPiece, type SceneState, type SceneValues } from './registry';
import { Stat } from './Stat';
import s from './iso.module.css';

const FIELDS = ['x', 'y', 'z', 'w', 'd', 'h'] as const;
const PAINTED: Exclude<IsoLayer, 'html'>[] = ['floor', 'links', 'pieces', 'overlay'];

interface Entry {
  el: ReactElement;
  layer: IsoLayer;
  id?: string;
  fp?: Footprint;
}

/** Reads each child's static `iso`/`layer` descriptor. Non-elements are dropped. */
function classify(children: ReactNode): Entry[] {
  const out: Entry[] = [];
  for (const el of keyById(children)) {
    if (!isValidElement(el)) continue;
    const piece = (typeof el.type === 'string' ? {} : el.type) as IsoPiece<Record<string, unknown>>;
    const props = el.props as Record<string, unknown>;
    const id = typeof props.id === 'string' ? props.id : undefined;
    const fp = (id !== undefined && piece.iso?.(props)) || undefined;
    out.push({ el, layer: piece.layer ?? 'pieces', id, fp });
  }
  return out;
}

/** Floor area under everything (at least w x d from the origin), padded by one unit. */
function floorOf(fps: Footprint[], w = 0, d = 0): Footprint {
  if (fps.length === 0 && !w && !d) return { x: 0, y: 0, z: 0, w: 8, d: 8, h: 0 };
  const x0 = Math.min(0, ...fps.map((f) => f.x)) - 1;
  const y0 = Math.min(0, ...fps.map((f) => f.y)) - 1;
  const x1 = Math.max(w, ...fps.map((f) => f.x + f.w)) + 1;
  const y1 = Math.max(d, ...fps.map((f) => f.y + f.d)) + 1;
  return { x: x0, y: y0, z: 0, w: x1 - x0, d: y1 - y0, h: 0 };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The view box hugs the pieces: headroom above for tags and pointer pins, and a minimum width so
 * a scene of one or two pieces is not blown up to the full column.
 */
const FRAMING = { pad: 24, top: 16, minWidth: 320 };

type Box = ReturnType<typeof frame>;

/**
 * The grid: a rect well past every edge of the view box (the current one and the one it glides
 * from) and of the floor, so the grid fills the scene edge to edge at every moment of the glide.
 */
function gridRect(floor: Footprint, boxes: Box[]): Box {
  const b = bounds([floor]);
  for (const v of boxes) {
    b.minX = Math.min(b.minX, v.x);
    b.minY = Math.min(b.minY, v.y);
    b.maxX = Math.max(b.maxX, v.x + v.width);
    b.maxY = Math.max(b.maxY, v.y + v.height);
  }
  const m = Math.max(b.maxX - b.minX, b.maxY - b.minY);
  return { x: b.minX - m, y: b.minY - m, width: b.maxX - b.minX + 2 * m, height: b.maxY - b.minY + 2 * m };
}

/**
 * Every child's key and props as data (arrays and plain objects included; functions and React
 * elements left out): equal strings mean the same scene.
 */
function signature(entries: Entry[]): string {
  const data = (_: string, v: unknown) => (typeof v === 'function' || isValidElement(v) ? undefined : v);
  return JSON.stringify(
    entries.map(({ el }) => [el.key, el.props]),
    data,
  );
}

/** What a scene looked like: Replay and the stat flash compare against the previous one. */
interface Snapshot {
  sig: string;
  targets: Map<string, Footprint>;
  stats: Map<string, string>;
  keys: Set<string>;
  box: Box;
}

/** Before the first scene: nothing on the floor, and the view already where it is going. */
function emptySnapshot(box: Box): Snapshot {
  return { sig: '', targets: new Map(), stats: new Map(), keys: new Set(), box };
}

/** Lets each mounted piece tell the Scene when it is finally gone (after its exit). */
const ReleaseCtx = createContext<(id: string) => void>(() => {});

/**
 * Holds one child in its layer. The outer key (the child's) is what AnimatePresence tracks;
 * a new `gen` remounts the child in place, with no exit, so Replay can drop it in again.
 */
function Piece({ id, gen, children }: { id?: string; gen: number; children: ReactNode }) {
  const release = useContext(ReleaseCtx);
  useLayoutEffect(() => (id === undefined ? undefined : () => release(id)), [id, release]);
  return <Fragment key={gen}>{children}</Fragment>;
}

export interface SceneProps {
  /** Read by screen readers. */
  label?: string;
  /** Minimum floor size in grid units; the view box frames the pieces whatever the floor. */
  w?: number;
  d?: number;
  children?: ReactNode;
}

export function Scene({ label, w, d, children }: SceneProps) {
  const uid = useId().replace(/:/g, '');
  const gridId = `iso-grid-${uid}`;
  const hatchId = `iso-hatch-${uid}`;
  const reduced = !!useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [epoch, setEpoch] = useState(0);

  const entries = classify(children);
  const targets = new Map<string, Footprint>();
  for (const e of entries) {
    if (!e.id || !e.fp) continue;
    if (targets.has(e.id)) warnOnce(`<Scene>: duplicate id "${e.id}"`);
    targets.set(e.id, e.fp);
  }

  // The registry lives as long as this Scene is mounted; a remount starts empty.
  const valuesRef = useRef<Map<string, SceneValues>>();
  const values = (valuesRef.current ??= new Map());
  const targetsRef = useRef(targets);
  targetsRef.current = targets;
  // New ids start at their target; their own enter motion brings them in.
  for (const [id, fp] of targets)
    if (!values.has(id))
      values.set(id, Object.fromEntries(FIELDS.map((k) => [k, motionValue(fp[k])])) as SceneValues);

  const releaseRef = useRef<(id: string) => void>();
  releaseRef.current ??= (id: string) => {
    if (!targetsRef.current.has(id)) valuesRef.current?.delete(id);
  };

  const floor = floorOf([...targets.values()], w, d);
  const box = frame([...targets.values()], FRAMING);

  // "Previous" is the scene on screen before this one: kept until the content changes again,
  // so rerenders of the same scene keep comparing against the same previous one.
  const sig = signature(entries);
  const histRef = useRef<{ current: Snapshot; previous: Snapshot | null; step: number }>();
  const hist = histRef.current;
  if (!hist || hist.current.sig !== sig) {
    const stats = new Map<string, string>();
    for (const e of entries)
      if (e.el.type === Stat && e.id) stats.set(e.id, String((e.el.props as { value: unknown }).value));
    const current: Snapshot = { sig, targets, stats, keys: new Set(entries.map((e) => String(e.el.key))), box };
    histRef.current = { current, previous: hist?.current ?? null, step: hist ? hist.step + 1 : 0 };
  }
  const { current: now, previous, step } = histRef.current!;
  const changed = changedStats(previous?.stats ?? new Map(), now.stats);

  // Replay generation per child key (0 = never replayed); a key that leaves forgets its own.
  const gensRef = useRef(new Map<string, number>());
  for (const key of gensRef.current.keys()) if (!now.keys.has(key)) gensRef.current.delete(key);

  // Existing ids spring from where they are to this step's target (only when the target changed,
  // so an unrelated rerender does not restart a running spring).
  const aimRef = useRef(new Map<string, Footprint>());
  useLayoutEffect(() => {
    const aim = aimRef.current;
    const transition = reduced ? { duration: 0 } : MOVE;
    for (const [id, fp] of targets) {
      const v = values.get(id)!;
      const was = aim.get(id);
      for (const k of FIELDS) if ((was ? was[k] : v[k].get()) !== fp[k]) animate(v[k], fp[k], transition);
      aim.set(id, fp);
    }
    for (const id of aim.keys()) if (!targets.has(id)) aim.delete(id);
  });
  useLayoutEffect(() => {
    const live = valuesRef.current!;
    return () => live.forEach((v) => FIELDS.forEach((k) => v[k].stop()));
  }, []);

  // Frame the pieces; the view box glides when content grows or shrinks.
  const vx = useMotionValue(box.x);
  const vy = useMotionValue(box.y);
  const vw = useMotionValue(box.width);
  const vh = useMotionValue(box.height);
  const viewBox = useTransform([vx, vy, vw, vh], (n: number[]) => n.map(r1).join(' '));
  const aimBoxRef = useRef(box);

  /**
   * Replay: values that existed in the previous scene jump back to their previous targets, the
   * view box to the previous frame, pieces new since then remount (new gen) so they drop in again,
   * changed stats remount (epoch in their key) so they flash again, and everything moves on.
   */
  const replay = () => {
    const from = histRef.current!.previous ?? emptySnapshot(aimBoxRef.current);
    const next = epoch + 1;
    for (const key of now.keys) if (!from.keys.has(key)) gensRef.current.set(key, next);
    for (const [id, fp] of targetsRef.current) {
      const v = values.get(id);
      if (!v) continue;
      const start = from.targets.get(id) ?? fp;
      for (const k of FIELDS) {
        v[k].jump(start[k]);
        if (start[k] !== fp[k]) animate(v[k], fp[k], MOVE);
      }
    }
    const to = aimBoxRef.current;
    const pairs: [typeof vx, number, number][] = [
      [vx, from.box.x, to.x],
      [vy, from.box.y, to.y],
      [vw, from.box.width, to.width],
      [vh, from.box.height, to.height],
    ];
    for (const [mv, a, b] of pairs) {
      mv.jump(a);
      if (a !== b) animate(mv, b, MOVE);
    }
    setEpoch(next);
  };
  useLayoutEffect(() => {
    const was = aimBoxRef.current;
    aimBoxRef.current = box;
    if (was.x === box.x && was.y === box.y && was.width === box.width && was.height === box.height) return;
    const transition = reduced ? { duration: 0 } : MOVE;
    const pairs: [typeof vx, number][] = [
      [vx, box.x],
      [vy, box.y],
      [vw, box.width],
      [vh, box.height],
    ];
    for (const [mv, to] of pairs) animate(mv, to, transition);
  });

  const layers = new Map<IsoLayer, Entry[]>(PAINTED.map((l) => [l, []]));
  const stats: Entry[] = [];
  const notes: Entry[] = [];
  for (const e of entries) {
    if (e.layer !== 'html') layers.get(e.layer)!.push(e);
    else (e.el.type === Stat ? stats : notes).push(e);
  }
  layers.get('pieces')!.sort((a, b) => (a.fp && b.fp ? paintOrder(a.fp, b.fp) : a.fp ? -1 : b.fp ? 1 : 0));

  const W = 2 * project(1, 0).sx;
  const grid = gridRect(floor, previous ? [box, previous.box] : [box]);
  const ctx: SceneState = { values, targets, playing, epoch, step, changed, reduced, hatchId };

  return (
    <MotionConfig reducedMotion="user">
      <SceneContext.Provider value={ctx}>
        <div data-scene className={s.scene}>
          {stats.length > 0 && (
            <dl data-stats className={s.stats}>
              {stats.map((e) => e.el)}
            </dl>
          )}
          <div className={s.stage}>
            <motion.svg
              className={s.svg}
              viewBox={viewBox}
              role="img"
              aria-label={label ?? 'Scene'}
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <pattern id={gridId} x={-W / 2} y={0} width={W} height={C} patternUnits="userSpaceOnUse">
                  <path className={s.gridLine} d={`M0 ${C / 2} L${W / 2} 0 L${W} ${C / 2} L${W / 2} ${C} Z`} />
                </pattern>
                <pattern id={hatchId} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect className={s.hatchBg} width={6} height={6} />
                  <path className={s.hatchLine} d="M1.5 0 V6" />
                </pattern>
              </defs>
              <rect
                data-floor
                className={s.floor}
                fill={`url(#${gridId})`}
                x={r1(grid.x)}
                y={r1(grid.y)}
                width={r1(grid.width)}
                height={r1(grid.height)}
              />
              <ReleaseCtx.Provider value={releaseRef.current}>
                {PAINTED.map((layer) => (
                  <g key={layer} data-layer={layer}>
                    <AnimatePresence>
                      {layers.get(layer)!.map(({ el, id, fp }) => (
                        <Piece key={el.key} id={id && fp ? id : undefined} gen={gensRef.current.get(String(el.key)) ?? 0}>
                          {el}
                        </Piece>
                      ))}
                    </AnimatePresence>
                  </g>
                ))}
              </ReleaseCtx.Provider>
            </motion.svg>
            <div className={s.controls}>
              <button type="button" className={s.control} onClick={replay} disabled={reduced}>
                Replay
              </button>
              <button
                type="button"
                className={s.control}
                aria-pressed={!playing}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? 'Pause' : 'Play'}
              </button>
            </div>
            {notes.map((e) => e.el)}
          </div>
        </div>
      </SceneContext.Provider>
    </MotionConfig>
  );
}
