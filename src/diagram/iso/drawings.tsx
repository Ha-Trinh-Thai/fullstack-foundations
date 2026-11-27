// Our own isometric drawings, composed from simple solids (soft boxes, slabs, cylinders, flat
// quads and bars) projected with the kit's helpers. Every drawing fits inside the footprint it
// is given and scales with it, so a 1×1 device stays inside its block.
import type { CSSProperties, ReactNode } from 'react';
import { C, project, roundedTop, softSides, type Footprint } from './geometry';
import s from './iso.module.css';

export type DrawingName =
  | 'client'
  | 'phone'
  | 'browser'
  | 'person';

/** Block variants drawn as a device standing on a platform slab (instead of a top-face icon). */
export const DEVICE_VARIANTS = ['client', 'phone', 'browser', 'person'] as const;
export type DeviceVariant = (typeof DEVICE_VARIANTS)[number];

// ---- primitives: floor points in, absolute M/L/Q/C/Z screen paths out ----

type V = [number, number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;
const pt = ([x, y, z]: V) => {
  const p = project(x, y, z);
  return `${r1(p.sx)} ${r1(p.sy)}`;
};
const poly = (vs: V[]) => `M${vs.map(pt).join(' L')} Z`;

/** A flat rectangle on the plane y = const (it faces +y: the left-hand side on screen). */
const quadY = (y: number, x0: number, x1: number, z0: number, z1: number) =>
  poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]);
/** A flat rectangle lying at height z. */
const quadZ = (z: number, x0: number, x1: number, y0: number, y1: number) =>
  poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);

/** Screen ellipse of a floor circle (radius r floor units) centred at (cx, cy, z). */
function ring(cx: number, cy: number, z: number, r: number) {
  const c = project(cx, cy, z);
  const ex = project(1, 0, 0);
  return { c, rx: r * Math.SQRT2 * ex.sx, ry: r * Math.SQRT2 * ex.sy };
}
type Ring = ReturnType<typeof ring>;
const STEPS = 16;
/** Points along a ring from angle t0 to t1 (screen angle; +pi/2 is the front, lowest point). */
function arc(e: Ring, t0: number, t1: number): string[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / STEPS;
    return `${r1(e.c.sx + e.rx * Math.cos(t))} ${r1(e.c.sy + e.ry * Math.sin(t))}`;
  });
}
const ellipse = (e: Ring) => `M${arc(e, 0, 2 * Math.PI).slice(0, -1).join(' L')} Z`;
/** Side silhouette of a (possibly tapered) vertical cylinder from ring `lo` up to ring `hi`. */
const sleeve = (lo: Ring, hi: Ring) => `M${arc(lo, Math.PI, 0).join(' L')} L${arc(hi, 0, -Math.PI).join(' L')} Z`;

type Tone = 'body' | 'shell' | 'screen' | 'keys' | 'a' | 'b' | 'c' | 'shirt' | 'skin' | 'base' | 'led';
const FILL: Record<Tone, string> = {
  body: 'var(--dw-body)',
  shell: 'var(--dw-shell)',
  screen: 'var(--dw-screen)',
  keys: 'var(--dw-keys)',
  a: 'var(--dw-a)',
  b: 'var(--dw-b)',
  c: 'var(--dw-c)',
  shirt: 'var(--dw-shirt)',
  skin: 'var(--dw-skin)',
  base: 'var(--dw-base)',
  led: 'var(--dw-led)',
};
const fill = (tone: Tone) => ({ '--dw-fill': FILL[tone] }) as CSSProperties;

/** A flat shape in one tone: outlined, thinly outlined (`fine`: screens, keys) or bare (`bare`: content bars). */
function Flat({ d, tone, line = 'full' }: { d: string; tone: Tone; line?: 'full' | 'fine' | 'bare' }) {
  return <path className={`${s.dwFlat} ${line === 'fine' ? s.dwFine : line === 'bare' ? s.dwBare : ''}`} style={fill(tone)} d={d} />;
}

/** A soft box: rounded top corners, vertical sides shaded like the kit's cubes. */
function Box({ f, tone, r = 0.1 }: { f: Footprint; tone: Tone; r?: number }) {
  const k = Math.min(r, Math.min(f.w, f.d) / 4);
  const sides = softSides(f, k);
  return (
    <g style={fill(tone)}>
      <path className={`${s.dwFace} ${s.dwLeft}`} d={sides.left} />
      <path className={`${s.dwFace} ${s.dwRight}`} d={sides.right} />
      <path className={`${s.dwFace} ${s.dwTop}`} d={roundedTop(f, k)} />
    </g>
  );
}

/** A vertical cylinder (optionally tapered: `rTop`) with a lid. */
function Can({ cx, cy, z, h, r, rTop = r, tone }: { cx: number; cy: number; z: number; h: number; r: number; rTop?: number; tone: Tone }) {
  const lo = ring(cx, cy, z, r);
  const hi = ring(cx, cy, z + h, rTop);
  return (
    <g style={fill(tone)}>
      <path className={`${s.dwFace} ${s.dwLeft}`} d={sleeve(lo, hi)} />
      <path className={`${s.dwFace} ${s.dwTop}`} d={ellipse(hi)} />
    </g>
  );
}

/** Two or three coloured content bars across a screen, as rows from the top down. */
function bars(row: (i: number, len: number) => string) {
  return (['a', 'b', 'c'] as const).map((tone, i) => <Flat key={tone} d={row(i, [0.75, 0.5, 0.62][i])} tone={tone} line="bare" />);
}

/** Group every drawing shares: its name, and an outline width that thins on small footprints. */
function Drawing({ name, f, children }: { name: DrawingName; f: Footprint; children: ReactNode }) {
  const side = Math.min(f.w, f.d, f.h * 2);
  const width = Math.max(1.2, Math.min(2, 0.9 + side * 0.55));
  return (
    <g data-drawing={name} className={s.drawing} style={{ '--dw-stroke': `${r1(width)}px` } as CSSProperties}>
      {children}
    </g>
  );
}

/** The footprint shrunk to a centred `w` x `d` area. */
function centred(f: Footprint, w: number, d: number) {
  return { x: f.x + (f.w - w) / 2, y: f.y + (f.d - d) / 2 };
}
const minSide = (f: Footprint) => Math.min(f.w, f.d);

// ---- devices ----

/** Laptop: a thin base with a keyboard and trackpad, the lid standing at the back with bars. */
function laptop(f: Footprint) {
  const m = minSide(f) * 0.12;
  const lw = f.w - 2 * m;
  const ld = Math.min(f.d - 2 * m, lw * 0.8);
  const { x, y } = centred(f, lw, ld);
  const tb = Math.min(f.h * 0.14, minSide(f) * 0.1);
  const tl = Math.min(ld * 0.1, 0.12);
  const lidH = f.h - tb;
  const pad = Math.min(lw * 0.08, lidH * 0.14);
  const zb = f.z + tb;
  const sx0 = x + pad;
  const sx1 = x + lw - pad;
  const sz0 = zb + pad;
  const sz1 = f.z + f.h - pad;
  const bh = (sz1 - sz0) * 0.14;
  const front = y + tl;
  const kd = (ld - tl) * 0.5;
  return (
    <Drawing name="client" f={f}>
      <Box f={{ x, y, z: f.z, w: lw, d: ld, h: tb }} tone="body" r={0.12} />
      <Flat d={quadZ(zb, sx0, sx1, front + pad * 0.6, front + pad * 0.6 + kd)} tone="keys" line="fine" />
      <Flat d={quadZ(zb, x + lw * 0.38, x + lw * 0.62, front + pad + kd, Math.min(y + ld - pad * 0.6, front + pad + kd + (ld - tl) * 0.28))} tone="keys" line="fine" />
      <Box f={{ x, y, z: zb, w: lw, d: tl, h: lidH }} tone="body" r={0.04} />
      <Flat d={quadY(front, sx0, sx1, sz0, sz1)} tone="screen" line="fine" />
      {bars((i, len) => {
        const top = sz1 - (sz1 - sz0) * (0.2 + i * 0.27);
        return quadY(front, sx0 + pad, sx0 + pad + (sx1 - sx0 - 2 * pad) * len, top - bh, top);
      })}
    </Drawing>
  );
}

/** Phone: a chunky slab lying screen-up, a speaker slot at the back and a home bar at the front. */
function phone(f: Footprint) {
  const pw = minSide(f) * 0.52;
  const pl = Math.min(f.d * 0.86, pw * 1.75);
  const { x, y } = centred(f, pw, pl);
  const t = Math.min(f.h * 0.3, minSide(f) * 0.12);
  const z = f.z + t;
  const e = pw * 0.12;
  const sy0 = y + e * 1.8;
  const sy1 = y + pl - e * 1.8;
  const row = (sy1 - sy0) * 0.12;
  return (
    <Drawing name="phone" f={f}>
      <Box f={{ x, y, z: f.z, w: pw, d: pl, h: t }} tone="shell" r={0.16} />
      <Flat d={roundedTop({ x: x + e, y: sy0, z: f.z, w: pw - 2 * e, d: sy1 - sy0, h: t }, 0.06)} tone="screen" line="fine" />
      <Flat d={quadZ(z, x + pw * 0.35, x + pw * 0.65, y + e * 0.6, y + e * 1.1)} tone="keys" line="fine" />
      <Flat d={quadZ(z, x + pw * 0.3, x + pw * 0.7, sy1 + e * 0.5, sy1 + e * 1.0)} tone="keys" line="fine" />
      {bars((i, len) => {
        const y0 = sy0 + (sy1 - sy0) * (0.14 + i * 0.26);
        return quadZ(z, x + e * 2, x + e * 2 + (pw - 4 * e) * len, y0, y0 + row);
      })}
    </Drawing>
  );
}

/** Browser: a window standing on a small foot, a title bar with three dots, content bars. */
function browser(f: Footprint) {
  const m = minSide(f) * 0.1;
  const bw = f.w - 2 * m;
  const t = Math.min(f.d * 0.1, 0.12);
  const { x } = centred(f, bw, t);
  const py = f.y + f.d * 0.45 - t / 2;
  const foot = Math.min(f.h * 0.1, 0.08);
  const zw = f.z + foot;
  const top = f.z + f.h;
  const face = py + t;
  const pad = Math.min(bw * 0.06, (top - zw) * 0.1);
  const title = (top - zw) * 0.2;
  const dotR = Math.min(title * 0.28 * C, 2.6);
  const content0 = zw + pad;
  const content1 = top - title;
  const bh = (content1 - content0) * 0.15;
  const fw = bw * 0.36;
  const fd = Math.min(f.d * 0.5, fw);
  const footAt = centred(f, fw, fd);
  return (
    <Drawing name="browser" f={f}>
      <Box f={{ x: footAt.x, y: py + t / 2 - fd / 2, z: f.z, w: fw, d: fd, h: foot }} tone="body" r={0.08} />
      <Box f={{ x, y: py, z: zw, w: bw, d: t, h: top - zw }} tone="body" r={0.04} />
      <Flat d={quadY(face, x + pad, x + bw - pad, content0, content1)} tone="screen" line="fine" />
      {[0, 1, 2].map((i) => {
        const c = project(x + pad + title * 0.4 + i * title * 0.75, face, top - title / 2);
        return <circle key={i} className={s.dwFlat} style={fill((['a', 'b', 'c'] as const)[i])} cx={r1(c.sx)} cy={r1(c.sy)} r={r1(dotR)} />;
      })}
      {bars((i, len) => {
        const z1 = content1 - pad - (content1 - content0 - pad) * (0.08 + i * 0.3);
        return quadY(face, x + pad * 2, x + pad * 2 + (bw - 4 * pad) * len, z1 - bh, z1);
      })}
    </Drawing>
  );
}

/** Person: a small figure (round body, head) on a round base; about one unit tall at 1×1. */
function person(f: Footprint) {
  // Heights follow the room's height; widths may grow up to half as much again on a wide, low
  // footprint (a person on a device slab), so the figure stays chunky.
  const kh = Math.min(minSide(f), f.h);
  const kw = Math.min(minSide(f), kh * 1.5);
  const cx = f.x + f.w / 2;
  const cy = f.y + f.d / 2;
  const baseH = 0.07 * kh;
  const headR = Math.min(0.2 * kh, 0.2 * kw);
  const head = project(cx, cy, f.z + f.h - headR - 0.02 * kh);
  return (
    <Drawing name="person" f={f}>
      <Can cx={cx} cy={cy} z={f.z} h={baseH} r={0.38 * kw} tone="base" />
      <Can cx={cx} cy={cy} z={f.z + baseH} h={0.5 * kh} r={0.2 * kw} rTop={0.17 * kw} tone="shirt" />
      <circle className={s.dwFlat} style={fill('skin')} cx={r1(head.sx)} cy={r1(head.sy)} r={r1(headR * C)} />
    </Drawing>
  );
}

export const DRAWINGS: Record<DrawingName, (f: Footprint) => ReactNode> = {
  client: laptop,
  phone,
  browser,
  person,
};
