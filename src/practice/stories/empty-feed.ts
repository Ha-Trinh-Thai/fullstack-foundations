import type { Story } from '../types';
import { deletedPost } from './empty-feed/deleted-post';
import { famousAuthor } from './empty-feed/famous-author';
import { lostStore } from './empty-feed/lost-store';
import { missingOwnPost } from './empty-feed/missing-own-post';
import { oldName } from './empty-feed/old-name';
import { photoRush } from './empty-feed/photo-rush';
import { repeatedPosts } from './empty-feed/repeated-posts';
import { slowFeed } from './empty-feed/slow-feed';
import { slowSuggested } from './empty-feed/slow-suggested';
import { stuckLikes } from './empty-feed/stuck-likes';
import { threeHundredLists } from './empty-feed/three-hundred-lists';
import { twiceInFeed } from './empty-feed/twice-in-feed';

export const emptyFeed: Story = {
  id: 'empty-feed',
  title: 'The Empty Feed',
  topic: 'News feed',
  summary: 'Your shop’s community page shows posts from the people you follow, until it starts to let them down. Twelve problems, one at a time.',
  intro:
    'You look after the community page of an online shop: people follow each other and read a feed of new posts. It runs on a web app, an Express API and Postgres, and as it grows it gets more moving parts. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'go',
  scenarios: [
    slowFeed,
    famousAuthor,
    repeatedPosts,
    deletedPost,
    missingOwnPost,
    stuckLikes,
    threeHundredLists,
    lostStore,
    oldName,
    photoRush,
    twiceInFeed,
    slowSuggested,
  ],
};
