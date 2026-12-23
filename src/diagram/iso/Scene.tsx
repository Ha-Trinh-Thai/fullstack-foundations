import { createContext, isValidElement, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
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
import { bounds, C, changedStats, frame, paintOrder, project, type Bounds, type Footprint } from './geometry';
import { MOVE, SceneContext, type IsoLayer, type IsoPiece, type SceneState, type SceneValues } from './registry';
import { Legend } from './Legend';
import { Link, type LinkKind } from './Link';
import { Icon } from '../../ui/Icon';
import { Block, labelBounds, type BlockProps } from './Block';
import { Stat } from './Stat';
import { Tag, tagBounds, type TagProps } from './Tag';
import { ReaderContext } from '../../lesson/StepContext';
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

/**
 * What a scene looked like, children included: the stat flash compares against the previous one,
 * and Replay renders the previous one again before the current one.
 */
interface Snapshot {
  sig: string;
  entries: Entry[];
  targets: Map<string, Footprint>;
  stats: Map<string, string>;
  box: Box;
}

/** Before the first scene: nothing on the floor, and the view already where it is going. */
function emptySnapshot(box: Box): Snapshot {
  return { sig: '', entries: [], targets: new Map(), stats: new Map(), box };
}

/** Child ids and their target footprints. */
function targetsOf(entries: Entry[]): Map<string, Footprint> {
  const targets = new Map<string, Footprint>();
  for (const e of entries) {
    if (!e.id || !e.fp) continue;
    if (targets.has(e.id)) warnOnce(`<Scene>: duplicate id "${e.id}"`);
    targets.set(e.id, e.fp);
  }
  return targets;
}

/** Screen boxes of the block labels and tags, which can be wider than the pieces they belong to. */
function textBounds(entries: Entry[], targets: Map<string, Footprint>): Bounds[] {
  const out: Bounds[] = [];
  for (const { el, id } of entries) {
    if (el.type === Tag) {
      const props = el.props as TagProps;
      const fp = targets.get(props.for);
      if (fp) out.push(tagBounds(props, fp));
    } else if (el.type === Block && id) {
      const fp = targets.get(id);
      const b = fp && labelBounds(el.props as BlockProps, fp);
      if (b) out.push(b);
    }
  }
  return out;
}

/** Lets each mounted piece tell the Scene when it is finally gone (after its exit). */
const ReleaseCtx = createContext<(id: string) => void>(() => {});

/** Holds one child in its layer; its key (the child's) is what AnimatePresence tracks. */
function Piece({ id, children }: { id?: string; children: ReactNode }) {
  const release = useContext(ReleaseCtx);
  useLayoutEffect(() => (id === undefined ? undefined : () => release(id)), [id, release]);
  return <>{children}</>;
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
  const stageRef = useRef<HTMLDivElement>(null);

  // "Previous" is the scene on screen before this one: kept until the content changes again,
  // so rerenders of the same scene keep comparing against the same previous one.
  const live = classify(children);
  const sig = signature(live);
  const histRef = useRef<{ current: Snapshot; previous: Snapshot | null; step: number }>();
  const hist = histRef.current;
  if (!hist || hist.current.sig !== sig) {
    const targets = targetsOf(live);
    const stats = new Map<string, string>();
    for (const e of live)
      if (e.el.type === Stat && e.id) stats.set(e.id, String((e.el.props as { value: unknown }).value));
    const box = frame([...targets.values()], { ...FRAMING, text: textBounds(live, targets) });
    const current: Snapshot = { sig, entries: live, targets, stats, box };
    histRef.current = { current, previous: hist?.current ?? null, step: hist ? hist.step + 1 : 0 };
  }
  const { current: now, previous, step } = histRef.current!;

  // Replay first shows the previous scene for a frame, everything snapped to it (`snapping`), then
  // this scene again, so every change since then (moves, prop changes, arrivals, departures) plays
  // out as it did. `epoch` counts replays: the layers remount on each one.
  const [replayState, setReplayState] = useState({ epoch: 0, snapping: false, step: -1 });
  const { epoch } = replayState;
  const snapping = replayState.snapping && replayState.step === step;
  const shown = snapping ? (previous ?? emptySnapshot(now.box)) : now;
  const entries = shown === now ? live : shown.entries;
  const { targets, box } = shown;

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
  // While snapping nothing flashes; the changed stats flash once the current scene is back.
  const changed = snapping ? new Set<string>() : changedStats(previous?.stats ?? null, now.stats);

  // Existing ids spring from where they are to this step's target (only when the target changed,
  // so an unrelated rerender does not restart a running spring). Snapping jumps instead.
  const aimRef = useRef(new Map<string, Footprint>());
  useLayoutEffect(() => {
    const aim = aimRef.current;
    const transition = reduced ? { duration: 0 } : MOVE;
    for (const [id, fp] of targets) {
      const v = values.get(id)!;
      const was = aim.get(id);
      for (const k of FIELDS)
        if (snapping) v[k].jump(fp[k]);
        else if ((was ? was[k] : v[k].get()) !== fp[k]) animate(v[k], fp[k], transition);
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

  const replay = () => setReplayState((r) => ({ epoch: r.epoch + 1, snapping: true, step }));
  const togglePause = () => setPlaying((p) => !p);

  // The reader's R and Space keys drive these while this scene is mounted (not under reduced
  // motion, where the buttons are disabled too). The registered functions stay the same; they
  // call the latest replay, which knows the current step.
  const { setSceneControls } = useContext(ReaderContext);
  const replayRef = useRef(replay);
  replayRef.current = replay;
  useEffect(() => {
    if (reduced || !setSceneControls) return;
    setSceneControls({ replay: () => replayRef.current(), togglePause: () => setPlaying((p) => !p) });
    return () => setSceneControls(null);
  }, [reduced, setSceneControls]);
  // One frame on the previous scene, then back to this one. Styles are resolved first so CSS
  // transitions (a block's status colour) run from the previous scene's values.
  useEffect(() => {
    if (!snapping) return;
    const raf = requestAnimationFrame(() => {
      stageRef.current?.getBoundingClientRect();
      setReplayState((r) => ({ ...r, snapping: false }));
    });
    return () => cancelAnimationFrame(raf);
  }, [snapping, epoch]);
  useLayoutEffect(() => {
    const was = aimBoxRef.current;
    aimBoxRef.current = box;
    const pairs: [typeof vx, number][] = [
      [vx, box.x],
      [vy, box.y],
      [vw, box.width],
      [vh, box.height],
    ];
    if (snapping) {
      for (const [mv, to] of pairs) mv.jump(to);
      return;
    }
    if (was.x === box.x && was.y === box.y && was.width === box.width && was.height === box.height) return;
    const transition = reduced ? { duration: 0 } : MOVE;
    for (const [mv, to] of pairs) animate(mv, to, transition);
  });

  const layers = new Map<IsoLayer, Entry[]>(PAINTED.map((l) => [l, []]));
  const stats: Entry[] = [];
  // The legend follows the entries on screen (the previous scene's while Replay snaps), so it never lags the dots.
  const kinds = new Set<LinkKind>();
  const notes: Entry[] = [];
  for (const e of entries) {
    if (e.layer !== 'html') layers.get(e.layer)!.push(e);
    else (e.el.type === Stat ? stats : notes).push(e);
  }
  for (const e of entries) {
    const p = e.el.props as { packets?: boolean | number; kind?: LinkKind };
    if (e.el.type === Link && p.packets) kinds.add(p.kind ?? 'request');
  }
  layers.get('pieces')!.sort((a, b) => (a.fp && b.fp ? paintOrder(a.fp, b.fp) : a.fp ? -1 : b.fp ? 1 : 0));

  const W = 2 * project(1, 0).sx;
  const grid = gridRect(floor, previous ? [now.box, previous.box] : [now.box]);
  const ctx: SceneState = { values, targets, playing, epoch, snapping, changed, reduced, hatchId };

  return (
    <MotionConfig reducedMotion="user">
      <SceneContext.Provider value={ctx}>
        <div data-scene className={s.scene}>
          {stats.length > 0 && (
            <dl data-stats className={s.stats}>
              {stats.map((e) => e.el)}
            </dl>
          )}
          <div ref={stageRef} data-scene-stage className={s.stage}>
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
                  // Each Replay remounts the layers on the previous scene with no enter motion.
                  <g key={`${layer}:${epoch}`} data-layer={layer}>
                    <AnimatePresence initial={!snapping}>
                      {layers.get(layer)!.map(({ el, id, fp }) => (
                        <Piece key={el.key} id={id && fp ? id : undefined}>
                          {el}
                        </Piece>
                      ))}
                    </AnimatePresence>
                  </g>
                ))}
              </ReleaseCtx.Provider>
            </motion.svg>
          </div>
          {/* Below the svg, never over the drawing: legend and controls left, notes right (stacked on
              narrow screens). */}
          <div data-footer className={s.footer}>
            <div className={s.tools}>
              <Legend kinds={kinds} />
              <div className={s.controls}>
                <button type="button" className={s.control} onClick={replay} disabled={reduced}>
                  <Icon name="rotate-ccw" size={13} />
                  Replay
                </button>
                <button type="button" className={s.control} onClick={togglePause} disabled={reduced}>
                  <Icon name={playing ? 'pause' : 'play'} size={13} />
                  {playing ? 'Pause' : 'Play'}
                </button>
              </div>
            </div>
            {notes.length > 0 && <div className={s.notes}>{notes.map((e) => e.el)}</div>}
          </div>
        </div>
      </SceneContext.Provider>
    </MotionConfig>
  );
}
