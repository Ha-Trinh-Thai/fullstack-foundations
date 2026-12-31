import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const npm: FlowNode = { id: 'npm', label: 'npm registry', x: 0.3, y: 1, w: 4.5, h: 2, kind: 'external' };
const build: FlowNode = { id: 'build', label: 'build job', x: 9.5, y: 1, w: 4.5, h: 2, kind: 'worker' };
const thief: FlowNode = { id: 'thief', label: 'attacker', x: 18.5, y: 6, w: 4.5, h: 2, kind: 'external' };

export const poisonedPackage: Scenario = {
  id: 'poisoned-package',
  title: 'An overnight update',
  situation:
    'Since last night’s build, the shop’s secret settings are being sent to an unknown server by a small date library with 2 million weekly downloads, whose maintainer account was taken over. `package.json` asks for `^1.4.0`, and every build works out the versions afresh, so it fetched the brand new 1.4.1; the build before had used the clean 1.4.0.',
  question: 'How should the build choose library versions?',
  problem: {
    label: 'The build works out versions afresh, installs a new bad one and the settings leak',
    w: 24,
    h: 9,
    nodes: [npm, build, thief],
    hops: [
      { from: 'npm', to: 'build', label: '1.4.1', kind: 'error', note: 'The range allows any newer 1.x release, so the build takes the latest.', set: { build: 'hot' }, tag: { build: 'newest' } },
      { at: 'build', note: 'The new release carries code that reads the settings.', tag: { build: 'bad code' } },
      { from: 'build', to: 'thief', label: 'settings', kind: 'error', note: 'Secrets leave the shop, and nobody changed a line of its own code.' },
    ],
  },
  options: [
    {
      id: 'nightly-update',
      text: 'Update every library each night and run all the tests',
      correct: false,
      why: 'Staying up to date matters, because old versions collect known holes, and a bot that opens pull requests you read is a good habit. Updating automatically every night brings a bad release in faster. Your tests check what the shop does, not what a library secretly sends.',
      flow: {
        label: 'Nightly updates take the bad version, the tests pass and it ships',
        w: 24,
        h: 9,
        nodes: [npm, build, thief],
        hops: [
          { from: 'npm', to: 'build', label: 'all newest', kind: 'data', note: 'Every release arrives the day it is published.', set: { build: 'hot' } },
          { at: 'build', note: 'The tests pass, since the shop still works.', tag: { build: 'tests green' } },
          { from: 'build', to: 'thief', label: 'settings', kind: 'error', note: 'The hidden code runs unnoticed.' },
        ],
      },
    },
    {
      id: 'popular-only',
      text: 'Use only libraries with millions of weekly downloads',
      correct: false,
      why: 'Preferring well-used, maintained libraries lowers the chance of picking a fake or abandoned one. This library already has 2 million downloads a week. A trusted name is exactly what makes a stolen maintainer account valuable.',
      flow: {
        label: 'The library is popular, so it passes the rule and the bad version still arrives',
        w: 24,
        h: 9,
        nodes: [npm, build, thief],
        hops: [
          { at: 'build', note: 'The date library easily passes the popularity rule.', tag: { build: 'allowed' } },
          { from: 'npm', to: 'build', label: '1.4.1', kind: 'error', note: 'The build still takes the newest release.', set: { build: 'hot' } },
          { from: 'build', to: 'thief', label: 'settings', kind: 'error', note: 'Popularity says nothing about this one version.' },
        ],
      },
    },
    {
      id: 'locked-install',
      text: 'Commit a lockfile and let each build use `npm ci`',
      correct: true,
      why: '`npm ci` installs exactly the versions and checksums in the committed lockfile, so a new release cannot arrive by itself. Check that the lockfile records the clean 1.4.0, change every secret the bad build could read, and replace what is running. A later update can still be bad, so read lockfile changes before merging them.',
      flow: {
        label: 'The build installs the locked clean version, so the new release is not taken',
        w: 24,
        h: 9,
        nodes: [npm, { ...build, tone: 'hot' }, thief],
        hops: [
          { at: 'build', note: 'The repository now holds a lockfile that records 1.4.0, and `npm ci` reads it.', tag: { build: 'locked' } },
          { from: 'npm', to: 'build', label: '1.4.0', kind: 'data', note: 'The registry is asked for the recorded version, and its checksum must match.' },
          { at: 'build', note: 'Version 1.4.1 stays outside until a person chooses it.', set: { build: 'good' }, tag: { build: 'clean' } },
        ],
      },
    },
  ],
  explainSimply:
    'A baker’s shopping note says “flour, any recent batch”, so one day a tampered bag comes home. Write down the exact batch you checked and buy only that one, and look before you ever change the note.',
  costs:
    'Updates no longer arrive by themselves, so someone has to review and merge them regularly, including security fixes.',
  lesson: { track: 'devops', slug: 'ops-supply-chain' },
  bottleneck: 'build',
};
