import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const team: FlowNode = { id: 'team', label: 'search team', x: 0.5, y: 3, kind: 'client' };
const search: FlowNode = { id: 'search', label: 'search box', sub: 'on every page', x: 9, y: 3, w: 4.5, kind: 'plain' };
const check: FlowNode = { id: 'check', label: 'checkout page', sub: 'cart team', x: 18.5, y: 3, w: 5, kind: 'client' };

export const leakingCard: Scenario = {
  id: 'leaking-card',
  title: 'Checkout falls apart',
  situation:
    'After a search release, the heading, text and button inside each panel on the checkout page sit side by side instead of one under another. The search box is on every page, and its new stylesheet, added to the page’s `head`, says `.card { display: flex }`. Checkout also uses the class `card` for its panels, and none of its rules sets `display`.',
  question: 'What do you change so that a search release cannot break checkout like this?',
  problem: {
    label: 'A style rule from the search box also applies to the panels of the checkout page',
    w: 24,
    h: 7,
    nodes: [team, search, check],
    hops: [
      { from: 'team', to: 'search', label: 'new release', kind: 'data', note: 'The search team styles its result cards.' },
      { from: 'search', to: 'check', label: '.card rule', kind: 'error', note: 'A rule in the page’s styles applies to every element with that class.' },
      { at: 'check', note: 'Checkout never chose a `display` value, so the new one takes effect.', set: { check: 'hot' }, tag: { check: 'layout broken' } },
    ],
  },
  options: [
    {
      id: 'important',
      text: 'Mark every rule in the checkout page’s stylesheet as `!important`',
      correct: false,
      why: '`!important` helps one declaration beat another for the same property. Checkout has no `display` declaration to mark, so the search rule has no rival. It also makes checkout’s own styles harder to change later.',
      flow: {
        label: 'Checkout rules are marked important, but none of them sets display',
        w: 24,
        h: 7,
        nodes: [team, search, { ...check, tone: 'hot' }],
        hops: [
          { at: 'check', note: 'Each of checkout’s own declarations gets stronger.', tag: { check: '!important added' } },
          { from: 'search', to: 'check', label: '.card rule', kind: 'error', note: 'No checkout rule sets `display`, so there is nothing to win against.' },
          { at: 'check', note: 'The contents of each panel still sit side by side.', tag: { check: 'still broken' } },
        ],
      },
    },
    {
      id: 'load-last',
      text: 'Load the checkout page’s stylesheet after the search box’s styles',
      correct: false,
      why: 'Order decides between two rules of equal strength that set the same property. Checkout sets no `display`, so moving its file later changes nothing here. Load order is also easy to break when parts arrive at different moments.',
      flow: {
        label: 'Checkout styles load last, and the search rule still applies',
        w: 24,
        h: 7,
        nodes: [team, search, { ...check, tone: 'hot' }],
        hops: [
          { from: 'search', to: 'check', label: '.card rule first', kind: 'data', note: 'The search styles now arrive first.' },
          { at: 'check', note: 'Checkout’s styles come last, but say nothing about `display`.', tag: { check: 'loaded last' } },
          { at: 'check', note: 'The search value still stands, and each panel’s contents stay side by side.', tag: { check: 'still broken' } },
        ],
      },
    },
    {
      id: 'shadow-dom',
      text: 'Put each team’s part in its own shadow DOM, with its styles inside',
      correct: true,
      why: 'A shadow DOM is a private branch of the page with its own styles. A rule written inside it does not match elements outside, so the search rule stays with the search box. The part’s styles must really move inside; a stylesheet still added to the page’s `head` would leak as before.',
      flow: {
        label: 'The search styles live inside a shadow DOM and no longer reach checkout',
        w: 24,
        h: 7,
        nodes: [team, search, { ...check, tone: 'hot' }],
        hops: [
          { from: 'team', to: 'search', label: 'styles move in', kind: 'data', note: 'The search box draws itself in a shadow DOM and puts its stylesheet there.', tag: { search: 'shadow DOM' } },
          { at: 'search', note: 'The `.card` rule now matches only cards inside the search box.' },
          { at: 'check', note: 'The contents of checkout’s panels stack again, and later search releases cannot restyle them by class.', set: { check: 'good' }, tag: { check: 'layout fixed' } },
        ],
      },
    },
  ],
  explainSimply:
    'In an open office, one team puts up a sign: “Anyone with a red folder, please stand.” Other teams have red folders too, so they stand as well. Give each team its own room, and the sign works only there.',
  costs:
    'Shared styles such as the button look no longer flow in by class name, so each part must bring them along, and pop-ups and some tools need extra care. If a part starts its own separate React app inside the shadow DOM, it also needs its own error boundary, because one outside that app does not catch its errors. Inherited text settings and CSS variables still pass through.',
  lesson: { track: 'frontend', slug: 'dp-micro-frontends' },
  bottleneck: 'check',
};
