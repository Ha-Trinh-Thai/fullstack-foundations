import { render } from '@testing-library/react';
import { mdxComponents } from './components';
import Content from './__fixtures__/code-blocks.mdx';

test('a ```css fence is highlighted at build time with both theme colours', () => {
  const { container } = render(<Content components={mdxComponents} />);
  const pre = container.querySelector('pre.shiki[data-lang="css"]') as HTMLElement;
  expect(pre).not.toBeNull();
  expect(pre).toHaveTextContent('.row { display: flex; gap: 8px; }');
  const spans = [...pre.querySelectorAll('span[style]')] as HTMLElement[];
  expect(spans.length).toBeGreaterThan(3);
  expect(spans.some((s) => s.style.getPropertyValue('--shiki-light') && s.style.getPropertyValue('--shiki-dark'))).toBe(true);
});

test('unknown and plain fences still render their text, without a language tag', () => {
  const { container } = render(<Content components={mdxComponents} />);
  const pres = [...container.querySelectorAll('pre:not([data-css-view])')];
  expect(pres).toHaveLength(3);
  expect(pres[1]).toHaveTextContent('graph TD; A-->B');
  expect(pres[1]).not.toHaveAttribute('data-lang');
  expect(pres[2]).toHaveTextContent('plain fence');
  expect(pres[2]).not.toHaveAttribute('data-lang');
});

test('the Demo example from docs/authoring.md renders from MDX', () => {
  const { container } = render(<Content components={mdxComponents} />);
  const frame = container.querySelector('iframe');
  expect(frame).toHaveAttribute('sandbox', '');
  expect(frame).toHaveAttribute('title', 'justify-content moves the free space');
  expect(frame?.getAttribute('srcdoc')).toContain('.row { justify-content: flex-start; }');
  expect(container.querySelectorAll('[role="radio"]')).toHaveLength(3);
});

test('sql, http and yaml fences are highlighted for the Backend track', async () => {
  const { default: Langs } = await import('./__fixtures__/backend-langs.mdx');
  const { container } = render(<Langs components={mdxComponents} />);
  for (const lang of ['sql', 'http', 'yaml']) {
    const pre = container.querySelector(`pre.shiki[data-lang="${lang}"]`);
    expect(pre, lang).not.toBeNull();
    expect(pre!.querySelectorAll('span[style]').length, lang).toBeGreaterThan(2);
  }
});

test('vue fences (single-file components) are highlighted for the Vue module', async () => {
  const { default: Vue } = await import('./__fixtures__/vue-lang.mdx');
  const { container } = render(<Vue components={mdxComponents} />);
  const pre = container.querySelector('pre.shiki[data-lang="vue"]');
  expect(pre).not.toBeNull();
  expect(pre!.querySelectorAll('span[style]').length).toBeGreaterThan(5);
});

test('python and toml fences are highlighted for the Python track', async () => {
  const { default: Python } = await import('./__fixtures__/python-lang.mdx');
  const { container } = render(<Python components={mdxComponents} />);
  const py = container.querySelector('pre.shiki[data-lang="python"]');
  expect(py).not.toBeNull();
  expect(py!.querySelectorAll('span[style]').length).toBeGreaterThan(5);
  const toml = container.querySelector('pre.shiki[data-lang="toml"]');
  expect(toml).not.toBeNull();
  expect(toml!.querySelectorAll('span[style]').length).toBeGreaterThan(2);
});

test('rust fences are highlighted for the Rust track', async () => {
  const { default: Rust } = await import('./__fixtures__/rust-lang.mdx');
  const { container } = render(<Rust components={mdxComponents} />);
  const rs = container.querySelector('pre.shiki[data-lang="rust"]');
  expect(rs).not.toBeNull();
  expect(rs!.querySelectorAll('span[style]').length).toBeGreaterThan(5);
});

test('go fences are highlighted for the Go track', async () => {
  const { default: Go } = await import('./__fixtures__/go-lang.mdx');
  const { container } = render(<Go components={mdxComponents} />);
  const go = container.querySelector('pre.shiki[data-lang="go"]');
  expect(go).not.toBeNull();
  expect(go!.querySelectorAll('span[style]').length).toBeGreaterThan(5);
});

test('ini, hcl and dockerfile fences are highlighted for the DevOps track', async () => {
  const { default: Devops } = await import('./__fixtures__/devops-langs.mdx');
  const { container } = render(<Devops components={mdxComponents} />);
  for (const lang of ['ini', 'hcl', 'dockerfile']) {
    const pre = container.querySelector(`pre.shiki[data-lang="${lang}"]`);
    expect(pre, lang).not.toBeNull();
    expect(pre!.querySelectorAll('span[style]').length, lang).toBeGreaterThan(3);
  }
});

test('angular-ts and angular-html fences are highlighted for the Angular module', async () => {
  const { default: Angular } = await import('./__fixtures__/angular-lang.mdx');
  const { container } = render(<Angular components={mdxComponents} />);
  for (const lang of ['angular-ts', 'angular-html']) {
    const pre = container.querySelector(`pre.shiki[data-lang="${lang}"]`);
    expect(pre, lang).not.toBeNull();
    expect(pre!.querySelectorAll('span[style]').length, lang).toBeGreaterThan(5);
  }
  // The inline template inside the TypeScript string is highlighted as Angular template syntax too.
  const ts = container.querySelector('pre.shiki[data-lang="angular-ts"]')!;
  const styled = [...ts.querySelectorAll('span[style]')].map((s) => s.textContent?.trim());
  expect(styled).toContain('@if');
  expect(styled).toContain('track');
});

test('Markdown tables render as real tables', async () => {
  const { default: Table } = await import('./__fixtures__/table.mdx');
  const { container } = render(<Table components={mdxComponents} />);
  const table = container.querySelector('table');
  expect(table).not.toBeNull();
  expect([...table!.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['', 'Offset', 'Cursor']);
  expect(table!.querySelectorAll('tbody tr')).toHaveLength(2);
  expect(container.textContent).not.toContain('|---');
});
