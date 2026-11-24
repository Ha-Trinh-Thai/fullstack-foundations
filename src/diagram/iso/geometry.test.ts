import { describe, expect, it } from 'vitest'
import {
  boxCorners,
  bounds,
  changedStats,
  depthKey,
  frame,
  memberSlots,
  project,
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
  it('min grows the frame to at least the empty floor', () => {
    const small = frame([fp()])
    const big = frame([fp()], 24, { w: 8, d: 8 })
    expect(big.width).toBeGreaterThan(small.width)
    const floorRight = project(8, 0).sx
    expect(big.x + big.width).toBeGreaterThanOrEqual(floorRight)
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
  it('flags nothing on first mount', () => {
    expect(changedStats(new Map(), new Map([['a', '1']])).size).toBe(0)
  })
})
