import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const phone: FlowNode = { id: 'phone', label: 'phone', x: 0.3, y: 3.5, w: 3.6, h: 2, kind: 'client' };
const api: FlowNode = { id: 'api', label: 'API', x: 9.5, y: 0.6, w: 4.5, h: 2, kind: 'server' };
const store: FlowNode = { id: 'store', label: 'file store', x: 19, y: 3.5, w: 4.2, h: 2, kind: 'db' };

export const heavyThumbnails: Scenario = {
  id: 'heavy-thumbnails',
  title: 'Forty small pictures, 240 megabytes',
  situation:
    'The review gallery shows 40 photos, each in a box 200 CSS pixels wide, on screens with up to 2 device pixels per CSS pixel. It takes minutes on a phone, because every `<img>` points at the full-size photo, about 6 MB each, 240 MB in all. Eight photos show on the first screen, and most people scroll to the end.',
  question: 'How do you make the gallery light while the pictures stay sharp?',
  problem: {
    label: 'The gallery downloads forty full-size photos to show them in small boxes',
    w: 24,
    h: 8,
    nodes: [phone, api, store],
    hops: [
      { from: 'phone', to: 'api', label: 'GET /reviews', note: 'The page asks for the 40 reviews.' },
      { from: 'api', to: 'phone', label: '40 addresses', kind: 'response', note: 'Each address is a full-size photo.' },
      { from: 'phone', to: 'store', label: 'GET 40 photos', note: 'The browser asks for every one of them.' },
      { from: 'store', to: 'phone', label: '240 MB', kind: 'data', note: 'Each large picture is then squeezed into a small box.', set: { phone: 'hot' }, tag: { phone: '40 × 6 MB' } },
    ],
  },
  options: [
    {
      id: 'css-small',
      text: 'Set each picture’s width and height to 200px in the CSS',
      correct: false,
      why: 'Fixed sizes stop the page from jumping and keep the grid tidy. CSS changes how big a picture is drawn, not which file is fetched. The phone still downloads all 240 MB.',
      flow: {
        label: 'The pictures are drawn small, but the same large files are downloaded',
        w: 24,
        h: 8,
        nodes: [{ ...phone, tone: 'hot' }, api, store],
        hops: [
          { at: 'phone', note: 'The CSS now fixes the size, though the boxes were 200px wide already.', tag: { phone: '200px boxes' } },
          { from: 'phone', to: 'store', label: 'GET 40 photos', note: 'The addresses have not changed.' },
          { from: 'store', to: 'phone', label: '240 MB', kind: 'data', note: 'The download is exactly as large as before.' },
        ],
      },
    },
    {
      id: 'lazy-load',
      text: 'Load each picture only when it is about to be scrolled to',
      correct: false,
      why: 'Lazy loading is worth adding, and the first screen would ask for 8 photos in place of 40. Those 8 are still 48 MB, and someone who scrolls to the end still downloads 240 MB. The files stay too big.',
      flow: {
        label: 'Fewer photos load at first, but each one is still 6 MB',
        w: 24,
        h: 8,
        nodes: [{ ...phone, tone: 'hot' }, api, store],
        hops: [
          { from: 'phone', to: 'store', label: 'GET 8 photos', note: 'Only the first screen is fetched.' },
          { from: 'store', to: 'phone', label: '48 MB', kind: 'data', note: 'That is still far too much for a first screen.', tag: { phone: '8 × 6 MB' } },
          { from: 'phone', to: 'store', label: 'scroll: GET 32', note: 'Scrolling down asks for the rest.' },
          { from: 'store', to: 'phone', label: '192 MB', kind: 'data', note: 'The total comes to 240 MB again.' },
        ],
      },
    },
    {
      id: 'srcset',
      text: 'Offer several sizes of each and let the browser choose',
      correct: true,
      why: 'Have the workers make copies 200, 400 and 800 pixels wide, if they do not already, list them in `srcset`, and say `sizes="200px"`. A screen with 2 device pixels per CSS pixel will likely take the 400 one, about 40 KB, so 40 photos come to about 1.6 MB. A 1x screen can take the smaller copy.',
      flow: {
        label: 'The page lists small copies and the browser fetches the one that suits the screen',
        w: 24,
        h: 8,
        nodes: [{ ...phone, tone: 'hot' }, api, store],
        hops: [
          { from: 'phone', to: 'api', label: 'GET /reviews', note: 'The page asks for the reviews as before.' },
          { from: 'api', to: 'phone', label: '3 sizes each', kind: 'response', note: 'Each picture comes with a list of copies and their widths.' },
          { from: 'phone', to: 'store', label: 'GET 400 wide', note: 'The box is 200px on a 2x screen, so it wants about 400 pixels.' },
          { from: 'store', to: 'phone', label: '1.6 MB', kind: 'data', note: '40 photos of about 40 KB each arrive quickly and look sharp.', set: { phone: 'good' }, tag: { phone: '40 × 40 KB' } },
        ],
      },
    },
  ],
  explainSimply:
    'You do not post someone a wall poster when the frame on their desk is postcard-sized. Keep a few print sizes ready, say how big the frame is, and let them take the one that fits.',
  costs:
    'Every photo needs these copies, including old ones, and they take some extra storage and worker time. Until a new photo’s copies are ready, the page needs a placeholder. The `sizes` value must be kept in step with the layout.',
  lesson: { track: 'frontend', slug: 'responsive-design' },
  bottleneck: 'phone',
};
