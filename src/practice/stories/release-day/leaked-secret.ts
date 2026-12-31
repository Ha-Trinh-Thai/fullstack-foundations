import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const sam: FlowNode = { id: 'dev', label: 'Sam', sub: 'developer', x: 0.3, y: 0.5, w: 4, h: 2, kind: 'client' };
const repo: FlowNode = { id: 'repo', label: 'public repo', x: 9.5, y: 0.5, w: 5, h: 2, kind: 'plain' };
const copy: FlowNode = { id: 'copy', label: 'a stranger', sub: 'has a copy', x: 19, y: 0.5, w: 4.5, h: 2, kind: 'external' };
const api: FlowNode = { id: 'api', label: 'API servers', x: 9.5, y: 7, w: 5, h: 2, kind: 'server' };
const pay: FlowNode = { id: 'pay', label: 'payments', sub: 'your account there', x: 19, y: 7, w: 4.5, h: 2, kind: 'external' };

export const leakedSecret: Scenario = {
  id: 'leaked-secret',
  title: 'The payment key is on the internet',
  situation:
    'An hour ago Sam pushed a file holding the live payment key to the shop’s public repository. A scanner has just raised the alarm. The payment provider’s logs show nothing unusual yet, the provider lets you hold two keys at once, and putting a new key on your servers takes about five minutes.',
  question: 'What do you do first?',
  problem: {
    label: 'The payment key is pushed to a public repository, copied by a stranger, and still accepted by the payment provider',
    w: 24,
    h: 10,
    nodes: [sam, repo, copy, api, pay],
    hops: [
      { from: 'dev', to: 'repo', label: 'push with key', note: 'The file with the live payment key is now public.', set: { repo: 'hot' } },
      { from: 'repo', to: 'copy', label: 'cloned', kind: 'data', note: 'Anyone can take a copy, and automated bots look for keys in new pushes.', tag: { copy: 'has the key' } },
      { from: 'api', to: 'pay', label: 'charge', note: 'Your shop uses the key to take payments.' },
      { at: 'pay', note: 'The provider accepts the key from anyone who sends it, not only from your servers.', set: { pay: 'hot' }, tag: { pay: 'old key works' } },
    ],
  },
  options: [
    {
      id: 'delete-commit',
      text: 'Delete the file in a new commit and push',
      correct: false,
      why: 'Removing the file stops new readers of the latest version from finding it by chance, and it belongs in the clean-up. But git keeps every earlier commit, and copies already taken stay where they are. The key still works for anyone who has it.',
      flow: {
        label: 'The file is deleted, but git history and existing copies still hold a working key',
        w: 24,
        h: 10,
        nodes: [sam, repo, copy, api, { ...pay, tone: 'hot' }],
        hops: [
          { from: 'dev', to: 'repo', label: 'delete the file', note: 'The latest version looks clean.', tag: { repo: 'file removed' } },
          { at: 'repo', note: 'The earlier commit is still there, and it still shows the key.', set: { repo: 'hot' }, tag: { repo: 'still in history' } },
          { at: 'copy', note: 'The copy taken earlier is not touched at all.', tag: { copy: 'still has it' } },
          { from: 'copy', to: 'pay', label: 'call with old key', kind: 'error', note: 'The provider still accepts it.', tag: { pay: 'key works' } },
        ],
      },
    },
    {
      id: 'make-private',
      text: 'Make the repository private, so nobody else can copy the key',
      correct: false,
      why: 'Making it private stops new visitors from reading it, which is worth doing if it was never meant to be public. It cannot recall clones, forks or bot copies made in the last hour. The key in those copies still works.',
      flow: {
        label: 'The repository is private but the copy made earlier still holds a working key',
        w: 24,
        h: 10,
        nodes: [sam, repo, copy, api, { ...pay, tone: 'hot' }],
        hops: [
          { from: 'dev', to: 'repo', label: 'set to private', note: 'New visitors can no longer open it.', tag: { repo: 'private' } },
          { at: 'copy', note: 'The stranger already has the files on their own machine.', tag: { copy: 'still has it' } },
          { from: 'copy', to: 'pay', label: 'call with old key', kind: 'error', note: 'The provider does not care where the key was found.', tag: { pay: 'key works' } },
        ],
      },
    },
    {
      id: 'rotate',
      text: 'Issue a new key, deploy it, then revoke the leaked one',
      correct: true,
      why: 'Revoking is what makes every copy worthless, wherever it is. Because the provider allows two keys, you can put the new one on your servers first and keep taking payments, then revoke the old one minutes later. The price is that the leaked key still works for those minutes. If you see misuse, or cannot deploy that quickly, revoke at once and accept failed payments until the new key is live.',
      flow: {
        label: 'A new key is created and deployed, the old key is revoked, and the copied key is refused',
        w: 24,
        h: 10,
        nodes: [sam, repo, copy, api, { ...pay, tone: 'hot' }],
        hops: [
          { from: 'dev', to: 'pay', label: 'create new key', note: 'The new key is kept out of git.', tag: { pay: 'two keys' } },
          { from: 'dev', to: 'api', label: 'deploy new key', kind: 'data', note: 'The servers switch over, one at a time.', tag: { api: 'new key' } },
          { from: 'api', to: 'pay', label: 'charge', note: 'You check that real payments work with the new key.' },
          { from: 'dev', to: 'pay', label: 'revoke old key', kind: 'event', note: 'This is the step that ends the danger.', set: { pay: 'good' }, tag: { pay: 'old key revoked' } },
          { from: 'copy', to: 'pay', label: 'call with old key', kind: 'error', note: 'The copy is now useless.' },
          { from: 'pay', to: 'copy', label: 'refused', kind: 'error', note: 'Still check the provider’s logs for use during the hour it was exposed.' },
        ],
      },
    },
  ],
  explainSimply:
    'If a photo of your house key is posted online, taking the photo down does not help much, because someone may already have cut a copy. You change the lock, so that no copy opens the door.',
  costs:
    'Someone has to know where every copy of a key is used and swap them quickly. You still have to check the provider’s logs for the exposed hour, clean the history, and find out how the file got committed.',
  lesson: { track: 'devops', slug: 'ops-secrets' },
  bottleneck: 'pay',
};
