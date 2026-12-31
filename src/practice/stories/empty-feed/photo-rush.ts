import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const reader: FlowNode = { id: 'reader', label: 'phone', x: 0.3, y: 4, w: 3, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'feed API', x: 9.5, y: 0.5, w: 4, h: 2, kind: 'server' };
const photos: FlowNode = { id: 'photos', label: 'photo files', x: 19, y: 4, w: 4.5, h: 2, kind: 'db' };
const cdn: FlowNode = { id: 'cdn', label: 'CDN', sub: 'near readers', x: 9.5, y: 7.5, w: 4, h: 2, kind: 'cache' };
const nodes = [reader, api, photos];

export const photoRush: Scenario = {
  id: 'photo-rush',
  title: 'Three on screen, fifty on the way',
  situation:
    'On phones, the first photos in the feed take about 10 seconds to appear, although the list of 20 posts arrives quickly. Those posts carry 50 photos of 200 KB each, the browser starts on all of them at once, and only 3 fit on the screen. A typical phone here receives about 1 MB a second, wherever the file comes from.',
  question: 'What do you change so that the first photos appear quickly?',
  problem: {
    label: 'The phone downloads 50 photos at once, so the three on screen share the line with the rest',
    w: 24,
    h: 10,
    nodes,
    hops: [
      { from: 'reader', to: 'api', label: 'open feed', note: 'A reader opens the community page.' },
      { from: 'api', to: 'reader', label: '20 posts', kind: 'response', note: 'The list is quick and names 50 photos.' },
      { from: 'reader', to: 'photos', label: 'get 50 photos', note: 'The browser asks for every one, seen or not.', tag: { reader: '10 MB due' } },
      { from: 'photos', to: 'reader', label: 'all at once', kind: 'data', note: 'They share a line that carries 1 MB a second.', set: { reader: 'hot' }, tag: { reader: '10 s wait' } },
    ],
  },
  options: [
    {
      id: 'lazy',
      text: 'Load each photo only as it gets near the screen',
      correct: true,
      why: 'Put `loading="lazy"` on the photos further down, and the browser fetches them as the reader scrolls towards them. Leave it off the first few, which are visible at once, and give every photo a `width` and `height` so the page does not jump. The browser starts some way ahead of the screen, so expect more than 3.',
      flow: {
        label: 'Only the photos on or near the screen are fetched, and the rest wait for scrolling',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'api', to: 'reader', label: '20 posts', kind: 'response', note: 'The same list arrives.' },
          { from: 'reader', to: 'photos', label: 'first few', note: 'Only photos on or near the screen are asked for.', tag: { reader: 'near ones' } },
          { from: 'photos', to: 'reader', label: 'on screen', kind: 'data', note: 'The three visible ones are 600 KB, about 0.6 s if they had the line alone.', set: { reader: 'good' }, tag: { reader: 'much sooner' } },
          { from: 'reader', to: 'photos', label: 'more on scroll', note: 'The others are fetched only if she gets close to them.' },
        ],
      },
    },
    {
      id: 'use-cdn',
      text: 'Serve all the photos from a CDN close to the readers',
      correct: false,
      why: 'A CDN shortens the distance to each file and takes load off your servers, so it is worth having. The limit here is the phone’s own line. The same 10 MB still needs about 10 seconds.',
      flow: {
        label: 'The CDN is nearer, but the phone still has 10 MB to receive',
        w: 24,
        h: 10,
        nodes: [...nodes, cdn],
        hops: [
          { from: 'cdn', to: 'photos', label: 'copy files', kind: 'data', note: 'The CDN now holds copies near the readers.' },
          { from: 'reader', to: 'cdn', label: 'get 50 photos', note: 'The browser still asks for all of them.' },
          { from: 'cdn', to: 'reader', label: '10 MB', kind: 'data', note: 'It starts sooner, then crawls down the same line.', set: { reader: 'hot' }, tag: { reader: 'about 10 s' } },
        ],
      },
    },
    {
      id: 'fewer-posts',
      text: 'Show 10 posts on each page instead of 20',
      correct: false,
      why: 'Smaller pages make the first response lighter, and here they would halve the photos. That is still 25 photos, 5 MB, for a screen that shows 3. Readers also have to fetch pages twice as often.',
      flow: {
        label: 'Half as many posts still means 25 photos downloaded together',
        w: 24,
        h: 10,
        nodes,
        hops: [
          { from: 'reader', to: 'api', label: 'open feed', note: 'She asks for 10 posts.' },
          { from: 'api', to: 'reader', label: '10 posts', kind: 'response', note: 'They carry about 25 photos.' },
          { from: 'reader', to: 'photos', label: 'get 25 photos', note: 'All of them still start together.', tag: { reader: '5 MB due' } },
          { from: 'photos', to: 'reader', label: 'all at once', kind: 'data', note: 'The visible ones still wait their share.', set: { reader: 'hot' }, tag: { reader: 'about 5 s' } },
        ],
      },
    },
  ],
  explainSimply:
    'Imagine a waiter bringing all the courses for the whole evening to the table before you can start. It is quicker to bring what you are about to eat, and fetch the next dish when you are nearly ready for it.',
  costs:
    'A reader who scrolls fast may see a blank space for a moment before a photo arrives. Someone must keep track of each photo’s size so the space can be reserved. The files are no smaller, so resizing them for phones is still worth doing.',
  lesson: { track: 'frontend', slug: 'lazy-loading' },
  bottleneck: 'reader',
};
