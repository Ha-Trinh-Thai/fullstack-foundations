import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const nosy: FlowNode = { id: 'nosy', label: 'another shopper', sub: 'logged in', x: 0.3, y: 3.4, w: 5, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API server', x: 10, y: 3.4, w: 4.5, h: 2, kind: 'server' };
const db: FlowNode = { id: 'db', label: 'Postgres', sub: 'chats', x: 19, y: 3.4, w: 4.2, h: 2, kind: 'db' };

export const openRoom: Scenario = {
  id: 'open-room',
  title: 'Reading a stranger’s chat',
  situation:
    'Each support chat is a room numbered 1, 2, 3 and so on, and the page lists only your own. The server checks the login when a connection opens and then joins it to whatever room it asks for, and one logged-in shopper changed 58 to 57 and read someone else’s chat.',
  question: 'How do you keep each chat private?',
  problem: {
    label: 'A logged-in shopper asks for room 57 and receives the chat of someone else',
    w: 24,
    h: 8,
    nodes: [nosy, api, db],
    hops: [
      { from: 'nosy', to: 'api', label: 'connect', note: 'The login is checked here, and it is a real one.' },
      { from: 'nosy', to: 'api', label: 'join room 57', note: 'The shopper’s own chat is 58. The number was edited in the browser.' },
      { from: 'api', to: 'db', label: 'read chat 57', kind: 'data', note: 'The server takes the number as it comes.' },
      { from: 'api', to: 'nosy', label: 'chat 57', kind: 'response', note: 'A stranger’s messages arrive, and new ones will keep coming.', set: { db: 'hot' }, tag: { db: 'chat leaked' } },
    ],
  },
  options: [
    {
      id: 'random-ids',
      text: 'Give rooms long random ids instead of 1, 2, 3',
      correct: false,
      why: 'Random ids stop people counting their way through the rooms, and are a useful extra. Ids still show up in links, logs and screenshots, and whoever has one gets in, because the server still never asks whose room it is.',
      flow: {
        label: 'Rooms get random ids, but an id that leaks still opens the chat',
        w: 24,
        h: 8,
        nodes: [nosy, api, db],
        hops: [
          { at: 'nosy', note: 'Guessing fails now, but a screenshot shows the id of someone’s room.', tag: { nosy: 'saw an id' } },
          { from: 'nosy', to: 'api', label: 'join that id', note: 'The shopper asks for the room in the screenshot.' },
          { from: 'api', to: 'db', label: 'read chat', kind: 'data', note: 'The server takes the id as it comes.' },
          { from: 'api', to: 'nosy', label: 'messages', kind: 'response', note: 'The chat is handed over as before.', set: { db: 'hot' }, tag: { db: 'chat leaked' } },
        ],
      },
    },
    {
      id: 'login-again',
      text: 'Check the login again each time a room is joined',
      correct: false,
      why: 'Checking the login again catches a session that has ended since the connection opened. This shopper’s session is perfectly valid: the check says who is asking, and nothing about what that person may see.',
      flow: {
        label: 'The login is checked again, passes, and the other chat is still handed over',
        w: 24,
        h: 8,
        nodes: [nosy, api, db],
        hops: [
          { from: 'nosy', to: 'api', label: 'join room 57', note: 'The same edited number arrives.' },
          { at: 'api', note: 'The server checks the session again, and it is valid.', tag: { api: 'logged in' } },
          { from: 'api', to: 'db', label: 'read chat 57', kind: 'data', note: 'Nothing asks whether chat 57 belongs to this person.' },
          { from: 'api', to: 'nosy', label: 'chat 57', kind: 'response', note: 'The stranger’s messages arrive.', set: { db: 'hot' }, tag: { db: 'chat leaked' } },
        ],
      },
    },
    {
      id: 'member-check',
      text: 'Check that the person belongs to the room they ask for',
      correct: true,
      why: 'Before joining, the server looks for a row saying this user is in this chat, using the user id from the session and never one sent by the page. Staff get in by their role. Every other way to read or write a chat, such as loading history or sending a message, needs the same check.',
      flow: {
        label: 'The server finds no membership for room 57 and refuses the request',
        w: 24,
        h: 8,
        nodes: [nosy, api, db],
        hops: [
          { from: 'nosy', to: 'api', label: 'join room 57', note: 'The same edited number arrives.' },
          { from: 'api', to: 'db', label: 'member of 57?', kind: 'data', note: 'One query asks for this user and this chat together.' },
          { from: 'db', to: 'api', label: 'no row', kind: 'response', note: 'There is no such pair.' },
          { from: 'api', to: 'nosy', label: 'not found', kind: 'error', note: 'The answer is the same as for a room that does not exist, so it gives nothing away.', set: { db: 'good' }, tag: { db: 'private' } },
        ],
      },
    },
  ],
  explainSimply:
    'A hotel key card gets you through the front door, but each room checks that the card is for that room. Without that, any guest could walk into any room.',
  costs:
    'Every join and message now needs a lookup, and the list of members has to be kept right. Removing someone must also take them out of rooms they have already joined.',
  lesson: { track: 'backend', slug: 'app-authorization' },
  bottleneck: 'db',
};
