import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InlineCode, plainText } from './InlineCode';

describe('InlineCode', () => {
  it('shows text in backticks as code', () => {
    const { container } = render(<InlineCode text="Use `strict`, not `any`." />);
    expect(container.textContent).toBe('Use strict, not any.');
    expect([...container.querySelectorAll('code')].map((c) => c.textContent)).toEqual(['strict', 'any']);
  });

  it('leaves text without a pair of backticks as it is', () => {
    const { container } = render(<InlineCode text="One ` alone" />);
    expect(container.textContent).toBe('One ` alone');
    expect(container.querySelector('code')).toBeNull();
  });

  it('drops the backticks for names read aloud', () => {
    expect(plainText('Use `strict` here')).toBe('Use strict here');
  });
});
