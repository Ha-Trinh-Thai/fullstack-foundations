import type { Story } from '../types';
import { copiedTotal } from './haunted-component/copied-total';
import { endlessFetch } from './haunted-component/endless-fetch';
import { jumpingInput } from './haunted-component/jumping-input';
import { oldTimer } from './haunted-component/old-timer';
import { slowKeys } from './haunted-component/slow-keys';
import { unchangedCart } from './haunted-component/unchanged-cart';

export const hauntedComponent: Story = {
  id: 'haunted-component',
  title: 'The Haunted Component',
  topic: 'React',
  summary: 'Your shop’s screens start doing strange things. Find out why, six times over.',
  intro:
    'You look after a small online shop: a web app written in React, an Express API and a Postgres database. Lately the screens behave as if something haunts them. There is always an ordinary reason: look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'frameworks',
  scenarios: [oldTimer, endlessFetch, jumpingInput, slowKeys, unchangedCart, copiedTotal],
};
