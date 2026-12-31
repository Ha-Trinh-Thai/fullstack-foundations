import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const writer: FlowNode = { id: 'writer', label: 'reviewer', x: 0.3, y: 1, w: 3.4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'Express API', x: 9.5, y: 1, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'reviews', x: 19, y: 1, kind: 'db' };
const reader: FlowNode = { id: 'reader', label: 'other shoppers', x: 9.25, y: 6.5, w: 5, h: 2, kind: 'client' };

export const reviewScript: Scenario = {
  id: 'review-script',
  title: 'A review that runs code',
  situation:
    'Shoppers say one product page redirects them to a strange site. The page loads reviews from the API and inserts each one as HTML. One recent review contains markup that carries code.',
  question: 'How do you stop reviews from running code?',
  problem: {
    label: 'A review containing code is saved, then inserted as HTML in another shopper’s browser, where it runs',
    w: 24,
    h: 10,
    nodes: [writer, api, db, reader],
    hops: [
      { from: 'writer', to: 'api', label: 'review + code', note: 'Someone posts a review with code hidden in its markup.' },
      { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'It is stored like any other review.' },
      { from: 'api', to: 'reader', label: 'reviews', kind: 'response', note: 'Every visitor to the product page is sent it.' },
      { at: 'reader', note: 'The page inserts it as HTML, so the browser runs the code as part of the shop.', set: { reader: 'hot' }, tag: { reader: 'code runs' } },
    ],
  },
  options: [
    {
      id: 'block-word',
      text: 'Reject any review that contains the word “script”',
      correct: false,
      why: 'A filter like this catches only the simplest attempts. HTML can run code without that word anywhere in it, and an honest review about a “description” would be refused. Guessing which text is dangerous is a game you tend to lose.',
      flow: {
        label: 'A word filter lets through markup that runs code without that word',
        w: 24,
        h: 10,
        nodes: [writer, api, db, { ...reader, tone: 'hot' }],
        hops: [
          { from: 'writer', to: 'api', label: 'other markup', note: 'This review runs code without using the blocked word.' },
          { at: 'api', note: 'The filter looks for one word, finds nothing and accepts it.', tag: { api: 'passes' } },
          { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'It is stored.' },
          { from: 'api', to: 'reader', label: 'reviews', kind: 'response', note: 'The page still inserts it as HTML, so it runs.', set: { reader: 'hot' }, tag: { reader: 'code runs' } },
        ],
      },
    },
    {
      id: 'limit-length',
      text: 'Limit reviews to 200 characters',
      correct: false,
      why: 'A length limit is sensible against spam and huge requests. But 200 characters is plenty of room for code, including a short line that fetches more from elsewhere. The page still treats the review as HTML.',
      flow: {
        label: 'A short review with code fits within the limit and still runs',
        w: 24,
        h: 10,
        nodes: [writer, api, db, { ...reader, tone: 'hot' }],
        hops: [
          { from: 'writer', to: 'api', label: 'short review', note: 'This one is well under 200 characters and still carries code.' },
          { at: 'api', note: 'The length check passes.', tag: { api: 'under 200' } },
          { from: 'api', to: 'db', label: 'save', kind: 'data', note: 'It is stored.' },
          { from: 'api', to: 'reader', label: 'reviews', kind: 'response', note: 'The browser runs it just the same.', set: { reader: 'hot' }, tag: { reader: 'code runs' } },
        ],
      },
    },
    {
      id: 'escape-output',
      text: 'Show reviews as plain text, so the browser never reads them as HTML',
      correct: true,
      why: 'Setting `textContent`, or escaping the text, makes the browser show the characters instead of building elements from them. Because this happens at display time, it also covers reviews already stored. A `Content-Security-Policy` is a useful second layer in case another place is missed.',
      flow: {
        label: 'The page inserts the review as text, so the markup is shown and nothing runs',
        w: 24,
        h: 10,
        nodes: [writer, api, db, { ...reader, tone: 'hot' }],
        hops: [
          { from: 'db', to: 'api', label: 'old review', kind: 'data', note: 'The bad review is still in the database.' },
          { from: 'api', to: 'reader', label: 'reviews', kind: 'response', note: 'It is sent to the page as before.' },
          { at: 'reader', note: 'The page now sets it as text, not HTML. No element is built, so no code runs.', set: { reader: 'good' }, tag: { reader: 'shown as text' } },
          { from: 'writer', to: 'api', label: 'new attempt', note: 'New attempts appear as odd-looking text too. You can moderate them away.' },
        ],
      },
    },
  ],
  explainSimply:
    'Someone reads the guest book aloud and also does whatever it says. If a guest writes “open the till”, they open it. Tell them to read out every word and obey none of it.',
  costs:
    'Reviews lose any formatting. If you want bold or links back, you need a sanitiser library and must keep it updated, and every other place that puts user text on a page needs the same care.',
  lesson: { track: 'frontend', slug: 'browser-security' },
  bottleneck: 'reader',
};
