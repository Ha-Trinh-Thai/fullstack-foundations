import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFlowLayout, isWarning } from '../../../scripts/flow-layout.mjs';
import { readContent } from '../../content-index/vite-plugin';
import { plainText } from '../../ui/InlineCode';
import type { FlowSpec, Scenario, Story } from '../types';
import { stories } from './index';

const { index } = readContent(join(__dirname, '..', '..', '..', 'content'));
const lessons = index.tracks.flatMap((t) => t.modules.flatMap((m) => m.lessons));

// Read from the files, not from `stories`, so a story can be tested before it is registered.
const modules = import.meta.glob<Record<string, unknown>>(
  ['./*.ts', '!./index.ts', '!./*.test.ts'],
  { eager: true },
);
const isStory = (value: unknown): value is Story =>
  typeof value === 'object' && value !== null && 'scenarios' in value;
const files = Object.entries(modules).map(([file, exported]) => {
  const story = Object.values(exported).find(isStory);
  if (!story) throw new Error(`${file} exports no Story`);
  return { file, story };
});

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

it('has unique story ids', () => {
  expectUnique(files.map((f) => f.story.id));
  // Also the registered list, which could name one story twice.
  expectUnique(stories.map((s) => s.id));
});

it('registers every story file in stories/index.ts', () => {
  expect(files.filter((f) => !stories.includes(f.story)).map((f) => f.file)).toEqual([]);
  // Guards against a glob that matches nothing, which would leave every check above and below empty.
  expect(files.length).toBe(stories.length);
  expect(files.length).toBeGreaterThan(0);
});

it('names each story file after its id, which is how a page finds it', () => {
  expect(files.filter((f) => f.file !== `./${f.story.id}.ts`).map((f) => f.file)).toEqual([]);
});

it('uses every scenario file in a story', () => {
  const inFolders = import.meta.glob<Record<string, unknown>>(['./*/*.ts', '!./*/*.test.ts'], {
    eager: true,
  });
  const used = new Set<unknown>(files.flatMap((f) => f.story.scenarios));
  const unused = Object.entries(inFolders)
    .filter(([, exported]) => !Object.values(exported).some((value) => used.has(value)))
    .map(([file]) => file);
  expect(unused).toEqual([]);
  expect(Object.keys(inFolders).length).toBeGreaterThan(0);
});

it('uses a colour for at most two stories', () => {
  const byColor = new Map<string, string[]>();
  for (const { story } of files) byColor.set(story.color, [...(byColor.get(story.color) ?? []), story.id]);
  expect([...byColor.values()].filter((ids) => ids.length > 2)).toEqual([]);
});

it('gives neighbours in the list different colours', () => {
  const clashes = stories.slice(1).filter((story, i) => story.color === stories[i].color);
  expect(clashes.map((s) => s.id)).toEqual([]);
});

it('keeps the first day of sale-day in order', () => {
  const saleDay = stories.find((story) => story.id === 'sale-day');
  expect(saleDay?.color).toBe('system-design');
  expect(saleDay?.scenarios.slice(0, 6).map((s) => s.id)).toEqual([
    'one-busy-server',
    'random-logouts',
    'slow-orders',
    'same-pages',
    'hanging-payments',
    'noisy-client',
  ]);
});

describe.each(files.map(({ story }) => [story.id, story] as const))('%s', (_id, story) => {
  const { scenarios } = story;

  it('has 6 to 12 scenarios', () => {
    expect(scenarios.length).toBeGreaterThanOrEqual(6);
    expect(scenarios.length).toBeLessThanOrEqual(12);
  });

  it('uses unique, url-safe ids', () => {
    expectUnique(scenarios.map((s) => s.id));
    for (const s of scenarios) expectUnique(s.options.map((o) => o.id));
  });

  it('gives three options with one correct, not always in the same place', () => {
    for (const s of scenarios) {
      expect(s.options.length, s.id).toBe(3);
      expect(s.options.filter((o) => o.correct).length, s.id).toBe(1);
    }
    const places = scenarios.map((s) => s.options.findIndex((o) => o.correct));
    expect(new Set(places).size).toBeGreaterThan(1);
  });

  it('does not give the answer away by length', () => {
    const longest = scenarios.filter((s) => {
      const right = plainText(s.options.find((o) => o.correct)!.text).length;
      return s.options.every((o) => o.correct || plainText(o.text).length < right);
    });
    expect(longest.length, longest.map((s) => s.id).join(', ')).toBeLessThanOrEqual(
      scenarios.length / 2,
    );
  });

  it('takes its colour from a track', () => {
    expect(index.tracks.map((t) => t.color)).toContain(story.color);
  });

  it('leaves no text blank', () => {
    const texts = [
      story.title,
      story.topic,
      story.summary,
      story.intro,
      ...scenarios.flatMap((s) => [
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
    ];
    // `sub` and a hop's `label` are optional; when written they must say something.
    expect(texts.filter((t) => t !== undefined && !t.trim())).toEqual([]);
  });

  it('uses backticks in pairs, and only where the page shows them as code', () => {
    const prose = scenarios.flatMap((s) => [
      s.situation,
      s.question,
      s.explainSimply,
      s.costs,
      ...s.options.flatMap((o) => [o.text, o.why]),
      ...flows(s).flatMap(([, f]) => f.hops.map((h) => h.note)),
    ]);
    expect(prose.filter((t) => t.split('`').length % 2 === 0)).toEqual([]);
    const printed = [
      story.title,
      story.topic,
      story.summary,
      story.intro,
      ...scenarios.flatMap((s) => [
        s.title,
        ...flows(s).flatMap(([, f]) => [
          f.label,
          ...f.nodes.flatMap((n) => [n.label, n.sub]),
          ...f.hops.flatMap((h) => [h.label, ...Object.values(h.tag ?? {})]),
        ]),
      ]),
    ];
    expect(printed.filter((t) => t?.includes('`'))).toEqual([]);
  });

  it('links every scenario to a written lesson', () => {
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

  it('names a box of every flow as the bottleneck', () => {
    for (const s of scenarios) {
      for (const [name, flow] of flows(s)) {
        expect(flow.nodes.map((n) => n.id), name).toContain(s.bottleneck);
      }
    }
  });

  it('ends the problem and a wrong fix with the bottleneck struggling, a right fix with it healthy', () => {
    for (const s of scenarios) {
      expect(['hot', 'down'], `${s.id}/problem`).toContain(finalTone(s.problem, s.bottleneck));
      for (const o of s.options) {
        const tone = finalTone(o.flow, s.bottleneck);
        if (o.correct) expect(tone, `${s.id}/${o.id}`).toBe('good');
        else expect(['hot', 'down'], `${s.id}/${o.id}`).toContain(tone);
      }
    }
  });
});
