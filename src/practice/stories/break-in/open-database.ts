import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const bots: FlowNode = { id: 'bots', label: 'strangers', x: 0.3, y: 1, w: 3.8, h: 2, kind: 'external' };
const db: FlowNode = { id: 'db', label: 'Postgres', x: 18.5, y: 1, w: 4.5, h: 2, kind: 'db' };
const api: FlowNode = { id: 'api', label: 'Express API', x: 18.5, y: 6, w: 4.5, h: 2, kind: 'server' };

export const openDatabase: Scenario = {
  id: 'open-database',
  title: 'Knocking on the database',
  situation:
    'The Postgres log shows about 4,000 failed logins an hour from addresses all over the world. The database runs in Docker on a public server, started with `-p 5432:5432`, although `ufw` allows only SSH and HTTPS. Its only everyday user is the API, which runs in a container beside it.',
  question: 'How do you shut the strangers out?',
  problem: {
    label: 'Strangers reach the published database port and try passwords, despite the firewall',
    w: 24,
    h: 9,
    nodes: [bots, db, api],
    hops: [
      { from: 'api', to: 'db', label: 'queries', kind: 'data', note: 'The API talks to the database from container to container.' },
      { from: 'bots', to: 'db', label: 'try passwords', kind: 'error', note: 'The connections arrive from the internet, although `ufw` does not list this port.', set: { db: 'hot' }, tag: { db: 'public' } },
      { at: 'db', note: 'Each try is checked. One weak password would open the orders.', tag: { db: '4,000 an hour' } },
    ],
  },
  options: [
    {
      id: 'unpublish',
      text: 'Unpublish the port; the API uses the Docker network',
      correct: true,
      why: 'Containers on the same network reach Postgres with no published port, so there is nothing left for outsiders to connect to. For your own access, publish on `127.0.0.1` only, with Docker Engine 28 or newer, and tunnel over SSH. Check the log for strangers who did get in, change the password if it was weak, and test the port from another machine.',
      flow: {
        label: 'Without a published port the strangers cannot connect, and the API still can',
        w: 24,
        h: 9,
        nodes: [bots, { ...db, tone: 'hot' }, api],
        hops: [
          { at: 'db', note: 'The container is recreated without the port mapping, on the same data volume.', tag: { db: 'not published' } },
          { from: 'bots', to: 'db', label: 'no way in', kind: 'error', note: 'Nothing on the host forwards port 5432 any more.' },
          { from: 'api', to: 'db', label: 'queries', kind: 'data', note: 'Inside the network nothing changes for the API.', set: { db: 'good' }, tag: { db: 'private' } },
        ],
      },
    },
    {
      id: 'odd-port',
      text: 'Publish it on an unusual host port such as 48213',
      correct: false,
      why: 'A different number cuts the noise from the simplest scanners, so the log gets quieter for a while. Others try every port and recognise Postgres by how it answers. The database is still open to anyone who finds it.',
      flow: {
        label: 'A scanner finds the new port and the password attempts continue',
        w: 24,
        h: 9,
        nodes: [bots, { ...db, tone: 'hot' }, api],
        hops: [
          { at: 'db', note: 'The port on the host is now 48213.', tag: { db: 'port 48213' } },
          { from: 'bots', to: 'db', label: 'scan all ports', note: 'A scanner knocks on each number until something answers.' },
          { from: 'bots', to: 'db', label: 'try passwords', kind: 'error', note: 'Guessing starts again at the new number.', set: { db: 'hot' }, tag: { db: 'still public' } },
        ],
      },
    },
    {
      id: 'ufw-deny',
      text: 'Add an explicit rule in `ufw` that denies port 5432 to all',
      correct: false,
      why: 'A `ufw` rule does block services that run directly on the host. Published Docker ports are handled by rules that act first, so `ufw` never sees this traffic. Filtering them takes rules in Docker’s `DOCKER-USER` chain, and here the port is not needed at all.',
      flow: {
        label: 'The new ufw rule is never consulted for the Docker port',
        w: 24,
        h: 9,
        nodes: [bots, { ...db, tone: 'hot' }, api],
        hops: [
          { at: 'db', note: 'The team adds the deny rule, and `ufw status` shows it.', tag: { db: 'ufw: deny' } },
          { from: 'bots', to: 'db', label: 'try passwords', kind: 'error', note: 'Docker forwards the connection before that rule is reached.', set: { db: 'hot' }, tag: { db: 'still public' } },
          { at: 'db', note: 'The failed logins keep filling the log.' },
        ],
      },
    },
  ],
  explainSimply:
    'The stockroom was given its own door to the street, and the guard at the front entrance never sees who uses it. The staff can already reach the stockroom from inside the building, so brick up the street door.',
  costs:
    'Dropping the port means recreating the container, so first check that its data is in a named volume, or the new one starts empty. You can no longer connect to the database straight from your laptop; it takes an SSH tunnel. Anything outside that host that needs the data must be given a private route on purpose.',
  lesson: { track: 'devops', slug: 'docker-exposure-firewall' },
  bottleneck: 'db',
};
