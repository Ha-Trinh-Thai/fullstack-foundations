import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 4, w: 4, h: 2.4, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'shop API', x: 9, y: 4, w: 4.5, h: 2.4, kind: 'server' };
const bot: FlowNode = { id: 'bot', label: 'model', sub: 'support bot', x: 19, y: 4, w: 4.5, h: 2.4, kind: 'external' };
const pages: FlowNode = { id: 'pages', label: 'help pages', x: 9, y: 9, w: 4.5, h: 2.4, kind: 'db' };

export const madeUpPolicy: Scenario = {
  id: 'made-up-policy',
  title: 'A return policy nobody wrote',
  situation:
    'A shopper shows a chat in which the support bot promised returns within 90 days. The shop allows 30. The logs show that search sent the model the right help page with the question, and the instructions only say "be a friendly, helpful assistant".',
  question: 'The bot states rules that the shop never wrote. What do you change?',
  problem: {
    label: 'The model receives the 30-day help page but answers 90 days, and the shopper is misled',
    w: 24,
    h: 12,
    nodes: [shopper, api, bot, pages],
    hops: [
      { from: 'shop', to: 'api', label: 'how long to return?', note: 'A shopper asks about returns.' },
      { from: 'pages', to: 'api', label: 'returns: 30 days', kind: 'data', note: 'Search finds the right help page.' },
      { from: 'api', to: 'bot', label: 'page + question', note: 'Nothing in the instructions says the answer must come from the page.' },
      { from: 'bot', to: 'api', label: '"90 days"', kind: 'error', note: 'The model also knows return rules from its training, and states one with confidence.', set: { bot: 'hot' }, tag: { bot: 'made up' } },
      { from: 'api', to: 'shop', label: '"90 days"', kind: 'error', note: 'The shopper now believes the shop promised it.' },
    ],
  },
  options: [
    {
      id: 'larger-model',
      text: 'Switch to a larger, more capable model',
      correct: false,
      why: 'A larger model may follow the page more often, and it can help with harder questions. But it still has its own training to draw on, and nothing tells it to stay with your text or to admit a gap. You pay more and cannot tell when it guesses.',
      flow: {
        label: 'A larger model still answers some questions from training instead of the help pages',
        w: 24,
        h: 12,
        nodes: [shopper, api, { ...bot, sub: 'larger', tone: 'hot' }, pages],
        hops: [
          { from: 'api', to: 'bot', label: 'page + question', note: 'The same request goes to a bigger model.' },
          { from: 'bot', to: 'api', label: '"30 days"', kind: 'response', note: 'This question now comes out right.' },
          { from: 'api', to: 'bot', label: 'ship abroad?', note: 'No help page covers this one.' },
          { from: 'bot', to: 'api', label: '"yes, in 5 days"', kind: 'error', note: 'The model was never allowed to say it does not know, so it guesses.', tag: { bot: 'still guesses' } },
        ],
      },
    },
    {
      id: 'grounded',
      text: 'Answer only from the help pages, cite them, and allow "I don’t know"',
      correct: true,
      why: 'The model is told which text to use, has to point at it, and has a way out when the pages are silent. Your code can reject a citation of a page that was never sent. This makes invented answers rarer, but a real citation does not prove the page says what the reply claims, so keep checking replies.',
      flow: {
        label: 'The model answers from the cited help page, code checks the citation, and a missing answer is admitted',
        w: 24,
        h: 12,
        nodes: [shopper, api, { ...bot, tone: 'hot' }, pages],
        hops: [
          { from: 'api', to: 'bot', label: 'rules + page', note: 'Use only these pages, cite them, and say when they do not cover the question.' },
          { from: 'bot', to: 'api', label: '"30 days" [returns]', kind: 'response', note: 'The claim now names a page that can be checked.' },
          { at: 'api', note: 'Code checks that the cited page was one of those sent.', tag: { api: 'citation ok' } },
          { from: 'api', to: 'shop', label: '"30 days"', kind: 'response', note: 'The shopper gets the real rule, with its source.' },
          { from: 'bot', to: 'api', label: '"not covered"', kind: 'response', note: 'On a question the pages do not answer, the bot says so and offers a person.', set: { bot: 'good' } },
        ],
      },
    },
    {
      id: 'fine-tune',
      text: 'Train the model further on your help pages (fine-tuning)',
      correct: false,
      why: 'Fine-tuning is good at teaching habits, such as tone or a fixed format. It is a poor home for facts that change: a rule trained into the model is hard to check, and each new policy means training again. The right page already reaches the model, and still nothing tells it to answer from there.',
      flow: {
        label: 'A model trained on the old help pages repeats the old rule after the page changes',
        w: 24,
        h: 12,
        nodes: [shopper, api, { ...bot, sub: 'fine-tuned', tone: 'hot' }, pages],
        hops: [
          { from: 'api', to: 'bot', label: 'page + question', note: 'The trained model gets the same request.' },
          { from: 'bot', to: 'api', label: '"30 days"', kind: 'response', note: 'Today this comes out right.' },
          { from: 'pages', to: 'api', label: 'now 45 days', kind: 'data', note: 'Later the shop changes the rule and updates the page.' },
          { from: 'api', to: 'bot', label: 'new page + ask', note: 'The new rule is in the request.' },
          { from: 'bot', to: 'api', label: '"30 days"', kind: 'error', note: 'The old rule was trained in, and nothing says the page comes first.', tag: { bot: 'old rule' } },
        ],
      },
    },
  ],
  explainSimply:
    'A new helper at the counter answers from memory of other shops. You give them your own leaflet and say: read the answer from here, show the line, and if it is not there, say so and fetch a colleague. They can still misread a line, so someone checks now and then.',
  costs:
    'The bot will sometimes say "I don’t know", even when a better prompt or page could have answered. The help pages must be kept current, and checking replies is extra code.',
  lesson: { track: 'ai', slug: 'rag-grounded-answers' },
  bottleneck: 'bot',
};
