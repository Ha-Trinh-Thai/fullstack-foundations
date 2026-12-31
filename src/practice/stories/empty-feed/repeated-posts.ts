import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'reader', x: 0.3, y: 3, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 9.5, y: 3, w: 4, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'feed store', sub: 'newest first', x: 19, y: 3, w: 4.5, h: 2, kind: 'db' };
const nodes = [reader, api, store];

export const repeatedPosts: Scenario = {
  id: 'repeated-posts',
  title: 'Haven’t I read this?',
  situation:
    'The feed loads 20 posts at a time, newest first, and for page two the app asks the server to skip 20 and take 20. One reader left page one open over lunch while 20 new posts arrived, and her page two was page one all over again. The app treats a page with nothing new in it as the end of the feed.',
  question: 'What do you change so that scrolling down shows the right posts?',
  problem: {
    label: 'New posts push the old ones down, so skipping 20 lands on posts already shown',
    w: 24,
    h: 8,
    nodes,
    hops: [
      { from: 'reader', to: 'api', label: 'page 1', note: 'She gets the 20 newest posts and leaves the page open.' },
      { at: 'store', note: '20 new posts arrive on top, so every older post moves down 20 places.', tag: { store: '20 new' } },
      { from: 'reader', to: 'api', label: 'skip 20, take 20', note: 'She scrolls to the bottom and asks for more.' },
      { from: 'api', to: 'store', label: 'places 21 to 40', kind: 'data', note: 'Those places now hold what she has just read.' },
      { from: 'api', to: 'reader', label: 'same 20 posts', kind: 'error', note: 'Page two repeats page one.', set: { reader: 'hot' }, tag: { reader: 'all repeats' } },
    ],
  },
  options: [
    {
      id: 'bigger-pages',
      text: 'Load 50 posts at a time, so that there are fewer pages',
      correct: false,
      why: 'Bigger pages mean fewer requests, which helps a reader who scrolls a long way. New posts still push the list down. After 20 arrive, the next page starts with 20 posts she has already seen.',
      flow: {
        label: 'With 50 posts a page, the next page still begins with 20 repeats',
        w: 24,
        h: 8,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: 'page 1, 50 posts', note: 'She now gets 50 posts at first.' },
          { at: 'store', note: '20 new posts arrive on top.', tag: { store: '20 new' } },
          { from: 'reader', to: 'api', label: 'skip 50, take 50', note: 'She asks for the next page.' },
          { from: 'api', to: 'reader', label: '20 repeats + 30', kind: 'error', note: 'The first 20 are posts she has read.', set: { reader: 'hot' }, tag: { reader: 'repeats' } },
        ],
      },
    },
    {
      id: 'after-last',
      text: 'Ask for posts older than the last one that was shown',
      correct: true,
      why: 'The app sends the id of the last post on screen, and the server returns the next 20 with a smaller id. Ids here grow with time and are unique, so posts arriving on top cannot shift that starting point. The new posts appear when the reader goes back to the top and reloads.',
      flow: {
        label: 'The next page starts below the last post shown, wherever that post has moved',
        w: 24,
        h: 8,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: 'page 1', note: 'The last post she sees has id 8,081.' },
          { at: 'store', note: '20 new posts arrive on top.', tag: { store: '20 new' } },
          { from: 'reader', to: 'api', label: 'older than 8,081', note: 'She asks by post, not by position.' },
          { from: 'api', to: 'store', label: 'id < 8,081', kind: 'data', note: 'The store starts just below that post and takes 20.' },
          { from: 'api', to: 'reader', label: 'next 20 posts', kind: 'response', note: 'Every one is new to her.', set: { reader: 'good' }, tag: { reader: 'no repeats' } },
        ],
      },
    },
    {
      id: 'hide-seen',
      text: 'Have the browser hide any post it has already shown',
      correct: false,
      why: 'Hiding repeats is a handy safety net when one or two slip through. Here all 20 on page two are repeats, so nothing is left and the app decides the feed has ended. It also cannot bring back a post that is missed because an earlier one was deleted and the list moved up.',
      flow: {
        label: 'Hiding the repeats leaves page two empty, so the feed appears to end',
        w: 24,
        h: 8,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: 'skip 20, take 20', note: 'After 20 new posts, she asks for page two.' },
          { from: 'api', to: 'store', label: 'places 21 to 40', kind: 'data', note: 'The query is the same as before.' },
          { from: 'api', to: 'reader', label: 'same 20 posts', kind: 'response', note: 'The browser hides every one of them.' },
          { at: 'reader', note: 'The page adds nothing, so the app shows the end of the feed.', set: { reader: 'hot' }, tag: { reader: 'empty page' } },
        ],
      },
    },
  ],
  explainSimply:
    'A friend reads you a list of messages, newest first, while more keep coming in. “Skip 20 and go on” goes wrong as soon as the list grows. “Go on after the one from Mia” always lands in the right place.',
  costs:
    'Readers can no longer jump to a page by its number. The order must be unique, so sort by id, or by time and then id. If you later rank posts by interest instead of age, this simple marker no longer fits.',
  lesson: { track: 'backend', slug: 'pagination' },
  bottleneck: 'reader',
};
