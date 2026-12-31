import type { Story } from '../types';
import { buriedMatch } from './search-system/buried-match';
import { everyLetter } from './search-system/every-letter';
import { lostPlural } from './search-system/lost-plural';
import { oldPriceReturns } from './search-system/old-price-returns';
import { oneLetterOff } from './search-system/one-letter-off';
import { emptyHour } from './search-system/empty-hour';
import { emptySize } from './search-system/empty-size';
import { otherWords } from './search-system/other-words';
import { sameHundred } from './search-system/same-hundred';
import { slowSuggestions } from './search-system/slow-suggestions';
import { twoWords } from './search-system/two-words';
import { wordInTheMiddle } from './search-system/word-in-the-middle';

export const searchSystem: Story = {
  id: 'search-system',
  title: 'Nothing Found',
  topic: 'Search',
  summary: 'Shoppers type what they want, and your shop’s search does not give it to them. Twelve problems, one at a time.',
  intro:
    'You look after the search of an online shop with a million products: a search box, an Express API and a Postgres database. Along the way the shop adds a search engine next to the database. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'go',
  scenarios: [
    wordInTheMiddle,
    lostPlural,
    buriedMatch,
    oneLetterOff,
    everyLetter,
    oldPriceReturns,
    slowSuggestions,
    otherWords,
    emptySize,
    emptyHour,
    sameHundred,
    twoWords,
  ],
};
