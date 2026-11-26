import { render, screen } from '@testing-library/react';
import { Callout, type CalloutKind } from './Callout';

const defaults: [CalloutKind, string][] = [
  ['cost', 'Cost'],
  ['watch-out', 'Watch out'],
  ['rule', 'Rule of thumb'],
  ['insight', 'Insight'],
  ['remember', 'Remember'],
  ['in-real-life', 'In real life'],
];

test.each(defaults)('Callout %s shows default title %s', (kind, title) => {
  render(<Callout kind={kind}>body</Callout>);
  const note = screen.getByRole('note');
  expect(note).toHaveTextContent(title);
  expect(note).toHaveTextContent('body');
  expect(note.dataset.kind).toBe(kind);
});

test('Callout title prop overrides the default', () => {
  render(<Callout kind="cost" title="O(n)">x</Callout>);
  expect(screen.getByRole('note')).toHaveTextContent('O(n)');
  expect(screen.getByRole('note')).not.toHaveTextContent('Cost');
});

test('unknown kind falls back to insight and warns', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(<Callout kind={'nope' as CalloutKind}>x</Callout>);
  expect(screen.getByRole('note').dataset.kind).toBe('insight');
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
});

test.each(defaults)('Callout %s renders an icon', (kind) => {
  render(<Callout kind={kind}>body</Callout>);
  expect(screen.getByRole('note').querySelector('svg')).not.toBeNull();
});
