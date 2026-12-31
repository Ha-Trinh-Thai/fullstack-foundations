import type { Story } from '../types';
import { copiedTotal } from './haunted-component/copied-total';
import { endlessFetch } from './haunted-component/endless-fetch';
import { jumpingInput } from './haunted-component/jumping-input';
import { oldTimer } from './haunted-component/old-timer';
import { slowKeys } from './haunted-component/slow-keys';
import { unchangedCart } from './haunted-component/unchanged-cart';
import { doubleUpdates } from './haunted-component/double-updates';
import { missingHook } from './haunted-component/missing-hook';
import { halfDialog } from './haunted-component/half-dialog';
import { forgetfulField } from './haunted-component/forgetful-field';
import { everyoneRenders } from './haunted-component/everyone-renders';
import { noFocus } from './haunted-component/no-focus';

export const hauntedComponent: Story = {
  id: 'haunted-component',
  title: 'The Haunted Component',
  topic: 'React',
  summary: 'Your shop’s screens start doing strange things. Find out why, twelve times over.',
  intro:
    'You look after a small online shop: a web app written in React, an Express API and a Postgres database. Lately the screens behave as if something haunts them. There is always an ordinary reason: look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'frameworks',
  scenarios: [
    oldTimer,
    endlessFetch,
    jumpingInput,
    slowKeys,
    unchangedCart,
    copiedTotal,
    doubleUpdates,
    missingHook,
    halfDialog,
    forgetfulField,
    everyoneRenders,
    noFocus,
  ],
};
