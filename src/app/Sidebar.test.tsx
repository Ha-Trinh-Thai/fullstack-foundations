import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { L } from '../test/fixtureIndex';

vi.mock('virtual:content-index', () => ({
  default: {
    tracks: [
      {
        id: 'frameworks', title: 'Frameworks', description: 'd', color: 'frameworks', order: 1,
        modules: [
          { id: 'react', title: 'React', lessons: [L('frameworks', 'react', 'hooks', 1)] },
          { id: 'forms', title: 'Forms', lessons: [L('frameworks', 'forms', 'inputs', 1)] },
        ],
      },
    ],
  },
}));

const { Sidebar } = await import('./Sidebar');

test('module rows show the brand logo when one exists, else a folder', async () => {
  render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>,
  );
  const nav = screen.getByRole('navigation', { name: 'Course' });
  await userEvent.click(within(nav).getByRole('button', { name: /Frameworks/ }));
  const [react, forms] = [...nav.querySelectorAll<HTMLElement>('[data-folder-color]')];
  expect(react.querySelector('svg')).toHaveAttribute('fill', 'currentColor');
  expect(react.querySelector('svg')).toHaveAttribute('viewBox', '0 0 24 24');
  expect(forms.querySelector('svg')).not.toHaveAttribute('fill', 'currentColor');
});
