import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { loadProgress, resetProgressCache } from './progress';

vi.mock('virtual:content-index', async () => ({
  default: (await import('../test/fixtureIndex')).fixtureIndex,
}));

vi.mock('../content-index/lookup', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../content-index/lookup')>()),
  lessonLoaders: {
    '/content/generic-cs/foundations/big-o.mdx': () => import('./__fixtures__/big-o.mdx'),
    '/content/system-design/foundations/napkin-math.mdx': () =>
      import('./__fixtures__/napkin-math.mdx'),
    '/content/system-design/foundations/next-one.mdx': () => import('./__fixtures__/next-one.mdx'),
  },
}));

const { routes } = await import('../app/router');

function renderAt(url: string) {
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(<RouterProvider router={router} />);
  return router;
}

const stage = () => screen.getByTestId('stage');

beforeEach(() => {
  localStorage.clear();
  resetProgressCache();
});

test('renders step 2 of 3 with its title and body', async () => {
  renderAt('/generic-cs/big-o/2');
  expect(await screen.findByText('Body of step two.')).toBeInTheDocument();
  expect(screen.getByText('STEP 2 / 3')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: 'Two' })).toBeInTheDocument();
  expect(screen.queryByText('Body of step one.')).not.toBeInTheDocument();
});

test('intro shows the summary and the stepper with step links', async () => {
  renderAt('/generic-cs/big-o');
  expect(await screen.findByText('Big O intro text.')).toBeInTheDocument();
  expect(screen.getByText('Summary of big-o')).toBeInTheDocument();
  const steps = screen.getByRole('navigation', { name: 'In this lesson' });
  expect(within(steps).getByRole('link', { name: /Three/ })).toHaveAttribute(
    'href',
    '/generic-cs/big-o/3',
  );
});

test('→ key goes to the next step; ← goes back', async () => {
  const router = renderAt('/generic-cs/big-o/1');
  await screen.findByText('Body of step one.');
  await userEvent.keyboard('{ArrowRight}');
  expect(router.state.location.pathname).toBe('/generic-cs/big-o/2');
  await userEvent.keyboard('{ArrowLeft}');
  await userEvent.keyboard('{ArrowLeft}');
  expect(router.state.location.pathname).toBe('/generic-cs/big-o/0');
});

test('arrow keys are ignored while typing in an input', async () => {
  const router = renderAt('/generic-cs/big-o/1');
  await screen.findByText('Body of step one.');
  const input = document.createElement('input');
  document.body.appendChild(input);
  input.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(router.state.location.pathname).toBe('/generic-cs/big-o/1');
  input.remove();
});

test('back and next links move between steps', async () => {
  renderAt('/generic-cs/big-o/2');
  await screen.findByText('Body of step two.');
  expect(screen.getByRole('link', { name: /Back/ })).toHaveAttribute('href', '/generic-cs/big-o/1');
  expect(screen.getByRole('link', { name: /Next: Three/ })).toHaveAttribute(
    'href',
    '/generic-cs/big-o/3',
  );
});

test('last step next links to the next non-stub lesson', async () => {
  renderAt('/system-design/napkin-math/3');
  await screen.findByText('Napkin three.');
  expect(screen.getByRole('link', { name: /Next lesson/ })).toHaveAttribute(
    'href',
    '/system-design/next-one',
  );
});

test('last step of the last readable lesson links back to the track', async () => {
  renderAt('/generic-cs/big-o/3');
  await screen.findByText('Body of step three.');
  expect(screen.getByRole('link', { name: /Back to Generic CS/ })).toHaveAttribute(
    'href',
    '/generic-cs',
  );
});

test.each([
  ['99', '/generic-cs/big-o/3'],
  ['-1', '/generic-cs/big-o'],
  ['abc', '/generic-cs/big-o'],
  ['1.5', '/generic-cs/big-o'],
])('step %s redirects to %s', async (step, to) => {
  const router = renderAt(`/generic-cs/big-o/${step}`);
  await screen.findByRole('heading', { level: 1, name: 'Big o' });
  expect(router.state.location.pathname).toBe(to);
});

test('stage DOM node is the same across steps and carries the earlier diagram when going back', async () => {
  const router = renderAt('/generic-cs/big-o/3');
  await screen.findByText('Body of step three.');
  const node = stage();
  expect(within(node).getByText('third diagram')).toBeInTheDocument();
  await act(() => router.navigate('/generic-cs/big-o/2'));
  await screen.findByText('Body of step two.');
  expect(stage()).toBe(node);
  expect(within(node).getByText('first diagram')).toBeInTheDocument();
  expect(within(node).queryByText('third diagram')).not.toBeInTheDocument();
});

test('same diagram id keeps its SVG node across steps', async () => {
  const router = renderAt('/generic-cs/big-o/1');
  await screen.findByText('Body of step one.');
  const box = stage().querySelector('[data-id="a"]');
  await act(() => router.navigate('/generic-cs/big-o/3'));
  await screen.findByText('Body of step three.');
  expect(stage().querySelector('[data-id="a"]')).toBe(box);
});

test('opening a lesson whose intro has no diagram hides the stage', async () => {
  const router = renderAt('/system-design/napkin-math/3');
  await screen.findByText('Napkin three.');
  expect(stage()).toBeVisible();
  await act(() => router.navigate('/system-design/next-one'));
  await screen.findByText('Next one intro, no diagram here.');
  expect(stage()).not.toBeVisible();
  expect(stage()).toBeEmptyDOMElement();
});

test('steps before the first diagram hide the stage', async () => {
  renderAt('/system-design/napkin-math/1');
  await screen.findByText('Napkin one.');
  expect(stage()).not.toBeVisible();
});

test('reaching the last step marks done; Mark incomplete clears it', async () => {
  renderAt('/generic-cs/big-o/3');
  await screen.findByText('Body of step three.');
  expect(loadProgress()['generic-cs/big-o']).toMatchObject({ done: true, lastStep: 3 });
  await userEvent.click(screen.getByRole('button', { name: /Mark incomplete/ }));
  expect(loadProgress()['generic-cs/big-o'].done).toBe(false);
});

test('visiting a step records lastStep without marking done', async () => {
  renderAt('/generic-cs/big-o/2');
  await screen.findByText('Body of step two.');
  expect(loadProgress()['generic-cs/big-o']).toMatchObject({ done: false, lastStep: 2 });
});

test('stub lesson shows Not written yet', async () => {
  renderAt('/generic-cs/recursion');
  expect(await screen.findByText(/Not written yet/)).toBeInTheDocument();
  expect(screen.getByText('Summary of recursion')).toBeInTheDocument();
});

test('draft lesson shows a Draft badge', async () => {
  renderAt('/frontend/box-model');
  expect(await screen.findByText('Draft')).toBeInTheDocument();
});
