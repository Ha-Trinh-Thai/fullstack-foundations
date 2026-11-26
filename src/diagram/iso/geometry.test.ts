import { describe, expect, it } from 'vitest'
import {
  boxCorners,
  bounds,
  changedStats,
  depthKey,
  frame,
  memberSlots,
  paintOrder,
  project,
  screen,
  staggerDelay,
  type Footprint,
} from './geometry'

const fp = (o: Partial<Footprint> = {}): Footprint => ({ x: 0, y: 0, z: 0, w: 1, d: 1, h: 1, ...o })

describe('project', () => {
  it('moves right along +x and left along +y at equal height', () => {
    const a = project(1, 0)
    const b = project(0, 1)
    expect(a.sx).toBeGreaterThan(0)
    expect(b.sx).toBeLessThan(0)
    expect(a.sy).toBeCloseTo(b.sy)
  })
  it('moves up the screen with z', () => {
    expect(project(0, 0, 1).sy).toBeLessThan(project(0, 0, 0).sy)
  })
})

describe('depthKey', () => {
  it('orders nearer footprints later', () => {
    expect(depthKey(fp({ x: 0 }))).toBeLessThan(depthKey(fp({ x: 2 })))
  })
  it('breaks ties by height', () => {
    expect(depthKey(fp({ z: 0 }))).toBeLessThan(depthKey(fp({ z: 1 })))
  })
})

describe('paintOrder', () => {
  it('paints a cube stacked on a wider platform after the platform', () => {
    const platform = fp({ w: 4, d: 4, h: 1 })
    const cube = fp({ x: 1, y: 1, z: 1 })
    expect(paintOrder(platform, cube)).toBeLessThan(0)
    expect(paintOrder(cube, platform)).toBeGreaterThan(0)
    expect([cube, platform].sort(paintOrder)).toEqual([platform, cube])
  })
  it('paints the box further along y later when x ranges overlap (long bar vs small box)', () => {
    const a = fp({ x: 0, y: 0, w: 10, d: 1 })
    const b = fp({ x: 5, y: 3, w: 1, d: 1 })
    expect(paintOrder(a, b)).toBeLessThan(0)
    expect(paintOrder(b, a)).toBeGreaterThan(0)
  })
  it('paints the box further along x later when x ranges are disjoint', () => {
    const a = fp({ x: 0, y: 5 })
    const b = fp({ x: 1, y: 0 })
    expect(paintOrder(a, b)).toBeLessThan(0)
    expect(paintOrder(b, a)).toBeGreaterThan(0)
  })
  it('falls back to depthKey when footprints overlap without stacking', () => {
    const a = fp({ w: 2, d: 2 })
    const b = fp({ x: 1, y: 1, w: 2, d: 2 })
    expect(Math.sign(paintOrder(a, b))).toBe(Math.sign(depthKey(a) - depthKey(b)))
    expect(paintOrder(a, a)).toBe(0)
  })
})

describe('boxCorners', () => {
  it('returns three quads; top is at z+h', () => {
    const c = boxCorners(fp({ h: 2 }))
    expect(c.top).toHaveLength(4)
    expect(c.left).toHaveLength(4)
    expect(c.right).toHaveLength(4)
    expect(c.top[0]).toEqual(project(0, 0, 2))
  })
  it('left face is on the y+d side (screen left), right on x+w (screen right)', () => {
    const c = boxCorners(fp())
    const avg = (ps: { sx: number }[]) => ps.reduce((s, p) => s + p.sx, 0) / ps.length
    expect(avg(c.left)).toBeLessThan(avg(c.right))
  })
})

describe('bounds / frame', () => {
  it('bounds covers all 8 corners', () => {
    const b = bounds([fp()])
    expect(b.minX).toBeCloseTo(project(0, 1).sx)
    expect(b.maxX).toBeCloseTo(project(1, 0).sx)
    expect(b.minY).toBeCloseTo(project(0, 0, 1).sy)
    expect(b.maxY).toBeCloseTo(project(1, 1, 0).sy)
  })
  it('frame of nothing is a positive default box', () => {
    const f = frame([])
    expect(f.width).toBeGreaterThan(0)
    expect(f.height).toBeGreaterThan(0)
  })
  it('frame contains a block at (10,10)', () => {
    const f = frame([fp({ x: 10, y: 10 })])
    const c = boxCorners(fp({ x: 10, y: 10 }))
    for (const p of [...c.top, ...c.left, ...c.right]) {
      expect(p.sx).toBeGreaterThanOrEqual(f.x)
      expect(p.sx).toBeLessThanOrEqual(f.x + f.width)
      expect(p.sy).toBeGreaterThanOrEqual(f.y)
      expect(p.sy).toBeLessThanOrEqual(f.y + f.height)
    }
  })
  it('frame hugs the footprints with padding', () => {
    const b = bounds([fp({ x: 2, y: 3 })])
    const f = frame([fp({ x: 2, y: 3 })], { pad: 10 })
    expect(f).toEqual({ x: b.minX - 10, y: b.minY - 10, width: b.maxX - b.minX + 20, height: b.maxY - b.minY + 20 })
  })
  it('top adds headroom above the footprints only', () => {
    const plain = frame([fp()])
    const tall = frame([fp()], { top: 16 })
    expect(tall.y).toBe(plain.y - 16)
    expect(tall.height).toBe(plain.height + 16)
    expect(tall.x).toBe(plain.x)
    expect(tall.width).toBe(plain.width)
  })
  it('minWidth widens a narrow frame around its centre', () => {
    const narrow = frame([fp()])
    const wide = frame([fp()], { minWidth: 400 })
    expect(wide.width).toBe(400)
    expect(wide.x + wide.width / 2).toBeCloseTo(narrow.x + narrow.width / 2)
    expect(wide.height).toBe(narrow.height)
    expect(frame([fp({ w: 40 })], { minWidth: 400 }).width).toBeGreaterThan(400)
  })
})

describe('memberSlots', () => {
  it('fills a layer row-major then stacks up', () => {
    const r = memberSlots(5, 2)
    expect(r.slots).toHaveLength(5)
    expect(r.slots[1]).toEqual({ x: 1, y: 0, z: 0 })
    expect(r.slots[2]).toEqual({ x: 0, y: 1, z: 0 })
    expect(r.slots[4].z).toBe(1)
    expect(r.clamped).toBe(false)
  })
  it('treats cols below 1 as 1', () => {
    const r = memberSlots(3, 0)
    expect(r.slots).toEqual([
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: 2 },
    ])
  })
  it('clamps at 100', () => {
    const r = memberSlots(150, 4)
    expect(r.slots).toHaveLength(100)
    expect(r.clamped).toBe(true)
  })
})

describe('staggerDelay', () => {
  it('delays only new items, capped', () => {
    expect(staggerDelay(3, 2)).toBeCloseTo(0.04)
    expect(staggerDelay(1, 2)).toBe(0)
    expect(staggerDelay(200, 0)).toBe(1)
  })
})

describe('changedStats', () => {
  it('flags changed values and new ids once mounted', () => {
    const prev = new Map([['a', '1'], ['b', '2']])
    const next = new Map([['a', '1'], ['b', '3'], ['c', '4']])
    expect([...changedStats(prev, next)].sort()).toEqual(['b', 'c'])
  })
  it('flags nothing when unchanged', () => {
    const m = new Map([['a', '1']])
    expect(changedStats(m, new Map(m)).size).toBe(0)
  })
  it('flags nothing on the first scene (no previous scene)', () => {
    expect(changedStats(null, new Map([['a', '1']])).size).toBe(0)
  })
  it('flags a stat row that first appears after a scene with no stats', () => {
    expect([...changedStats(new Map(), new Map([['a', '1']]))]).toEqual(['a'])
  })
})

describe('screen', () => {
  it('turns screen columns and rows into floor x, y', () => {
    const a = screen(0, 0)
    const right = screen(2, 0)
    const down = screen(0, 3)
    expect(project(right.x, right.y).sx - project(a.x, a.y).sx).toBeCloseTo(2 * 28)
    expect(project(right.x, right.y).sy).toBeCloseTo(project(a.x, a.y).sy)
    expect(project(down.x, down.y).sy - project(a.x, a.y).sy).toBeCloseTo(3 * 28)
    expect(project(down.x, down.y).sx).toBeCloseTo(project(a.x, a.y).sx)
  })
})
