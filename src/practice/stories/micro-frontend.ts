import type { Story } from '../types';
import { blankPage } from './micro-frontend/blank-page';
import { halfRebrand } from './micro-frontend/half-rebrand';
import { leakingCard } from './micro-frontend/leaking-card';
import { oldEntry } from './micro-frontend/old-entry';
import { staleBadge } from './micro-frontend/stale-badge';
import { stuckFix } from './micro-frontend/stuck-fix';

export const microFrontend: Story = {
  id: 'micro-frontend',
  title: 'One Page, Four Teams',
  topic: 'Micro-frontends',
  summary: 'Four teams build one storefront, and their parts get in each other’s way.',
  intro:
    'Your shop’s storefront is a React web app with an Express API and Postgres behind it, and four teams build it: shell and header, search, product, and cart. The shell is the thin outer page that holds the header and puts the other teams’ parts on screen. This style, one page made of parts that separate teams own, is called micro-frontends. All figures here are invented for the story.',
  color: 'rust',
  scenarios: [stuckFix, oldEntry, blankPage, staleBadge, leakingCard, halfRebrand],
};
