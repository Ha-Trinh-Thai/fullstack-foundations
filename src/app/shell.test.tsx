import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { fixtureIndex } from '../test/fixtureIndex';
import { resetProgressCache } from '../lesson/progress';

vi.mock('virtual:content-index', async () => ({
  default: (await import('../test/fixtureIndex')).fixtureIndex,
}));

const { routes } = await import('./router');

function renderAt(url: string) {
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  localStorage.clear();
  resetProgressCache();
});

test('home lists four tracks in order', () => {
  renderAt('/');
  const main = screen.getByRole('main');
  const titles = within(main)
    .getAllByRole('heading', { level: 2 })
    .map((h) => h.textContent);
  expect(titles).toEqual(fixtureIndex.tracks.map((t) => t.title));
});

test('home shows done counts over non-stub lessons', () => {
  localStorage.setItem(
    'foundations:progress',
    JSON.stringify({ 'generic-cs/big-o': { done: true, lastStep: 3, at: 1 } }),
  );
  renderAt('/');
  const card = screen.getByRole('link', { name: /Generic CS/ });
  expect(card).toHaveTextContent('1 / 1 lessons done');
});

test('home shows Continue to the most recently viewed lesson step', () => {
  localStorage.setItem(
    'foundations:progress',
    JSON.stringify({
      'generic-cs/big-o': { done: false, lastStep: 1, at: 1 },
      'system-design/napkin-math': { done: false, lastStep: 2, at: 5 },
    }),
  );
  renderAt('/');
  expect(screen.getByRole('link', { name: /Continue/ })).toHaveAttribute(
    'href',
    '/system-design/napkin-math/2',
  );
});

test('home ignores a Continue entry for a lesson that no longer exists', () => {
  localStorage.setItem(
    'foundations:progress',
    JSON.stringify({ 'generic-cs/deleted': { done: false, lastStep: 1, at: 9 } }),
  );
  renderAt('/');
  expect(screen.queryByRole('link', { name: /Continue/ })).not.toBeInTheDocument();
});

test('track page lists modules and lessons', () => {
  renderAt('/generic-cs');
  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', { level: 1, name: 'Generic CS' })).toBeInTheDocument();
  expect(within(main).getByRole('heading', { name: /Foundations/ })).toBeInTheDocument();
  expect(within(main).getByRole('link', { name: /Big o/ })).toHaveAttribute(
    'href',
    '/generic-cs/big-o',
  );
  expect(within(main).getByText('Summary of big-o')).toBeInTheDocument();
});

test('stub lesson appears greyed in the sidebar and still links to its page', async () => {
  renderAt('/generic-cs');
  const nav = screen.getByRole('navigation', { name: 'Course' });
  await userEvent.click(within(nav).getByRole('button', { name: /Foundations/ }));
  const stub = within(nav).getByRole('link', { name: /Recursion/ });
  expect(stub).toHaveAttribute('data-status', 'stub');
  expect(stub).toHaveAttribute('href', '/generic-cs/recursion');
});

test('draft lesson shows a draft badge in the sidebar', async () => {
  renderAt('/frontend');
  const nav = screen.getByRole('navigation', { name: 'Course' });
  await userEvent.click(within(nav).getByRole('button', { name: /CSS/ }));
  await userEvent.click(within(nav).getByRole('button', { name: /Layout/ }));
  expect(within(nav).getByRole('link', { name: /Box model/ })).toHaveTextContent('draft');
});

test('empty module shows coming soon', () => {
  renderAt('/generic-cs');
  expect(within(screen.getByRole('main')).getByText(/coming soon/i)).toBeInTheDocument();
});

test('sidebar expands the current track only', () => {
  renderAt('/frontend');
  const nav = screen.getByRole('navigation', { name: 'Course' });
  expect(within(nav).getByRole('button', { name: /Frontend/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  expect(within(nav).getByRole('button', { name: /Backend/ })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
});

test('sidebar track can be collapsed and expanded', async () => {
  renderAt('/frontend');
  const nav = screen.getByRole('navigation', { name: 'Course' });
  const btn = within(nav).getByRole('button', { name: /Frontend/ });
  await userEvent.click(btn);
  expect(btn).toHaveAttribute('aria-expanded', 'false');
  expect(within(nav).queryByRole('link', { name: /Box model/ })).not.toBeInTheDocument();
});

test('done lesson shows a check in the sidebar', async () => {
  localStorage.setItem(
    'foundations:progress',
    JSON.stringify({ 'generic-cs/big-o': { done: true, lastStep: 3, at: 1 } }),
  );
  renderAt('/generic-cs');
  const nav = screen.getByRole('navigation', { name: 'Course' });
  await userEvent.click(within(nav).getByRole('button', { name: /Foundations/ }));
  expect(within(nav).getByRole('link', { name: /Big o/ })).toHaveAttribute('data-done', 'true');
});

test('unknown track shows Not found with link home', () => {
  renderAt('/nope');
  expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
  expect(within(screen.getByRole('main')).getByRole('link', { name: /home/i })).toHaveAttribute(
    'href',
    '/',
  );
});

test('the old Claude track page redirects to AI', () => {
  const router = renderAt('/claude');
  expect(router.state.location.pathname).toBe('/ai');
});

test('unknown lesson shows Not found', () => {
  renderAt('/generic-cs/nope');
  expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
});

test('a lesson link under its old track redirects to the track it moved to, keeping the step', () => {
  const router = renderAt('/generic-cs/napkin-math/2');
  expect(router.state.location.pathname).toBe('/system-design/napkin-math/2');
});

test('theme toggle flips data-theme', async () => {
  document.documentElement.dataset.theme = 'light';
  renderAt('/');
  await userEvent.click(screen.getByRole('button', { name: /dark theme/i }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  await userEvent.click(screen.getByRole('button', { name: /light theme/i }));
  expect(document.documentElement.dataset.theme).toBe('light');
});

test('breadcrumb shows the track on a track page', () => {
  renderAt('/backend');
  const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(within(crumbs).getByRole('link', { name: 'Backend' })).toBeInTheDocument();
});

test('menu button opens the drawer', async () => {
  renderAt('/');
  const shell = document.querySelector('[data-drawer]')!;
  expect(shell).toHaveAttribute('data-drawer', 'closed');
  await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  expect(shell).toHaveAttribute('data-drawer', 'open');
});

test('Escape closes the open drawer and the menu button reports it', async () => {
  renderAt('/');
  const shell = document.querySelector('[data-drawer]')!;
  const menu = screen.getByRole('button', { name: 'Open menu' });
  expect(menu).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(menu);
  expect(menu).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{Escape}');
  expect(shell).toHaveAttribute('data-drawer', 'closed');
  expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('Escape from a drawer link returns focus to the menu button', async () => {
  renderAt('/');
  const menu = screen.getByRole('button', { name: 'Open menu' });
  expect(menu).toHaveAttribute('aria-controls', 'course-sidebar');
  await userEvent.click(menu);
  const aside = document.getElementById('course-sidebar')!;
  aside.querySelector<HTMLElement>('a, button')!.focus();
  await userEvent.keyboard('{Escape}');
  expect(menu).toHaveFocus();
});

test('Escape in an open search list closes the list, not the drawer', async () => {
  renderAt('/');
  const shell = document.querySelector('[data-drawer]')!;
  await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  await userEvent.type(screen.getByRole('combobox'), 'hash');
  await userEvent.keyboard('{Escape}');
  expect(shell).toHaveAttribute('data-drawer', 'open');
  await userEvent.keyboard('{Escape}');
  expect(shell).toHaveAttribute('data-drawer', 'closed');
});

describe('sidebar frame', () => {
  test('module rows show a folder svg and colours cycle 0..5', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const nav = screen.getByRole('navigation', { name: 'Course' });
    await user.click(within(nav).getByRole('button', { name: /Generic CS/ }));
    const folders = [...nav.querySelectorAll<HTMLElement>('[data-folder-color]')];
    expect(folders.length).toBe(2);
    expect(folders.map((f) => f.dataset.folderColor)).toEqual(['0', '1']);
    folders.forEach((f) => expect(f.querySelector('svg')).not.toBeNull());
  });

  test('colour index wraps after six modules', async () => {
    const { folderColor } = await import('./accent');
    expect([0, 5, 6, 7].map(folderColor)).toEqual([0, 5, 0, 1]);
  });

  test('each track header has an icon', () => {
    renderAt('/');
    const nav = screen.getByRole('navigation', { name: 'Course' });
    for (const b of within(nav).getAllByRole('button', { expanded: false })) {
      expect(b.querySelector('svg')).not.toBeNull();
    }
  });
});

test('home uses the wide container; track pages keep the narrow one', () => {
  renderAt('/');
  const home = screen.getByRole('heading', { level: 1, name: 'Foundations' }).parentElement!;
  expect(home).toHaveClass('homePage');
  expect(home).not.toHaveClass('page');
});

test('a track page keeps the narrow container', () => {
  renderAt('/generic-cs');
  const track = screen.getByRole('main').querySelector('.page');
  expect(track).not.toBeNull();
  expect(screen.getByRole('main').querySelector('.homePage')).toBeNull();
});

describe('sidebar modules', () => {
  const moduleBtn = () =>
    within(screen.getByRole('navigation', { name: 'Course' })).getByRole('button', {
      name: /Foundations/,
    });
  const bigO = () =>
    within(screen.getByRole('navigation', { name: 'Course' })).queryByRole('link', {
      name: /Big o/,
    });

  test('sidebar modules start collapsed', () => {
    renderAt('/generic-cs');
    expect(moduleBtn()).toHaveAttribute('aria-expanded', 'false');
    expect(bigO()).not.toBeInTheDocument();
  });

  test('sidebar module unfolds and folds', async () => {
    renderAt('/generic-cs');
    await userEvent.click(moduleBtn());
    expect(moduleBtn()).toHaveAttribute('aria-expanded', 'true');
    expect(bigO()).toBeInTheDocument();
    await userEvent.click(moduleBtn());
    expect(moduleBtn()).toHaveAttribute('aria-expanded', 'false');
    expect(bigO()).not.toBeInTheDocument();
  });

  test('navigating to a lesson does not unfold its module', async () => {
    const router = renderAt('/generic-cs');
    await act(() => router.navigate('/generic-cs/big-o'));
    expect(moduleBtn()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('lesson groups', () => {
  test("the sidebar shows a module's group headings, hidden when the module folds", async () => {
    renderAt('/frontend');
    const nav = screen.getByRole('navigation', { name: 'Course' });
    expect(within(nav).queryByText('Layout')).not.toBeInTheDocument();
    await userEvent.click(within(nav).getByRole('button', { name: /CSS/ }));
    expect(within(nav).getByText('Layout')).toHaveAttribute('data-group');
    await userEvent.click(within(nav).getByRole('button', { name: /CSS/ }));
    expect(within(nav).queryByText('Layout')).not.toBeInTheDocument();
  });

  test('the track page shows group headings inside the module', () => {
    renderAt('/frontend');
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 3, name: /^Layout/ })).toBeInTheDocument();
  });

  describe('folding', () => {
    const navEl = () => screen.getByRole('navigation', { name: 'Course' });
    const lessonIn = (el: HTMLElement) => within(el).queryByRole('link', { name: /Box model/ });

    const openCss = () =>
      userEvent.click(within(navEl()).getByRole('button', { name: /CSS/ }));

    test('sidebar group starts collapsed and toggles its lessons', async () => {
      renderAt('/frontend');
      await openCss();
      const btn = () => within(navEl()).getByRole('button', { name: /Layout/ });
      expect(btn()).toHaveAttribute('aria-expanded', 'false');
      expect(btn()).toHaveAttribute('aria-controls');
      expect(lessonIn(navEl())).not.toBeInTheDocument();
      await userEvent.click(btn());
      expect(btn()).toHaveAttribute('aria-expanded', 'true');
      expect(lessonIn(navEl())).toBeInTheDocument();
      await userEvent.click(btn());
      expect(btn()).toHaveAttribute('aria-expanded', 'false');
      expect(lessonIn(navEl())).not.toBeInTheDocument();
    });

    test('navigating into a group does not unfold it', async () => {
      const router = renderAt('/frontend');
      await openCss();
      await act(() => router.navigate('/frontend/box-model'));
      const btn = within(navEl()).getByRole('button', { name: /Layout/ });
      expect(btn).toHaveAttribute('aria-expanded', 'false');
    });

    test('a module without groups has no group toggle and plain lessons', async () => {
      renderAt('/generic-cs');
      const nav = navEl();
      await userEvent.click(within(nav).getByRole('button', { name: /Foundations/ }));
      expect(within(nav).getByRole('link', { name: /Big o/ })).toBeInTheDocument();
      expect(nav.querySelector('[data-group]')).toBeNull();
      const main = screen.getByRole('main');
      expect(within(main).getByRole('link', { name: /Big o/ })).toBeInTheDocument();
      expect(within(main).queryByRole('heading', { level: 3 })).toBeNull();
      // Only the module buttons (and track buttons) are toggles in the sidebar.
      expect(within(nav).queryByRole('button', { name: /Layout/ })).toBeNull();
    });

    test('group button name reads title then progress, not a run-on count', async () => {
      renderAt('/frontend');
      await openCss();
      const main = screen.getByRole('main');
      expect(
        within(main).getByRole('button', { name: /^Layout\s*, 0 of 1 done$/ }),
      ).toBeInTheDocument();
      expect(
        within(navEl()).getByRole('button', { name: /^Layout\s*, 0 of 1 done$/ }),
      ).toBeInTheDocument();
    });

    test('track page group toggles its lesson cards', async () => {
      renderAt('/frontend');
      const main = screen.getByRole('main');
      const btn = () => within(main).getByRole('button', { name: /Layout/ });
      expect(btn()).toHaveAttribute('aria-expanded', 'false');
      expect(lessonIn(main)).not.toBeInTheDocument();
      await userEvent.click(btn());
      expect(btn()).toHaveAttribute('aria-expanded', 'true');
      expect(lessonIn(main)).toBeInTheDocument();
      await userEvent.click(btn());
      expect(lessonIn(main)).not.toBeInTheDocument();
    });
  });
});

describe('collapsible sidebar', () => {
  test('the sidebar button hides and shows the course sidebar', async () => {
    renderAt('/');
    const shell = document.querySelector('[data-drawer]')!;
    expect(shell).toHaveAttribute('data-sidebar', 'open');
    const hide = screen.getByRole('button', { name: 'Hide sidebar' });
    expect(hide).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(hide);
    expect(shell).toHaveAttribute('data-sidebar', 'collapsed');
    const show = screen.getByRole('button', { name: 'Show sidebar' });
    expect(show).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(show);
    expect(shell).toHaveAttribute('data-sidebar', 'open');
  });

  test('a collapsed sidebar stays collapsed after a reload', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'Hide sidebar' }));
    expect(localStorage.getItem('foundations:sidebar')).toBe('collapsed');
    document.body.innerHTML = '';
    renderAt('/');
    expect(document.querySelector('[data-drawer]')).toHaveAttribute('data-sidebar', 'collapsed');
  });
});

describe('search', () => {
  const box = () => screen.getByRole('combobox', { name: 'Search lessons' });
  const options = () => screen.queryAllByRole('option').map((o) => o.textContent);

  test('finds a lesson and shows "Module - Lesson"; Enter opens it', async () => {
    const router = renderAt('/');
    await userEvent.type(box(), 'box');
    expect(options()).toEqual(['CSS - Box model']);
    await userEvent.keyboard('{Enter}');
    expect(router.state.location.pathname).toBe('/frontend/box-model');
    expect(box()).toHaveValue('');
  });

  test('a module name lists its lessons', async () => {
    renderAt('/');
    await userEvent.type(box(), 'foundations');
    expect(options()).toEqual(
      expect.arrayContaining([
        'Foundations - Big o',
        'Foundations - Napkin math',
        'Foundations - Next one',
      ]),
    );
  });

  test('arrows move the highlight, Escape closes the list, and no match says so', async () => {
    const router = renderAt('/');
    await userEvent.type(box(), 'foundations');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const active = box().getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    const second = screen.getAllByRole('option')[1];
    expect(second.id).toBe(active);
    await userEvent.keyboard('{Enter}');
    expect(router.state.location.pathname).not.toBe('/');
    await userEvent.type(box(), 'zzzz');
    expect(screen.getByText('No matches')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('"/" focuses the search box', async () => {
    renderAt('/');
    await userEvent.keyboard('/');
    expect(box()).toHaveFocus();
  });
});
