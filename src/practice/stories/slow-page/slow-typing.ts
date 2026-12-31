import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'typing', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const main: FlowNode = { id: 'main', label: 'main thread', sub: 'one job at a time', x: 9, y: 3, w: 4.4, h: 2, kind: 'client' };
const script: FlowNode = { id: 'script', label: 'script', sub: 'filter and render', x: 9, y: 7.8, w: 4.4, h: 2 };
const screen: FlowNode = { id: 'screen', label: 'screen', sub: 'product list', x: 19, y: 3, w: 4.4, h: 2, kind: 'client' };

export const slowTyping: Scenario = {
  id: 'slow-typing',
  title: 'Letters appear late in the filter box',
  situation:
    'The catalogue page lists 5,000 products, most of them shoes, in one scrolling list with a filter box on top. Even “sho” still matches thousands, and each key press freezes the page for about 0.4 seconds: filtering takes 5 ms, and the rest goes on building and laying out rows. Only about 8 rows fit on the screen.',
  question: 'Shoppers say typing feels broken. What do you change?',
  problem: {
    label: 'Each key press makes the main thread render thousands of rows, so the next letters have to wait',
    w: 24,
    h: 10.5,
    nodes: [shopper, main, script, screen],
    hops: [
      { from: 'shop', to: 'main', label: 'key "s"', note: 'The shopper types the first letter of “shoes”.' },
      { from: 'main', to: 'script', label: 'handle the key', note: 'The script filters the products and renders every matching row, thousands of them.' },
      { at: 'main', note: 'Building and laying out those rows takes about 0.4 seconds. Nothing else can happen meanwhile.', set: { main: 'hot' }, tag: { main: 'busy 0.4 s' } },
      { from: 'shop', to: 'main', label: 'keys "h", "o"', note: 'The shopper keeps typing, and each key joins the queue.', tag: { shop: 'keys waiting' } },
      { from: 'main', to: 'screen', label: 'thousands of rows', kind: 'data', note: 'The screen finally changes, although only about 8 rows can be seen.', tag: { screen: 'shows 8 rows' } },
    ],
  },
  options: [
    {
      id: 'visible-rows',
      text: 'Render only the rows the shopper can see',
      correct: true,
      why: 'The list draws the 8 visible rows plus a few spares, about 20 in all, inside a tall empty area so the scrollbar still works. Each key then costs about 10 ms instead of 400. A library such as TanStack Virtual does the maths for you.',
      flow: {
        label: 'The script renders about 20 rows on each key, so the main thread stays free and typing keeps up',
        w: 24,
        h: 10.5,
        nodes: [shopper, { ...main, tone: 'hot' }, script, screen],
        hops: [
          { from: 'shop', to: 'main', label: 'key "s"', note: 'The shopper types the same letter.' },
          { from: 'main', to: 'script', label: 'handle the key', note: 'The script filters all 5,000 products, then picks only the rows in view.', tag: { script: 'about 20 rows' } },
          { from: 'main', to: 'screen', label: 'about 20 rows', kind: 'data', note: 'Few rows means little to build and lay out, about 10 ms in all.', set: { main: 'good' }, tag: { main: 'busy 10 ms' } },
          { from: 'shop', to: 'main', label: 'keys "h", "o"', note: 'The next keys are handled almost at once.', tag: { shop: 'typing flows' } },
        ],
      },
    },
    {
      id: 'wait',
      text: 'Filter only after the shopper stops typing for one second',
      correct: false,
      why: 'Waiting for a pause cuts how often costly work runs, and is useful for calls to a server. But when it does run, it still freezes the page for 0.4 seconds, and the results now arrive over a second late. A shopper who starts typing again just then is stuck.',
      flow: {
        label: 'Waiting after each key delays the list, and the render still freezes the page when it runs',
        w: 24,
        h: 10.5,
        nodes: [shopper, { ...main, tone: 'hot' }, script, screen],
        hops: [
          { from: 'shop', to: 'main', label: 'types "sho"', note: 'The letters appear quickly, because nothing is filtered yet.', tag: { shop: 'list unchanged' } },
          { at: 'script', note: 'The script waits for one quiet second before it does anything.', tag: { script: 'waiting 1 s' } },
          { from: 'main', to: 'script', label: 'now filter', note: 'The pause is over, so all the matching rows are rendered at once.', tag: { script: 'pause over', main: 'busy 0.4 s' } },
          { from: 'shop', to: 'main', label: 'key "e"', note: 'A key pressed during that render has to wait, exactly as before.', tag: { shop: 'keys waiting' } },
          { from: 'main', to: 'screen', label: 'thousands of rows', kind: 'data', note: 'The list appears about 1.4 seconds after the typing paused.' },
        ],
      },
    },
    {
      id: 'promise',
      text: 'Wrap the filtering in a promise so it runs in the background',
      correct: false,
      why: 'A promise is the right tool for waiting on something else, such as a server’s answer. It does not move your own code off the main thread. The same 0.4 seconds of rendering runs there, just started a little differently.',
      flow: {
        label: 'The filtering is wrapped in a promise but still runs on the main thread and freezes the page',
        w: 24,
        h: 10.5,
        nodes: [shopper, { ...main, tone: 'hot' }, script, screen],
        hops: [
          { from: 'shop', to: 'main', label: 'key "s"', note: 'The shopper types the first letter.' },
          { from: 'main', to: 'script', label: 'start a promise', note: 'The code now looks asynchronous, but it runs on the same main thread.', tag: { script: 'in a promise' } },
          { at: 'main', note: 'The rows take just as long to build and lay out. The thread is blocked until they are done.', tag: { main: 'busy 0.4 s' } },
          { from: 'shop', to: 'main', label: 'keys "h", "o"', note: 'The next keys queue up as they did before.', tag: { shop: 'keys waiting' } },
        ],
      },
    },
  ],
  explainSimply:
    'A waiter who reads out all 5,000 dishes every time you change your mind cannot listen while talking. A menu open at just one page is quick to show. You turn the pages only when you want to see more.',
  costs:
    'Rows that are not rendered do not exist, so the browser’s find-in-page cannot find them. A screen reader hears a list of about 20 items unless you mark up the real total and positions, and keyboard focus is lost if the focused row scrolls away and is removed.',
  lesson: { track: 'frontend', slug: 'dp-virtualization' },
  bottleneck: 'main',
};
