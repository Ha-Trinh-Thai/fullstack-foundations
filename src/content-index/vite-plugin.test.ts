import path from 'node:path';
import { contentPlugin, RESOLVED_ID, VIRTUAL_ID } from './vite-plugin';
import type { ContentIndex } from './types';

const fixture = (name: string) => path.resolve(__dirname, '__fixtures__', name);

function ctx() {
  return {
    error: vi.fn((msg: string) => {
      throw new Error(msg);
    }),
    addWatchFile: vi.fn(),
  };
}

type Hook = (this: unknown, ...args: unknown[]) => unknown;
const call = (fn: unknown, self: unknown, ...args: unknown[]) => (fn as Hook).call(self, ...args);

test('resolves the virtual module id', () => {
  const p = contentPlugin({ root: fixture('valid') });
  expect(call(p.resolveId, ctx(), VIRTUAL_ID)).toBe(RESOLVED_ID);
  expect(call(p.resolveId, ctx(), 'other')).toBeUndefined();
});

test('load returns the index for a valid content dir', () => {
  const p = contentPlugin({ root: fixture('valid') });
  const c = ctx();
  call(p.buildStart, c);
  const code = call(p.load, c, RESOLVED_ID) as string;
  const json = JSON.parse(code.replace(/^export default /, '').replace(/;\s*$/, '')) as ContentIndex;
  expect(json.tracks[0].id).toBe('backend');
  expect(json.tracks[0].modules[0].lessons[0]).toMatchObject({
    slug: 'requests',
    path: '/content/backend/http/requests.mdx',
    steps: ['One', 'Two'],
    stepInfo: [{ title: 'One', short: 'One' }, { title: 'Two', short: 'Two' }],
    learn: [],
  });
  expect(c.addWatchFile).toHaveBeenCalledWith(path.join(fixture('valid'), 'backend', 'http', 'requests.mdx'));
});

test('buildStart fails with the file path on invalid content', () => {
  const p = contentPlugin({ root: fixture('invalid') });
  const c = ctx();
  expect(() => call(p.buildStart, c)).toThrow(/duplicate slug/);
  expect(c.error.mock.calls[0][0]).toMatch(/\/content\/backend\/(apis|http)\/a\.mdx/);
});

test('load ignores other ids', () => {
  const p = contentPlugin({ root: fixture('valid') });
  expect(call(p.load, ctx(), 'x')).toBeUndefined();
});

test('a missing content dir yields an empty index', () => {
  const p = contentPlugin({ root: fixture('does-not-exist') });
  const code = call(p.load, ctx(), RESOLVED_ID) as string;
  expect(code).toContain('"tracks":[]');
});

test('dev server start does not fail on invalid content (it warns; load shows the overlay)', () => {
  const p = contentPlugin({ root: fixture('invalid') });
  call(p.configResolved, ctx(), { root: '/', command: 'serve' });
  const c = { ...ctx(), warn: vi.fn() };
  expect(() => call(p.buildStart, c)).not.toThrow();
  expect(c.warn.mock.calls[0][0]).toMatch(/duplicate slug/);
  expect(() => call(p.load, c, RESOLVED_ID)).toThrow(/duplicate slug/);
});

test('production build still fails on invalid content', () => {
  const p = contentPlugin({ root: fixture('invalid') });
  call(p.configResolved, ctx(), { root: '/', command: 'build' });
  expect(() => call(p.buildStart, { ...ctx(), warn: vi.fn() })).toThrow(/duplicate slug/);
});
