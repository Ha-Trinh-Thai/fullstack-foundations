import type { Story } from '../types';
import { analyticsDashboard } from './analytics-dashboard';
import { bigTable } from './big-table';
import { breakIn } from './break-in';
import { chatApp } from './chat-app';
import { greenBuild } from './green-build';
import { hauntedComponent } from './haunted-component';
import { helpfulBot } from './helpful-bot';
import { microFrontend } from './micro-frontend';
import { orderMixUp } from './order-mix-up';
import { releaseDay } from './release-day';
import { saleDay } from './sale-day';
import { searchSystem } from './search-system';
import { slowPage } from './slow-page';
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
];
