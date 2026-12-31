import { StrictMode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom';
import { DWELL, HOLD, PULSE, TRAVEL } from '../diagram/flow/Flow';
import { resetProgressCache } from '../lesson/progress';
import { fixtureStories } from '../test/fixtureStories';
import { PRACTICE_KEY, resetPracticeCache } from './practice-progress';
import { ScenarioPlayer } from './ScenarioPlayer';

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

const { routes } = await import('../app/router');

async function open(id = 'one') {
  const router = createMemoryRouter(routes, { initialEntries: [`/practice/demo/${id}`] });
  render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
  await screen.findByRole('group', { name: `Question of ${id}?` });
  return router;
}

const radios = () => screen.getAllByRole('radio');
const choice = (option: string, id = 'one') =>
  screen.getByRole('radio', { name: new RegExp(`Choice ${option} of ${id}`) });
const tryIt = () => screen.getByRole('button', { name: 'Try it' });
const drawing = () => screen.getByRole('img');
const verdict = (name: string) => screen.getByRole('heading', { name });
const stored = () => JSON.parse(localStorage.getItem(PRACTICE_KEY) ?? '{}');

async function pick(option: string, id = 'one') {
  await userEvent.click(choice(option, id));
  await userEvent.click(tryIt());
}

beforeEach(() => {
  localStorage.clear();
  resetProgressCache();
  resetPracticeCache();
  expect(fixtureStories[0].scenarios).toHaveLength(2);
});

afterEach(() => {
  vi.useRealTimers();
});

test('the options are a radio group and Try it waits for a choice', async () => {
  await open();
  const group = screen.getByRole('group', { name: 'Question of one?' });
  expect(within(group).getAllByRole('radio')).toHaveLength(3);
  expect(drawing()).toHaveAccessibleName('Flow one problem');
  expect(tryIt()).toBeDisabled();
  await userEvent.click(choice('wrong-a'));
  expect(tryIt()).toBeEnabled();
});

test('a wrong choice shows its consequence and why, without the explanation', async () => {
  await open();
  await pick('wrong-a');
  expect(verdict('Not fixed')).toHaveFocus();
  expect(screen.getByText('Because wrong-a in one')).toBeInTheDocument();
  expect(drawing()).toHaveAccessibleName('Flow one wrong-a');
  expect(screen.queryByText('Explain it simply')).not.toBeInTheDocument();
  expect(screen.queryByText(/Costs of one/)).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Next scenario' })).not.toBeInTheDocument();
  expect(stored()['demo/one']).toEqual({ solved: false, tried: ['wrong-a'] });
});

test('the options lock after Try it', async () => {
  await open();
  await pick('wrong-a');
  for (const radio of radios()) expect(radio).toBeDisabled();
  expect(screen.getByText('Choices locked')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Try it' })).not.toBeInTheDocument();
});

test('Try another fix restores the problem and marks what was tried', async () => {
  await open();
  await pick('wrong-b');
  await userEvent.click(screen.getByRole('button', { name: 'Try another fix' }));
  expect(drawing()).toHaveAccessibleName('Flow one problem');
  for (const radio of radios()) {
    expect(radio).not.toBeChecked();
    expect(radio).toBeEnabled();
  }
  expect(radios()[0]).toHaveFocus();
  expect(choice('wrong-b')).toHaveAccessibleName(/tried/);
  expect(choice('wrong-a')).not.toHaveAccessibleName(/tried/);
  expect(screen.queryByRole('heading', { name: 'Not fixed' })).not.toBeInTheDocument();
  expect(tryIt()).toBeDisabled();
});

test('the right choice shows the costs, the lesson and a sample answer on request', async () => {
  await open();
  await pick('right');
  expect(verdict('Fixed it')).toHaveFocus();
  expect(drawing()).toHaveAccessibleName('Flow one right');
  expect(screen.getByText('Because right in one')).toBeInTheDocument();
  expect(screen.getByText('Costs of one')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Napkin math' })).toHaveAttribute(
    'href',
    '/system-design/napkin-math',
  );
  expect(screen.queryByRole('button', { name: 'Try another fix' })).not.toBeInTheDocument();
  expect(screen.queryByText('Simple explanation of one')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Show a sample answer' }));
  expect(screen.getByText('Simple explanation of one')).toBeInTheDocument();
});

test('solving updates the sidebar count at once', async () => {
  await open();
  const nav = await screen.findByRole('navigation', { name: 'Practice' });
  expect(nav).toHaveTextContent('0/2');
  await pick('right');
  expect(nav).toHaveTextContent('1/2');
});

test('Next scenario starts fresh', async () => {
  await open();
  await pick('right');
  await userEvent.click(screen.getByRole('link', { name: 'Next scenario' }));
  await screen.findByRole('group', { name: 'Question of two?' });
  for (const radio of radios()) {
    expect(radio).not.toBeChecked();
    expect(radio).toBeEnabled();
  }
  expect(screen.queryByRole('heading', { name: 'Fixed it' })).not.toBeInTheDocument();
  expect(drawing()).toHaveAccessibleName('Flow two problem');
  expect(tryIt()).toBeDisabled();
  expect(screen.getByRole('heading', { level: 1, name: 'Second outage' })).toHaveFocus();
});

test('the last scenario leads back to the story', async () => {
  await open('two');
  await pick('right', 'two');
  expect(screen.getByRole('link', { name: 'Back to the story' })).toHaveAttribute(
    'href',
    '/practice/demo',
  );
  expect(screen.queryByRole('link', { name: 'Next scenario' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Back to the story' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Demo story' })).toHaveFocus();
});

test('a direct load and a sidebar link leave focus where it was', async () => {
  await open();
  expect(document.body).toHaveFocus();
  const nav = await screen.findByRole('navigation', { name: 'Practice' });
  const link = within(nav).getByRole('link', { name: /Second outage/ });
  await userEvent.click(link);
  await screen.findByRole('group', { name: 'Question of two?' });
  expect(link).toHaveFocus();
});

test('the problem flow loops and a consequence plays once', () => {
  vi.useFakeTimers();
  const [story] = fixtureStories;
  const { container } = render(
    <MemoryRouter>
      <ScenarioPlayer story={story} scenario={story.scenarios[0]} />
    </MemoryRouter>,
  );
  const note = () => container.querySelector('[data-flow-note]')!.textContent;
  const frames = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  // Two hops that travel, one that stays put, then the hold before a loop starts again.
  const cycle = 2 * (TRAVEL + DWELL) + PULSE + HOLD;

  frames(cycle + 200);
  expect(note()).toBe('one problem: request sent');
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();

  fireEvent.click(choice('wrong-a'));
  fireEvent.click(tryIt());
  frames(cycle + 200);
  expect(note()).toBe('one wrong-a: reply sent');
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
});

test('an option with backticks shows code and is named without them', () => {
  const [story] = fixtureStories;
  const [first] = story.scenarios;
  const scenario = {
    ...first,
    options: first.options.map((o) => (o.correct ? { ...o, text: 'Call `save()` once' } : o)),
  };
  render(
    <MemoryRouter>
      <ScenarioPlayer story={story} scenario={scenario} />
    </MemoryRouter>,
  );
  const radio = screen.getByRole('radio', { name: 'Call save() once' });
  expect(radio.closest('label')!.querySelector('code')).toHaveTextContent('save()');
});

test('a solved scenario opens fresh', async () => {
  localStorage.setItem(
    PRACTICE_KEY,
    JSON.stringify({ 'demo/one': { solved: true, tried: ['wrong-a', 'right'] } }),
  );
  await open();
  expect(screen.queryByRole('heading', { name: /Fixed/ })).not.toBeInTheDocument();
  for (const radio of radios()) expect(radio).not.toHaveAccessibleName(/tried/);
  expect(stored()['demo/one']).toEqual({ solved: true, tried: [] });
});

test('an unsolved scenario keeps its tried marks', async () => {
  localStorage.setItem(
    PRACTICE_KEY,
    JSON.stringify({ 'demo/one': { solved: false, tried: ['wrong-a'] } }),
  );
  await open();
  expect(choice('wrong-a')).toHaveAccessibleName(/tried/);
});

// Centring the verdict would push the drawing, and its reaction, off a short screen.
test('showing the verdict scrolls no further than needed', async () => {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  const focus = vi.spyOn(HTMLHeadingElement.prototype, 'focus');
  await open();
  await pick('wrong-a');
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
  focus.mockRestore();
  delete (Element.prototype as Partial<Element>).scrollIntoView;
});
