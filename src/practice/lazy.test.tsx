import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

vi.mock('virtual:content-index', async () => ({
  default: (await import('../test/fixtureIndex')).fixtureIndex,
}));
vi.mock('virtual:practice-index', async () => ({
  default: (await import('../test/practiceMocks')).summarise(
    (await import('../test/fixtureStories')).fixtureStories,
  ),
}));
vi.mock('./story-files', async () => ({
  storyFiles: (await import('../test/practiceMocks')).filesOf(
    (await import('../test/fixtureStories')).fixtureStories,
  ),
}));
// These chunks fail to load, as when offline or after a new deploy.
vi.mock('./PracticeHome', () => {
  throw new Error('chunk failed');
});
vi.mock('./PracticeSidebar', () => {
  throw new Error('chunk failed');
});
vi.mock('./PracticeCrumbs', () => {
  throw new Error('chunk failed');
});

const { routes } = await import('../app/router');

const renderAt = (url: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [url] })} />);

const sectionLinks = () =>
  within(screen.getByRole('navigation', { name: 'Sections' })).getAllByRole('link');

// The failures here are expected: keep them out of the output. React.lazy keeps each result, so a chunk
// is logged once, by the first test that asks for it.
let logged: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  logged = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => logged.mockRestore());

test('a page that fails to load says so and keeps the top bar', async () => {
  renderAt('/practice');
  const alert = await within(screen.getByRole('main')).findByRole('alert');
  expect(alert).toHaveTextContent('Couldn’t load this page');
  expect(within(alert).getByRole('button', { name: 'Reload' })).toBeInTheDocument();
  expect(sectionLinks()).toHaveLength(2);
  expect(logged).toHaveBeenCalledWith('Could not load a Practice chunk', expect.any(Error));
});

test('a sidebar or breadcrumb that fails to load is left out', async () => {
  renderAt('/practice/demo');
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Demo story' }),
  ).toBeInTheDocument();
  expect(sectionLinks()).toHaveLength(2);
  expect(screen.queryByRole('navigation', { name: 'Practice' })).not.toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
