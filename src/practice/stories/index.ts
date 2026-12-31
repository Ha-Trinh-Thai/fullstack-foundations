import type { Story } from '../types';
import { breakIn } from './break-in';
import { greenBuild } from './green-build';
import { hauntedComponent } from './haunted-component';
import { helpfulBot } from './helpful-bot';
import { orderMixUp } from './order-mix-up';
import { releaseDay } from './release-day';
import { saleDay } from './sale-day';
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
];
