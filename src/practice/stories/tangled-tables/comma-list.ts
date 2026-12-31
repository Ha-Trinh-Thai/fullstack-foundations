import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 3.5, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9, y: 3.5, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'products', x: 19, y: 3.5, kind: 'db' };

export const commaList: Scenario = {
  id: 'comma-list',
  title: 'Category 7 shows strangers',
  situation:
    'Each product row has a text column listing its category ids, such as `3,17`, and some products are in nine categories. The page for category 7 runs `WHERE category_ids LIKE \'%7%\'`. Shoppers there also see products that belong only to category 17.',
  question: 'How do you make each category page show only its own products?',
  problem: {
    label: 'The text search for a 7 also matches the 7 inside 17, so wrong products are listed',
    w: 24,
    h: 10,
    nodes: [shopper, api, db],
    hops: [
      { from: 'shop', to: 'api', label: 'category 7', note: 'A shopper opens category 7.' },
      { from: 'api', to: 'db', label: "LIKE '%7%'", kind: 'data', note: 'The query asks for any text with a 7 somewhere in it.' },
      { at: 'db', note: 'The text `3,17` contains a 7, so that product matches too.', set: { db: 'hot' }, tag: { db: '3,17 fits' } },
      { from: 'db', to: 'api', label: 'mixed products', kind: 'response', note: 'Products from categories 7 and 17 come back together.' },
      { from: 'api', to: 'shop', label: 'wrong list', kind: 'error', note: 'The shopper sees things that do not belong there.' },
    ],
  },
  options: [
    {
      id: 'three-columns',
      text: 'Give the product table three separate category columns',
      correct: false,
      why: 'A few fixed columns can work when there is a small, set number of distinct things, such as a billing and a delivery address. Here some products are in nine categories. Six of those would have nowhere to go, so those products would be missing from pages.',
      flow: {
        label: 'Exact matching on three columns works, but a product in nine categories loses six of them',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You add three number columns and copy the ids into them.', tag: { db: '3 columns' } },
          { at: 'db', note: 'A product in nine categories has six ids left over.', tag: { db: '6 left over' } },
          { from: 'api', to: 'db', label: 'any column = 7', kind: 'data', note: 'The query now compares whole numbers, so 17 no longer matches.' },
          { from: 'db', to: 'api', label: 'some missing', kind: 'error', note: 'Products whose 7 was left over are no longer listed.' },
        ],
      },
    },
    {
      id: 'text-index',
      text: 'Add an index on the column that holds the category text',
      correct: false,
      why: 'An index can make some lookups faster. It never changes which rows a condition matches, and `3,17` still contains a 7. An ordinary index also cannot narrow a search that begins with `%`.',
      flow: {
        label: 'The index changes nothing about which texts contain a 7',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You build an index on the text.', tag: { db: 'new index' } },
          { from: 'api', to: 'db', label: "LIKE '%7%'", kind: 'data', note: 'The same condition is sent.' },
          { at: 'db', note: 'The rule is still "has a 7 in it".', tag: { db: '3,17 fits' } },
          { from: 'db', to: 'api', label: 'mixed products', kind: 'response', note: 'The same wrong products come back.' },
        ],
      },
    },
    {
      id: 'join-table',
      text: 'Store one row for each pair of product and category',
      correct: true,
      why: 'A join table `product_categories` holds a `product_id` and a `category_id` per row, so nine categories are nine rows. The page joins it to the products and asks for `category_id = 7`, a whole number that 17 cannot match. Making the pair the primary key stops the same link being stored twice.',
      flow: {
        label: 'With one row per pair, the page asks for category number 7 and gets only those products',
        w: 24,
        h: 10,
        nodes: [shopper, api, { ...db, tone: 'hot' }],
        hops: [
          { at: 'db', note: 'You create the new table and split each old text into rows.', tag: { db: 'pair rows' } },
          { from: 'shop', to: 'api', label: 'category 7', note: 'The shopper opens the page again.' },
          { from: 'api', to: 'db', label: 'category_id = 7', kind: 'data', note: 'The query compares numbers, not letters in a text.' },
          { from: 'db', to: 'api', label: 'only 7', kind: 'response', note: 'Only products linked to category 7 come back.', set: { db: 'good' }, tag: { db: 'exact match' } },
          { from: 'api', to: 'shop', label: 'right list', kind: 'response', note: 'The page shows what belongs there.' },
        ],
      },
    },
  ],
  explainSimply:
    'Club memberships written as one long scribble on each person’s badge are easy to misread. A sign-up sheet with one line per person and club lets you read off exactly who is in club 7.',
  costs:
    'The old data must be split into the new table, and all code that writes categories must change. Reads need a join, and you will want an index on `category_id`, because the pair key starts with the product.',
  lesson: { track: 'backend', slug: 'schema-design' },
  bottleneck: 'db',
};
