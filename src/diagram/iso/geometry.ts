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

/**
 * SVG viewBox-like rect around the footprints, padded. `min` forces the frame
 * to also cover an empty w x d floor projected from the origin. Empty input
 * frames an 8 x 8 floor.
 */
export function frame(
  fs: Footprint[],
  pad = 24,
  min?: { w: number; d: number },
): { x: number; y: number; width: number; height: number } {
  const floor = min ?? (fs.length === 0 ? { w: 8, d: 8 } : undefined)
  const pts = fs.flatMap(boxPoints)
  if (floor) pts.push(project(0, 0), project(floor.w, 0), project(floor.w, floor.d), project(0, floor.d))
  const b = boundsOf(pts)
  return { x: b.minX - pad, y: b.minY - pad, width: b.maxX - b.minX + pad * 2, height: b.maxY - b.minY + pad * 2 }
}

/** Fill a cols x cols layer row-major, then stack layers upward. */
export function memberSlots(
  count: number,
  cols: number,
  max = 100,
): { slots: { x: number; y: number; z: number }[]; clamped: boolean } {
  const n = Math.max(0, Math.min(count, max))
  const per = Math.max(1, cols * cols)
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

/** Ids whose value differs from a previous entry; first mount (empty prev) reports none. */
export function changedStats(prev: Map<string, string>, next: Map<string, string>): Set<string> {
  const out = new Set<string>()
  if (prev.size === 0) return out
  for (const [id, v] of next) if (prev.get(id) !== v) out.add(id)
  return out
}
