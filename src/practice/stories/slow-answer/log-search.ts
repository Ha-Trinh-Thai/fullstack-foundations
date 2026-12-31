import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const report: FlowNode = { id: 'report', label: 'report job', x: 0.3, y: 3, w: 4.2, h: 2, kind: 'worker' };
const log: FlowNode = { id: 'log', label: 'log', sub: '1,000,000 entries', x: 17, y: 3, w: 4.8, h: 2, kind: 'plain' };

export const logSearch: Scenario = {
  id: 'log-search',
  title: 'The report that crawls through the log',
  situation:
    'A report takes about 100 seconds to find, for 20,000 different moments spread evenly over the log’s 24 hours, the first log entry at or after each one. The 1,000,000 entries, just as evenly spread, are a list in memory, sorted by time to the millisecond, and almost none of the moments matches an entry exactly. For each moment the code walks from the oldest entry until it reaches one that is late enough.',
  question: 'How do you make each lookup much cheaper?',
  problem: {
    label: 'Each lookup walks the sorted log from its oldest entry until it is late enough',
    w: 24,
    h: 10.5,
    nodes: [report, log],
    hops: [
      { from: 'report', to: 'log', label: 'from 14:00:00?', note: 'The report wants the first entry at or after 14:00:00.' },
      { at: 'log', note: 'The code checks entry after entry, starting at the oldest.', set: { log: 'hot' } },
      { from: 'log', to: 'report', label: '14:00:00.012', kind: 'response', note: 'On average it walks past 500,000 entries to get an answer.', tag: { log: '500,000 steps' } },
      { at: 'report', note: 'With 20,000 lookups that is 10 billion steps, or about 100 seconds.', tag: { report: '100 s' } },
    ],
  },
  options: [
    {
      id: 'time-map',
      text: 'Keep the log in a map keyed by the exact time',
      correct: false,
      why: 'A map is very fast when you know the exact key. Here you usually do not: no entry is stamped 14:00:00.000, and a map cannot say which key comes next. The report would have to walk the list after all.',
      flow: {
        label: 'A map by time finds nothing for most moments, so the job walks the list again',
        w: 24,
        h: 10.5,
        nodes: [report, { ...log, tone: 'hot' }, { id: 'map', label: 'map', sub: 'time to entry', x: 8.5, y: 8, w: 4.2, h: 2, kind: 'cache' }],
        hops: [
          { from: 'log', to: 'map', label: 'file every entry', kind: 'data', note: 'Each entry is stored under its own time.' },
          { from: 'report', to: 'map', label: '14:00:00.000?', note: 'The report asks for that exact moment.' },
          { from: 'map', to: 'report', label: 'nothing', kind: 'error', note: 'No entry has exactly this time, and the map has no idea what is nearby.', tag: { map: 'no key' } },
          { from: 'report', to: 'log', label: 'walk the list', note: 'So the job falls back to the slow walk.', tag: { log: '500,000 steps' } },
        ],
      },
    },
    {
      id: 'from-end',
      text: 'Search back from the newest entry',
      correct: false,
      why: 'Walking back from the end is quick when you mostly ask about the last few minutes. These moments cover the whole day, so early ones are now the slow ones. The average walk is still about 500,000 entries.',
      flow: {
        label: 'Walking from the newest entry makes late moments quick and early moments slow',
        w: 24,
        h: 10.5,
        nodes: [report, { ...log, tone: 'hot' }],
        hops: [
          { from: 'report', to: 'log', label: 'late evening?', note: 'A moment near the end is now found quickly.' },
          { from: 'report', to: 'log', label: 'early morning?', note: 'A morning moment means walking back over almost everything.', tag: { log: 'long walk' } },
          { from: 'log', to: 'report', label: 'entry', kind: 'response', note: 'Across the whole day the average has not changed.', tag: { report: 'about 100 s' } },
        ],
      },
    },
    {
      id: 'halve',
      text: 'Check the middle and drop half each time',
      correct: true,
      why: 'Because the log is sorted, one look at the middle rules out half of it. When the middle entry is late enough, remember it and keep looking in the earlier half, so you end on the first one. That is at most 20 looks, or about 400,000 for the whole report, which takes well under a second.',
      flow: {
        label: 'Each lookup halves the remaining part of the sorted log until the first late enough entry is left',
        w: 24,
        h: 10.5,
        nodes: [report, { ...log, tone: 'hot' }],
        hops: [
          { from: 'report', to: 'log', label: 'entry 500,000?', note: 'Look at the middle. It is earlier than 14:00, so the first half is out.', tag: { log: '500,000 left' } },
          { from: 'report', to: 'log', label: 'entry 750,000?', note: 'This one is late enough. Note it, and look earlier for a first one.', tag: { log: '250,000 left' } },
          { at: 'log', note: 'Each look halves what is left, so 20 looks are enough for a million entries.', tag: { log: '20 looks max' } },
          { from: 'log', to: 'report', label: '14:00:00.012', kind: 'response', note: 'The last entry noted is the first at or after 14:00:00.', set: { log: 'good' }, tag: { report: 'under 1 s' } },
        ],
      },
    },
  ],
  explainSimply:
    'To find a name in a phone book, you do not read from page one. You open it in the middle, see which side the name must be on, and repeat with that side.',
  costs:
    'This only works while the list stays sorted: one entry added out of order can give wrong answers with no error. A moment later than every entry has no answer, so the code must handle that case. The loop is also easy to get wrong by one, so test its edges.',
  lesson: { track: 'generic-cs', slug: 'binary-search' },
  bottleneck: 'log',
};
