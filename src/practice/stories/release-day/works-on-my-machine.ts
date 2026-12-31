import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const laptop: FlowNode = { id: 'lap', label: 'Sam’s laptop', sub: 'Node 22', x: 0.3, y: 4, w: 4.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'stock-1', sub: 'Node 20', x: 19, y: 4, w: 4.5, h: 2, kind: 'server' };
const registry: FlowNode = { id: 'npm', label: 'npm registry', x: 9.5, y: 0.3, w: 5, h: 2, kind: 'db' };
const ci: FlowNode = { id: 'ci', label: 'CI build', sub: 'clean machine', x: 9.5, y: 7.7, w: 5, h: 2, kind: 'worker' };

export const worksOnMyMachine: Scenario = {
  id: 'works-on-my-machine',
  title: 'It works on my laptop',
  situation:
    'The stock service still deploys the old way: its source code is copied to its server, stock-1, and built there with whatever it already has. The new release passes every test on Sam’s laptop, but on stock-1 it crashes as soon as it starts, so the team has gone back to the old version. The laptop runs Node 22 and stock-1 runs Node 20, set up by hand a year ago.',
  question: 'How do you stop this kind of surprise from happening again?',
  problem: {
    label: 'Code that passes on a laptop with Node 22 crashes on a server with Node 20 and older packages',
    w: 24,
    h: 10,
    nodes: [laptop, api, registry],
    hops: [
      { from: 'npm', to: 'lap', label: 'packages', kind: 'data', note: 'The laptop installed its packages on one day.', tag: { lap: 'tests pass' } },
      { from: 'lap', to: 'api', label: 'copy source', note: 'Only the code travels. The Node version and the installed packages do not.' },
      { at: 'api', note: 'The server builds and runs it with its own Node 20 and old packages.', tag: { api: 'building' } },
      { at: 'api', note: 'The app uses something Node 20 does not have, and stops at start-up.', set: { api: 'down' }, tag: { api: 'crashed' } },
    ],
  },
  options: [
    {
      id: 'install-by-hand',
      text: 'Install Node 22 on stock-1 by hand',
      correct: false,
      why: 'In an emergency this can get one release running, if Node really is the only difference. But nothing records what was installed, so the next server or the next upgrade on a laptop drifts apart again. The packages on the server can also still differ.',
      flow: {
        label: 'Node is upgraded by hand once, and the server drifts apart again at a later release',
        w: 24,
        h: 10,
        nodes: [laptop, { ...api, tone: 'down' }, registry],
        hops: [
          { at: 'api', note: 'Someone logs in and installs Node 22. Nothing in the repository says so.', set: { api: 'active' }, tag: { api: 'hand changed' } },
          { from: 'lap', to: 'api', label: 'copy source', note: 'This release now starts.' },
          { at: 'lap', note: 'Months later the project moves to a newer Node on the laptops.', tag: { lap: 'newer Node' } },
          { from: 'lap', to: 'api', label: 'next release', note: 'The server was not told. Nothing checks that the two match.' },
          { at: 'api', note: 'It crashes again, for the same kind of reason.', set: { api: 'down' }, tag: { api: 'crashed again' } },
        ],
      },
    },
    {
      id: 'reinstall',
      text: 'Delete and reinstall the packages on stock-1 at each deploy',
      correct: false,
      why: 'A clean reinstall does clear out stale packages, which fixes some of these surprises. It does not change the Node version, so this crash stays. The server also still does its own build, so what runs there is never exactly what was tested.',
      flow: {
        label: 'Packages are reinstalled on the server, but Node 20 remains and the app still crashes',
        w: 24,
        h: 10,
        nodes: [laptop, { ...api, tone: 'down' }, registry],
        hops: [
          { from: 'lap', to: 'api', label: 'copy source', note: 'The code arrives as before.' },
          { from: 'npm', to: 'api', label: 'fresh install', kind: 'data', note: 'The packages are downloaded again on the server itself.', set: { api: 'active' }, tag: { api: 'new packages' } },
          { at: 'api', note: 'Node is still version 20. It was never part of the install.', tag: { api: 'still Node 20' } },
          { at: 'api', note: 'The app stops at start-up, as before.', set: { api: 'down' }, tag: { api: 'crashed' } },
        ],
      },
    },
    {
      id: 'build-once',
      text: 'Build one image with pinned versions, test it, and ship that same image',
      correct: true,
      why: 'The image carries Node, the packages and your built code together. CI builds it once from a lockfile with `npm ci`, on a base image pinned by digest, tests that image, and the server runs it unchanged. What you tested is what runs.',
      flow: {
        label: 'CI builds and tests one pinned image, and the server runs exactly that image',
        w: 24,
        h: 10,
        nodes: [laptop, { ...api, tone: 'down', sub: 'runs containers' }, registry, ci],
        hops: [
          { from: 'lap', to: 'ci', label: 'commit + lockfile', note: 'The repository names the package versions and the exact base image.' },
          { from: 'ci', to: 'npm', label: 'npm ci', note: 'CI installs exactly what the lockfile says, from a clean start.' },
          { at: 'ci', note: 'It builds one image and runs the tests inside it, on Node 22.', set: { ci: 'good' }, tag: { ci: 'image tested' } },
          { from: 'ci', to: 'api', label: 'the same image', kind: 'data', note: 'The server runs it. It no longer installs or builds anything.', tag: { api: 'Node 22 inside' } },
          { at: 'api', note: 'The app starts, with the same Node and packages that passed the tests.', set: { api: 'good' }, tag: { api: 'running' } },
        ],
      },
    },
  ],
  explainSimply:
    'Sending a recipe to a friend gives a different cake if their oven and flour are different. Sending the baked cake means they get exactly what you tasted.',
  costs:
    'You need a build pipeline, a place to store images and containers on the server, and upgrading Node or a package becomes a deliberate change. Settings and the database can still differ between machines.',
  lesson: { track: 'devops', slug: 'ops-reproducible-builds' },
  bottleneck: 'api',
};
