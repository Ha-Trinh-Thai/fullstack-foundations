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
  it('renders infinity', () => {
    const { container } = render(<Icon name="infinity" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('renders flask-conical', () => {
    const { container } = render(<Icon name="flask-conical" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('renders braces', () => {
    const { container } = render(<Icon name="braces" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
  it('applies className', () => {
    const { container } = render(<Icon name="check" className="x" />);
    expect(container.querySelector('svg')!.classList.contains('x')).toBe(true);
  });
  it.each(['rust', 'go', 'claude', 'python', 'react', 'nextjs', 'vue', 'nuxt', 'angular', 'express', 'nestjs', 'docker', 'kubernetes', 'langchain', 'langgraph', 'fastapi'] as const)(
    'brand icon %s is an inline svg with a path, filled with currentColor',
    (name) => {
      const { container } = render(<Icon name={name} size={20} className="x" />);
      const svg = container.querySelector('svg')!;
      expect(svg.querySelector('path')!.getAttribute('d')!.length).toBeGreaterThan(20);
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.getAttribute('fill')).toBe('currentColor');
      expect(svg.getAttribute('width')).toBe('20');
      expect(svg.classList.contains('x')).toBe(true);
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    },
  );
  it('brand icon with a title is an img', () => {
    const { getByRole } = render(<Icon name="rust" title="Rust" />);
    const svg = getByRole('img', { name: 'Rust' });
    expect(svg.querySelector('title')?.textContent).toBe('Rust');
    expect(svg.getAttribute('aria-hidden')).toBeNull();
  });
  it('brand icons draw an optional tile behind the mark from the brand tile token', () => {
    const { container } = render(<Icon name="rust" />);
    const tile = container.querySelector('svg > rect')!;
    expect((tile as SVGRectElement).style.fill).toBe('var(--brand-tile-rust, none)');
    expect(container.querySelector('svg')!.getAttribute('overflow')).toBe('visible');
  });
  it('brand icons take their colour from the brand token', () => {
    const { container } = render(<Icon name="react" />);
    expect(container.querySelector('svg')!.style.color).toBe('var(--brand-react)');
  });
});
