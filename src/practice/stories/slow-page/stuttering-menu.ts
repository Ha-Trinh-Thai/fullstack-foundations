import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'on a phone', x: 0.3, y: 6.5, w: 3.4, h: 2, kind: 'client' };
const browser: FlowNode = { id: 'browser', label: 'browser', sub: 'builds each frame', x: 9.5, y: 3, w: 4.4, h: 2, kind: 'client' };
const screen: FlowNode = { id: 'screen', label: 'screen', sub: 'category menu', x: 19, y: 3, w: 4.4, h: 2, kind: 'client' };

export const stutteringMenu: Scenario = {
  id: 'stuttering-menu',
  title: 'The side menu slides in jerks',
  situation:
    'On cheaper phones the category menu stutters as it slides in from the side. Its CSS is `transition: left 300ms`, and a DevTools recording shows the browser working out the layout again on every frame, about 40 ms each time. Smooth motion at 60 frames a second leaves about 16 ms per frame.',
  question: 'How do you make the menu slide smoothly?',
  problem: {
    label: 'Each frame of the sliding menu needs a new layout, so only a few frames reach the screen',
    w: 24,
    h: 9,
    nodes: [shopper, browser, screen],
    hops: [
      { from: 'shop', to: 'browser', label: 'open menu', note: 'The shopper taps the menu button.' },
      { at: 'browser', note: 'Changing `left` changes where things are, so the browser redoes layout and paint for the next frame.', set: { browser: 'hot' }, tag: { browser: 'layout 40 ms' } },
      { from: 'browser', to: 'screen', label: 'a frame, late', kind: 'data', note: 'The frame misses its slot of 16 ms, and the next one repeats the same work.' },
      { from: 'screen', to: 'shop', label: 'jerky slide', kind: 'error', note: 'In 300 ms only about 7 frames appear instead of 18.', tag: { screen: '7 frames', shop: 'sees jerks' } },
    ],
  },
  options: [
    {
      id: 'use-transform',
      text: 'Move it with `transform` instead',
      correct: true,
      why: 'Start the closed menu at `translateX(-100%)`, open it with `translateX(0)`, and put the transition on `transform`. The browser can usually slide the already drawn menu on the compositor, without new layout or paint for each frame. This smooths the slide only: a slow script running at the same moment can still delay the tap.',
      flow: {
        label: 'The browser draws the menu once and then only moves that drawing, so every frame is on time',
        w: 24,
        h: 9,
        nodes: [shopper, { ...browser, tone: 'hot' }, screen],
        hops: [
          { from: 'shop', to: 'browser', label: 'open menu', note: 'The shopper taps the same button.' },
          { at: 'browser', note: 'The menu is drawn as a picture of its own, just off the screen.', tag: { browser: 'drawn once' } },
          { from: 'browser', to: 'screen', label: 'move the picture', kind: 'data', note: 'Each frame only shifts that picture, which fits easily in the time available.', set: { browser: 'good' }, tag: { browser: 'on time', screen: '18 frames' } },
          { from: 'screen', to: 'shop', label: 'smooth slide', kind: 'response', note: 'The menu glides in.', tag: { shop: 'sees smooth' } },
        ],
      },
    },
    {
      id: 'will-change',
      text: 'Tell the browser with `will-change: left`',
      correct: false,
      why: '`will-change` asks the browser to get ready early, and can help an animation that would already be cheap to run. It does not change what `left` does. Every new position still needs a new layout.',
      flow: {
        label: 'The browser is warned in advance, but each new left position still needs layout',
        w: 24,
        h: 9,
        nodes: [shopper, { ...browser, tone: 'hot' }, screen],
        hops: [
          { at: 'browser', note: 'The browser may set the menu aside in a layer of its own before the tap.', tag: { browser: 'warned' } },
          { from: 'shop', to: 'browser', label: 'open menu', note: 'The shopper taps the button.' },
          { at: 'browser', note: 'Each frame changes `left`, so layout runs again every time.', tag: { browser: 'layout each frame' } },
          { from: 'screen', to: 'shop', label: 'jerky slide', kind: 'error', note: 'The motion still arrives in jumps.', tag: { shop: 'sees jerks' } },
        ],
      },
    },
    {
      id: 'animate-width',
      text: 'Grow its `width` from zero instead',
      correct: false,
      why: 'A growing width can suit a panel that should push the content beside it aside. It is still a change of size, so layout runs on every frame. The text inside the menu may also re-wrap as it grows, which is more work and looks restless.',
      flow: {
        label: 'Animating the width makes the browser lay out the menu and its text again on every frame',
        w: 24,
        h: 9,
        nodes: [shopper, { ...browser, tone: 'hot' }, screen],
        hops: [
          { from: 'shop', to: 'browser', label: 'open menu', note: 'The shopper taps the button.' },
          { at: 'browser', note: 'A new width means new layout for the menu and everything in it.', tag: { browser: 'layout each frame' } },
          { from: 'browser', to: 'screen', label: 'late frames', kind: 'data', note: 'The frames are still too slow to keep up.', tag: { screen: 'text re-wraps' } },
          { from: 'screen', to: 'shop', label: 'jerky opening', kind: 'error', note: 'The stutter is still there.', tag: { shop: 'sees jerks' } },
        ],
      },
    },
  ],
  explainSimply:
    'To move a poster along a wall, you could repaint it a little further over each time. That is slow work. Sliding the finished poster along is quick, because nothing has to be made again.',
  costs:
    'A transform moves only the picture, so content around it does not make room. A menu parked off screen can still be reached with Tab: set `visibility: hidden` while it is closed, and turn the motion off for people who ask for reduced motion.',
  lesson: { track: 'frontend', slug: 'css-transitions' },
  bottleneck: 'browser',
};
