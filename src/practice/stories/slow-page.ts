import type { Story } from '../types';
import { blockedApi } from './slow-page/blocked-api';
import { hugeScript } from './slow-page/huge-script';
import { jumpingPage } from './slow-page/jumping-page';
import { lostBasket } from './slow-page/lost-basket';
import { mouseOnlyMenu } from './slow-page/mouse-only-menu';
import { sidewaysPhone } from './slow-page/sideways-phone';
import { silentError } from './slow-page/silent-error';
import { slowTyping } from './slow-page/slow-typing';
import { staleResults } from './slow-page/stale-results';
import { stutteringMenu } from './slow-page/stuttering-menu';
import { threeInBasket } from './slow-page/three-in-basket';
import { waitingForChat } from './slow-page/waiting-for-chat';

export const slowPage: Story = {
  id: 'slow-page',
  title: 'The Slow Page',
  topic: 'Frontend',
  summary: 'Shoppers say your pages are slow, jumpy or stuck. Twelve complaints, and you decide what to change.',
  intro:
    'You look after the web app of a small online shop, which talks to an Express API with a Postgres database. Complaints are coming in about what shoppers see and feel in the browser. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'frontend',
  scenarios: [
    hugeScript, jumpingPage, slowTyping, staleResults, blockedApi, mouseOnlyMenu,
    waitingForChat, stutteringMenu, silentError, lostBasket, sidewaysPhone, threeInBasket,
  ],
};
