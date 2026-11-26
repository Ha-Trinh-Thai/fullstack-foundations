// Pure isometric math for the diagram kit. No React.

/** Pixels per floor unit. */
export const C = 28

const COS30 = Math.cos(Math.PI / 6)
const SIN30 = Math.sin(Math.PI / 6)

export type Pt = { sx: number; sy: number }

export function project(x: number, y: number, z = 0): Pt {
  return { sx: (x - y) * C * COS30, sy: (x + y) * C * SIN30 - z * C }
}

export interface Footprint {
  x: number
  y: number
  z: number
  w: number
  d: number
  h: number
}

/** Larger = drawn later (nearer the viewer, who looks down from +x +y). */
export function depthKey(f: Footprint): number {
  return f.x + f.w + f.y + f.d + f.z * 0.01
}

/**
 * Sort comparator for painting (negative = `a` is painted first). depthKey alone mis-orders
 * boxes of unequal size, so separable cases are decided first:
 * 1. footprints overlap on the floor and one sits on/above the other → the upper one later;
 * 2. x ranges are disjoint → the one further along x later;
 * 3. y ranges are disjoint → the one further along y later;
 * 4. otherwise depthKey.
 */
export function paintOrder(a: Footprint, b: Footprint): number {
  const xApart = a.x + a.w <= b.x || b.x + b.w <= a.x
  const yApart = a.y + a.d <= b.y || b.y + b.d <= a.y
  if (!xApart && !yApart) {
    if (a.z >= b.z + b.h && a.z > b.z) return 1
    if (b.z >= a.z + a.h && b.z > a.z) return -1
  }
  if (xApart) return a.x - b.x
  if (yApart) return a.y - b.y
  return depthKey(a) - depthKey(b)
}

/**
 * Screen polygons for the three faces visible from +x +y.
 * - top:   the face at z + h
 * - left:  the y + d face (its x grows to screen-right, it sits screen-left)
 * - right: the x + w face (it sits screen-right)
 */
export function boxCorners(f: Footprint): { top: Pt[]; left: Pt[]; right: Pt[] } {
  const { x, y, z, w, d, h } = f
  return {
    top: [project(x, y, z + h), project(x + w, y, z + h), project(x + w, y + d, z + h), project(x, y + d, z + h)],
    left: [project(x, y + d, z + h), project(x + w, y + d, z + h), project(x + w, y + d, z), project(x, y + d, z)],
    right: [project(x + w, y, z + h), project(x + w, y + d, z + h), project(x + w, y + d, z), project(x + w, y, z)],
  }
}

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

function boxPoints(f: Footprint): Pt[] {
  const { x, y, z, w, d, h } = f
  const pts: Pt[] = []
  for (const dx of [0, w]) for (const dy of [0, d]) for (const dz of [0, h]) pts.push(project(x + dx, y + dy, z + dz))
  return pts
}

function boundsOf(pts: Pt[]): Bounds {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  for (const p of pts) {
    b.minX = Math.min(b.minX, p.sx)
    b.minY = Math.min(b.minY, p.sy)
    b.maxX = Math.max(b.maxX, p.sx)
    b.maxY = Math.max(b.maxY, p.sy)
  }
  return b
}

/** Screen bounds of all 8 corners of every footprint. */
export function bounds(fs: Footprint[]): Bounds {
  return boundsOf(fs.flatMap(boxPoints))
}

export interface FrameOptions {
  /** Space around the footprints on every side. */
  pad?: number
  /** Extra space above, for what floats over the pieces (tags, pointer pins). */
  top?: number
  /** The frame is widened around its centre to at least this width. */
  minWidth?: number
}

/**
 * SVG viewBox-like rect hugging the footprints, padded. Empty input frames an 8 x 8 floor.
 */
export function frame(
  fs: Footprint[],
  { pad = 24, top = 0, minWidth = 0 }: FrameOptions = {},
): { x: number; y: number; width: number; height: number } {
  const pts = fs.flatMap(boxPoints)
  if (fs.length === 0) pts.push(project(0, 0), project(8, 0), project(8, 8), project(0, 8))
  const b = boundsOf(pts)
  const width = b.maxX - b.minX + pad * 2
  const grow = Math.max(0, minWidth - width) / 2
  return {
    x: b.minX - pad - grow,
    y: b.minY - pad - top,
    width: width + grow * 2,
    height: b.maxY - b.minY + pad * 2 + top,
  }
}

/** Fill a cols x cols layer row-major, then stack layers upward. */
export function memberSlots(
  count: number,
  cols: number,
  max = 100,
): { slots: { x: number; y: number; z: number }[]; clamped: boolean } {
  const n = Math.max(0, Math.min(count, max))
  cols = Math.max(1, Math.floor(cols))
  const per = cols * cols
  const slots = Array.from({ length: n }, (_, i) => ({
    x: i % cols,
    y: Math.floor((i % per) / cols),
    z: Math.floor(i / per),
  }))
  return { slots, clamped: count > max }
}

export function staggerDelay(i: number, firstNew: number, step = 0.04, cap = 1): number {
  return i < firstNew ? 0 : Math.min((i - firstNew) * step, cap)
}

/**
 * Ids whose value differs from the previous scene (a stat new since then counts as changed).
 * The first scene (no previous scene) reports none.
 */
export function changedStats(prev: Map<string, string> | null, next: Map<string, string>): Set<string> {
  const out = new Set<string>()
  if (prev === null) return out
  for (const [id, v] of next) if (prev.get(id) !== v) out.add(id)
  return out
}

/**
 * Floor x, y for a spot `col` units right and `row` units down the screen (one unit = C pixels),
 * so trees and level diagrams can be laid out straight on screen instead of along the floor's
 * diagonals. Results may be negative; the scene frames whatever it is given.
 */
export function screen(col: number, row: number): { x: number; y: number } {
  const across = col / COS30
  return { x: (across + 2 * row) / 2, y: (2 * row - across) / 2 }
}

// ---- Soft cubes: rounded top corners, vertical sides ----

type P3 = [number, number, number]
const r1 = (n: number) => Math.round(n * 10) / 10
const spt = (p: P3) => {
  const s = project(p[0], p[1], p[2])
  return `${r1(s.sx)} ${r1(s.sy)}`
}
const mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const lower = (p: P3, h: number): P3 => [p[0], p[1], p[2] - h]

/** One rounded corner: where the straight edges stop (`a`, `b`) around the sharp `c`. */
interface Corner {
  a: P3
  c: P3
  b: P3
}

/**
 * The top face's four corners clockwise on screen (back, right, front, left), each cut back by
 * `r` floor units along both edges. `r` is clamped to half the shorter side.
 */
function topCorners(f: Footprint, r: number): Corner[] {
  const { x, y, w, d } = f
  const z = f.z + f.h
  const k = Math.max(0, Math.min(r, w / 2, d / 2))
  const sharp: P3[] = [
    [x, y, z],
    [x + w, y, z],
    [x + w, y + d, z],
    [x, y + d, z],
  ]
  return sharp.map((c, i) => {
    const prev = sharp[(i + 3) % 4]
    const next = sharp[(i + 1) % 4]
    const toward = (p: P3): P3 => {
      const len = Math.hypot(p[0] - c[0], p[1] - c[1])
      return len === 0 ? c : mix(c, p, k / len)
    }
    return { a: toward(prev), c, b: toward(next) }
  })
}

/**
 * SVG path of a footprint's top face with rounded corners (`r` in floor units). Each corner is a
 * quadratic curve, which stays exact under the isometric (affine) projection.
 */
export function roundedTop(f: Footprint, r: number): string {
  const cs = topCorners(f, r)
  let d = `M${spt(cs[0].b)}`
  for (const i of [1, 2, 3, 0]) d += ` L${spt(cs[i].a)} Q${spt(cs[i].c)} ${spt(cs[i].b)}`
  return `${d} Z`
}

/** The half of a corner's curve before (`first`) or after its midpoint, as quadratic pieces. */
function half(k: Corner, first: boolean): { from: P3; ctrl: P3; to: P3 } {
  const mid = mix(mix(k.a, k.c, 0.5), mix(k.c, k.b, 0.5), 0.5)
  return first ? { from: k.a, ctrl: mix(k.a, k.c, 0.5), to: mid } : { from: mid, ctrl: mix(k.c, k.b, 0.5), to: k.b }
}

/** A side face: a top edge (curve, line, curve) swept down by the footprint's height. */
function sweep(start: { from: P3; ctrl: P3; to: P3 }, end: { from: P3; ctrl: P3; to: P3 }, h: number): string {
  const top = `M${spt(start.from)} Q${spt(start.ctrl)} ${spt(start.to)} L${spt(end.from)} Q${spt(end.ctrl)} ${spt(end.to)}`
  const lo = (p: P3) => spt(lower(p, h))
  const bottom = `L${lo(end.to)} Q${lo(end.ctrl)} ${lo(end.from)} L${lo(start.to)} Q${lo(start.ctrl)} ${lo(start.from)}`
  return `${top} ${bottom} Z`
}

/**
 * The visible sides of a soft cube, split where the old box faces met so each keeps its shade:
 * - right: the x + w side, from the rightmost point (midway round the right corner) to midway
 *   round the front corner
 * - left:  the y + d side, from there to the leftmost point (midway round the left corner)
 * Both follow the top outline's clockwise order, so each corner's curve is split at its middle.
 */
export function softSides(f: Footprint, r: number): { left: string; right: string } {
  const [, right, front, left] = topCorners(f, r)
  return {
    right: sweep(half(right, false), half(front, true), f.h),
    left: sweep(half(front, false), half(left, true), f.h),
  }
}
