import type { Story } from '../types';
import { analyticsDashboard } from './analytics-dashboard';
import { bigTable } from './big-table';
import { breakIn } from './break-in';
import { chatApp } from './chat-app';
import { emptyFeed } from './empty-feed';
import { greenBuild } from './green-build';
import { hauntedComponent } from './haunted-component';
import { helpfulBot } from './helpful-bot';
import { lostUpload } from './lost-upload';
import { microFrontend } from './micro-frontend';
import { orderMixUp } from './order-mix-up';
import { releaseDay } from './release-day';
import { saleDay } from './sale-day';
import { searchSystem } from './search-system';
import { shortLink } from './short-link';
import { slowAnswer } from './slow-answer';
import { slowPage } from './slow-page';
import { tangledTables } from './tangled-tables';
import { trickyScript } from './tricky-script';
import { typeThatLied } from './type-that-lied';

/** Every practice story, in the order the site lists them. */
export const stories: Story[] = [
  saleDay,
  releaseDay,
  orderMixUp,
  breakIn,
  slowPage,
  hauntedComponent,
  typeThatLied,
  greenBuild,
  helpfulBot,
  analyticsDashboard,
  searchSystem,
  chatApp,
  bigTable,
  microFrontend,
  shortLink,
  emptyFeed,
  lostUpload,
  trickyScript,
  slowAnswer,
  tangledTables,
];
