import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const owner: FlowNode = { id: 'owner', label: 'customer', x: 0.3, y: 0.6, w: 3.6, h: 2, kind: 'client' };
const stranger: FlowNode = { id: 'other', label: 'stranger', sub: 'not logged in', x: 0.3, y: 6.4, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9.5, y: 0.6, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'database', x: 19, y: 0.6, w: 4.2, h: 2, kind: 'db' };
const store: FlowNode = { id: 'store', label: 'file store', sub: 'invoice PDFs', x: 19, y: 6.4, w: 4.2, h: 2, kind: 'db' };

export const openInvoices: Scenario = {
  id: 'open-invoices',
  title: 'An invoice in the wrong hands',
  situation:
    'Someone who has no account opened a customer’s invoice, name and home address included, from a web link that had been forwarded to them. The invoice page does check that you are logged in and own the order, and then shows the PDF’s web address in the file store. That web address opens for anyone, with no time limit.',
  question: 'How do you protect the invoices?',
  problem: {
    label: 'The page checks the owner, but the file address it shows opens for anybody',
    w: 24,
    h: 9,
    nodes: [owner, stranger, api, db, store],
    hops: [
      { from: 'owner', to: 'api', label: 'my invoice', note: 'The customer is logged in and opens the invoice page.' },
      { from: 'api', to: 'db', label: 'owner?', kind: 'data', note: 'The API confirms that the order is theirs.' },
      { from: 'api', to: 'owner', label: 'file address', kind: 'response', note: 'The page shows the address of the PDF in the file store.' },
      { at: 'other', note: 'The address is forwarded in an email and ends up with a stranger.', tag: { other: 'has address' } },
      { from: 'other', to: 'store', label: 'GET the PDF', note: 'The file store is open and asks nothing.' },
      { from: 'store', to: 'other', label: 'invoice', kind: 'error', note: 'The owner check never ran, because the API was not involved.', set: { store: 'hot' }, tag: { store: 'open to all' } },
    ],
  },
  options: [
    {
      id: 'owner-only-link',
      text: 'Show each invoice’s file link only to the customer who owns it',
      correct: false,
      why: 'Checking the owner before showing a link is right, and this page already does it. The check guards the page, not the file. Once the address is copied, the file store serves it to whoever asks.',
      flow: {
        label: 'Only the owner is shown the link, but a forwarded copy still opens the file',
        w: 24,
        h: 9,
        nodes: [owner, stranger, api, db, store],
        hops: [
          { from: 'owner', to: 'api', label: 'my invoice', note: 'Only the owner can get the page with the link.' },
          { from: 'api', to: 'owner', label: 'file address', kind: 'response', note: 'The address is the same permanent one.' },
          { at: 'other', note: 'The customer forwards it, as before.', tag: { other: 'has address' } },
          { from: 'other', to: 'store', label: 'GET the PDF', note: 'This request goes around the API.' },
          { from: 'store', to: 'other', label: 'invoice', kind: 'error', note: 'The stranger still reads it.', set: { store: 'hot' }, tag: { store: 'open to all' } },
        ],
      },
    },
    {
      id: 'random-names',
      text: 'Give each file a long random name that nobody is able to guess',
      correct: false,
      why: 'Random names are a good habit and stop strangers from finding files by trying numbers. This stranger did not guess anything: the address was sent to them. A random address that is forwarded works just as well, for ever.',
      flow: {
        label: 'A random file name is forwarded and opens the invoice just the same',
        w: 24,
        h: 9,
        nodes: [owner, stranger, api, db, store],
        hops: [
          { at: 'store', note: 'Every invoice gets a new, unguessable name.', tag: { store: 'random names' } },
          { from: 'api', to: 'owner', label: 'long address', kind: 'response', note: 'The owner sees a long address that still never expires.' },
          { at: 'other', note: 'It is forwarded by email, long name and all.', tag: { other: 'has address' } },
          { from: 'other', to: 'store', label: 'GET the PDF', note: 'No guessing is needed.' },
          { from: 'store', to: 'other', label: 'invoice', kind: 'error', note: 'Having the address is still enough.', set: { store: 'hot' }, tag: { store: 'open to all' } },
        ],
      },
    },
    {
      id: 'private-signed',
      text: 'Make the files private and give the owner a 5-minute link',
      correct: true,
      why: 'The file store now refuses plain addresses. On each click the API checks that this customer owns the invoice, then signs a link to that one file that stops working after 5 minutes. A link forwarded and opened next week gets nothing.',
      flow: {
        label: 'The API checks the owner and signs a short link, and an old link is refused',
        w: 24,
        h: 9,
        nodes: [owner, stranger, api, db, { ...store, tone: 'hot' }],
        hops: [
          { from: 'owner', to: 'api', label: 'my invoice', note: 'The customer clicks to open the PDF.' },
          { from: 'api', to: 'db', label: 'owner?', kind: 'data', note: 'The check runs every time a link is asked for.' },
          { from: 'api', to: 'owner', label: '5-minute link', kind: 'response', note: 'The API signs a link for this one file.' },
          { from: 'owner', to: 'store', label: 'signed GET', kind: 'data', note: 'The browser downloads straight from the private store.' },
          { from: 'other', to: 'store', label: 'old link', note: 'Days later, a forwarded copy of that link is tried.' },
          { from: 'store', to: 'other', label: 'refused', kind: 'response', note: 'The link has expired, and there is no open address left.', set: { store: 'good' }, tag: { store: 'private' } },
        ],
      },
    },
  ],
  explainSimply:
    'Papers left on an open shelf are safe only while nobody knows which shelf. Put them behind a counter, and have the clerk check who you are before handing you a pass that stops working after five minutes.',
  costs:
    'Old addresses in emails or bookmarks stop working, so send people to the invoice page instead. A link can still be forwarded during its five minutes, and a downloaded PDF can be passed on for ever.',
  lesson: { track: 'system-design', slug: 'design-file-upload' },
  bottleneck: 'store',
};
