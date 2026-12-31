import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'shop staff', x: 0.3, y: 3.5, w: 3.5, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'products', x: 19, y: 3.5, kind: 'db' };

export const ninetyColumns: Scenario = {
  id: 'ninety-columns',
  title: 'Ninety columns, mostly blank',
  situation:
    'Shoes, mugs and lamps share one `products` table with 90 columns, most of them empty on any one row, and nearly every week a migration adds another for some new detail such as bulb type. Name, price and stock are the same for every product. Checkout lowers the stock and saves the order in one transaction.',
  question: 'Where should the details that differ from product to product go?',
  problem: {
    label: 'Every new kind of detail needs a migration that adds one more column to the shared table',
    w: 24,
    h: 10,
    nodes: [staff, api, db],
    hops: [
      { from: 'staff', to: 'api', label: 'add a lamp', note: 'The new lamp has a bulb type, which the table has no place for.' },
      { at: 'api', note: 'A developer has to write a migration and change the code.', tag: { api: 'needs deploy' } },
      { from: 'api', to: 'db', label: 'ADD COLUMN', kind: 'data', note: 'Every shoe and mug gets the new column too, left empty.', set: { db: 'hot' }, tag: { db: '91 columns' } },
      { from: 'api', to: 'staff', label: 'next week', kind: 'error', note: 'Staff wait days to list one product.' },
    ],
  },
  options: [
    {
      id: 'spare-columns',
      text: 'Add 90 spare columns now, to fill in as needed',
      correct: false,
      why: 'Spare columns can put off migrations for a while. If each new detail gets its own spare, at one a week they run out within two years. If products share them, `extra_7` means a sole on one row and a bulb on another, and nobody can read it without a separate key.',
      flow: {
        label: 'Spare columns stop the weekly migration but nobody can tell what each one holds',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { from: 'api', to: 'db', label: '90 spares', kind: 'data', note: 'The table now has 180 columns.', tag: { db: '180 columns' } },
          { from: 'staff', to: 'api', label: 'add a lamp', note: 'Staff type the bulb type into a free spare.' },
          { from: 'api', to: 'db', label: 'extra_7', kind: 'data', note: 'The same column already holds sole type for shoes.', tag: { db: 'two meanings' } },
          { from: 'db', to: 'api', label: 'muddled data', kind: 'error', note: 'A search on `extra_7` mixes lamps and shoes.' },
        ],
      },
    },
    {
      id: 'document-store',
      text: 'Move the products into a separate document store',
      correct: false,
      why: 'A document database suits records whose shape varies, and it can be a good home for a catalogue that is mostly read. Here the stock must change together with the order. An ordinary transaction cannot cover two separate databases. Leaving the stock in Postgres avoids that, but then each product lives in two places that must be kept in step.',
      flow: {
        label: 'With products in another database, stock and order can no longer change as one',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'api', note: 'Products and their stock now live in the new store.', tag: { api: '2 stores' } },
          { from: 'api', to: 'db', label: 'save order', kind: 'data', note: 'The order is committed in Postgres.' },
          { at: 'api', note: 'The stock update in the other store fails, and nothing undoes the order.', tag: { api: 'stock not cut' } },
          { from: 'api', to: 'staff', label: 'bad stock', kind: 'error', note: 'The counts and the orders disagree.' },
        ],
      },
    },
    {
      id: 'json-column',
      text: 'Keep the differing details in one JSON column',
      correct: true,
      why: 'Keep `name`, `price_cents` and `stock` as real columns, and add an `attributes` column of type `jsonb` for the rest. A lamp stores its bulb type there with no migration. Stock and orders stay in one database, so checkout keeps its transaction.',
      flow: {
        label: 'The shared facts stay in columns, and each product keeps its own extra details in one JSON value',
        w: 24,
        h: 10,
        nodes: [staff, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You add the column, copy the old details into it, and drop the old columns once no code uses them.', tag: { db: 'attributes' } },
          { from: 'staff', to: 'api', label: 'add a lamp', note: 'Staff list a lamp with a bulb type.' },
          { from: 'api', to: 'db', label: 'INSERT', kind: 'data', note: 'The detail is one more key in the JSON value.', set: { db: 'good' }, tag: { db: 'no migration' } },
          { from: 'api', to: 'staff', label: 'listed', kind: 'response', note: 'The lamp is on sale the same day.' },
        ],
      },
    },
  ],
  explainSimply:
    'A form with a box for every possible question is mostly blank. Keep a few boxes everyone must fill in, plus one notes pocket where each item carries its own labelled details.',
  costs:
    'The database no longer checks the type or presence of what is inside the JSON unless you add rules for it, so the API must validate it, and a new kind of detail may still need a change to that check and to the form. Searching by a detail needs JSON syntax and often its own index.',
  lesson: { track: 'system-design', slug: 'sql-nosql' },
  bottleneck: 'db',
};
