import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { resetProgressCache } from '../lesson/progress';
import { fixtureStories } from '../test/fixtureStories';
import { filesOf, summarise } from '../test/practiceMocks';
import type { StorySummary } from './index-types';
import { PRACTICE_KEY, resetPracticeCache } from './practice-progress';
import { forgetStories } from './story-loader';

vi.mock('virtual:content-index', async () => ({
  default: (await import('../test/fixtureIndex')).fixtureIndex,
}));

// Filled before each test, so one test can empty the list.
const mocked = vi.hoisted(() => ({
  index: [] as StorySummary[],
  files: {} as Record<string, () => Promise<Record<string, unknown>>>,
}));
vi.mock('virtual:practice-index', () => ({ default: mocked.index }));
vi.mock('./story-files', () => ({ storyFiles: mocked.files }));

const { routes } = await import('../app/router');
const { sectionOf } = await import('../app/section');

function renderAt(url: string) {
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(<RouterProvider router={router} />);
  return router;
}

const solve = (key: string) =>
  localStorage.setItem(PRACTICE_KEY, JSON.stringify({ [key]: { solved: true, tried: ['right'] } }));

const main = () => screen.getByRole('main');
const sections = () => screen.getByRole('navigation', { name: 'Sections' });
const h1 = (name: string) => screen.findByRole('heading', { level: 1, name });

beforeEach(() => {
  localStorage.clear();
  resetProgressCache();
  resetPracticeCache();
  mocked.index.splice(0, mocked.index.length, ...summarise(fixtureStories));
  Object.assign(mocked.files, filesOf(fixtureStories));
  forgetStories();
});

test('sectionOf tells the two sections apart', () => {
  expect(sectionOf('/practice')).toBe('practice');
  expect(sectionOf('/practice/demo/one')).toBe('practice');
  // The router matches paths case-insensitively.
  expect(sectionOf('/Practice/demo')).toBe('practice');
  expect(sectionOf('/practices')).toBe('foundations');
  expect(sectionOf('/')).toBe('foundations');
  expect(sectionOf('/generic-cs/big-o')).toBe('foundations');
});

test('the top bar links both sections and marks the current one', () => {
  renderAt('/generic-cs');
  const foundations = within(sections()).getByRole('link', { name: 'Foundations' });
  const practice = within(sections()).getByRole('link', { name: 'Practice' });
  expect(foundations).toHaveAttribute('href', '/');
  expect(practice).toHaveAttribute('href', '/practice');
  expect(foundations).toHaveAttribute('aria-current', 'true');
  expect(practice).not.toHaveAttribute('aria-current');
});

test('on a Practice route only Practice is current', async () => {
  renderAt('/practice/demo');
  await h1('Demo story');
  expect(within(sections()).getByRole('link', { name: 'Practice' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  expect(within(sections()).getByRole('link', { name: 'Foundations' })).not.toHaveAttribute(
    'aria-current',
  );
});

test('/practice shows a story card with its solved count', async () => {
  renderAt('/practice');
  const card = await within(main()).findByRole('link', { name: /Demo story/ });
  expect(card).toHaveAttribute('href', '/practice/demo');
  expect(card).toHaveTextContent('Summary of the demo story');
  expect(card).toHaveTextContent('Demo topic');
  expect(card).toHaveTextContent('0 / 2 solved');
});

test('the solved count follows stored progress', async () => {
  solve('demo/one');
  renderAt('/practice');
  const card = await within(main()).findByRole('link', { name: /Demo story/ });
  expect(card).toHaveTextContent('1 / 2 solved');
});

test('with no stories /practice says they are coming soon', async () => {
  mocked.index.length = 0;
  renderAt('/practice');
  expect(await within(main()).findByText(/coming soon/i)).toBeInTheDocument();
  const nav = await screen.findByRole('navigation', { name: 'Practice' });
  expect(within(nav).getByText(/coming soon/i)).toBeInTheDocument();
});

test('a story page lists its scenarios in order and marks the solved one', async () => {
  solve('demo/one');
  renderAt('/practice/demo');
  const title = await h1('Demo story');
  const topic = within(main()).getByText('Demo topic');
  expect(topic.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(within(main()).getByText('Intro of the demo story')).toBeInTheDocument();
  const items = within(main()).getAllByRole('listitem');
  expect(items.map((li) => within(li).getByRole('link').getAttribute('href'))).toEqual([
    '/practice/demo/one',
    '/practice/demo/two',
  ]);
  expect(items[0]).toHaveTextContent('solved');
  expect(items[1]).not.toHaveTextContent('solved');
});

test('a scenario page shows its title, position and situation', async () => {
  renderAt('/practice/demo/two');
  await h1('Second outage');
  expect(within(main()).getByText(/Scenario 2 of 2/)).toBeInTheDocument();
  expect(await within(main()).findByText('Situation of two')).toBeInTheDocument();
});

test('the Practice sidebar replaces the course sidebar and lists every scenario', async () => {
  solve('demo/one');
  renderAt('/practice/demo/two');
  const nav = await screen.findByRole('navigation', { name: 'Practice' });
  expect(screen.queryByRole('navigation', { name: 'Course' })).not.toBeInTheDocument();
  expect(nav).toHaveTextContent('1/2');
  expect(group(nav, 'Demo story')).toHaveAccessibleName('Demo story , 1 of 2 solved');
  const overview = within(nav).getByRole('link', { name: 'Overview of Demo story' });
  expect(overview).toHaveAttribute('href', '/practice/demo');
  expect(overview).not.toHaveAttribute('aria-current');
  const one = within(nav).getByRole('link', { name: /First outage/ });
  const two = within(nav).getByRole('link', { name: /Second outage/ });
  expect(one).toHaveAccessibleName(/solved/);
  expect(two).not.toHaveAccessibleName(/solved/);
  expect(two).toHaveAttribute('aria-current', 'page');
  expect(one).not.toHaveAttribute('aria-current');
});

const other = { ...fixtureStories[0], id: 'other', title: 'Other story' };
const group = (nav: HTMLElement, title: string) =>
  within(nav).getByRole('button', { name: new RegExp(title) });
const practiceNav = () => screen.findByRole('navigation', { name: 'Practice' });
const hrefs = (nav: HTMLElement) =>
  within(nav)
    .queryAllByRole('link')
    .map((a) => a.getAttribute('href'));
const links = (id: string) => [`/practice/${id}`, `/practice/${id}/one`, `/practice/${id}/two`];

test('only the current story is open in the sidebar', async () => {
  mocked.index.push(...summarise([other]));
  renderAt('/practice/demo/one');
  const nav = await practiceNav();
  expect(group(nav, 'Demo story')).toHaveAttribute('aria-expanded', 'true');
  expect(group(nav, 'Other story')).toHaveAttribute('aria-expanded', 'false');
  expect(hrefs(nav)).toEqual(links('demo'));
});

test('a story group opens and closes on its button', async () => {
  mocked.index.push(...summarise([other]));
  renderAt('/practice/demo');
  const nav = await practiceNav();
  await userEvent.click(group(nav, 'Other story'));
  expect(group(nav, 'Other story')).toHaveAttribute('aria-expanded', 'true');
  expect(hrefs(nav)).toEqual([...links('demo'), ...links('other')]);
  // Each open group's overview link names its own story.
  expect(within(nav).getByRole('link', { name: 'Overview of Other story' })).toHaveAttribute(
    'href',
    '/practice/other',
  );
  await userEvent.click(group(nav, 'Demo story'));
  expect(group(nav, 'Demo story')).toHaveAttribute('aria-expanded', 'false');
  expect(hrefs(nav)).toEqual(links('other'));
});

test('navigating to a story opens it, even after it was closed', async () => {
  mocked.index.push(...summarise([other]));
  const router = renderAt('/practice/demo');
  const nav = await practiceNav();
  await userEvent.click(group(nav, 'Demo story'));
  await act(() => router.navigate('/practice/other/one'));
  expect(group(nav, 'Other story')).toHaveAttribute('aria-expanded', 'true');
  await act(() => router.navigate('/practice/demo/two'));
  expect(group(nav, 'Demo story')).toHaveAttribute('aria-expanded', 'true');
});

test('/practice opens the only story', async () => {
  renderAt('/practice');
  const nav = await practiceNav();
  expect(group(nav, 'Demo story')).toHaveAttribute('aria-expanded', 'true');
  expect(hrefs(nav)).toEqual(links('demo'));
});

test('/practice starts several stories closed', async () => {
  mocked.index.push(...summarise([other]));
  renderAt('/practice');
  const nav = await practiceNav();
  expect(group(nav, 'Demo story')).toHaveAttribute('aria-expanded', 'false');
  expect(group(nav, 'Other story')).toHaveAttribute('aria-expanded', 'false');
  expect(hrefs(nav)).toEqual([]);
});

test('the Overview link is current on the story page', async () => {
  renderAt('/practice/demo');
  const nav = await practiceNav();
  expect(within(nav).getByRole('link', { name: 'Overview of Demo story' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('a sidebar link closes the drawer', async () => {
  renderAt('/practice/demo/one');
  const nav = await screen.findByRole('navigation', { name: 'Practice' });
  const shell = document.querySelector('[data-drawer]')!;
  await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  expect(shell).toHaveAttribute('data-drawer', 'open');
  // The current page's link does not change the path, so only onNavigate can close the drawer.
  await userEvent.click(within(nav).getByRole('link', { name: /First outage/ }));
  expect(shell).toHaveAttribute('data-drawer', 'closed');
});

test('Foundations routes keep the course sidebar', () => {
  renderAt('/generic-cs');
  expect(screen.getByRole('navigation', { name: 'Course' })).toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Practice' })).not.toBeInTheDocument();
});

test('the breadcrumb reads story then scenario', async () => {
  renderAt('/practice/demo/one');
  const crumbs = await screen.findByRole('navigation', { name: 'Breadcrumb' });
  expect(within(crumbs).getByRole('link', { name: 'Demo story' })).toHaveAttribute(
    'href',
    '/practice/demo',
  );
  expect(crumbs).toHaveTextContent(/^Demo story\s*First outage$/);
});

test('there is no empty breadcrumb', async () => {
  renderAt('/practice');
  await within(main()).findByRole('link', { name: /Demo story/ });
  expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).not.toBeInTheDocument();
});

test.each([
  ['/practice/nope', 'story'],
  ['/practice/nope/one', 'story'],
  ['/practice/demo/nope', 'scenario'],
])('%s shows Not found and keeps the section links', async (url, what) => {
  renderAt(url);
  await h1('Not found');
  expect(within(main()).getByText(`That ${what} doesn’t exist (yet).`)).toBeInTheDocument();
  expect(within(sections()).getByRole('link', { name: 'Practice' })).toBeInTheDocument();
  expect(within(sections()).getByRole('link', { name: 'Foundations' })).toBeInTheDocument();
});

test('the home page links to Practice', () => {
  renderAt('/');
  expect(within(main()).getByRole('link', { name: /Practice/ })).toHaveAttribute(
    'href',
    '/practice',
  );
});

test('the next scenario opens at its top', async () => {
  const router = renderAt('/practice/demo/one');
  await h1('First outage');
  // jsdom has no layout, so give <main> a real scroll position to reset.
  Object.defineProperty(main(), 'scrollTop', { value: 400, writable: true });
  await act(() => router.navigate('/practice/demo/two'));
  await h1('Second outage');
  expect(main().scrollTop).toBe(0);
});

test('the scenario title is there, and can take focus, before the story has loaded', async () => {
  let arrive = () => {};
  mocked.files['./stories/demo.ts'] = () =>
    new Promise((resolve) => (arrive = () => resolve({ story: fixtureStories[0] })));
  const router = createMemoryRouter(routes, {
    initialEntries: [{ pathname: '/practice/demo/two', state: { focusHeading: true } }],
  });
  render(<RouterProvider router={router} />);
  expect(await h1('Second outage')).toHaveFocus();
  expect(within(main()).getByText('Loading…')).toBeInTheDocument();
  await act(async () => arrive());
  expect(within(main()).getByText('Situation of two')).toBeInTheDocument();
  expect(within(main()).queryByText('Loading…')).not.toBeInTheDocument();
  expect(within(main()).getByRole('status')).toHaveTextContent('Scenario loaded');
});

test('after a failed load, opening another scenario of the story tries again', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const works = mocked.files['./stories/demo.ts'];
  mocked.files['./stories/demo.ts'] = () => Promise.reject(new Error('offline'));
  const router = renderAt('/practice/demo/one');
  await within(main()).findByRole('alert');
  mocked.files['./stories/demo.ts'] = works;
  await act(() => router.navigate('/practice/demo/two'));
  expect(await within(main()).findByText('Situation of two')).toBeInTheDocument();
  expect(within(main()).queryByRole('alert')).not.toBeInTheDocument();
  logged.mockRestore();
});

test('a story that fails to load says so and keeps the page around it', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mocked.files['./stories/demo.ts'] = () => Promise.reject(new Error('offline'));
  renderAt('/practice/demo/one');
  const alert = await within(main()).findByRole('alert');
  expect(within(alert).getByRole('button', { name: 'Reload' })).toBeInTheDocument();
  expect(await practiceNav()).toBeInTheDocument();
  expect(await h1('First outage')).toBeInTheDocument();
  vi.restoreAllMocks();
});

test('only a story’s own pages load its data', async () => {
  const load = vi.fn(filesOf(fixtureStories)['./stories/demo.ts']);
  mocked.files['./stories/demo.ts'] = load;
  const router = renderAt('/practice');
  await practiceNav();
  await within(main()).findByRole('link', { name: /Demo story/ });
  expect(load).not.toHaveBeenCalled();
  // The story page fetches ahead, so its scenarios open at once.
  await act(() => router.navigate('/practice/demo'));
  await h1('Demo story');
  expect(load).toHaveBeenCalledOnce();
  await act(() => router.navigate('/practice/demo/one'));
  expect(within(main()).getByText('Situation of one')).toBeInTheDocument();
  expect(load).toHaveBeenCalledOnce();
});

test('no page imports the full story list, which would pull every story into one download', () => {
  const importers = readdirSync(__dirname)
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))
    .filter((f) => /from ['"]\.\/stories/.test(readFileSync(join(__dirname, f), 'utf8')));
  expect(importers).toEqual([]);
});

// Story data must stay out of the entry chunk.
test('src/app reaches Practice only through its lazy wrappers', () => {
  const app = join(__dirname, '..', 'app');
  const imports = readdirSync(app)
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))
    .flatMap((f) => [...readFileSync(join(app, f), 'utf8').matchAll(/['"]\.\.\/practice\/([^'"]+)['"]/g)])
    .map((m) => m[1]);
  expect(imports.length).toBeGreaterThan(0);
  expect(imports.filter((path) => path !== 'lazy')).toEqual([]);
});
