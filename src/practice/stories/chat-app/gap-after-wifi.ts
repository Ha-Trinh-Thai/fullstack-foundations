import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', x: 0.3, y: 0.8, w: 3.5, h: 2, kind: 'client' };
const staff: FlowNode = { id: 'staff', label: 'staff', x: 0.3, y: 6, w: 3.5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 10, y: 3.4, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'messages', x: 19, y: 3.4, w: 4.2, h: 2, kind: 'db' };

export const gapAfterWifi: Scenario = {
  id: 'gap-after-wifi',
  title: 'A hole after the Wi-Fi drops',
  situation:
    'A shopper loses Wi-Fi for 20 seconds, the page reconnects by itself within a second of the signal returning, and new messages arrive again. What the staff member wrote during the gap is missing from the screen, although it is in Postgres, because the server only pushes messages as they are created.',
  question: 'How do you get the whole conversation onto the shopper’s screen?',
  problem: {
    label: 'Message 42 is pushed while the shopper has no Wi-Fi, so after reconnecting the screen shows 41 and 43 only',
    w: 24,
    h: 9,
    nodes: [shopper, staff, api, db],
    hops: [
      { at: 'shop', note: 'The screen shows up to message 41 when the Wi-Fi drops.', set: { shop: 'down' }, tag: { shop: 'no Wi-Fi' } },
      { from: 'staff', to: 'api', label: 'message 42', note: 'The staff member answers during the gap.' },
      { from: 'api', to: 'db', label: 'save #42', kind: 'data', note: 'The message is stored safely.' },
      { from: 'api', to: 'shop', label: 'push #42', kind: 'error', note: 'The push has nowhere to go, and it is not sent again.' },
      { from: 'shop', to: 'api', label: 'reconnect', note: 'The signal returns and the page connects again.', set: { shop: 'normal' }, tag: { shop: 'connected' } },
      { from: 'api', to: 'shop', label: 'push #43', kind: 'event', note: 'New messages arrive, with a hole before them.', set: { shop: 'hot' }, tag: { shop: '#42 missing' } },
    ],
  },
  options: [
    {
      id: 'catch-up',
      text: 'On reconnect, fetch all that came after the last one seen',
      correct: true,
      why: 'The page remembers the last number it has, here 41, and asks for everything after it as soon as it is connected again. Postgres has those messages, so a gap of 20 seconds or 2 hours is filled the same way.',
      flow: {
        label: 'After reconnecting the page asks for messages after 41 and receives message 42',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { at: 'shop', note: 'The Wi-Fi drops. The page remembers that it has up to 41.', set: { shop: 'down' }, tag: { shop: 'has 41' } },
          { from: 'staff', to: 'api', label: 'message 42', note: 'The staff member answers during the gap.' },
          { from: 'api', to: 'db', label: 'save #42', kind: 'data', note: 'It is stored as before.' },
          { from: 'shop', to: 'api', label: 'after #41?', note: 'On reconnecting, the page asks for what it missed.', set: { shop: 'normal' } },
          { from: 'api', to: 'db', label: 'read after 41', kind: 'data', note: 'One query on this chat, for numbers above 41.' },
          { from: 'api', to: 'shop', label: '#42', kind: 'response', note: 'The missing message appears in its place.', set: { shop: 'good' }, tag: { shop: 'complete' } },
        ],
      },
    },
    {
      id: 'reconnect-faster',
      text: 'Retry the connection every 100 ms so the gap is much shorter',
      correct: false,
      why: 'Quick retries help when a page is slow to notice that the network is back. This one is back within a second, and the 20 seconds without Wi-Fi stay 20 seconds, with nothing that brings their messages back.',
      flow: {
        label: 'The page reconnects a little sooner, but the message sent during the gap is still gone',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { at: 'shop', note: 'The Wi-Fi drops, and the page retries ten times a second.', set: { shop: 'down' }, tag: { shop: 'retrying' } },
          { from: 'staff', to: 'api', label: 'message 42', note: 'The staff member still writes while there is no signal.' },
          { from: 'api', to: 'shop', label: 'push #42', kind: 'error', note: 'No retry can get through without Wi-Fi, so the push is lost.' },
          { from: 'shop', to: 'api', label: 'reconnect', note: 'The page is back a fraction of a second sooner than before.', set: { shop: 'normal' } },
          { from: 'api', to: 'shop', label: 'push #43', kind: 'event', note: 'Only new messages are pushed.', set: { shop: 'hot' }, tag: { shop: '#42 missing' } },
        ],
      },
    },
    {
      id: 'ping-often',
      text: 'Ping the server every 2 seconds to spot drops sooner',
      correct: false,
      why: 'Regular pings are useful for finding a connection that has died without saying so. Noticing the break sooner does not fetch anything that was sent while it lasted.',
      flow: {
        label: 'Frequent pings notice the drop sooner and fetch nothing that was missed',
        w: 24,
        h: 9,
        nodes: [shopper, staff, api, db],
        hops: [
          { from: 'shop', to: 'api', label: 'ping', note: 'The page now checks the connection every 2 seconds.' },
          { at: 'shop', note: 'The Wi-Fi drops and the page knows within seconds.', set: { shop: 'down' }, tag: { shop: 'noticed' } },
          { from: 'staff', to: 'api', label: 'message 42', note: 'Knowing about the drop does not stop staff writing into it.' },
          { from: 'shop', to: 'api', label: 'reconnect', note: 'The connection is rebuilt, and nothing asks about the past.', set: { shop: 'normal' } },
          { from: 'api', to: 'shop', label: 'push #43', kind: 'event', note: 'The screen jumps from 41 to 43.', set: { shop: 'hot' }, tag: { shop: '#42 missing' } },
        ],
      },
    },
  ],
  explainSimply:
    'You step out of a meeting and come back. Listening harder from now on does not help: you ask “what did I miss since the last thing I heard?”',
  costs:
    'The page must ask from the last number before any hole: if it has 41 and then gets 43, it still asks for everything after 41. It must also skip anything it receives twice. This only runs on reconnect, so a message lost while the connection stayed up is not fetched until the next reconnect, unless the page also asks when it sees a number missing.',
  lesson: { track: 'system-design', slug: 'design-chat' },
  bottleneck: 'shop',
};
