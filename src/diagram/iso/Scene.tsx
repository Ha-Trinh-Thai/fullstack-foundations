import { createContext, isValidElement, useContext, useId, useLayoutEffect, useRef, useState } from 'react';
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
import { C, frame, paintOrder, project, type Footprint } from './geometry';
import { MOVE, SceneContext, type IsoLayer, type IsoPiece, type SceneState, type SceneValues } from './registry';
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
function floorPath(f: Footprint) {
  const pts = [project(f.x, f.y), project(f.x + f.w, f.y), project(f.x + f.w, f.y + f.d), project(f.x, f.y + f.d)];
  return `M${pts.map((p) => `${r1(p.sx)} ${r1(p.sy)}`).join(' L')} Z`;
}

/** Lets each mounted piece tell the Scene when it is finally gone (after its exit). */
const ReleaseCtx = createContext<(id: string) => void>(() => {});

function Registered({ id, children }: { id: string; children: ReactNode }) {
  const release = useContext(ReleaseCtx);
  useLayoutEffect(() => () => release(id), [id, release]);
  return <>{children}</>;
}

export interface SceneProps {
  /** Read by screen readers. */
  label?: string;
  /** Minimum floor size in grid units. */
  w?: number;
  d?: number;
  children?: ReactNode;
}

export function Scene({ label, w, d, children }: SceneProps) {
  const uid = useId().replace(/:/g, '');
  const gridId = `iso-grid-${uid}`;
  const hatchId = `iso-hatch-${uid}`;
  const reduced = !!useReducedMotion();
  const [playing] = useState(true);
  const [epoch] = useState(0);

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

  // Frame the floor and everything on it; the view box glides when content grows or shrinks.
  const floor = floorOf([...targets.values()], w, d);
  const box = frame([...targets.values(), floor]);
  const vx = useMotionValue(box.x);
  const vy = useMotionValue(box.y);
  const vw = useMotionValue(box.width);
  const vh = useMotionValue(box.height);
  const viewBox = useTransform([vx, vy, vw, vh], (n: number[]) => n.map(r1).join(' '));
  const aimBoxRef = useRef(box);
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
  for (const e of entries) layers.get(e.layer)?.push(e); // 'html' pieces: Task 6
  layers.get('pieces')!.sort((a, b) => (a.fp && b.fp ? paintOrder(a.fp, b.fp) : a.fp ? -1 : b.fp ? 1 : 0));

  const W = 2 * project(1, 0).sx;
  const ctx: SceneState = { values, targets, playing, epoch, reduced, hatchId };

  return (
    <MotionConfig reducedMotion="user">
      <div data-scene className={s.scene}>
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
          <motion.path
            className={s.floor}
            fill={`url(#${gridId})`}
            initial={false}
            animate={{ d: floorPath(floor) }}
            transition={MOVE}
          />
          <ReleaseCtx.Provider value={releaseRef.current}>
            <SceneContext.Provider value={ctx}>
              {PAINTED.map((layer) => (
                <g key={layer} data-layer={layer}>
                  <AnimatePresence>
                    {layers.get(layer)!.map(({ el, id, fp }) =>
                      id && fp ? (
                        <Registered key={el.key} id={id}>
                          {el}
                        </Registered>
                      ) : (
                        el
                      ),
                    )}
                  </AnimatePresence>
                </g>
              ))}
            </SceneContext.Provider>
          </ReleaseCtx.Provider>
        </motion.svg>
      </div>
    </MotionConfig>
  );
}
