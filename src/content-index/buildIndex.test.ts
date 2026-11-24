import { buildContentIndex } from './buildIndex';
import type { RawLessonFile, RawTrackFile } from './types';

const trackYaml = (modules: string[], order = 1) =>
  `title: Backend\ndescription: d\ncolor: backend\norder: ${order}\nmodules:\n` +
  modules.map((m) => `  - id: ${m}\n    title: ${m.toUpperCase()}\n`).join('');

const lesson = (path: string, fm: string, body = '') => ({
  path,
  text: `---\n${fm}\n---\n${body}`,
});
const ok = (title: string, order: number) => `title: ${title}\norder: ${order}\nsummary: s\nstatus: ready`;

const backend: RawTrackFile = { track: 'backend', yamlText: trackYaml(['http', 'apis']) };

function errorsFor(lessons: RawLessonFile[], tracks: RawTrackFile[] = [backend]) {
  return buildContentIndex(tracks, lessons).errors;
}

test('duplicate slug within a track', () => {
  const errs = errorsFor([
    lesson('/content/backend/http/a.mdx', ok('A', 1)),
    lesson('/content/backend/apis/a.mdx', ok('A2', 1)),
  ]);
  expect(errs.join('\n')).toMatch(/duplicate slug.*\/content\/backend\/apis\/a\.mdx/i);
});

test('module folder not listed in _track.yaml', () => {
  const errs = errorsFor([lesson('/content/backend/nope/a.mdx', ok('A', 1))]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/nope\/a\.mdx.*"nope" is not listed/);
});

test('lesson missing title', () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', 'order: 1\nstatus: ready')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx.*title/);
});

test('lesson missing order', () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', 'title: A\nstatus: ready')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx.*order/);
});

test("invalid status 'done'", () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', 'title: A\norder: 1\nstatus: done')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx.*status/);
});

test('more than one Diagram in a step', () => {
  const errs = errorsFor([
    lesson('/content/backend/http/a.mdx', ok('A', 1), '## One\n<Diagram />\n<Diagram />\n'),
  ]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx.*One.*more than one <Diagram>\/<Scene>/);
});

test('a Scene and a Diagram in one step is an error', () => {
  const errs = errorsFor([
    lesson('/content/backend/http/a.mdx', ok('A', 1), '## One\n<Scene />\n<Diagram />\n'),
  ]);
  expect(errs.join('\n')).toMatch(/One.*more than one <Diagram>\/<Scene>/);
});

test('lesson file outside a module folder', () => {
  const errs = errorsFor([lesson('/content/backend/a.mdx', ok('A', 1))]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/a\.mdx.*module folder/);
});

test('track folder without _track.yaml', () => {
  const errs = errorsFor([lesson('/content/frontend/css/a.mdx', ok('A', 1))]);
  expect(errs.join('\n')).toMatch(/frontend.*_track\.yaml/);
});

test('invalid YAML in lesson frontmatter', () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', 'title: [oops')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx/);
});

test('invalid YAML in track file', () => {
  const errs = errorsFor([], [{ track: 'backend', yamlText: 'title: [oops' }]);
  expect(errs.join('\n')).toMatch(/backend\/_track\.yaml/);
});

test('track yaml missing modules list', () => {
  const errs = errorsFor([], [{ track: 'backend', yamlText: 'title: B\norder: 1' }]);
  expect(errs.join('\n')).toMatch(/backend\/_track\.yaml.*modules/);
});

test('valid input builds an ordered index', () => {
  const { index, errors } = buildContentIndex(
    [
      backend,
      { track: 'frontend', yamlText: trackYaml(['css'], 0).replace('Backend', 'Frontend') },
    ],
    [
      lesson('/content/backend/http/b.mdx', ok('B', 2), 'intro\n## S1\n## S2\n'),
      lesson('/content/backend/http/a.mdx', ok('A', 1)),
      lesson('/content/backend/apis/c.mdx', `${ok('C', 1)}\nminutes: 5\nlevel: beginner`),
    ],
  );
  expect(errors).toEqual([]);
  expect(index.tracks.map((t) => t.id)).toEqual(['frontend', 'backend']);
  const be = index.tracks[1];
  expect(be.modules.map((m) => m.id)).toEqual(['http', 'apis']);
  expect(be.modules[0].title).toBe('HTTP');
  expect(be.modules[0].lessons.map((l) => l.slug)).toEqual(['a', 'b']);
  expect(be.modules[0].lessons[1]).toMatchObject({
    track: 'backend',
    module: 'http',
    title: 'B',
    status: 'ready',
    path: '/content/backend/http/b.mdx',
    steps: ['S1', 'S2'],
  });
  expect(be.modules[1].lessons[0]).toMatchObject({ minutes: 5, level: 'beginner' });
  expect(index.tracks[0].modules[0]).toEqual({ id: 'css', title: 'CSS', lessons: [] });
});

test('status defaults to draft when omitted; summary defaults to empty', () => {
  const { index, errors } = buildContentIndex(
    [backend],
    [lesson('/content/backend/http/a.mdx', 'title: A\norder: 1')],
  );
  expect(errors).toEqual([]);
  expect(index.tracks[0].modules[0].lessons[0]).toMatchObject({ status: 'draft', summary: '' });
});

test('invalid MDX syntax is reported with the file path, not thrown', () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', ok('A', 1), '## One\n\n<Box\n')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx: invalid MDX/);
});
