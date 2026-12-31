import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'on a phone', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const screen: FlowNode = { id: 'screen', label: 'screen', sub: 'product page', x: 9.5, y: 3, w: 4.4, h: 2, kind: 'client' };
const net: FlowNode = { id: 'net', label: 'network', sub: 'mobile', x: 19, y: 3, w: 4.4, h: 2 };

export const jumpingPage: Scenario = {
  id: 'jumping-page',
  title: 'The Buy button runs away',
  situation:
    'On the product page, text and the Buy button appear first. Two photos above the button arrive a second or two later, and until then the page gives them no room at all. Shoppers say they tap Buy and hit “Wishlist” instead, and the page’s layout shift score (CLS) is 0.31, which is poor.',
  question: 'What do you change so the button stays where the shopper sees it?',
  problem: {
    label: 'Photos arrive late on the product page and push the Buy button down just as a shopper taps it',
    w: 24,
    h: 8,
    nodes: [shopper, screen, net],
    hops: [
      { from: 'net', to: 'screen', label: 'text and buttons', kind: 'data', note: 'The words and buttons arrive first and are drawn at once.' },
      { from: 'screen', to: 'shop', label: 'Buy is here', kind: 'response', note: 'The shopper sees the button and moves a thumb towards it.', tag: { shop: 'about to tap' } },
      { from: 'net', to: 'screen', label: 'two photos', kind: 'data', note: 'The photos arrive and take up room above the button.', set: { screen: 'hot' }, tag: { screen: 'Buy moved' } },
      { from: 'shop', to: 'screen', label: 'tap', note: 'The tap lands where Buy was. Wishlist has slid into that spot.' },
      { from: 'screen', to: 'shop', label: 'added to wishlist', kind: 'error', note: 'The shopper did the right thing and got the wrong result.', tag: { shop: 'wrong button' } },
    ],
  },
  options: [
    {
      id: 'compress',
      text: 'Compress the photos so they arrive sooner',
      correct: false,
      why: 'Smaller files are worth doing: photos show sooner and use less of the shopper’s data. But they still arrive after the text on a mobile network, and the page still has no room kept for them. The same jump happens, only earlier.',
      flow: {
        label: 'Smaller photos arrive sooner but still push the Buy button down when they land',
        w: 24,
        h: 8,
        nodes: [shopper, { ...screen, tone: 'hot' }, net],
        hops: [
          { from: 'net', to: 'screen', label: 'text and buttons', kind: 'data', note: 'The words and buttons are drawn first, as before.' },
          { from: 'net', to: 'screen', label: 'small photos', kind: 'data', note: 'The smaller photos arrive sooner, then push everything below them down.', tag: { screen: 'Buy moved' } },
          { from: 'shop', to: 'screen', label: 'tap', note: 'A shopper who was quick enough to aim before the jump still misses.' },
          { from: 'screen', to: 'shop', label: 'added to wishlist', kind: 'error', note: 'The shorter wait makes it rarer, but the page moves just as far.', tag: { shop: 'wrong button' } },
        ],
      },
    },
    {
      id: 'load-later',
      text: 'Load the photos later, with lazy loading',
      correct: false,
      why: 'Lazy loading helps with photos far down the page, because they no longer compete with what is on screen. These two are at the top, where you should not use it: the main photo would show later. It also keeps no room for them, so the button still jumps.',
      flow: {
        label: 'Lazy loading delays the top photos, which still push the Buy button down when they arrive',
        w: 24,
        h: 8,
        nodes: [shopper, { ...screen, tone: 'hot' }, net],
        hops: [
          { from: 'net', to: 'screen', label: 'text and buttons', kind: 'data', note: 'The words and buttons are drawn with the photos still missing above them.' },
          { from: 'screen', to: 'net', label: 'now ask for photos', note: 'The browser holds lazy photos back until it knows they are near the screen.', tag: { screen: 'photos waiting' } },
          { from: 'net', to: 'screen', label: 'two photos', kind: 'data', note: 'They arrive even later, and push the button down as before.', tag: { screen: 'Buy moved' } },
          { from: 'screen', to: 'shop', label: 'page jumps', kind: 'error', note: 'By now the shopper is even more likely to be tapping.', tag: { shop: 'wrong button' } },
        ],
      },
    },
    {
      id: 'reserve-space',
      text: 'Reserve each photo’s space with its width and height',
      correct: true,
      why: 'With width and height on each `img`, and `width: 100%` and `height: auto` in CSS, the browser knows the shape before the file arrives and keeps that room empty. An 800 by 450 photo in a 400 px column gets 225 px from the start. The photos arrive no faster, but nothing moves when they do.',
      flow: {
        label: 'The page keeps empty boxes for the photos, so the Buy button never moves when they arrive',
        w: 24,
        h: 8,
        nodes: [shopper, { ...screen, tone: 'hot' }, net],
        hops: [
          { from: 'net', to: 'screen', label: 'text and sizes', kind: 'data', note: 'Each photo tag says its width and height, so the browser leaves a box of the right shape.', tag: { screen: 'space kept' } },
          { from: 'screen', to: 'shop', label: 'Buy is here', kind: 'response', note: 'The button is already in its final place.', tag: { shop: 'about to tap' } },
          { from: 'net', to: 'screen', label: 'two photos', kind: 'data', note: 'The photos fill their boxes. Nothing below them moves.', set: { screen: 'good' }, tag: { screen: 'Buy stays' } },
          { from: 'shop', to: 'screen', label: 'tap', note: 'The thumb lands on Buy.' },
          { from: 'screen', to: 'shop', label: 'added to cart', kind: 'response', note: 'The shopper gets what they asked for.', tag: { shop: 'got Buy' } },
        ],
      },
    },
  ],
  explainSimply:
    'People are sitting down to dinner and a late guest squeezes in, so everyone shuffles along and you grab your neighbour’s fork. Put out an empty chair for the late guest beforehand. When they arrive, nobody moves.',
  costs:
    'You must know each photo’s size in advance, for example by saving it with the product when the photo is uploaded. Anything else that arrives late, such as a banner, needs its own reserved space.',
  lesson: { track: 'frontend', slug: 'core-web-vitals' },
  bottleneck: 'screen',
};
