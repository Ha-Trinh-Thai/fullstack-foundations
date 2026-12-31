import type { Story } from '../types';
import { allAtOnce } from './chat-app/all-at-once';
import { alwaysAsking } from './chat-app/always-asking';
import { gapAfterWifi } from './chat-app/gap-after-wifi';
import { sentButNot } from './chat-app/sent-but-not';
import { swappedReplies } from './chat-app/swapped-replies';
import { twoServers } from './chat-app/two-servers';

export const chatApp: Story = {
  id: 'chat-app',
  title: 'The Quiet Chat',
  topic: 'Real-time',
  summary: 'Shoppers and support staff talk in a chat window on your shop, and things keep getting lost or muddled.',
  intro:
    'Your shop now has a chat window where shoppers talk to support staff. It is a web app, an Express API and Postgres, where every message is saved. As it grows, six things go wrong, and you decide what to do about each. All figures are invented.',
  color: 'generic-cs',
  scenarios: [alwaysAsking, twoServers, swappedReplies, gapAfterWifi, sentButNot, allAtOnce],
};
