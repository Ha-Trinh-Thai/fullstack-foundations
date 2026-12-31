import type { Story } from '../types';
import { cafeWifi } from './break-in/cafe-wifi';
import { foreignForm } from './break-in/foreign-form';
import { helpfulFetch } from './break-in/helpful-fetch';
import { leakedPasswords } from './break-in/leaked-passwords';
import { openDatabase } from './break-in/open-database';
import { otherOrders } from './break-in/other-orders';
import { passwordGuessing } from './break-in/password-guessing';
import { poisonedPackage } from './break-in/poisoned-package';
import { reviewScript } from './break-in/review-script';
import { searchBox } from './break-in/search-box';
import { selfMadeAdmin } from './break-in/self-made-admin';
import { stolenSession } from './break-in/stolen-session';

export const breakIn: Story = {
  id: 'break-in',
  title: 'Break-in',
  topic: 'Security',
  summary: 'People are poking at your shop. Twelve weak spots show up, and you decide how to close each one.',
  intro:
    'You look after a small online shop: a web app, an Express API and a Postgres database. This week someone has been testing its doors, and you find the weak spots one at a time. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'rust',
  scenarios: [
    searchBox,
    reviewScript,
    otherOrders,
    leakedPasswords,
    stolenSession,
    passwordGuessing,
    foreignForm,
    selfMadeAdmin,
    helpfulFetch,
    poisonedPackage,
    openDatabase,
    cafeWifi,
  ],
};
