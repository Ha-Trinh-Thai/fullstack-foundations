import type { Story } from '../types';
import { guessedCodes } from './short-link/guessed-codes';
import { sameCode } from './short-link/same-code';
import { scamLinks } from './short-link/scam-links';
import { slowClicks } from './short-link/slow-clicks';
import { stuckRedirect } from './short-link/stuck-redirect';
import { viralLink } from './short-link/viral-link';

export const shortLink: Story = {
  id: 'short-link',
  title: 'The Short Link',
  topic: 'URL shortener',
  summary: 'Your shop makes its own short links for adverts and gift lists. Six things go wrong with them.',
  intro:
    'Your shop makes its own short links for adverts and gift lists. An Express API looks each code up in Redis or Postgres and sends the visitor on. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'system-design',
  scenarios: [sameCode, guessedCodes, slowClicks, stuckRedirect, scamLinks, viralLink],
};
