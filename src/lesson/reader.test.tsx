import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useLayoutEffect } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { resetProgressCache } from './progress';
import { ReaderContext } from './StepContext';
import { DiagramDefaultsContext } from '../diagram/iso/DiagramDefaults';

const controls = { replay: vi.fn(), togglePause: vi.fn() };

/** Stands in for the iso Scene: registers spy controls with the reader while mounted. */
function FakeScene() {
  const { setSceneControls } = useContext(ReaderContext);
  useLayoutEffect(() => {
    setSceneControls?.(controls);
    return () => setSceneControls?.(null);
  }, [setSceneControls]);
  const { linkRoute } = useContext(DiagramDefaultsContext);
  return <div data-testid="fake-scene" data-link-route={linkRoute} />;
}

vi.mock('../mdx/components', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../mdx/components')>();
  return { mdxComponents: { ...actual.mdxComponents, Scene: FakeScene } };
});

vi.mock('virtual:content-index', async () => {
  const { L } = await import('../test/fixtureIndex');
  const meta = {
    ...L('system-design', 'foundations', 'meta', 1),
    minutes: 5,
    level: 'beginner' as const,
    stepInfo: [
      { title: 'One', short: 'First', kind: 'problem' as const },
      { title: 'Two', short: 'Second', kind: 'idea' as const },
      { title: 'Three', short: 'Third', kind: 'recap' as const },
    ],
    learn: [
      { text: 'Learn A', step: 1 },
      { text: 'Learn B', step: 2 },
      { text: 'Learn C', step: 3 },
    ],
  };
  return {
    default: {
      tracks: [
        {
          id: 'system-design',
          title: 'System Design',
          description: 'Many machines',
          color: 'system-design',
          order: 1,
          modules: [
            {
              id: 'foundations',
              title: 'Foundations',
              lessons: [
                meta,
                L('system-design', 'foundations', 'plain', 2),
                L('system-design', 'foundations', 'scene', 3, 'ready', ['One', 'Two']),
              ],
            },
            {
              id: 'more',
              title: 'More',
              lessons: [L('system-design', 'more', 'stubby', 1, 'stub')],
            },
          ],
        },
      ],
    },
  };
});

vi.mock('../content-index/lookup', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../content-index/lookup')>()),
  lessonLoaders: {
    '/content/system-design/foundations/meta.mdx': () => import('./__fixtures__/big-o.mdx'),
    '/content/system-design/foundations/plain.mdx': () => import('./__fixtures__/napkin-math.mdx'),
    '/content/system-design/foundations/scene.mdx': () => import('./__fixtures__/iso-scene.mdx'),
  },
}));

const { routes } = await import('../app/router');

function renderAt(url: string) {
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(<RouterProvider router={router} />);
  return router;
}

const stepper = () => screen.getByRole('navigation', { name: 'In this lesson' });
const card = () => screen.getByTestId('step-card');
const stepNav = () => screen.getByRole('navigation', { name: 'Step navigation' });

const setProgress = (p: object) => localStorage.setItem('foundations:progress', JSON.stringify(p));

beforeEach(() => {
  localStorage.clear();
  resetProgressCache();
  controls.replay.mockClear();
  controls.togglePause.mockClear();
});

describe('scrolling', () => {
  test('a new step starts at the top of its text', async () => {
    const router = renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    const side = document.querySelector<HTMLElement>('[data-side]')!;
    side.scrollTop = 300;
    await act(() => router.navigate('/system-design/meta/2'));
    expect(side.scrollTop).toBe(0);
  });

  test('where the whole lesson scrolls, a new step brings its stage back into view', async () => {
    const router = renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    const main = document.querySelector<HTMLElement>('main')!;
    const article = document.querySelector<HTMLElement>('article')!;
    main.scrollTop = 1500;
    article.scrollTop = 400;
    await act(() => router.navigate('/system-design/meta/2'));
    expect(main.scrollTop).toBeLessThan(1500);
    expect(article.scrollTop).toBeLessThan(400);
  });

  test('another lesson opens at the top', async () => {
    const router = renderAt('/system-design/meta/3');
    await screen.findByRole('heading', { level: 1, name: 'Meta' });
    const main = document.querySelector<HTMLElement>('main')!;
    main.scrollTop = 900;
    await act(() => router.navigate('/system-design/plain'));
    expect(main.scrollTop).toBe(0);
  });
});

describe('header', () => {
  test('breadcrumb, chips and summary', async () => {
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    expect(screen.getByTestId('lesson-crumb')).toHaveTextContent('01. Foundations / Lesson 1 of 3');
    expect(screen.getByRole('heading', { level: 1, name: 'Meta' })).toBeInTheDocument();
    const chips = screen.getByRole('list', { name: 'About this lesson' });
    expect(
      within(chips)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['5 min', 'beginner', '3 steps']);
    expect(screen.getByText('Summary of meta')).toBeInTheDocument();
  });

  test('each chip carries an icon', async () => {
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    const chips = screen.getByRole('list', { name: 'About this lesson' });
    for (const li of within(chips).getAllByRole('listitem')) {
      expect(li.querySelector('svg')).not.toBeNull();
    }
  });
});

describe('stepper', () => {
  test('shows short labels and marks current and done steps', async () => {
    setProgress({ 'system-design/meta': { done: false, lastStep: 1, at: 1 } });
    renderAt('/system-design/meta/2');
    await screen.findByText('Body of step two.');
    const links = within(stepper()).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['1First', '2Second', '3Third']);
    expect(links[1]).toHaveAttribute('aria-current', 'step');
    expect(links[0]).not.toHaveAttribute('aria-current');
    expect(links.map((a) => a.dataset.done)).toEqual(['true', 'false', 'false']);
    expect(stepper()).toHaveTextContent('Step 2 of 3');
  });

  test('comes after the step card in the DOM, so Tab reaches the card first', async () => {
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    expect(card().compareDocumentPosition(stepper()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId('stage').compareDocumentPosition(card()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('clicking circle 3 goes to step 3', async () => {
    const router = renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    await userEvent.click(within(stepper()).getByRole('link', { name: /Third/ }));
    expect(router.state.location.pathname).toBe('/system-design/meta/3');
    await screen.findByText('Body of step three.');
  });

  test('without StepMeta the labels are the step titles', async () => {
    renderAt('/system-design/plain/1');
    await screen.findByText('Napkin one.');
    expect(
      within(stepper())
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['1One', '2Two', '3Three']);
  });
});

describe('step card', () => {
  test('shows STEP N / M, the kind badge, the title, the body and Next: <short of next>', async () => {
    renderAt('/system-design/meta/2');
    await screen.findByText('Body of step two.');
    const c = within(card());
    expect(c.getByText('STEP 2 / 3')).toBeInTheDocument();
    expect(card().querySelector('[data-kind]')).toHaveAttribute('data-kind', 'idea');
    expect(c.getByRole('heading', { level: 2, name: 'Two' })).toBeInTheDocument();
    expect(c.getByText('Body of step two.')).toBeInTheDocument();
    expect(within(stepNav()).getByRole('link', { name: /Back/ })).toHaveAttribute('href', '/system-design/meta/1');
    expect(within(stepNav()).getByRole('link', { name: /Next: Third/ })).toHaveAttribute(
      'href',
      '/system-design/meta/3',
    );
  });

  test('without StepMeta there is no kind badge', async () => {
    renderAt('/system-design/plain/2');
    await screen.findByText('Napkin two.');
    expect(card().querySelector('[data-kind]')).toBeNull();
    expect(within(stepNav()).getByRole('link', { name: /Next: Three/ })).toBeInTheDocument();
  });

  test('intro shows the intro text and Start', async () => {
    renderAt('/system-design/meta');
    await screen.findByText('Big O intro text.');
    const c = within(card());
    expect(c.getByText('Big O intro text.')).toBeInTheDocument();
    expect(within(stepNav()).queryByRole('link', { name: /Back/ })).not.toBeInTheDocument();
    expect(within(stepNav()).getByRole('link', { name: /Start/ })).toHaveAttribute('href', '/system-design/meta/1');
    expect(stepper()).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'You’ll learn' })).toBeInTheDocument();
  });

  test('last step links to the next lesson', async () => {
    renderAt('/system-design/meta/3');
    await screen.findByText('Body of step three.');
    expect(within(stepNav()).getByRole('link', { name: /Next lesson: Plain/ })).toHaveAttribute(
      'href',
      '/system-design/plain',
    );
  });

  test('last step of the last readable lesson links back to the track', async () => {
    renderAt('/system-design/scene/2');
    await screen.findByTestId('fake-scene');
    expect(within(stepNav()).getByRole('link', { name: /Back to System Design/ })).toHaveAttribute(
      'href',
      '/system-design',
    );
  });
});

describe('diagram defaults', () => {
  test('a System Design lesson gives its scenes elbow links', async () => {
    renderAt('/system-design/scene/1');
    expect(await screen.findByTestId('fake-scene')).toHaveAttribute('data-link-route', 'elbow');
  });
});

describe('you’ll learn', () => {
  const items = () =>
    within(screen.getByRole('region', { name: 'You’ll learn' })).getAllByRole('checkbox');

  test('keeps list semantics: each item is a listitem holding a readonly checkbox', async () => {
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    const region = within(screen.getByRole('region', { name: 'You’ll learn' }));
    const lis = region.getAllByRole('listitem');
    expect(lis).toHaveLength(3);
    lis.forEach((li) => expect(li.getAttribute('role')).toBeNull());
    expect(within(lis[0]).getByRole('checkbox', { name: 'Learn A' })).toBeInTheDocument();
  });

  test('ticks items taught up to the furthest step reached', async () => {
    setProgress({ 'system-design/meta': { done: false, lastStep: 2, at: 1 } });
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    expect(items().map((i) => [i.textContent?.trim(), i.getAttribute('aria-checked')])).toEqual([
      ['Learn A', 'true'],
      ['Learn B', 'true'],
      ['Learn C', 'false'],
    ]);
    expect(items()[0]).toHaveAttribute('aria-readonly', 'true');
  });

  test('ticks follow the stored furthest step (maxStep), not the resume step', async () => {
    setProgress({ 'system-design/meta': { done: false, lastStep: 2, maxStep: 3, at: 1 } });
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    expect(items().map((i) => i.getAttribute('aria-checked'))).toEqual(['true', 'true', 'true']);
    expect(within(stepper()).getAllByRole('link').map((a) => a.dataset.done)).toEqual(['false', 'true', 'true']);
  });

  test('ticks survive going back and coming back to the lesson', async () => {
    const router = renderAt('/system-design/meta/3');
    await screen.findByText('Body of step three.');
    await act(() => router.navigate('/system-design/meta/1'));
    await screen.findByText('Body of step one.');
    // Mark incomplete so "done" does not tick everything by itself.
    await userEvent.click(screen.getByRole('button', { name: /Mark incomplete/ }));
    cleanup();
    resetProgressCache();
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    expect(items().map((i) => i.getAttribute('aria-checked'))).toEqual(['true', 'true', 'true']);
  });

  test('every item is ticked when the lesson is done', async () => {
    setProgress({ 'system-design/meta': { done: true, lastStep: 1, at: 1 } });
    renderAt('/system-design/meta');
    await screen.findByText('Big O intro text.');
    expect(items().every((i) => i.getAttribute('aria-checked') === 'true')).toBe(true);
  });

  test('lesson without learn items shows no card', async () => {
    renderAt('/system-design/plain/1');
    await screen.findByText('Napkin one.');
    expect(screen.queryByRole('region', { name: 'You’ll learn' })).not.toBeInTheDocument();
  });
});

describe('scene keys', () => {
  test('R replays and Space toggles pause when a scene is on the stage', async () => {
    renderAt('/system-design/scene/1');
    await screen.findByTestId('fake-scene');
    await userEvent.keyboard('r');
    expect(controls.replay).toHaveBeenCalledTimes(1);
    const space = fireEvent.keyDown(window, { key: ' ' });
    expect(controls.togglePause).toHaveBeenCalledTimes(1);
    expect(space).toBe(false); // default prevented: the page does not scroll
    expect(within(stepNav()).getByText(/Space/)).toBeInTheDocument();
  });

  test('keys do nothing without a registered scene', async () => {
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    expect(fireEvent.keyDown(window, { key: ' ' })).toBe(true);
    await userEvent.keyboard('r');
    expect(controls.replay).not.toHaveBeenCalled();
    expect(controls.togglePause).not.toHaveBeenCalled();
    expect(within(stepNav()).queryByText(/Space/)).not.toBeInTheDocument();
  });

  test('keys are ignored while typing in an input', async () => {
    renderAt('/system-design/scene/1');
    await screen.findByTestId('fake-scene');
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    await userEvent.keyboard('r ');
    expect(controls.replay).not.toHaveBeenCalled();
    expect(controls.togglePause).not.toHaveBeenCalled();
    input.remove();
  });

  test('Space is left to a focused button or link', async () => {
    renderAt('/system-design/scene/1');
    await screen.findByTestId('fake-scene');
    within(stepNav()).getByRole('link', { name: /Next/ }).focus();
    expect(fireEvent.keyDown(document.activeElement!, { key: ' ' })).toBe(true);
    const button = document.createElement('button');
    document.body.appendChild(button);
    button.focus();
    expect(fireEvent.keyDown(button, { key: ' ' })).toBe(true);
    expect(controls.togglePause).not.toHaveBeenCalled();
    button.remove();
  });

  test('leaving the scene clears its controls', async () => {
    const router = renderAt('/system-design/scene/1');
    await screen.findByTestId('fake-scene');
    await act(() => router.navigate('/system-design/scene'));
    await screen.findByText(/Summary of scene/);
    expect(screen.queryByTestId('fake-scene')).not.toBeInTheDocument();
    await userEvent.keyboard('r');
    expect(controls.replay).not.toHaveBeenCalled();
  });
});

test('sidebar has no overall progress card', async () => {
  setProgress({ 'system-design/meta': { done: true, lastStep: 3, at: 1 } });
  renderAt('/system-design/meta/1');
  await screen.findByText('Body of step one.');
  expect(screen.queryByTestId('progress-meter')).not.toBeInTheDocument();
  expect(screen.queryByText('Progress')).not.toBeInTheDocument();
});

describe('step card frame', () => {
  test('keyboard hints are kbd elements and Next has an arrow icon', async () => {
    renderAt('/system-design/meta/1');
    await screen.findByText('Body of step one.');
    const keys = [...stepNav().querySelectorAll('kbd')].map((k) => k.textContent);
    expect(keys).toEqual(expect.arrayContaining(['←', '→']));
    expect(within(stepNav()).getByRole('link', { name: /Next: Third|Next:/ }).querySelector('svg')).not.toBeNull();
  });
});

describe('side panel resizer', () => {
  test('a separator sits between the stage and the side panel and sets the panel width', async () => {
    renderAt('/system-design/meta/1');
    const sep = await screen.findByRole('separator', { name: 'Resize the side panel' });
    const lesson = sep.closest('article')!;
    // DOM order: stage, handle, side (so Tab reaches the handle before the step card).
    expect(sep.previousElementSibling).toBe(screen.getByTestId('stage'));
    expect(sep.nextElementSibling).toContainElement(card());
    fireEvent.keyDown(sep, { key: 'Home' });
    expect(lesson.style.getPropertyValue('--side-w')).toBe('300px');
    expect(localStorage.getItem('foundations:side-width')).toBe('300');
  });

  test('arrow keys on the separator resize instead of changing step', async () => {
    const router = renderAt('/system-design/meta/1');
    const sep = await screen.findByRole('separator', { name: 'Resize the side panel' });
    fireEvent.keyDown(sep, { key: 'ArrowRight' });
    expect(router.state.location.pathname).toBe('/system-design/meta/1');
  });
});

describe('step navigation beside the stepper', () => {
  test('Back/Next and the key hints sit next to the stepper, not in the step card', async () => {
    renderAt('/system-design/meta/2');
    await screen.findByText('Body of step two.');
    expect(within(card()).queryByRole('link', { name: /Next|Back/ })).not.toBeInTheDocument();
    expect(card().querySelector('kbd')).toBeNull();
    expect(stepNav().parentElement).toBe(stepper().parentElement);
    expect(stepper().compareDocumentPosition(stepNav()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
