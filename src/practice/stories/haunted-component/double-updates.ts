import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const comp: FlowNode = { id: 'comp', label: 'component', sub: 'OrderPage', x: 0.5, y: 1, w: 5, h: 2, kind: 'plain' };
const effect: FlowNode = { id: 'effect', label: 'effect', sub: 'subscribes', x: 0.5, y: 7.5, w: 5, h: 2, kind: 'pattern' };
const feed: FlowNode = { id: 'feed', label: 'order feed', sub: 'lives as long as the tab', x: 17, y: 7.5, w: 6, h: 2, kind: 'external' };
const screen: FlowNode = { id: 'screen', label: 'screen', x: 17.5, y: 1, w: 5, h: 2, kind: 'client' };

export const doubleUpdates: Scenario = {
  id: 'double-updates',
  title: 'One status change, four pop-ups',
  situation:
    'After a shopper has opened the order page four times in one tab, one status change shows four identical pop-ups. The page’s effect has an empty dependency list and calls `orderFeed.subscribe(orderId, (news) => showPopUp(news))`; `orderFeed` and `showPopUp` are shared by the whole app. Leaving the order page removes it from the screen.',
  question: 'How do you keep one listener at a time, however often the page is opened?',
  problem: {
    label: 'Every visit adds a listener to the shared feed and none is taken away, so one change is shown four times',
    w: 24,
    h: 10.5,
    nodes: [comp, effect, feed, screen],
    hops: [
      { from: 'comp', to: 'effect', label: 'visit 1', note: 'The page appears and its effect runs.' },
      { from: 'effect', to: 'feed', label: 'subscribe', note: 'The feed stores the page’s function so it can call it later.', tag: { feed: '1 listener' } },
      { at: 'comp', note: 'The shopper leaves and comes back three more times. The page goes, but the feed stays.', tag: { comp: '4th visit' } },
      { from: 'effect', to: 'feed', label: 'subscribe', note: 'Each visit has added one more function to the same feed.', set: { feed: 'hot' }, tag: { feed: '4 listeners' } },
      { from: 'feed', to: 'screen', label: '4 calls', kind: 'error', note: 'The order ships once, and the feed calls all four.', set: { screen: 'hot' }, tag: { screen: '4 pop-ups' } },
    ],
  },
  options: [
    {
      id: 'return-stop',
      text: 'Return a cleanup that unsubscribes',
      correct: true,
      why: 'Return a function from the effect that removes the very listener it added; React runs it when the page goes away. Also list `orderId` as `[orderId]`, so switching straight to another order stops the old subscription and starts the right one. It does not bring back changes that happen while no page is listening.',
      flow: {
        label: 'Leaving the page removes its listener, so the next visit is the only one listening',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, { ...feed, tone: 'hot' }, screen],
        hops: [
          { from: 'effect', to: 'feed', label: 'subscribe', note: 'A visit adds one listener.', tag: { feed: '1 listener' } },
          { from: 'effect', to: 'feed', label: 'unsubscribe', note: 'The shopper leaves, and React runs the returned function.', tag: { feed: '0 listeners' } },
          { from: 'effect', to: 'feed', label: 'subscribe', note: 'The next visit starts from none.', set: { feed: 'good' }, tag: { feed: '1 listener' } },
          { from: 'feed', to: 'screen', label: '1 call', kind: 'response', note: 'One change, one pop-up, on the fourth visit too.', set: { screen: 'good' }, tag: { screen: '1 pop-up' } },
        ],
      },
    },
    {
      id: 'list-id',
      text: 'Put `orderId` in the dependency list',
      correct: false,
      why: 'You need this when the page switches from one order to another without leaving the screen. Here each visit builds a new page, and a new page runs its effect whatever the list says. Nothing removes the earlier listeners.',
      flow: {
        label: 'Each new page still runs its effect once, so the listeners keep piling up',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, { ...feed, tone: 'hot' }, screen],
        hops: [
          { from: 'comp', to: 'effect', label: '[orderId]', note: 'A new page has no earlier list, so its effect runs.' },
          { from: 'effect', to: 'feed', label: 'subscribe', note: 'It adds its function beside the older ones.', tag: { feed: '4 listeners' } },
          { from: 'feed', to: 'screen', label: '4 calls', kind: 'error', note: 'The next change is shown four times, as before.', set: { screen: 'hot' }, tag: { screen: '4 pop-ups' } },
        ],
      },
    },
    {
      id: 'skip-repeats',
      text: 'Show at most one update per second',
      correct: false,
      why: 'A limit can calm a source that really does send too much. Here the extra calls come from your own old listeners, which stay and grow with every visit. It hides them on screen, and it also drops a real change that arrives within a second of another.',
      flow: {
        label: 'A filter hides the repeats but every old listener stays and keeps being called',
        w: 24,
        h: 10.5,
        nodes: [comp, effect, { ...feed, tone: 'hot' }, screen],
        hops: [
          { from: 'feed', to: 'screen', label: '1 shown', kind: 'data', note: 'All four functions run, and a shared filter lets one through.', tag: { feed: '4 listeners' } },
          { from: 'effect', to: 'feed', label: 'subscribe', note: 'The next visit still adds another.', tag: { feed: '5 listeners' } },
          { from: 'feed', to: 'screen', label: '2nd dropped', kind: 'error', note: 'Packed and then shipped within a second: the second message never shows.', tag: { screen: 'news lost' } },
        ],
      },
    },
  ],
  explainSimply:
    'Every time you walk into a shop you add your phone number to its call list, and you never take it off. After four visits, one parcel means four calls. Take your number off as you walk out.',
  costs:
    'Every subscription now needs a matching stop that removes exactly the same function. In development, Strict Mode subscribes, stops and subscribes again, which looks odd in a log but checks that the pair works.',
  lesson: { track: 'frameworks', slug: 'effects' },
  bottleneck: 'feed',
};
