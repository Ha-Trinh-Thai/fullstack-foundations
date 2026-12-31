import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 3, w: 3, h: 2, kind: 'client' };
const table: FlowNode = { id: 'table', label: 'table', sub: 'the page', x: 6.5, y: 3, w: 4, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 13.5, y: 3, w: 3.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 20, y: 3, w: 3.6, h: 2, kind: 'db' };

export const lostFilters: Scenario = {
  id: 'lost-filters',
  title: 'The view nobody can keep',
  situation:
    'A clerk filters the table to unpaid orders from France, presses refresh and is back to every order. When she sends a colleague a link to her view, he also sees every order. The chosen filters exist only in variables in the page’s script.',
  question: 'Where should the chosen filters be kept?',
  problem: {
    label: 'Filters held in script variables are lost on refresh and are not part of the link',
    w: 24,
    h: 8,
    nodes: [staff, table, api, db],
    hops: [
      { from: 'staff', to: 'table', label: 'unpaid, France', note: 'The clerk sets two filters.' },
      { from: 'table', to: 'api', label: 'filtered query', note: 'The rows on screen are correct.' },
      { from: 'staff', to: 'table', label: 'refresh', note: 'A reload starts the script from nothing.', set: { table: 'hot' }, tag: { table: 'filters gone' } },
      { from: 'table', to: 'api', label: 'all orders', kind: 'error', note: 'The page no longer knows what she had chosen.' },
      { at: 'staff', note: 'The link she sends says nothing about filters, so her colleague gets all orders too.', tag: { staff: 'same link' } },
    ],
  },
  options: [
    {
      id: 'local-storage',
      text: 'Save the filters in `localStorage` and read them on opening',
      correct: false,
      why: '`localStorage` survives a refresh and suits personal settings, such as column widths. It lives in one browser, so the colleague who gets the link has none of her filters, or has different ones of his own.',
      flow: {
        label: 'Saved browser storage fixes the refresh but the colleague does not have it',
        w: 24,
        h: 8,
        nodes: [staff, table, api, db],
        hops: [
          { from: 'staff', to: 'table', label: 'refresh', note: 'Her own browser remembers the filters.' },
          { from: 'table', to: 'api', label: 'filtered query', note: 'Her view comes back.' },
          { at: 'staff', note: 'Her colleague opens the link in his browser, where nothing was saved.', tag: { staff: 'colleague' } },
          { from: 'table', to: 'api', label: 'all orders', kind: 'error', note: 'He sees every order.', set: { table: 'hot' } },
        ],
      },
    },
    {
      id: 'login-session',
      text: 'Save the filters in each user’s login session, through the API',
      correct: false,
      why: 'A session follows one signed-in person, so it survives a refresh. The colleague has his own session without her filters. Two tabs of one person would also overwrite each other’s choice.',
      flow: {
        label: 'A session belongs to one person, so the link carries no filters to anyone else',
        w: 24,
        h: 8,
        nodes: [staff, table, api, db],
        hops: [
          { from: 'table', to: 'api', label: 'save filters', note: 'The API stores them with her login.' },
          { from: 'staff', to: 'table', label: 'refresh', note: 'Her filters are loaded back.' },
          { at: 'staff', note: 'Her colleague opens the link, signed in as himself.', tag: { staff: 'colleague' } },
          { from: 'api', to: 'table', label: 'all orders', kind: 'error', note: 'His session holds none of her filters.', set: { table: 'hot' } },
        ],
      },
    },
    {
      id: 'in-address',
      text: 'Write the filters into the page address and read them back',
      correct: true,
      why: 'With `URLSearchParams` and `history.replaceState`, the address becomes something like `?status=unpaid&country=FR`. The page reads `location.search` when it opens, so a refresh and a shared link both rebuild the same view. Use `pushState`, plus a `popstate` handler, if Back should undo a filter.',
      flow: {
        label: 'The filters are part of the address, so a refresh and a shared link restore them',
        w: 24,
        h: 8,
        nodes: [staff, { ...table, tone: 'hot' }, api, db],
        hops: [
          { from: 'staff', to: 'table', label: 'unpaid, France', note: 'The script writes both choices into the address.', tag: { table: 'in the URL' } },
          { from: 'staff', to: 'table', label: 'refresh', note: 'The new script reads the address before it asks for rows.' },
          { from: 'table', to: 'api', label: 'filtered query', note: 'The same view comes back.' },
          { at: 'staff', note: 'She copies the address, and it carries the filters with it.', tag: { staff: 'sends link' } },
          { from: 'staff', to: 'table', label: 'opens link', note: 'Her colleague signs in and sees the same filtered list.', set: { table: 'good' } },
        ],
      },
    },
  ],
  explainSimply:
    'Telling a friend “the café where I usually sit” works only for you. Writing the street address on the invitation gets anyone to the same place.',
  costs:
    'Addresses end up in history, server logs and chat messages, so keep customer names and emails out of them. Anyone can edit an address, so the API must check every filter value and who is allowed to see the rows.',
  lesson: { track: 'frontend', slug: 'url-history' },
  bottleneck: 'table',
};
