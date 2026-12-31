import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'API', sub: 'sends updates', x: 12.5, y: 4, w: 4, h: 2, kind: 'server' };
const engine: FlowNode = { id: 'engine', label: 'search engine', x: 19.2, y: 1, w: 4.5, h: 2, kind: 'external' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'products', x: 19.2, y: 7, w: 4.5, h: 2, kind: 'db' };
const box: FlowNode = { id: 'box', label: 'search box', x: 5.8, y: 4, w: 4.2, h: 2, kind: 'client' };

export const oldPriceReturns: Scenario = {
  id: 'old-price-returns',
  title: 'Search shows the old price again',
  situation:
    'A flask’s price was set to €24 and soon after dropped to €18; the product page shows €18, but search shows €24. The log shows that every update reached the search engine in the end, but the €24 one failed because the engine was down for a moment, and its retry a minute later landed after the €18 one. Prices change many times a day.',
  question: 'How do you stop an old price from coming back?',
  problem: {
    label: 'A delayed update with the old price arrives last and overwrites the new price in the search engine',
    w: 24,
    h: 10,
    nodes: [box, api, engine, db],
    hops: [
      { from: 'api', to: 'engine', label: 'price €24', kind: 'error', note: 'The first update fails. It will be tried again later.', tag: { api: 'will retry' } },
      { from: 'api', to: 'db', label: 'save €18', kind: 'data', note: 'The price is dropped, and Postgres has the new value.' },
      { from: 'api', to: 'engine', label: 'price €18', kind: 'data', note: 'This update works. Search is correct, for now.', tag: { engine: '€18' } },
      { from: 'api', to: 'engine', label: 'retry €24', kind: 'data', note: 'The retry arrives. Each update carries the price it was made with, and the engine keeps whatever comes last.', set: { engine: 'hot' }, tag: { engine: '€24' } },
      { from: 'engine', to: 'api', label: '€24', kind: 'error', note: 'Searches now return the old price.' },
      { from: 'api', to: 'box', label: 'shows €24', kind: 'error', note: 'Shoppers see €24 in the list and €18 on the product page.' },
    ],
  },
  options: [
    {
      id: 'retry-sooner',
      text: 'Retry a failed update after a few milliseconds, not after a minute',
      correct: false,
      why: 'Quicker retries shorten the time search is behind, and they make this mix-up rarer. They cannot rule it out: while the engine is down, quick retries fail too, and when it comes back a newer update can get in first. Whichever lands last still wins.',
      flow: {
        label: 'Quick retries fail while the engine is down, and one still lands after the newer price',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }, db],
        hops: [
          { from: 'api', to: 'engine', label: 'price €24', kind: 'error', note: 'The engine is down, so the first try and the quick retries all fail.', tag: { api: 'quick retry' } },
          { from: 'api', to: 'engine', label: 'price €18', kind: 'data', note: 'The price is dropped just as the engine comes back, and this update gets in first.', tag: { engine: '€18' } },
          { from: 'api', to: 'engine', label: 'next retry €24', kind: 'data', note: 'The next retry of the old price now works too, so it lands last.', tag: { engine: '€24' } },
          { from: 'engine', to: 'api', label: '€24', kind: 'error', note: 'The old price is back.' },
        ],
      },
    },
    {
      id: 'send-version',
      text: 'Send a version number with each update, and ignore older ones',
      correct: true,
      why: 'Keep a `version` column on the product, raise it in the same `UPDATE` that changes the price, and send it with the whole product. The engine stores it and refuses an older one, for example with `version_type=external` in Elasticsearch. Use the row’s counter, not a server’s clock, and treat a refusal as done, not as a failure to retry.',
      flow: {
        label: 'Each update carries a version, so the engine refuses the delayed older one',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }, db],
        hops: [
          { from: 'api', to: 'engine', label: '€24, version 7', kind: 'error', note: 'The first update fails and waits for a retry.', tag: { api: 'will retry' } },
          { from: 'api', to: 'db', label: '€18, version 8', kind: 'data', note: 'The same statement changes the price and raises the number.' },
          { from: 'api', to: 'engine', label: '€18, version 8', kind: 'data', note: 'The engine stores the price with its number.', tag: { engine: 'v8 €18' } },
          { from: 'api', to: 'engine', label: 'retry version 7', note: 'The late retry arrives. Version 7 is older than the stored 8, so it is refused.', set: { engine: 'good' }, tag: { engine: 'keeps v8' } },
          { from: 'engine', to: 'api', label: '€18', kind: 'response', note: 'A search now returns the newer price.' },
          { from: 'api', to: 'box', label: 'shows €18', kind: 'response', note: 'Search and the product page agree.' },
        ],
      },
    },
    {
      id: 'nightly-rebuild',
      text: 'Rebuild the whole search index from the database every single night',
      correct: false,
      why: 'A nightly rebuild is a useful safety net, because it repairs anything that drifted from the database. But a price spoiled in the morning stays wrong until night, and prices change many times a day. The next day the same mix-up can happen again.',
      flow: {
        label: 'The old price stays in search all day until the nightly rebuild',
        w: 24,
        h: 10,
        nodes: [box, api, { ...engine, tone: 'hot' }, db],
        hops: [
          { from: 'api', to: 'engine', label: 'late €24', kind: 'data', note: 'In the morning a retried update overwrites the new price.', tag: { engine: '€24' } },
          { from: 'engine', to: 'api', label: '€24', kind: 'error', note: 'Shoppers see the old price all day.' },
          { from: 'db', to: 'engine', label: 'all products', kind: 'data', note: 'At night the rebuild finally puts it right.', tag: { engine: '€18' } },
          { from: 'api', to: 'engine', label: 'another late one', kind: 'error', note: 'The next day another delayed update spoils another price.', tag: { engine: 'stale again' } },
        ],
      },
    },
  ],
  explainSimply:
    'Two letters about your address reach the post office in the wrong order. If each is numbered, the clerk sees that number 7 is older than number 8 and does not use it.',
  costs:
    'Every change that reaches search must raise the number, including changes made by scripts, and the index must be rebuilt once so that every entry starts with its number. Mark a removed product as hidden instead of deleting it, because the engine soon forgets a deleted entry’s number and a late update could bring it back. This settles the order only: an update that never arrives is still missing.',
  lesson: { track: 'backend', slug: 'dp-outbox' },
  bottleneck: 'engine',
};
