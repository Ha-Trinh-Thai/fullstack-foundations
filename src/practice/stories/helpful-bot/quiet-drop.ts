import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const dev: FlowNode = { id: 'dev', label: 'developer', x: 0.3, y: 4, w: 4.5, h: 2.4, kind: 'client' };
const prompt: FlowNode = { id: 'prompt', label: 'prompt', x: 8.5, y: 0.3, w: 4.5, h: 2.4, kind: 'plain' };
const bot: FlowNode = { id: 'bot', label: 'live bot', x: 19, y: 4, w: 4.5, h: 2.4, kind: 'server' };
const shopper: FlowNode = { id: 'shop', label: 'shoppers', x: 19, y: 9, w: 4.5, h: 2.4, kind: 'client' };

export const quietDrop: Scenario = {
  id: 'quiet-drop',
  title: 'The edit nobody checked',
  situation:
    'A developer added "always give a clear yes or no" to the prompt, tried one return question and released it. For a week the bot answered "yes" to things the help pages never mention, such as shipping abroad. The team found out from complaints.',
  question: 'The line is now removed. What stops this next time?',
  problem: {
    label: 'A prompt edit is tried on one question, released, and breaks another for a week',
    w: 24,
    h: 12,
    nodes: [dev, prompt, bot, shopper],
    hops: [
      { from: 'dev', to: 'prompt', label: 'add one line', note: 'The aim was to fix a vague answer about returns.' },
      { from: 'prompt', to: 'bot', label: 'release', note: 'Only that one question was tried.' },
      { from: 'shop', to: 'bot', label: 'ship abroad?', note: 'The pages say nothing about it.' },
      { from: 'bot', to: 'shop', label: '"yes"', kind: 'error', note: 'The new line pushes it to a yes or no. No error appears in any log.', set: { bot: 'hot' }, tag: { bot: 'for a week' } },
    ],
  },
  options: [
    {
      id: 'test-set',
      text: 'Run fixed test questions before each release',
      correct: true,
      why: 'Each question has an expected answer, and every change is judged on the same ones, including ones nobody thought about that day, so a broken answer shows before release. It only covers the cases you wrote: add each real failure, and run important cases several times because replies vary.',
      flow: {
        label: 'A fixed set of questions catches the bad edit before it reaches shoppers',
        w: 24,
        h: 12,
        nodes: [dev, prompt, { ...bot, tone: 'hot' }, shopper, { id: 'test', label: 'test questions', sub: '40 with answers', x: 8.5, y: 9, w: 4.5, h: 2.4, kind: 'worker' }],
        hops: [
          { from: 'dev', to: 'test', label: 'add this failure', kind: 'data', note: 'The shipping question joins the set, with the answer it should give.' },
          { from: 'dev', to: 'prompt', label: 'next edit', note: 'Weeks later, someone changes the prompt again.' },
          { from: 'prompt', to: 'test', label: 'run all 40', note: 'The same questions are asked of the new prompt.' },
          { from: 'test', to: 'dev', label: '37 of 40: stop', kind: 'error', note: 'This team releases only with 38 or more right. The developer reads what changed.' },
          { from: 'prompt', to: 'bot', label: 'fixed, 39 of 40', kind: 'response', note: 'Only a version that gets at least 38 right is released.', set: { bot: 'good' } },
        ],
      },
    },
    {
      id: 'read-chats',
      text: 'After each release, read a few real chats by hand to spot bad answers',
      correct: false,
      why: 'Reading chats is how you discover failures you did not expect, and you should keep doing it. A few chats rarely include the rare question that broke, and you read them only after shoppers already got the answers.',
      flow: {
        label: 'Reading five chats after release misses the broken question',
        w: 24,
        h: 12,
        nodes: [dev, prompt, { ...bot, tone: 'hot' }, shopper],
        hops: [
          { from: 'prompt', to: 'bot', label: 'release', note: 'The next edit goes live at once.' },
          { from: 'shop', to: 'bot', label: '600 chats a day', note: 'Very few of them ask about shipping abroad.' },
          { from: 'bot', to: 'dev', label: '5 chats', kind: 'response', note: 'All five look fine.', tag: { dev: 'looks good' } },
          { at: 'bot', note: 'The broken answer keeps going out to others.', tag: { bot: 'still wrong' } },
        ],
      },
    },
    {
      id: 'freeze-prompt',
      text: 'Never change the prompt again',
      correct: false,
      why: 'Freezing the prompt during an incident avoids new surprises. But the shop’s rules and the model will change, and a frozen prompt cannot follow them. You still have no way to notice a drop in quality.',
      flow: {
        label: 'With a frozen prompt the bot keeps giving an outdated delivery time after the shop changes it',
        w: 24,
        h: 12,
        nodes: [dev, prompt, bot, shopper],
        hops: [
          { at: 'prompt', note: 'The prompt says delivery takes 3 days, and nobody may edit it.', tag: { prompt: 'frozen' } },
          { from: 'dev', to: 'bot', label: 'delivery now 5 days', note: 'The shop changes carrier, but the prompt cannot follow.' },
          { from: 'shop', to: 'bot', label: 'when will it come?', note: 'A shopper asks.' },
          { from: 'bot', to: 'shop', label: '"in 3 days"', kind: 'error', note: 'The bot gives the old rule, and again nothing checks it.', set: { bot: 'hot' }, tag: { bot: 'out of date' } },
        ],
      },
    },
  ],
  explainSimply:
    'Before a restaurant changes a recipe, the cook tastes the same list of dishes against what they should taste like. Tasting one spoonful of one dish is how a salty soup reaches the tables.',
  costs:
    'Someone has to write and update expected answers, and every run costs model calls and time. A passing score says nothing about questions the set does not contain.',
  lesson: { track: 'ai', slug: 'claude-evals' },
  bottleneck: 'bot',
};
