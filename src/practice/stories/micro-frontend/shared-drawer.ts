import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const search: FlowNode = { id: 'search', label: 'search page', sub: 'search team', x: 0.5, y: 3, w: 4.5, kind: 'client' };
const store: FlowNode = { id: 'store', label: 'localStorage', sub: 'one per site', x: 9.5, y: 3, w: 4.5, kind: 'cache' };
const orders: FlowNode = { id: 'orders', label: 'My orders', sub: 'cart team', x: 18.5, y: 3, w: 4.5, kind: 'client' };

export const sharedDrawer: Scenario = {
  id: 'shared-drawer',
  title: 'No results after checking an order',
  situation:
    'The search page and the “My orders” page are built by different teams and served from the same address, and each should remember the shopper’s filters between visits. After filtering orders by status, a shopper returns to search and finds no products at all. Both teams save their choices in `localStorage` under the key `filters`.',
  question: 'How do you keep one team’s saved choices from breaking the other’s page?',
  problem: {
    label: 'My orders overwrites the value that the search page saved, and search reads the wrong data',
    w: 24,
    h: 8,
    nodes: [search, store, orders],
    hops: [
      { from: 'search', to: 'store', label: 'colour: red', kind: 'data', note: 'Search saves its filters.', tag: { store: 'filters' } },
      { from: 'orders', to: 'store', label: 'status: sent', kind: 'data', note: 'My orders saves under the same name and replaces them.', tag: { store: 'replaced' } },
      { from: 'store', to: 'search', label: 'status: sent', kind: 'error', note: 'Later search reads back data it did not write.' },
      { at: 'search', note: 'No product has an order status, so nothing matches.', set: { search: 'hot' }, tag: { search: '0 products' } },
    ],
  },
  options: [
    {
      id: 'clear',
      text: 'Clear the saved entries each time a new page opens',
      correct: false,
      why: 'Clearing is a way out when stored data is broken beyond repair. Here both pages must remember filters between visits, and `clear()` removes every entry of the whole site, including ones that other teams saved.',
      flow: {
        label: 'Storage is cleared on each page, so the filters are no longer remembered',
        w: 24,
        h: 8,
        nodes: [{ ...search, tone: 'hot' }, store, orders],
        hops: [
          { from: 'search', to: 'store', label: 'colour: red', kind: 'data', note: 'Search saves its filters as before.' },
          { from: 'orders', to: 'store', label: 'clear all', kind: 'error', note: 'Opening My orders wipes the whole store.', tag: { store: 'empty' } },
          { from: 'store', to: 'search', label: 'nothing', kind: 'response', note: 'Search finds no saved value.' },
          { at: 'search', note: 'Products show again, but the shopper’s choices are gone.', tag: { search: 'filters lost' } },
        ],
      },
    },
    {
      id: 'own-names',
      text: 'Start each page’s key names with that page’s own name',
      correct: true,
      why: 'All pages of one site share one `localStorage`, so two equal names mean one entry. With `search:filters` and `orders:filters` there are two entries and neither team can overwrite the other by chance. Choices saved under the old name are lost unless the code moves them over, and search must still ignore a value it cannot understand.',
      flow: {
        label: 'Each page saves under its own name, and both sets of filters survive',
        w: 24,
        h: 8,
        nodes: [{ ...search, tone: 'hot' }, store, orders],
        hops: [
          { from: 'search', to: 'store', label: 'search:filters', kind: 'data', note: 'Search saves under a name that begins with its own.' },
          { from: 'orders', to: 'store', label: 'orders:filters', kind: 'data', note: 'My orders does the same, so it makes a second entry.', tag: { store: '2 entries' } },
          { from: 'store', to: 'search', label: 'colour: red', kind: 'response', note: 'Search reads back exactly what it wrote.' },
          { at: 'search', note: 'The products match the shopper’s own filters.', set: { search: 'good' }, tag: { search: 'red products' } },
        ],
      },
    },
    {
      id: 'save-often',
      text: 'Save the filters again after every change a shopper makes',
      correct: false,
      why: 'Saving on each change helps when choices are lost because they were written too late. These are written in time. Whichever page writes last still owns the single entry.',
      flow: {
        label: 'Both pages save more often, and the last writer still wins',
        w: 24,
        h: 8,
        nodes: [{ ...search, tone: 'hot' }, store, orders],
        hops: [
          { from: 'search', to: 'store', label: 'colour: red', kind: 'data', note: 'Search now saves at each change.' },
          { from: 'orders', to: 'store', label: 'status: sent', kind: 'data', note: 'My orders does too, and writes later.', tag: { store: 'replaced' } },
          { from: 'store', to: 'search', label: 'status: sent', kind: 'error', note: 'Search gets the other team’s data again.' },
          { at: 'search', note: 'The list is empty, as before.', tag: { search: '0 products' } },
        ],
      },
    },
  ],
  explainSimply:
    'Two people share one coat hook labelled “coat”. Whoever hangs up last takes the hook, and the other finds the wrong coat. Give each person a hook with their name on it.',
  costs:
    'It is only an agreement: nothing stops a team from using another page’s name, so someone has to keep the list. Renaming a key also needs code that reads the old one, or shoppers start afresh.',
  lesson: { track: 'frontend', slug: 'web-storage' },
  bottleneck: 'search',
};
