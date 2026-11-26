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
