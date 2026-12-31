import type { Story } from '../types';
import { breakIn } from './break-in';
import { helpfulBot } from './helpful-bot';
import { orderMixUp } from './order-mix-up';
import { releaseDay } from './release-day';
import { saleDay } from './sale-day';
import { slowPage } from './slow-page';

/** Every practice story, in the order the site lists them. */
export const stories: Story[] = [saleDay, releaseDay, orderMixUp, breakIn, slowPage, helpfulBot];
