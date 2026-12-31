import type { Story } from '../types';
import { counterDown } from './short-link/counter-down';
import { fifthCache } from './short-link/fifth-cache';
import { guessedCodes } from './short-link/guessed-codes';
import { madeUpCodes } from './short-link/made-up-codes';
import { sameCode } from './short-link/same-code';
import { sameName } from './short-link/same-name';
import { scamLinks } from './short-link/scam-links';
import { secondOwner } from './short-link/second-owner';
import { slowClicks } from './short-link/slow-clicks';
import { stuckRedirect } from './short-link/stuck-redirect';
import { usedUp } from './short-link/used-up';
import { viralLink } from './short-link/viral-link';

export const shortLink: Story = {
  id: 'short-link',
  title: 'The Short Link',
  topic: 'URL shortener',
  summary: 'Your shop makes its own short links for adverts and gift lists. Twelve things go wrong with them, or are about to.',
  intro:
    'Your shop makes its own short links for adverts and gift lists. An Express API looks each code up in Redis or Postgres and sends the visitor on. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'system-design',
  scenarios: [
    sameCode,
    guessedCodes,
    slowClicks,
    stuckRedirect,
    scamLinks,
    viralLink,
    secondOwner,
    madeUpCodes,
    fifthCache,
    counterDown,
    sameName,
    usedUp,
  ],
};
