import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Icon } from './Icon';

describe('Icon', () => {
  it('is decorative by default', () => {
    const { container } = render(<Icon name="clock" />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('role')).toBeNull();
  });
  it('title makes it an img with a title element', () => {
    const { getByRole } = render(<Icon name="folder" title="Module" size={20} />);
    const svg = getByRole('img');
    expect(svg.getAttribute('aria-hidden')).toBeNull();
    expect(svg.querySelector('title')?.textContent).toBe('Module');
    expect(svg.getAttribute('width')).toBe('20');
  });
  it('renders flask-conical', () => {
    const { container } = render(<Icon name="flask-conical" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('renders braces', () => {
    const { container } = render(<Icon name="braces" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('renders square-terminal', () => {
    const { container } = render(<Icon name="square-terminal" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('renders cog', () => {
    const { container } = render(<Icon name="cog" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('renders squirrel', () => {
    const { container } = render(<Icon name="squirrel" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('applies className', () => {
    const { container } = render(<Icon name="check" className="x" />);
    expect(container.querySelector('svg')!.classList.contains('x')).toBe(true);
  });
});
