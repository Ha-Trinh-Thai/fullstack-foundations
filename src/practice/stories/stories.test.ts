import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFlowLayout, isWarning } from '../../../scripts/flow-layout.mjs';
import { readContent } from '../../content-index/vite-plugin';
import type { FlowSpec, Scenario } from '../types';
import { stories } from './index';

const { index } = readContent(join(__dirname, '..', '..', '..', 'content'));
const saleDay = stories.find((story) => story.id === 'sale-day');

/** The box that is the real bottleneck of each Sale Day scenario. */
const BOTTLENECK: Record<string, string> = {
  'one-busy-server': 'api',
  'random-logouts': 'api2',
  'slow-orders': 'db',
  'same-pages': 'db',
  'hanging-payments': 'api',
  'noisy-client': 'api',
};

const scenarios = stories.flatMap((story) => story.scenarios);
const flows = (s: Scenario): [string, FlowSpec][] => [
  [`${s.id}/problem`, s.problem],
  ...s.options.map((o): [string, FlowSpec] => [`${s.id}/${o.id}`, o.flow]),
];
/** The tone of a box once the last hop has played. */
const finalTone = (flow: FlowSpec, id: string) =>
  flow.hops.reduce(
    (tone, hop) => hop.set?.[id] ?? tone,
    flow.nodes.find((n) => n.id === id)?.tone ?? 'normal',
  );
const expectUnique = (ids: string[]) => {
  for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  expect(new Set(ids).size).toBe(ids.length);
};

describe('practice stories', () => {
  it('has Sale Day with its six scenarios in order', () => {
    expect(saleDay?.color).toBe('system-design');
    expect(saleDay?.scenarios.map((s) => s.id)).toEqual(Object.keys(BOTTLENECK));
  });

  it('uses unique, url-safe ids', () => {
    expectUnique(stories.map((s) => s.id));
    for (const story of stories) expectUnique(story.scenarios.map((s) => s.id));
    for (const s of scenarios) expectUnique(s.options.map((o) => o.id));
  });

  it('gives three options with one correct, not always in the same place', () => {
    for (const s of scenarios) {
      expect(s.options.length, s.id).toBe(3);
      expect(s.options.filter((o) => o.correct).length, s.id).toBe(1);
    }
    for (const story of stories) {
      const places = story.scenarios.map((s) => s.options.findIndex((o) => o.correct));
      expect(new Set(places).size, story.id).toBeGreaterThan(1);
    }
  });

  it('leaves no text blank', () => {
    const texts = stories.flatMap((story) => [
      story.title,
      story.summary,
      story.intro,
      ...story.scenarios.flatMap((s) => [
        s.title,
        s.situation,
        s.question,
        s.explainSimply,
        s.costs,
        ...s.options.flatMap((o) => [o.text, o.why]),
        ...flows(s).flatMap(([, f]) => [
          f.label,
          ...f.nodes.flatMap((n) => [n.label, n.sub]),
          ...f.hops.flatMap((h) => [h.note, h.label, ...Object.values(h.tag ?? {})]),
        ]),
      ]),
    ]);
    // `sub` and a hop's `label` are optional; when written they must say something.
    expect(texts.filter((t) => t !== undefined && !t.trim())).toEqual([]);
  });

  it('links every scenario to a written lesson', () => {
    const lessons = index.tracks.flatMap((t) => t.modules.flatMap((m) => m.lessons));
    for (const s of scenarios) {
      const found = lessons.find((l) => l.track === s.lesson.track && l.slug === s.lesson.slug);
      expect(found, s.id).toBeDefined();
      expect(found?.status, s.id).not.toBe('stub');
    }
  });

  it('draws every flow with 3-6 hops and no layout error', () => {
    const bad = scenarios.flatMap(flows).flatMap(([name, flow]) => {
      const hops = flow.hops.length;
      const count = hops < 3 || hops > 6 ? [`${name}: ${hops} hops`] : [];
      const layout = checkFlowLayout(flow).filter((m) => !isWarning(m));
      return count.concat(layout.map((m) => `${name}: ${m}`));
    });
    expect(bad).toEqual([]);
  });

  it('keeps every box of the problem in the same place in each fix', () => {
    for (const s of scenarios) {
      for (const o of s.options) {
        for (const { id, x, y } of s.problem.nodes) {
          const node = o.flow.nodes.find((n) => n.id === id);
          expect(node, `${s.id}/${o.id} ${id}`).toMatchObject({ x, y });
        }
      }
    }
  });

  it('ends a wrong fix with the bottleneck still struggling, a right one with it healthy', () => {
    for (const s of saleDay?.scenarios ?? []) {
      const id = BOTTLENECK[s.id];
      for (const o of s.options) {
        const tone = finalTone(o.flow, id);
        if (o.correct) expect(tone, `${s.id}/${o.id}`).toBe('good');
        else expect(['hot', 'down'], `${s.id}/${o.id}`).toContain(tone);
      }
    }
  });
});
