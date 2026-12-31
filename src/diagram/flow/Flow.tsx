import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ReaderContext } from '../../lesson/StepContext';
import { Icon } from '../../ui/Icon';
import { InlineCode, plainText } from '../../ui/InlineCode';
import s from './flow.module.css';

/** One grid unit in px, as in `<Diagram>`. */
const U = 40;
/** How long a message takes to travel one arrow, and how long the result stays on screen. */
export const TRAVEL = 1100;
export const DWELL = 1200;
/** A hop with no travel (`at`): the node pulses for this long. */
export const PULSE = 1500;
/** After the last hop the picture holds before the flow starts again. */
export const HOLD = 2600;

export type FlowKind =
  | 'plain'
  | 'client'
  | 'server'
  | 'db'
  | 'cache'
  | 'queue'
  | 'external'
  | 'worker'
  | 'interface'
  | 'pattern';
export type FlowTone = 'normal' | 'hot' | 'down' | 'good' | 'active';
export type MessageKind = 'request' | 'response' | 'event' | 'data' | 'error';

export interface FlowNode {
  id: string;
  label: string;
  /** Top-left corner, in grid units (40px). */
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** A smaller second line, e.g. «interface» or the class it is. */
  sub?: string;
  kind?: FlowKind;
  tone?: FlowTone;
}

export interface FlowEdge {
  from: string;
  to: string;
  label?: string;
  /** Dashed line: "implements", "depends on an interface", an optional path. */
  dashed?: boolean;
}

export interface FlowZone {
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
}

export interface FlowHop {
  /** A message travels from → to (to may be a list: one message per target, at the same time). */
  from?: string;
  to?: string | string[];
  /** No travel: these nodes pulse in place (work done inside one object). */
  at?: string | string[];
  /** Text on the moving message. */
  label?: string;
  /** What happens, shown under the drawing while this hop plays. */
  note: string;
  kind?: MessageKind;
  /** From this hop on (once it arrives), these nodes take this tone. */
  set?: Record<string, FlowTone>;
  /** From this hop on, a small badge above these nodes ('' removes it). */
  tag?: Record<string, string>;
}

interface Pos {
  i: number;
  /** ms elapsed inside hop i */
  e: number;
  /** The flow this position belongs to: a late update for an earlier flow must not move this one. */
  of: string;
}

const targets = (h: FlowHop): string[] =>
  h.to === undefined ? [] : Array.isArray(h.to) ? h.to : [h.to];
const spots = (h: FlowHop): string[] =>
  h.at === undefined ? [] : Array.isArray(h.at) ? h.at : [h.at];
const travels = (h: FlowHop) => !!h.from && targets(h).length > 0;
/** When the hop's message has arrived (or, for `at`, at once). */
const arrival = (h: FlowHop) => (travels(h) ? TRAVEL : 0);
const length = (h: FlowHop) => (travels(h) ? TRAVEL + DWELL : PULSE);

const warned = new Set<string>();
function warnOnce(msg: string) {
  if (warned.has(msg)) return;
  warned.add(msg);
  console.warn(msg);
}

interface Box {
  cx: number;
  cy: number;
  hw: number;
  hh: number;
}

/** The point where the ray from a box's centre towards (tx, ty) leaves the box, plus a small gap. */
function exit(b: Box, tx: number, ty: number, gap = 4) {
  const dx = tx - b.cx;
  const dy = ty - b.cy;
  if (!dx && !dy) return { x: b.cx, y: b.cy };
  const t = Math.min(
    dx ? (b.hw + gap) / Math.abs(dx) : Infinity,
    dy ? (b.hh + gap) / Math.abs(dy) : Infinity,
  );
  return { x: b.cx + dx * t, y: b.cy + dy * t };
}

function segment(a: Box, b: Box) {
  const p = exit(a, b.cx, b.cy);
  const q = exit(b, a.cx, a.cy);
  return { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
}

/** Distance between a message's dot and the middle of its text pill. */
const PILL_GAP = 22;

/**
 * Where the pill sits relative to the dot, `t` of the way from a to b. It is above the dot, except
 * next to a box that is above the dot itself: there it moves below, so it never covers that box.
 */
function pillOffset(a: Box, b: Box, sg: ReturnType<typeof segment>, t: number) {
  const start = sg.y1 > a.cy + a.hh ? PILL_GAP : -PILL_GAP;
  const end = sg.y2 > b.cy + b.hh ? PILL_GAP : -PILL_GAP;
  return start + (end - start) * t;
}

/** How far (px) a pill may reach into a box beside it: less than the box's own text padding. */
const PILL_REACH = 8;

/**
 * Centre x of a pill `width` px wide whose dot is at x. Between boxes that stand side by side it
 * stays in the gap, so it does not slide over the text of either; if the gap is too narrow, it waits
 * in the middle.
 */
function pillX(a: Box, b: Box, x: number, width: number) {
  const [left, right] = a.cx < b.cx ? [a, b] : [b, a];
  const lo = left.cx + left.hw - PILL_REACH + width / 2;
  const hi = right.cx - right.hw + PILL_REACH - width / 2;
  if (left.cx + left.hw >= right.cx - right.hw) return x;
  return lo <= hi ? Math.min(hi, Math.max(lo, x)) : (lo + hi) / 2;
}

const NONE: never[] = [];

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const r1 = (n: number) => Math.round(n * 10) / 10;
/** JetBrains Mono is 0.6em wide per character. */
const textWidth = (text: string, size: number) => text.length * size * 0.6;

/**
 * A flat 2D flow that animates by itself: boxes for the objects, arrows between them, and messages
 * that travel the arrows one hop at a time while a note under the drawing says what is happening.
 * Plays in a loop; Replay, Pause and Step (one hop) sit beside the note, and the dots under the note
 * jump to any hop. With reduced motion it starts paused and Step moves one hop with no travel.
 */
export function Flow({
  label,
  w = 24,
  h = 12,
  nodes,
  edges = NONE,
  zones = NONE,
  hops,
  loop = true,
}: {
  label?: string;
  w?: number;
  h?: number;
  nodes: FlowNode[];
  edges?: FlowEdge[];
  zones?: FlowZone[];
  hops: FlowHop[];
  loop?: boolean;
}) {
  const reduced = !!useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const n = hops.length;
  const boxes = useMemo(() => {
    const m = new Map<string, Box>();
    for (const nd of nodes) {
      const bw = (nd.w ?? 4) * U;
      const bh = (nd.h ?? 2) * U;
      m.set(nd.id, { cx: nd.x * U + bw / 2, cy: nd.y * U + bh / 2, hw: bw / 2, hh: bh / 2 });
    }
    return m;
  }, [nodes]);

  // Every arrow on screen: the declared edges, then one per pair of nodes a hop joins.
  const lines = useMemo(() => {
    const out: (FlowEdge & { key: string; back: boolean; fwd: boolean })[] = [];
    const seen = new Map<string, (typeof out)[number]>();
    const pair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
    for (const e of edges) {
      const key = pair(e.from, e.to);
      const line = { ...e, key, fwd: true, back: false };
      if (!seen.has(key)) {
        seen.set(key, line);
        out.push(line);
      }
    }
    for (const hop of hops)
      for (const t of travels(hop) ? targets(hop) : []) {
        const key = pair(hop.from!, t);
        const line = seen.get(key);
        if (!line) {
          const made = { from: hop.from!, to: t, key, fwd: true, back: false };
          seen.set(key, made);
          out.push(made);
        } else if (!edges.some((e) => pair(e.from, e.to) === key) && line.from === t)
          line.back = true;
      }
    return out;
  }, [edges, hops]);

  for (const id of [
    ...lines.flatMap((l) => [l.from, l.to]),
    ...hops.flatMap((hp) => [
      ...spots(hp),
      ...Object.keys(hp.set ?? {}),
      ...Object.keys(hp.tag ?? {}),
    ]),
  ])
    if (!boxes.has(id)) warnOnce(`<Flow>: unknown node id "${id}"`);

  // The flow restarts whenever its picture changes (the next step reuses this component).
  const sig = useMemo(() => JSON.stringify([nodes, edges, hops]), [nodes, edges, hops]);
  const first: Pos = { i: 0, e: reduced ? arrival(hops[0] ?? { note: '' }) : 0, of: sig };
  const [savedPos, setPos] = useState(first);
  // A frame of the old flow can be applied after the new one is on screen, even after the reset below.
  const pos = savedPos.of === sig ? savedPos : first;
  const posRef = useRef(pos);
  posRef.current = pos;
  const [savedPlay, setPlay] = useState({ on: !reduced, of: sig });
  const playing = savedPlay.of === sig ? savedPlay.on : !reduced;
  const setPlaying = useCallback((on: boolean) => setPlay({ on, of: sig }), [sig]);
  /** Step: play until hop `stopAt` has arrived, then pause. */
  const stopAt = useRef<number | null>(null);
  const [lastSig, setLastSig] = useState(sig);
  if (sig !== lastSig) {
    setLastSig(sig);
    setPos(first);
    setPlaying(!reduced);
    stopAt.current = null;
  }

  // Reduced motion can switch on after mount: stop, and show the current hop arrived.
  useEffect(() => {
    if (!reduced) return;
    stopAt.current = null;
    setPlaying(false);
    const { i, e } = posRef.current;
    if (hops[i]) setPos({ i, e: Math.max(e, arrival(hops[i])), of: sig });
  }, [reduced, hops, sig, setPlaying]);

  useEffect(() => {
    if (!playing || reduced || !n) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(t - last, 100);
      last = t;
      const p = posRef.current;
      const e = p.e + dt;
      const i = p.i;
      let next: Pos;
      let stop = false;
      if (stopAt.current !== null && i === stopAt.current && e >= arrival(hops[i])) {
        stopAt.current = null;
        stop = true;
        next = { i, e: arrival(hops[i]), of: sig };
      } else {
        const total = length(hops[i]) + (i === n - 1 ? HOLD : 0);
        if (e < total) next = { i, e, of: sig };
        else if (i < n - 1) next = { i: i + 1, e: e - total, of: sig };
        else if (!loop) {
          stop = true;
          next = { i, e: length(hops[i]), of: sig };
        } else next = { i: 0, e: 0, of: sig };
      }
      posRef.current = next;
      setPos(next);
      if (stop) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduced, n, hops, loop, sig, setPlaying]);

  const restart = useCallback(() => {
    stopAt.current = null;
    setPos({ i: 0, e: reduced ? arrival(hops[0] ?? { note: '' }) : 0, of: sig });
    setPlaying(!reduced);
  }, [reduced, hops, sig, setPlaying]);

  const step = useCallback(() => {
    if (!n) return;
    const p = posRef.current;
    const next = p.e >= arrival(hops[p.i]) ? (p.i + 1) % n : p.i;
    const to = reduced
      ? { i: next, e: arrival(hops[next]), of: sig }
      : next === p.i
        ? p
        : { i: next, e: 0, of: sig };
    posRef.current = to;
    setPos(to);
    if (reduced) return;
    stopAt.current = next;
    setPlaying(true);
  }, [n, hops, reduced, sig, setPlaying]);

  const jump = (i: number) => {
    stopAt.current = null;
    setPlaying(false);
    setPos({ i, e: arrival(hops[i]), of: sig });
  };

  const togglePause = useCallback(() => {
    if (reduced) return;
    stopAt.current = null;
    setPlaying(!playing);
  }, [reduced, playing, setPlaying]);

  // R replays and Space pauses, like a Scene.
  const { setSceneControls } = useContext(ReaderContext);
  const ctl = useRef({ restart, togglePause });
  ctl.current = { restart, togglePause };
  useEffect(() => {
    if (!setSceneControls) return;
    setSceneControls({
      replay: () => ctl.current.restart(),
      togglePause: () => ctl.current.togglePause(),
    });
    return () => setSceneControls(null);
  }, [setSceneControls]);

  const hop: FlowHop | undefined = hops[pos.i];
  const arrived = !!hop && pos.e >= arrival(hop);
  const progress = hop && travels(hop) ? ease(Math.min(1, pos.e / TRAVEL)) : 1;

  // Tones and badges: every earlier hop's, plus this one's once it has arrived.
  const tones = new Map<string, FlowTone>();
  const tags = new Map<string, string>();
  for (const nd of nodes) if (nd.tone) tones.set(nd.id, nd.tone);
  hops.slice(0, arrived ? pos.i + 1 : pos.i).forEach((hp) => {
    for (const [k, v] of Object.entries(hp.set ?? {})) tones.set(k, v);
    for (const [k, v] of Object.entries(hp.tag ?? {})) tags.set(k, v);
  });

  const busy = new Set<string>(hop ? [...(arrived ? targets(hop) : []), ...spots(hop)] : []);
  const sending = hop && travels(hop) && !arrived ? hop.from : undefined;
  const liveKeys = new Set(
    hop && travels(hop)
      ? targets(hop).map((t) => (hop.from! < t ? `${hop.from}|${t}` : `${t}|${hop.from}`))
      : [],
  );
  const usedKeys = new Set(
    hops
      .slice(0, pos.i)
      .flatMap((hp) =>
        travels(hp)
          ? targets(hp).map((t) => (hp.from! < t ? `${hp.from}|${t}` : `${t}|${hp.from}`))
          : [],
      ),
  );

  const marker = `fl-arrow-${uid}`;
  const markerLive = `fl-arrow-live-${uid}`;

  return (
    <div data-flow className={s.flow}>
      <div data-flow-stage className={s.stage}>
        <svg
          className={s.svg}
          viewBox={`0 0 ${w * U} ${h * U}`}
          role="img"
          aria-label={label ?? 'Flow'}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <marker
              id={marker}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0 0 L10 5 L0 10 z" className={s.head} />
            </marker>
            <marker
              id={markerLive}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0 0 L10 5 L0 10 z" className={s.headLive} />
            </marker>
          </defs>

          {zones.map((z, k) => (
            <g key={`zone-${k}`} className={s.zone}>
              <rect x={z.x * U} y={z.y * U} width={z.w * U} height={z.h * U} rx={14} />
              {z.title && (
                <text x={z.x * U + 12} y={z.y * U + 20}>
                  {z.title}
                </text>
              )}
            </g>
          ))}

          {lines.map((l) => {
            const a = boxes.get(l.from);
            const b = boxes.get(l.to);
            if (!a || !b) return null;
            const sg = segment(a, b);
            const live = liveKeys.has(l.key);
            const m = `url(#${live ? markerLive : marker})`;
            return (
              <g
                key={l.key}
                data-line={l.key}
                data-live={live || undefined}
                className={s.line}
                data-used={usedKeys.has(l.key) || undefined}
              >
                <line
                  x1={r1(sg.x1)}
                  y1={r1(sg.y1)}
                  x2={r1(sg.x2)}
                  y2={r1(sg.y2)}
                  strokeDasharray={l.dashed ? '7 6' : undefined}
                  markerEnd={l.fwd ? m : undefined}
                  markerStart={l.back ? m : undefined}
                />
                {l.label && (
                  <text
                    className={s.lineLabel}
                    x={r1((sg.x1 + sg.x2) / 2)}
                    y={r1((sg.y1 + sg.y2) / 2 - 8)}
                    textAnchor="middle"
                  >
                    {l.label}
                  </text>
                )}
              </g>
            );
          })}

          {nodes.map((nd) => {
            const b = boxes.get(nd.id)!;
            const tone = tones.get(nd.id) ?? 'normal';
            const tag = tags.get(nd.id);
            const on = busy.has(nd.id);
            const fs = Math.min(
              15,
              Math.max(10, (b.hw * 2 - 16) / Math.max(1, nd.label.length) / 0.6),
            );
            return (
              <g
                key={nd.id}
                data-node={nd.id}
                data-kind={nd.kind ?? 'plain'}
                data-tone={tone}
                data-busy={on || undefined}
                data-sending={sending === nd.id || undefined}
                className={s.node}
                style={{ transform: `translate(${r1(b.cx)}px, ${r1(b.cy)}px)` }}
              >
                {on && (
                  <rect
                    key={`pulse-${pos.i}`}
                    className={s.pulse}
                    x={-b.hw}
                    y={-b.hh}
                    width={b.hw * 2}
                    height={b.hh * 2}
                    rx={12}
                  />
                )}
                <rect
                  className={s.box}
                  x={-b.hw}
                  y={-b.hh}
                  width={b.hw * 2}
                  height={b.hh * 2}
                  rx={12}
                />
                <text
                  className={s.label}
                  y={nd.sub ? -2 : 5}
                  textAnchor="middle"
                  style={{ fontSize: `${r1(fs)}px` }}
                >
                  {nd.label}
                </text>
                {nd.sub && (
                  <text className={s.sub} y={16} textAnchor="middle">
                    {nd.sub}
                  </text>
                )}
                {tag && (
                  <g
                    key={`tag-${tag}`}
                    className={s.tag}
                    transform={`translate(${r1(b.hw - 6)}, ${r1(-b.hh)})`}
                  >
                    <rect
                      x={-textWidth(tag, 11) - 8}
                      y={-11}
                      width={textWidth(tag, 11) + 16}
                      height={22}
                      rx={11}
                    />
                    <text x={-textWidth(tag, 11) / 2} y={4} textAnchor="middle">
                      {tag}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {hop &&
            travels(hop) &&
            targets(hop).map((t) => {
              const a = boxes.get(hop.from!);
              const b = boxes.get(t);
              if (!a || !b) return null;
              const sg = segment(a, b);
              const x = sg.x1 + (sg.x2 - sg.x1) * progress;
              const y = sg.y1 + (sg.y2 - sg.y1) * progress;
              const text = hop.label ?? '';
              const tw = textWidth(text, 12);
              return (
                <g
                  key={`msg-${pos.i}-${t}`}
                  data-message={t}
                  data-kind={hop.kind ?? 'request'}
                  className={s.message}
                  data-arrived={arrived || undefined}
                  transform={`translate(${r1(x)}, ${r1(y)})`}
                >
                  <circle r={7} className={s.dot} />
                  {text && (
                    <g transform={`translate(${r1(pillX(a, b, x, tw + 16) - x)}, ${r1(pillOffset(a, b, sg, progress))})`}>
                      <rect
                        x={-tw / 2 - 8}
                        y={-11}
                        width={tw + 16}
                        height={22}
                        rx={11}
                        className={s.pill}
                      />
                      <text y={4} textAnchor="middle">
                        {text}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
        </svg>
      </div>
      {n > 0 && (
        <div className={s.narration}>
          <div className={s.top}>
            <p className={s.note} aria-live={playing ? 'off' : 'polite'}>
              <span className={s.count}>
                {pos.i + 1}/{n}
              </span>
              <span data-flow-note>{hop && <InlineCode text={hop.note} />}</span>
            </p>
            <div className={s.controls}>
              <button type="button" className={s.control} onClick={restart}>
                <Icon name="rotate-ccw" size={13} />
                Replay
              </button>
              <button type="button" className={s.control} onClick={togglePause} disabled={reduced}>
                <Icon name={playing ? 'pause' : 'play'} size={13} />
                {playing ? 'Pause' : 'Play'}
              </button>
              <button type="button" className={s.control} onClick={step}>
                <Icon name="skip-forward" size={13} />
                Step
              </button>
            </div>
          </div>
          <ol className={s.pips} aria-label="Hops">
            {hops.map((hp, k) => (
              <li key={k}>
                <button
                  type="button"
                  className={s.pip}
                  data-state={k < pos.i ? 'done' : k === pos.i ? 'now' : 'todo'}
                  aria-label={`Hop ${k + 1}: ${plainText(hp.note)}`}
                  aria-current={k === pos.i ? 'step' : undefined}
                  onClick={() => jump(k)}
                />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
