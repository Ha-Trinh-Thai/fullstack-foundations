import { checkFlowLayout, isWarning, type FlowLayoutInput } from '../../../scripts/flow-layout.mjs';
import type { FlowNode } from './Flow';

const a: FlowNode = { id: 'a', label: 'A', x: 0, y: 0 };
const b: FlowNode = { id: 'b', label: 'B', x: 10, y: 0 };
const base: FlowLayoutInput = { nodes: [a, b], hops: [{ from: 'a', to: 'b', note: 'go' }] };

const withNode = (node: Partial<FlowNode>): FlowLayoutInput => ({
  ...base,
  nodes: [a, { ...b, ...node }],
});
const hopTo = (to: string): FlowLayoutInput => ({ ...base, hops: [{ from: 'a', to, note: 'go' }] });
const nodeBetween = (id: string): FlowLayoutInput => ({
  ...base,
  nodes: [a, b, { id, label: 'C', x: 5, y: 0 }],
});

describe('checkFlowLayout', () => {
  it('accepts a clean flow', () => {
    expect(checkFlowLayout(base)).toEqual([]);
  });

  it('reports boxes outside the canvas, using w and h when given', () => {
    expect(checkFlowLayout(withNode({ id: 'b', x: 22, y: 0 }))).toContain('node b outside canvas');
    expect(checkFlowLayout({ ...base, w: 12 })).toContain('node b outside canvas');
    expect(checkFlowLayout({ ...base, h: 1 })).toContain('node a outside canvas');
  });

  it('reports overlapping boxes', () => {
    expect(checkFlowLayout(withNode({ id: 'b', x: 2, y: 0 }))).toContain('overlap b a');
  });

  it('reports text that cannot fit its box', () => {
    expect(checkFlowLayout(withNode({ label: 'x'.repeat(30) }))).toContain(
      `label "${'x'.repeat(30)}" too long (fs 8.0)`,
    );
    expect(checkFlowLayout(withNode({ sub: 'y'.repeat(30) }))).toContain(
      `sub "${'y'.repeat(30)}" too wide for b`,
    );
  });

  it('reports a zone title under a box', () => {
    const zones = [{ x: 0, y: 0, w: 6, h: 4, title: 'Shop' }];
    expect(checkFlowLayout({ ...base, zones })).toContain('zone title "Shop" under a');
  });

  it('reports unknown ids, long labels and long tags in hops', () => {
    expect(checkFlowLayout(hopTo('ghost'))).toContain('hop 1: unknown id ghost');
    const label = 'l'.repeat(23);
    const hops = [{ from: 'a', to: 'b', note: 'go', label, tag: { a: 'one two three four' } }];
    expect(checkFlowLayout({ ...base, hops })).toEqual([
      `hop 1: long label "${label}"`,
      'hop 1: tag >3 words "one two three four"',
    ]);
  });

  it('reports arrows through other boxes, including plain edges', () => {
    expect(checkFlowLayout(nodeBetween('c'))).toContain('a->b crosses c');
    const edges = [{ from: 'a', to: 'b' }];
    expect(checkFlowLayout({ ...nodeBetween('c'), edges, hops: [] })).toContain('a->b crosses c');
  });

  it('reports boxes too close for an arrow', () => {
    expect(checkFlowLayout(withNode({ x: 6 }))).toContain('a->b gap 2.00');
  });
});

describe('isWarning', () => {
  it('treats long tags and gaps from 1.5 units as warnings only', () => {
    expect(isWarning('a->b gap 2.00')).toBe(true);
    expect(isWarning('a->b gap 1.20')).toBe(false);
    expect(isWarning('hop 1: tag >3 words "one two three four"')).toBe(true);
    expect(isWarning('overlap b a')).toBe(false);
  });
});
