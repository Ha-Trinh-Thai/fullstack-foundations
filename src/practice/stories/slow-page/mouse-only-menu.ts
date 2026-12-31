import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const shopper: FlowNode = { id: 'shop', label: 'shopper', sub: 'keyboard only', x: 0.3, y: 3, w: 3.4, h: 2, kind: 'client' };
const focus: FlowNode = { id: 'focus', label: 'keyboard focus', sub: 'where keys go', x: 9, y: 3, w: 4.4, h: 2, kind: 'client' };
const menu: FlowNode = { id: 'menu', label: 'account menu', sub: 'on screen', x: 19, y: 3, w: 4.4, h: 2 };

export const mouseOnlyMenu: Scenario = {
  id: 'mouse-only-menu',
  title: 'The menu only works with a mouse',
  situation:
    'A shopper who cannot use a mouse writes that they are unable to reach their orders or sign out. The account menu and its items are `div` elements with click handlers. Pressing Tab goes from the search box straight to the products.',
  question: 'How do you make the menu work from the keyboard?',
  problem: {
    label: 'Tab skips the account menu made of div elements, so a keyboard user can never open it',
    w: 24,
    h: 8,
    nodes: [shopper, focus, menu],
    hops: [
      { from: 'shop', to: 'focus', label: 'Tab', note: 'The shopper moves through the page one control at a time.' },
      { at: 'focus', note: 'A `div` is not a control, so Tab does not stop on it.', set: { focus: 'hot' }, tag: { focus: 'skips the menu' } },
      { from: 'shop', to: 'focus', label: 'Enter', note: 'Pressing Enter goes to whatever has focus, which is not the menu.' },
      { from: 'focus', to: 'menu', label: 'never arrives', kind: 'error', note: 'The click handler waits for a click that this shopper cannot make.', set: { menu: 'down' }, tag: { menu: 'stays closed', shop: 'stuck' } },
    ],
  },
  options: [
    {
      id: 'aria-role',
      text: 'Add `role="button"` to each `div`',
      correct: false,
      why: 'A role tells screen readers what something is meant to be, which matters for custom controls. It changes what is announced, not how keys work. The `div` still gets no Tab stop and ignores Enter and Space.',
      flow: {
        label: 'The divs are announced as buttons but still cannot be reached or pressed with the keyboard',
        w: 24,
        h: 8,
        nodes: [shopper, { ...focus, tone: 'hot' }, menu],
        hops: [
          { at: 'menu', note: 'A screen reader reading the page may now call the menu a button.', tag: { menu: 'says "button"' } },
          { from: 'shop', to: 'focus', label: 'Tab', note: 'Tab still passes it by.', tag: { focus: 'skips the menu' } },
          { from: 'focus', to: 'menu', label: 'never arrives', kind: 'error', note: 'The page now promises a button that does not behave like one.', tag: { shop: 'stuck' } },
        ],
      },
    },
    {
      id: 'real-buttons',
      text: 'Use real buttons and links, and manage focus',
      correct: true,
      why: 'A real button gets a Tab stop and responds to Enter and Space with no extra code; use links for items that go to another page. When the menu opens, move focus to its first item, and when Esc closes it, send focus back to the menu button. Keep a visible focus ring throughout.',
      flow: {
        label: 'A real button takes focus, opens the menu with Enter, and gets focus back when Esc closes it',
        w: 24,
        h: 8,
        nodes: [shopper, { ...focus, tone: 'hot' }, menu],
        hops: [
          { from: 'shop', to: 'focus', label: 'Tab', note: 'The menu button is now a stop on the way through the page.', tag: { focus: 'on menu button' } },
          { from: 'focus', to: 'menu', label: 'Enter', note: 'Enter presses the button and the menu opens.', tag: { menu: 'open' } },
          { from: 'menu', to: 'focus', label: 'first item', kind: 'response', note: 'The code moves focus into the menu, so the shopper is where the choices are.', tag: { focus: 'on Orders' } },
          { from: 'shop', to: 'focus', label: 'Esc', note: 'Esc backs out of the menu.' },
          { from: 'focus', to: 'menu', label: 'close', note: 'The menu closes and focus returns to its button, so the shopper keeps their place.', set: { focus: 'good' }, tag: { menu: 'closed', focus: 'on menu button' } },
        ],
      },
    },
    {
      id: 'positive-tabindex',
      text: 'Give the menu and each of its items a positive `tabindex`',
      correct: false,
      why: 'A `tabindex` does let Tab reach a `div`, and the value 0 is sometimes needed for a custom control. A positive value jumps the menu ahead of the rest of the page. The `div` also still ignores Enter and Space, so reaching it achieves nothing.',
      flow: {
        label: 'Tab now stops on the account menu before everything else, and pressing Enter on it does nothing',
        w: 24,
        h: 8,
        nodes: [shopper, { ...focus, tone: 'hot' }, menu],
        hops: [
          { from: 'shop', to: 'focus', label: 'Tab', note: 'The first press now jumps to the menu, past the logo and search box.', tag: { focus: 'jumps the queue' } },
          { from: 'shop', to: 'focus', label: 'Enter', note: 'The shopper tries to open the menu that now has focus.' },
          { from: 'focus', to: 'menu', label: 'nothing happens', kind: 'error', note: 'A `div` does not turn Enter into a click.', set: { menu: 'down' }, tag: { menu: 'stays closed', shop: 'stuck' } },
        ],
      },
    },
  ],
  explainSimply:
    'Imagine a door that opens only when you wave at a sensor high on the wall. Anyone who cannot reach it is stuck, and a sign saying “door” does not help. Fit a door with a handle too, and everyone can use it.',
  costs:
    'You have to restyle the buttons to match your design and write the code that moves focus and handles Esc. Hide the closed menu fully, so Tab cannot land on invisible items, and set `aria-expanded` on its button so screen readers know whether it is open.',
  lesson: { track: 'frontend', slug: 'keyboard-focus' },
  bottleneck: 'focus',
};
