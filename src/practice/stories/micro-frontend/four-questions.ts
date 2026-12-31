import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'API server', x: 0.5, y: 5.5, kind: 'server' };
const head: FlowNode = { id: 'head', label: 'header', x: 18, y: 0.5, w: 4.5, kind: 'client' };
const search: FlowNode = { id: 'search', label: 'search part', x: 18, y: 3.8, w: 4.5, kind: 'client' };
const prod: FlowNode = { id: 'prod', label: 'product part', x: 18, y: 7.1, w: 4.5, kind: 'client' };
const cart: FlowNode = { id: 'cart', label: 'cart part', x: 18, y: 10.4, w: 4.5, kind: 'client' };
const shell: FlowNode = { id: 'shell', label: 'page shell', x: 9, y: 5.4, w: 4.5, kind: 'pattern' };
const parts = [api, head, search, prod, cart];

export const fourQuestions: Scenario = {
  id: 'four-questions',
  title: 'Two answers for one visitor',
  situation:
    'As the product page opens, the header, search, product and cart parts each ask the API who is logged in. When Ana’s session ends between those four requests, the header greets her by name while the cart asks her to log in.',
  question: 'How should the parts find out who the shopper is?',
  problem: {
    label: 'The parts ask separately, the session ends in between, and they get different answers',
    w: 24,
    h: 13,
    nodes: parts,
    hops: [
      { from: 'head', to: 'api', label: 'who?', note: 'Each part asks for itself. The header and search happen to ask first.' },
      { from: 'api', to: ['head', 'search'], label: 'Ana', kind: 'response', note: 'The session is still valid.', tag: { head: 'Hi Ana', search: 'Ana' } },
      { at: 'api', note: 'A moment later Ana’s session ends.', tag: { api: 'session over' } },
      { from: 'cart', to: 'api', label: 'who?', note: 'The product and cart parts ask only now.' },
      { from: 'api', to: ['prod', 'cart'], label: 'nobody', kind: 'error', note: 'One page now holds two different answers.', set: { head: 'hot' }, tag: { cart: 'please log in', head: 'still Hi Ana' } },
    ],
  },
  options: [
    {
      id: 'ask-once',
      text: 'Let the shell ask once and pass the answer to each part',
      correct: true,
      why: 'The shell already owns shared matters such as login, so it asks and hands the user to each part as a prop: the part receives it instead of fetching it. When any request is refused with `401`, that part calls a function the shell also passed in, and all parts change together. The server must still check the session on every request.',
      flow: {
        label: 'The shell asks once, and when a request is refused it updates every part together',
        w: 24,
        h: 13,
        nodes: [api, { ...head, tone: 'hot' }, search, prod, cart, shell],
        hops: [
          { from: 'api', to: 'shell', label: 'Ana', kind: 'response', note: 'The shell asks as the page opens and gets one answer.', tag: { shell: 'one answer' } },
          { from: 'shell', to: ['head', 'search', 'prod', 'cart'], label: 'user: Ana', kind: 'data', note: 'Every part receives the same user.', set: { head: 'normal' } },
          { from: 'cart', to: 'api', label: 'add mug', note: 'Later the session has ended, and Ana adds a mug.' },
          { from: 'api', to: 'cart', label: '401', kind: 'error', note: 'The server refuses the request.' },
          { from: 'cart', to: 'shell', label: 'signed out', kind: 'event', note: 'The cart tells the shell through the function it was given.' },
          { from: 'shell', to: ['head', 'search', 'prod', 'cart'], label: 'nobody', kind: 'data', note: 'All parts now show the logged-out page together.', set: { head: 'good' }, tag: { head: 'log in', cart: 'log in' } },
        ],
      },
    },
    {
      id: 'keep-answer',
      text: 'Let each part save its answer in the browser for ten minutes',
      correct: false,
      why: 'Saving an answer spares repeated requests as a shopper moves from page to page. There are still four answers, taken at four moments. Now even a reload can bring a wrong one back, for up to ten minutes.',
      flow: {
        label: 'Each part saves its own answer, so even a reload does not end the disagreement',
        w: 24,
        h: 13,
        nodes: [api, { ...head, tone: 'hot' }, search, prod, cart],
        hops: [
          { from: 'api', to: ['head', 'search'], label: 'Ana', kind: 'response', note: 'Two parts get their answer and keep it.', tag: { head: 'kept 10 min', search: 'kept 10 min' } },
          { at: 'api', note: 'The session ends.', tag: { api: 'session over' } },
          { from: 'api', to: ['prod', 'cart'], label: 'nobody', kind: 'error', note: 'The other two ask later and keep a different answer.', tag: { cart: 'please log in' } },
          { at: 'head', note: 'Even after a reload, the header uses its saved answer for up to ten minutes.', tag: { head: 'still Hi Ana' } },
        ],
      },
    },
    {
      id: 'every-click',
      text: 'Have each part ask again before every click it handles',
      correct: false,
      why: 'Asking just before an action gives the clicked part a fresh answer. The parts that were not clicked keep their old one, so the page still disagrees with itself. It also adds a request to every click.',
      flow: {
        label: 'The clicked part learns the truth, while the header keeps its old answer',
        w: 24,
        h: 13,
        nodes: [api, { ...head, tone: 'hot' }, search, prod, cart],
        hops: [
          { from: 'api', to: ['head', 'search', 'prod', 'cart'], label: 'Ana', kind: 'response', note: 'This time all four are told Ana at the start.', tag: { head: 'Hi Ana' } },
          { at: 'api', note: 'The session ends later.', tag: { api: 'session over' } },
          { from: 'cart', to: 'api', label: 'who?', note: 'Ana clicks in the cart, so the cart asks again.' },
          { from: 'api', to: 'cart', label: 'nobody', kind: 'error', note: 'Only the cart hears the news.', tag: { cart: 'please log in', head: 'still Hi Ana' } },
        ],
      },
    },
  ],
  explainSimply:
    'Four shop assistants each phone the office to ask whether a customer is still a member, at different moments, and get different replies. Let the manager at the door check and tell all four, and tell them all again if it changes.',
  costs:
    'Every part now depends on the shell for the user and on the shape of what it passes, so a change there touches four teams. The shell only learns that a session ended when some request is refused.',
  lesson: { track: 'frontend', slug: 'dp-provider-di' },
  bottleneck: 'head',
};
