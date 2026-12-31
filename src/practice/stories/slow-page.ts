import type { Story } from '../types';
import { blockedApi } from './slow-page/blocked-api';
import { hugeScript } from './slow-page/huge-script';
import { jumpingPage } from './slow-page/jumping-page';
import { mouseOnlyMenu } from './slow-page/mouse-only-menu';
import { slowTyping } from './slow-page/slow-typing';
import { staleResults } from './slow-page/stale-results';

export const slowPage: Story = {
  id: 'slow-page',
  title: 'The Slow Page',
  topic: 'Frontend',
  summary: 'Shoppers say your pages are slow, jumpy or stuck. Six complaints, and you decide what to change.',
  intro:
    'You look after the web app of a small online shop, which talks to an Express API with a Postgres database. Complaints are coming in about what shoppers see and feel in the browser. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'frontend',
  scenarios: [hugeScript, jumpingPage, slowTyping, staleResults, blockedApi, mouseOnlyMenu],
};
