import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const script: FlowNode = { id: 'script', label: 'clean-up', sub: 'nightly script', x: 0.3, y: 0.6, w: 4, h: 2, kind: 'worker' };
const store: FlowNode = { id: 'store', label: 'file store', sub: 'photos', x: 9.5, y: 0.6, w: 4.5, h: 2, kind: 'db' };
const replica: FlowNode = { id: 'copy', label: 'live copy', sub: 'other region', x: 19, y: 0.6, w: 4.2, h: 2, kind: 'db' };
const vault: FlowNode = { id: 'vault', label: 'spare store', sub: 'own account', x: 9.5, y: 6.4, w: 4.5, h: 2, kind: 'external' };

export const deletedFolder: Scenario = {
  id: 'deleted-folder',
  title: 'Gone from both places at once',
  situation:
    'A nightly clean-up script with a wrong date in it deleted 30,000 product photos. The store keeps a second copy in another region that follows every change within seconds, so the photos vanished there too. The script passed review and runs unattended, and people with admin rights can also delete files by hand.',
  question: 'How do you make sure that next time you can get the photos back?',
  problem: {
    label: 'The script deletes the photos and the live copy repeats the deletion',
    w: 24,
    h: 9,
    nodes: [script, store, replica, vault],
    hops: [
      { from: 'script', to: 'store', label: 'delete 30,000', kind: 'error', note: 'A wrong date makes recent photos look old.' },
      { from: 'store', to: 'copy', label: 'same change', kind: 'data', note: 'The second copy does what the first one does, within seconds.' },
      { at: ['store', 'copy'], note: 'Neither place has the photos now.', set: { store: 'down', copy: 'down' }, tag: { store: 'gone', copy: 'gone' } },
      { at: 'vault', note: 'The shop’s only other storage has no photos in it.', set: { vault: 'hot' }, tag: { vault: 'empty' } },
    ],
  },
  options: [
    {
      id: 'third-live',
      text: 'Keep a third live copy of the photos with another provider',
      correct: false,
      why: 'Another copy elsewhere protects you when a region or a provider fails. If it follows the original live, it follows deletions too. You would have three places that all lose the same photos.',
      flow: {
        label: 'A third live copy repeats the deletion like the second',
        w: 24,
        h: 9,
        nodes: [script, store, replica, { ...vault, label: 'third copy', sub: 'follows live', tone: 'hot' }],
        hops: [
          { from: 'script', to: 'store', label: 'delete', kind: 'error', note: 'A bad date slips through again.' },
          { from: 'store', to: ['copy', 'vault'], label: 'same change', kind: 'data', note: 'Both copies follow at once.' },
          { at: ['store', 'copy', 'vault'], note: 'Three copies, and the photos are in none of them.', set: { store: 'down', copy: 'down', vault: 'down' }, tag: { vault: 'gone too' } },
        ],
      },
    },
    {
      id: 'locked-copies',
      text: 'Save dated copies that nobody is able to delete for 30 days',
      correct: true,
      why: 'Each day, a dated copy of the photos is saved to separate storage with an object lock in its strict mode, which refuses deletes and overwrites for 30 days, even from an admin. The script has no power there. After an accident you restore the photos as they were on an earlier day.',
      flow: {
        label: 'Daily locked copies survive the deletion and are used to restore',
        w: 24,
        h: 9,
        nodes: [script, store, replica, { ...vault, label: 'vault', tone: 'hot' }],
        hops: [
          { from: 'store', to: 'vault', label: 'daily copy', kind: 'data', note: 'Each day’s copy is locked for 30 days.', tag: { vault: 'locked' } },
          { from: 'script', to: 'store', label: 'delete', kind: 'error', note: 'A bad date slips through again, and the live photos go.' },
          { from: 'script', to: 'vault', label: 'delete', kind: 'error', note: 'Even an attempt on the locked copies is refused.' },
          { from: 'vault', to: 'store', label: 'restore', kind: 'data', note: 'The photos are copied back from yesterday.', set: { vault: 'good' }, tag: { store: 'restored' } },
        ],
      },
    },
    {
      id: 'approve-first',
      text: 'Have the script wait until a person approves its delete list',
      correct: false,
      why: 'A review step can catch a list that is plainly wrong, such as one far longer than usual. A person can still approve a wrong list, and deleting by hand skips the script. Once something is deleted, approval gives you nothing to restore from.',
      flow: {
        label: 'A person approves a wrong list and the photos are gone from both places',
        w: 24,
        h: 9,
        nodes: [script, store, replica, { ...vault, tone: 'hot' }],
        hops: [
          { at: 'script', note: 'The script shows its list and waits. Someone busy approves it.', tag: { script: 'approved' } },
          { from: 'script', to: 'store', label: 'delete', kind: 'error', note: 'The wrong photos are on that list.' },
          { from: 'store', to: 'copy', label: 'same change', kind: 'data', note: 'The live copy follows.', set: { store: 'down', copy: 'down' } },
          { at: 'vault', note: 'There is still no earlier copy to go back to.', tag: { vault: 'empty' } },
        ],
      },
    },
  ],
  explainSimply:
    'A mirror shows your room as it is now, so when a chair is taken it vanishes from the mirror too. Dated photographs locked in a safe still show the chair, and nobody can tear them up for a month.',
  costs:
    'Thirty full daily copies take about 30 times the storage, and you cannot delete a locked copy early, even when you want to. A photo added since the last copy can still be lost, a mistake noticed after 30 days may be too late, and you must practise restoring. It does not bring back these 30,000.',
  lesson: { track: 'devops', slug: 'ops-backups-dr' },
  bottleneck: 'vault',
};
